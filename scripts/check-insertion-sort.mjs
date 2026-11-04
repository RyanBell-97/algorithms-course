import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

// Compile and type-check the real pure modules, then test those emitted modules.
// No second algorithm implementation, dependency, or application build is needed.
const moduleRoot = fileURLToPath(new URL('../src/app/components/interactive-artifacts/insertion-sort/', import.meta.url));
const temp = mkdtempSync(join(tmpdir(), 'insertion-sort-tests-'));
let logic, practice, SortPlayer;
try {
  const files = ['insertion-trace.ts', 'insertion-practice.ts', 'insertion-player.ts'].map(name => join(moduleRoot, name));
  const program = ts.createProgram(files, {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, strict: true,
    skipLibCheck: true, noEmitOnError: true, types: [], outDir: temp
  });
  const emit = program.emit();
  const errors = [...ts.getPreEmitDiagnostics(program), ...emit.diagnostics];
  if (errors.length) throw new Error(ts.formatDiagnosticsWithColorAndContext(errors, {
    getCurrentDirectory: () => process.cwd(), getCanonicalFileName: name => name, getNewLine: () => '\n'
  }));
  const require = createRequire(import.meta.url);
  logic = require(join(temp, 'insertion-trace.js'));
  practice = require(join(temp, 'insertion-practice.js'));
  ({ SortPlayer } = require(join(temp, 'insertion-player.js')));
} finally {
  // mkdtemp created this exact child of the OS temporary directory.
  if (dirname(resolve(temp)) !== resolve(tmpdir()) || !temp.includes('insertion-sort-tests-')) throw new Error('Unexpected test temp path.');
  rmSync(temp, { recursive: true, force: true });
}
const { insertionTrace, inversionCount, parseSortInput, SORT_PRESETS, SORT_CODE } = logic;
const { checkpoints, submitAnswer, resolveAnswer, practiceSummary, transferQuestion } = practice;

function verify(values) {
  const original = [...values]; const trace = insertionTrace(values); const final = trace.steps.at(-1);
  const sorted = values.map((value, i) => ({ value, id: i + 1 })).sort((a, b) => a.value - b.value || a.id - b.id);
  assert.deepEqual(final.array, sorted, 'sorted values and stable original identities');
  assert.deepEqual(values, original, 'input not mutated');
  assert.equal(final.costs.shifts, inversionCount(values));
  assert.equal(final.costs.writes, final.costs.shifts + Math.max(0, values.length - 1));
  let comparisons = 0, shifts = 0, writes = 0;
  for (const step of trace.steps) {
    if (step.operation === 'test-result' && step.inBounds) comparisons++;
    if (step.operation === 'shift') { shifts++; writes++; }
    if (step.operation === 'place') writes++;
    assert.deepEqual(step.costs, { comparisons, shifts, writes });
    const logical = step.array.filter((_, i) => i + 1 !== step.gap);
    if (step.gap !== null) logical.push(step.key);
    assert.deepEqual(logical.map(item => item.id).sort((a, b) => a - b), values.map((_, i) => i + 1), 'no logical loss/duplication while the gap is open');
    for (const item of logical) assert.equal(item.value, values[item.id - 1]);
    if (['outer', 'place'].includes(step.operation)) {
      const end = step.operation === 'outer' ? step.j - 1 : step.j;
      assert.deepEqual(step.array.slice(0, end), sorted.filter(item => item.id <= end), 'sorted prefix invariant');
    }
    assert.ok(Object.isFrozen(step) && Object.isFrozen(step.array) && Object.isFrozen(step.costs));
    assert.ok(step.array.every(Object.isFrozen));
  }
  return trace;
}

test('actual TypeScript trace: required input classes, stability and explicit expected counts', () => {
  for (const values of [[], [9], ...SORT_PRESETS.map(p => p.values), [-1, -3, 0, -3], [0, 0, 0], [1.5, -0.5, 1.5]]) verify(values);
  for (const [values, expected] of [
    [[], { comparisons: 0, shifts: 0, writes: 0 }], [[9], { comparisons: 0, shifts: 0, writes: 0 }],
    [[1, 2, 3], { comparisons: 2, shifts: 0, writes: 2 }], [[3, 2, 1], { comparisons: 3, shifts: 3, writes: 5 }],
    [[2, 2, 1], { comparisons: 3, shifts: 2, writes: 4 }], [[-1, -3, 0, -3], { comparisons: 5, shifts: 3, writes: 6 }],
    [[5, 2, 4, 6, 1, 3], { comparisons: 12, shifts: 9, writes: 14 }]
  ]) assert.deepEqual(insertionTrace(values).steps.at(-1).costs, expected);
});

test('1,093 exhaustive arrays, lengths 0–6 over {-1,0,1}', () => {
  let count = 0;
  function enumerate(values, length) {
    if (values.length === length) { verify(values); count++; return; }
    for (const value of [-1, 0, 1]) enumerate([...values, value], length);
  }
  for (let length = 0; length <= 6; length++) enumerate([], length);
  assert.equal(count, 1093);
});

test('existing header/comment pseudocode mapping and one-based boundary/transition values', () => {
  assert.equal(SORT_CODE[3].trim().startsWith('//'), true);
  const lines = { start: 0, outer: 1, lift: 2, 'set-i': 4, test: 5, 'test-result': 5, shift: 6, decrement: 7, place: 8, done: 1 };
  const trace = insertionTrace([3, 1, 2]);
  for (const step of trace.steps) {
    assert.equal(step.line, lines[step.operation]);
    const previous = trace.steps[step.index - 1];
    if (step.operation === 'set-i') { assert.equal(step.i, step.j - 1); assert.match(step.explanation, new RegExp(`= ${step.i}\\.`)); }
    if (step.operation === 'shift') {
      assert.equal(previous.greater, true); assert.deepEqual(step.array[step.i], previous.array[step.i - 1]); assert.equal(step.gap, step.i);
    }
    if (step.operation === 'decrement') { assert.equal(step.i, previous.i - 1); assert.equal(step.gap, step.i + 1); }
    if (step.operation === 'place') { assert.equal(previous.greater, false); assert.equal(step.insertedAt, step.i + 1); assert.deepEqual(step.array[step.i], step.key); assert.equal(step.gap, null); }
    if (step.operation === 'test-result' && step.i === 0) { assert.equal(step.inBounds, false); assert.equal(step.costs.comparisons, previous.costs.comparisons); }
  }
});

test('determinism, input preservation and deeply frozen earlier snapshots', () => {
  const input = [3, 1, 2]; const trace = insertionTrace(input); const before = JSON.stringify(trace);
  input[0] = 99; assert.equal(JSON.stringify(trace), before);
  assert.throws(() => { trace.steps.at(-1).array[0].value = 99; }, TypeError);
  assert.throws(() => { trace.steps[0].costs.shifts++; }, TypeError);
  assert.equal(JSON.stringify(trace), before); assert.deepEqual(trace, insertionTrace([3, 1, 2]));
  assert.notEqual(trace.steps[0].array, trace.steps[1].array);
});

test('whole-input validation retains mixed spaces/commas; no filtering or truncation', () => {
  for (const text of ['1 2 3', '1,2,3', ' 1, 2  3 ', '1\t2,3']) assert.deepEqual(parseSortInput(text), [1, 2, 3]);
  assert.deepEqual(parseSortInput(' -2, .5 +3.0, 1e2, 0 '), [-2, .5, 3, 100, 0]);
  assert.deepEqual(parseSortInput('999 -999'), [999, -999]);
  assert.equal(parseSortInput('1 2 3 4 5 6 7 8 9').length, 9);
  for (const text of ['', ' ', ',', '1,', ',1', '1,,2', '1, ,2', '1,two,3', '0x10', 'NaN', 'Infinity', '-Infinity', '1e999', '1000', '-1000', '1 2 3 4 5 6 7 8 9 10']) assert.throws(() => parseSortInput(text), Error, text);
  for (const values of [[Infinity], [NaN], ['1'], null, new Array(2)]) assert.throws(() => insertionTrace(values), TypeError);
  const player = new SortPlayer([2, 1]); player.next(); const previous = player.trace;
  assert.throws(() => player.load(parseSortInput('1 bad 3'))); assert.equal(player.trace, previous); assert.equal(player.cursor, 1);
});

function clock() {
  let id = 0; const pending = new Map(), history = new Map();
  return { pending, history,
    setTimeout(callback, delay) { pending.set(++id, { callback, delay }); history.set(id, callback); return id; },
    clearTimeout(id) { pending.delete(id); },
    tick() { const [id, { callback }] = pending.entries().next().value; pending.delete(id); callback(); },
    stale(id) { history.get(id)(); }
  };
}

test('play/pause, speed change, reset, input change, manual next and destruction cancel timers', () => {
  const scheduler = clock(); let notifications = 0;
  const player = new SortPlayer([3, 2, 1], () => notifications++, scheduler);
  player.play(); const old = [...scheduler.pending.keys()][0]; scheduler.tick(); assert.equal(player.cursor, 1);
  player.pause(); scheduler.stale(old); assert.equal(player.cursor, 1); assert.equal(scheduler.pending.size, 0);
  player.play(); const oldSpeed = [...scheduler.pending.keys()][0]; player.setSpeed(2);
  assert.equal([...scheduler.pending.values()][0].delay, 450); scheduler.stale(oldSpeed); assert.equal(player.cursor, 1);
  scheduler.tick(); assert.equal(player.cursor, 2);
  const oldReset = [...scheduler.pending.keys()][0]; player.reset(); scheduler.stale(oldReset); assert.equal(player.cursor, 0); assert.equal(player.playing, false);
  player.play(); const oldLoad = [...scheduler.pending.keys()][0]; player.load([1, 2]); scheduler.stale(oldLoad); assert.equal(player.cursor, 0);
  player.play(); const oldNext = [...scheduler.pending.keys()][0]; player.next(); scheduler.stale(oldNext); assert.equal(player.cursor, 1);
  player.play(); const oldDestroy = [...scheduler.pending.keys()][0]; player.destroy(); const finalNotifications = notifications;
  scheduler.stale(oldDestroy); player.play(); assert.equal(player.cursor, 1); assert.equal(scheduler.pending.size, 0); assert.equal(notifications, finalNotifications);
});

test('next/previous use original snapshots; trace viewing never awards practice results', () => {
  const player = new SortPlayer([2, 1]); const states = player.trace.steps;
  while (!player.done) player.next(); assert.equal(player.viewedEnd, true); assert.equal(player.results.size, 0);
  for (let i = states.length - 2; i >= 0; i--) { player.previous(); assert.equal(player.step, states[i]); }
  assert.equal(player.viewedEnd, true); player.reset(); assert.equal(player.viewedEnd, false);
});

test('guided autoplay pauses before position and comparison results; retry stays blocked', () => {
  const scheduler = clock(); const player = new SortPlayer([3, 1, 2], () => {}, scheduler); player.setGuided(true);
  player.play(); scheduler.tick(); assert.equal(player.step.operation, 'outer'); assert.equal(player.playing, false); assert.equal(player.blocked, true);
  const cursor = player.cursor; player.next(); player.play(); assert.equal(player.cursor, cursor); assert.equal(player.playing, false);
  player.answer('99'); assert.equal(player.results.get(cursor).status, 'incorrect'); assert.equal(player.blocked, true);
  assert.ok(!player.results.get(cursor).feedback.includes(`position ${player.checkpoint.answer}.`));
  player.answer(player.checkpoint.answer); assert.equal(player.blocked, false);
  assert.deepEqual(practiceSummary(player.results), { firstTry: 0, retried: 1, revealed: 0, skipped: 0 });
  player.play(); while (player.playing) scheduler.tick();
  assert.equal(player.step.operation, 'test'); assert.equal(player.step.costs.comparisons, 0); assert.equal(player.checkpoint.kind, 'comparison');
  player.resolve('revealed'); player.answer(player.checkpoint.answer); assert.equal(player.results.get(player.cursor).status, 'revealed');
  assert.match(player.results.get(player.cursor).feedback, /not an independently correct/);
});

test('rewind and mode switching invalidate current/future results; input/reset clear the run', () => {
  const player = new SortPlayer([2, 2, 1]); player.setGuided(true); player.next(); player.answer(player.checkpoint.answer);
  assert.equal(practiceSummary(player.results).firstTry, 1);
  while (!player.blocked && !player.done) player.next();
  const index = player.cursor; player.resolve('skipped'); assert.equal(practiceSummary(player.results).skipped, 1);
  player.next(); player.previous(); assert.equal(player.cursor, index); assert.equal(player.results.has(index), false); assert.equal(player.blocked, true);
  assert.equal(practiceSummary(player.results).firstTry, 1);
  player.resolve('revealed'); player.setGuided(false); assert.equal(player.results.has(index), false);
  player.setGuided(true); assert.equal(player.blocked, true); assert.equal(player.playing, false);
  player.reset(); assert.equal(player.results.size, 0); assert.equal(player.guided, true);
  player.next(); player.resolve('revealed'); player.load([1, 2]); assert.equal(player.results.size, 0); assert.equal(player.cursor, 0);
});

test('question expectations match input-specific rules, with no A[0] comparison checkpoint', () => {
  for (const values of [[3, 1, 2], [1, 2, 3], [2, 2, 1], [-3, 0, -1]]) {
    const trace = insertionTrace(values), questions = checkpoints(trace); const kinds = new Set();
    for (const [index, question] of questions) {
      const step = trace.steps[index]; kinds.add(question.kind);
      if (question.kind === 'position') assert.equal(Number(question.answer), 1 + values.slice(0, step.j - 1).filter(value => value <= values[step.j - 1]).length);
      else { assert.ok(step.i > 0); assert.equal(question.answer, String(step.array[step.i - 1].value > step.key.value)); assert.equal(trace.steps[index + 1].costs.comparisons, step.costs.comparisons + 1); }
    }
    assert.deepEqual([...kinds].sort(), ['comparison', 'position']);
    for (const step of trace.steps.filter(step => step.i === 0)) assert.equal(questions.has(step.index), false);
  }
});

test('fresh transfer input, correct count, retry/reveal distinctions and resolved-answer lockout', () => {
  for (const values of [[4, 1, 4, 2], [3, -1, 3, 0], [5, 2]]) {
    const question = transferQuestion(values); assert.ok(!question.prompt.startsWith(`Different input: [${values.join(', ')}].`));
    assert.equal(question.answer, '3');
    let result = submitAnswer(question, undefined, '999'); assert.equal(result.status, 'incorrect');
    result = submitAnswer(question, result, question.answer); assert.equal(result.status, 'correct'); assert.equal(result.attempts, 2);
    const revealed = resolveAnswer(question, undefined, 'revealed'); assert.equal(submitAnswer(question, revealed, question.answer), revealed);
    assert.equal(resolveAnswer(question, result, 'skipped'), result);
  }
});
