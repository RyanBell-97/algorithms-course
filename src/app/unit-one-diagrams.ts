// Original Unit 1 figures (CC BY 4.0). Each pair can read across or stack on a phone.
// All markup comes from course constants, never learner input.
import { insertionTrace } from './components/interactive-artifacts/insertion-sort/insertion-trace';

const ink = 'var(--text)';
const muted = 'var(--text-secondary)';
const rule = 'var(--border)';
const paper = 'var(--surface)';
const idle = 'var(--surface-raised)';
const teal = 'var(--accent)';
const blue = 'var(--info)';
const gold = 'var(--warning)';
const coral = 'var(--danger)';
const soft = 'var(--accent-soft)';
const warm = 'var(--warning-soft)';
const cool = 'var(--info-soft)';

function panel(description: string, height: number, body: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 ${height}" role="img" aria-label="${description}">${body}</svg>`;
}

function text(x: number, y: number, value: string | number, color = ink, size = 14, weight = 500, anchor = 'start') {
  const label = String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  return `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${label}</text>`;
}

function center(x: number, y: number, value: string | number, color = ink, size = 14, weight = 600) {
  return text(x, y, value, color, size, weight, 'middle');
}

function rect(x: number, y: number, w: number, h: number, fill: string, stroke = 'none', r = 5) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
}

function path(d: string, stroke: string, width = 1.5, dash = '', fill = 'none') {
  return `<path d="${d}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"
    stroke-dasharray="${dash || 'none'}" fill="${fill}"/>`;
}

function dot(x: number, y: number, radius: number, fill: string, stroke = 'none', width = 1.5) {
  return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
}

function repeat(n: number, draw: (i: number) => string) {
  return Array.from({ length: n }, (_, i) => draw(i)).join('');
}

function cell(x: number, y: number, value: number | string, tone = muted, w = 36, h = w) {
  const bg = tone === gold ? warm : tone === teal ? soft : tone === blue ? cool : idle;
  return rect(x - w / 2, y - h / 2, w, h, bg, tone === muted ? rule : tone)
    + center(x, y + 5, value, tone, w > 30 ? 17 : 14, 650);
}

function heading(value: string, aside = '') {
  return text(18, 28, value, ink, 16, 650) + text(302, 28, aside, muted, 13, 500, 'end');
}

// Three linked steps use the same positions and type scale across worked examples.
function steps(description: string, items: [string, string, string][]) {
  return panel(description, 250, path('M32 36V196', rule, 2) + items.map(([label, a, b], i) => {
    const y = 33 + i * 80;
    const color = [blue, gold, teal][i];
    return dot(32, y, 13, paper, color) + center(32, y + 5, i + 1, color)
      + text(58, y + 5, label, color, 16, 650) + text(58, y + 26, a) + text(58, y + 44, b);
  }).join(''));
}

const sortInput = [5, 2, 4, 6, 1, 3];
const scanInput = [3, 1, 4, 1, 5, 9, 2, 6];

function contract() {
  const x = (i: number) => 40 + 48 * i;
  const output = [...sortInput].sort((a, b) => a - b);
  const threads = output.slice().reverse().map(v => {
    const a = x(sortInput.indexOf(v));
    const b = x(output.indexOf(v));
    const d = `M${a} 76 C${a} 128 ${b} 114 ${b} 166`;
    return path(d, paper, 10) + path(d, v === 1 ? gold : v === 3 ? blue : teal, v === 1 ? 5 : 3);
  }).join('');
  return panel('Sorting moves 1 from position five to position one. The six input items become 1, 2, 3, 4, 5, 6.', 250,
    heading('Input', '6 numbers') + threads
    + repeat(6, i => cell(x(i), 57, sortInput[i], sortInput[i] === 1 ? gold : blue, 40)
      + cell(x(i), 185, output[i], i === 0 ? gold : teal, 40))
    + text(18, 232, 'Output', ink, 16, 650) + text(302, 232, 'Smallest to largest', muted, 13, 500, 'end'))
    + steps('The contract requires the same items in order. Insertion sort starts with one item. Each pass inserts the next item and grows the sorted part by one.', [
      ['Set the goal', 'Order the numbers from least', 'to greatest. Keep every item.'],
      ['Apply insertion sort', 'Start with one item. Insert each', 'next item into the sorted part.'],
      ['Why it works', 'Each pass keeps all the items', 'and grows the sorted part by one.']
    ]);
}

function maximum() {
  const best = scanInput.map((_, i) => Math.max(...scanInput.slice(0, i + 1)));
  const x = (i: number) => 38 + 37 * i;
  const y = (v: number) => 205 - 16 * v;
  const raised = (i: number) => i === 0 || best[i] > best[i - 1];
  return panel('The input bars are 3, 1, 4, 1, 5, 9, 2, 6. The line rises to 3, 4, 5 and 9 and never falls.', 266,
    heading('Running maximum')
    + repeat(4, i => path(`M25 ${y(i * 3)}H309`, rule, 1, '3 4') + center(12, y(i * 3) + 4, i * 3, muted, 12))
    + repeat(8, i => rect(x(i) - 10, y(scanInput[i]), 20, 16 * scanInput[i], cool, blue, 3))
    + path(`M${x(0)} ${y(best[0])}` + repeat(7, i => `H${x(i + 1)} V${y(best[i + 1])}`), teal, 3)
    + repeat(8, i => dot(x(i), y(best[i]), raised(i) ? 4.8 : 3, raised(i) ? teal : paper, teal)
      + center(x(i), 223, i + 1, muted, 12)
      + (raised(i) ? center(x(i), y(best[i]) - 10, best[i], teal, 14) : ''))
    + center(12, 223, 'i', muted) + rect(79, 240, 13, 12, cool, blue, 2) + text(99, 251, 'A[i]', blue)
    + path('M169 246h22', teal, 3) + dot(180, 246, 4, teal) + text(199, 251, 'best', teal))
    + panel('Start at 3. Compare seven more items. The successive best values are 3, 3, 4, 4, 5, 9, 9, 9.', 266,
      heading('Seven comparisons')
      + ['i', 'A[i]', 'Action', 'best'].map((label, j) => center([36, 90, 177, 270][j], 54, label, muted, 13)).join('')
      + repeat(8, i => {
        const cy = 74 + 24 * i;
        const color = raised(i) ? teal : muted;
        return (raised(i) ? rect(16, cy - 11, 288, 23, soft) : '')
          + center(36, cy + 5, i + 1, muted) + center(90, cy + 5, scanInput[i])
          + center(177, cy + 5, i === 0 ? 'Start' : raised(i) ? 'Replace' : 'Keep', color, 13)
          + center(270, cy + 5, best[i], color, 15, 700);
      }));
}

function ram() {
  return panel('At i = 3, read 7 from the array, add it to 5 and store 12 as the new total.', 250,
    heading('total = total + A[i]', 'i = 3')
    + [4, 1, 7, 2, 6].map((v, i) => cell(50 + i * 55, 76, v, i === 2 ? gold : muted, 42, 34)
      + center(50 + i * 55, 51, i + 1, muted, 12)).join('')
    + path('M160 94v51m-5 -6 5 6 5 -6', gold, 2)
    + center(58, 135, 'Old total', blue) + center(262, 135, 'New total', teal)
    + cell(58, 176, 5, blue, 52, 44) + center(109, 182, '+', ink, 20)
    + cell(160, 176, 7, gold, 52, 44) + center(211, 182, '=', ink, 20) + cell(262, 176, 12, teal, 52, 44)
    + center(160, 229, 'One update in constant time', teal))
    + steps('With total in a register, the update needs a read, an addition and an assignment. Each takes constant time.', [
      ['Read one word', 'Fetch A[3] directly. Its value is 7,', 'wherever the array starts.'],
      ['Add two words', 'The running total is 5. Adding 7', 'gives 12.'],
      ['Save the result', 'Write 12 back to total for the', 'next iteration.']
    ]);
}

function loopGrid(triangle: boolean) {
  const count = triangle ? 15 : 25;
  const color = triangle ? teal : blue;
  return panel(triangle ? 'Row i has i filled cells. The five rows contain 15 executions.' : 'Each row has five filled cells, giving 25 executions.',
    268, heading(triangle ? 'j runs from 1 to i' : 'j runs from 1 to n', 'n = 5')
    + text(25, 55, 'i', muted, 13) + text(260, 55, 'Runs', muted, 13)
    + repeat(5, i => {
      const cy = 74 + 29 * i;
      const runs = triangle ? i + 1 : 5;
      return center(28, cy + 5, i + 1, muted) + center(275, cy + 5, runs, color)
        + center(88 + i * 35, 55, i + 1, muted, 13)
        + repeat(5, j => rect(74 + j * 35, cy - 11, 28, 22, j < runs ? color : paper, j < runs ? 'none' : rule, 4));
    })
    + path('M17 210H303', rule, 1)
    + center(160, 233, triangle ? '1 + 2 + 3 + 4 + 5 = 15' : '5 × 5 = 25', color, 17)
    + center(160, 254, `${count} executions of the body`, muted, 13));
}

function sumCost() {
  return panel('For five items, initialize once, test six times, add five times and return once. Total 13 units.', 248,
    heading('One unit per execution', 'n = 5')
    + ['Initialize', 'Test loop', 'Add item', 'Return'].map((name, i) => {
      const y = 62 + i * 38;
      const color = [muted, blue, teal, muted][i];
      const count = [1, 6, 5, 1][i];
      return text(18, y + 5, name) + repeat(count, j =>
        rect(112 + j * 25, y - 10, 20, 20, j === 5 ? paper : color, color, 3)
        + (j === 5 ? center(247, y + 5, '×', color, 16) : '')) + center(291, y + 5, count, color, 16);
    }).join('')
    + path('M18 197H302', rule, 1) + center(160, 225, '1 + 6 + 5 + 1 = 13 units', teal, 17))
    + panel('The total line count is 2n plus 3. It grows from 5 to 13 as n goes from 1 to 5.', 248,
      heading('Total cost', 'T(n) = 2n + 3')
      + repeat(5, i => {
        const x = 56 + 55 * i;
        const cost = 2 * (i + 1) + 3;
        return repeat(cost, j => rect(x - 15, 187 - j * 10, 30, 8, j < 2 ? muted : j < 4 + i ? blue : teal, 'none', 1))
          + center(x, 188 - 10 * cost, cost, ink, 15) + center(x, 213, i + 1, muted);
      }) + text(15, 213, 'n', muted)
      + path('M25 198H301', rule) + center(160, 235, 'Two more units per extra item', teal, 14));
}

function prefix() {
  const x = (i: number) => 40 + i * 48;
  const before = [1, 2, 4, 5, 6, 3];
  const after = [1, 2, 3, 4, 5, 6];
  return panel('The sorted prefix is 1, 2, 4, 5, 6. Shift 6, 5 and 4 right and place 3 between 2 and 4.', 250,
    heading('Five in order', 'j = 6')
    + path('M21 43V37H251V43', teal)
    + repeat(6, i => cell(x(i), 66, before[i], i === 5 ? gold : teal, 38)
      + cell(x(i), 187, after[i], i === 2 ? gold : teal, 38))
    + repeat(5, i => {
      const a = x(i);
      const b = x(i < 2 ? i : i + 1);
      const tone = i < 2 ? muted : teal;
      return path(`M${a} 91 C${a} 131 ${b} 117 ${b} 161 m-4 -5 4 5 4 -5`, tone, 2, i < 2 ? '3 4' : '');
    })
    + path('M280 91 C280 137 136 110 136 161', paper, 7)
    + path('M280 91 C280 137 136 110 136 161 m-5 -6 5 6 5 -6', gold, 3)
    + path('M21 213V219H299V213', teal) + center(160, 239, 'Six in order', teal))
    + steps('Hold 3 outside the array. Shift the three larger values, stop at 2, and put 3 into the gap at index 3.', [
      ['Save the key', 'Hold 3 aside. Its old position', 'is free for the next move.'],
      ['Shift from right to left', 'Move 6, then 5, then 4 one slot', 'to the right. Stop at 2.'],
      ['Fill the gap', 'Put 3 after 2. All six numbers', 'are now in order.']
    ]);
}

function passes() {
  const trace = insertionTrace(sortInput);
  const frames = trace.steps.filter(step => step.operation === 'start' || step.operation === 'place');
  const shifts = frames.map((step, i) => step.costs.shifts - (frames[i - 1]?.costs.shifts ?? 0));
  return panel('Start at 5, 2, 4, 6, 1, 3. Insert the keys 2, 4, 6, 1 and 3. The underlined sorted part grows by one each pass.', 286,
    heading('After each insertion')
    + frames.map((step, i) => {
      const y = 57 + 40 * i;
      return text(14, y + 5, i ? `j = ${i + 1}` : 'Start', muted, 13)
        + step.array.map((item, j) => cell(77 + 42 * j, y, item.value,
          j + 1 === step.insertedAt ? gold : j <= i ? teal : muted, 34, 28)).join('')
        + path(`M61 ${y + 18}h${32 + 42 * i}`, teal, 2.5);
    }).join(''))
    + panel('Shifts per insertion are 1, 1, 0, 4 and 3. These nine shifts remove all nine inversions.', 286,
      heading('Right shifts', `${trace.inversions} total`)
      + text(20, 61, 'Key', muted) + text(95, 61, 'One square per shift', muted)
      + frames.slice(1).map((step, i) => {
        const y = 97 + i * 40;
        return cell(34, y, step.key!.value, gold, 30, 28)
          + repeat(4, j => rect(95 + j * 38, y - 11, 30, 22, j < shifts[i + 1] ? teal : idle, rule, 3))
          + center(281, y + 5, shifts[i + 1], ink, 16);
      }).join(''));
}

function invariant() {
  const starts = [2, 6, 9];
  return panel('Before i equals 2, 6 and 9 the prefix has length 1, 5 and 8. Its maximum is 3, 5 and 9 respectively.', 250,
    starts.map((i, k) => {
      const n = i - 1;
      const best = Math.max(...scanInput.slice(0, n));
      const y = 29 + k * 80;
      return text(18, y, i === 9 ? 'After the last item' : `Before i = ${i}`, ink, 14, 600)
        + text(302, y, `best = ${best}`, gold, 14, 600, 'end')
        + repeat(8, j => cell(34 + 36 * j, y + 26, scanInput[j],
          j >= n ? muted : scanInput[j] === best ? gold : teal, 29))
        + path(`M20 ${y + 46}h${n * 36 - 8}`, teal, 2.5);
    }).join(''))
    + steps('Initialize with one item. Comparing each new value with the old maximum preserves the claim. At the end it covers the whole array.', [
      ['Initialization', 'One item is its own maximum.', 'Start with best = 3.'],
      ['Maintenance', 'Keep the larger of best and A[i].', 'Here 9 replaces 5.'],
      ['Termination', 'The loop stops at i = n + 1. The', 'prefix now covers every item.']
    ]);
}

// Both growth charts use the same order and colors.
const names = ['1', 'log₂ n', 'n', 'n log₂ n', 'n²', '2ⁿ', 'n!'];
const colors = [muted, teal, teal, blue, blue, gold, coral];

function growth() {
  const values = (n: number) => [1, Math.log2(n), n, n * Math.log2(n), n ** 2, 2 ** n,
    Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b)];
  const a = values(8), b = values(16);
  return panel('From 8 to 16, log base 2 rises from 3 to 4, n squared from 64 to 256, and 2 to the n from 256 to 65,536.', 286,
    heading('Function values')
    + text(18, 56, 'Function', muted, 13) + text(156, 56, 'n = 8', muted, 13, 500, 'end')
    + text(302, 56, 'n = 16', muted, 13, 500, 'end')
    + names.map((name, i) => {
      const y = 83 + i * 31;
      return path(`M18 ${y - 19}H302`, rule, 1)
        + text(18, y, name, colors[i], 15, 650) + text(156, y, a[i].toLocaleString('en-US'), ink, 14, 500, 'end')
        + text(302, y, b[i].toLocaleString('en-US'), ink, 14, 500, 'end');
    }).join(''))
    + panel('Doubling n multiplies linear work by 2, quadratic work by 4, and exponential work by 256 at n equal to 8.', 286,
      heading('Growth factor', '8 → 16')
      + text(18, 55, 'One full block is the value at n = 8.', muted, 13)
      + repeat(5, i => {
        const y = 78 + i * 31;
        const ratio = b[i] / a[i];
        return text(18, y + 5, names[i], colors[i], 14, 600)
          + repeat(Math.ceil(ratio), j => rect(90 + j * 36, y - 9, 33 * Math.min(ratio - j, 1), 18, colors[i], 'none', 3))
          + text(302, y + 5, `${['1', '1⅓', '2', '2⅔', '4'][i]}×`, colors[i], 15, 650, 'end');
      }) + path('M18 219H302', rule, 1)
      + text(18, 241, '2ⁿ needs 256 blocks.', gold, 14, 650)
      + text(18, 265, 'n! needs over 518 million.', coral, 14, 650));
}

function sets() {
  // The lens is bounded by the same two radius-90 arcs as the circles.
  const half = Math.sqrt(90 ** 2 - 52 ** 2);
  return panel('With g equal to n, log n is in O only, 3n + 2 is in both O and Omega, and n squared is in Omega only.', 250,
    heading('Two sets, one overlap')
    + dot(108, 139, 90, cool, blue) + dot(212, 139, 90, warm, gold)
    + path(`M160 ${139 - half}a90 90 0 0 1 0 ${2 * half}a90 90 0 0 1 0 ${-2 * half}Z`, teal, 1.5, '', soft)
    + center(74, 128, 'O(n)', blue, 18) + center(74, 155, 'log₂ n', blue)
    + center(160, 128, 'Θ(n)', teal, 18) + center(160, 155, '3n + 2', teal)
    + center(246, 128, 'Ω(n)', gold, 18) + center(246, 155, 'n²', gold, 16))
    + steps('O gives an eventual upper bound. Omega gives an eventual lower bound. Theta requires both bounds.', [
      ['Upper bound  O(n)', 'Eventually f(n) ≤ Cn for some', 'positive constant C.'],
      ['Lower bound  Ω(n)', 'Eventually f(n) ≥ cn for some', 'positive constant c.'],
      ['Both bounds  Θ(n)', 'For n ≥ 1, the example satisfies', '3n ≤ 3n + 2 ≤ 5n.']
    ]);
}

function sandwich() {
  const x = (n: number) => 46 + 24 * n;
  const y = (v: number) => 210 - v * 0.196;
  const lower = (n: number) => 3 * n * n;
  const upper = (n: number) => 8 * n * n;
  const f = (n: number) => lower(n) + 5 * n + 100;
  const line = (fn: (n: number) => number, start = 0, end = 10) =>
    repeat(51, j => {
      const n = start + (end - start) * j / 50;
      return `${j ? 'L' : 'M'}${x(n)} ${y(fn(n))}`;
    });
  return panel('Plot from n equal to 0 through 10. The curve f meets 8n squared at 5 and lies between 3n squared and 8n squared thereafter.', 250,
    text(18, 26, 'f(n)', gold, 15, 650) + text(61, 26, '= 3n² + 5n + 100', ink, 15, 600)
    + path(line(upper, 5) + line(lower, 10, 5).replace('M', 'L') + 'Z', 'none', 0, '', soft)
    + repeat(5, i => path(`M46 ${y(i * 200)}H286`, rule, 1, '3 4')
      + text(37, y(i * 200) + 4, i * 200, muted, 12, 500, 'end'))
    + path('M46 46V210H291', muted, 1)
    + path(`M166 50V210`, teal, 1.5, '4 4')
    + path(line(lower), blue, 2) + path(line(upper), blue, 2) + path(line(f), gold, 3)
    + dot(x(5), y(f(5)), 4.5, gold, paper)
    + center(166, 230, 'n₀ = 5', teal) + center(286, 230, 10, muted, 13) + text(302, 230, 'n', muted)
    + center(268, 50, '8n²', blue) + center(282, 172, '3n²', blue) + center(294, 117, 'f', gold, 16))
    + steps('At n equal to 5 the upper bound equals 200. For n at least 5, 5n is at most n squared and 100 is at most 4n squared.', [
      ['Lower bound', 'Both extra terms are positive,', 'so f(n) ≥ 3n² for n ≥ 1.'],
      ['Upper bound from n = 5', 'Then 5n ≤ n² and 100 ≤ 4n².', 'Adding gives f(n) ≤ 8n².'],
      ['Tight bound', 'For every n ≥ 5,', '3n² ≤ f(n) ≤ 8n².']
    ]);
}

function cases() {
  return panel('The target 7 appears once in each row. Reading left to right costs one through five comparisons as the target moves right.', 250,
    heading('Search for 7', 'Comparisons')
    + repeat(5, i => {
      const row = [2, 4, 6, 8];
      row.splice(i, 0, 7);
      const y = 55 + i * 36;
      return row.map((v, j) => cell(35 + j * 41, y, v, j === i ? gold : j < i ? blue : muted, 32, 27)).join('')
        + path(`M19 ${y + 16}h${32 + 41 * i}`, blue, 2)
        + center(268, y + 5, i + 1, i === 0 ? teal : i === 4 ? gold : ink, 16);
    }) + center(160, 235, 'Stop at the first match.', muted))
    + steps('A successful search takes one comparison at best, five at worst and three on average if all five positions are equally likely.', [
      ['Best case', 'The target is first. One check', 'is enough for any list size.'],
      ['Worst case', 'The target is last. All five', 'positions must be checked.'],
      ['Uniform average', 'Each position has probability ⅕.', '(1 + 2 + 3 + 4 + 5) / 5 = 3.']
    ]);
}

function sweep() {
  // The axes use the same scale so the drawn distance and window are faithful.
  const scale = 26;
  const x = (n: number) => 28 + n * scale;
  const y = (n: number) => 216 - n * scale;
  const delta = Math.sqrt(10);
  return panel('At p = (8, 3) the old best distance is the square root of 10. Only q = (7, 2) is in the window. Their distance is the square root of 2.', 250,
    heading('Sweep from left to right')
    + rect(x(8 - delta), y(3 + delta), delta * scale, 2 * delta * scale, soft, teal, 0)
    + repeat(10, i => repeat(7, j => dot(x(i), y(j), 1.15, muted)))
    + path('M28 42V216H298', muted, 1)
    + repeat(5, i => center(x(i * 2), 236, i * 2, muted, 12))
    + repeat(3, i => center(15, y(i * 2 + 2) + 4, i * 2 + 2, muted, 12))
    + text(11, 45, 'y', muted) + text(300, 235, 'x', muted)
    + path(`M${x(8)} 40V224`, gold, 2.5) + path('M241 43H292m-6 -5 6 5 -6 5', gold, 2)
    + path(`M${x(8 - delta)} 65H${x(8)}`, teal, 1.5)
    + center(x(8 - delta / 2), 81, 'δ', teal, 16)
    + [[1, 5], [2, 1], [4, 4]].map(([a, b]) => path(`M${x(a) - 4} ${y(b) - 4}l8 8m-8 0 8 -8`, muted, 2.5)).join('')
    + path('M210 164L236 138', gold, 3) + dot(210, 164, 5.5, teal, paper)
    + dot(236, 138, 6, gold, paper) + dot(x(9), y(6), 5, paper, blue, 2)
    + text(245, 134, 'p', gold, 16, 650) + text(191, 176, 'q', teal, 16, 650)
    + text(53, 130, 'Too far left', muted, 13))
    + steps('Discard points with x less than 4.84. Compare only the point at (7, 2). The distance falls from about 3.16 to 1.41.', [
      ['Arrive at p = (8, 3)', 'The old best is δ = √10 ≈ 3.16.', 'Drop points with x below 8 − δ.'],
      ['Check the y range', 'Only q = (7, 2) remains within', 'the window. Its y gap is 1.'],
      ['Update the distance', 'Both coordinate gaps are 1.', 'The new δ is √(1² + 1²) = √2.']
    ]);
}

function packing() {
  return panel('Divide the search window into two columns and three rows. Each numbered cell holds at most one earlier point. Point p lies at the middle of the right edge.', 268,
    heading('Six cells around p')
    + repeat(6, i => {
      const x = 106 + (i % 2) * 48, y = 48 + Math.floor(i / 2) * 64;
      return rect(x, y, 48, 64, i === 1 ? warm : soft, i === 1 ? gold : teal, 0)
        + center(x + 24, y + 5 + 32, i + 1, i === 1 ? gold : teal, 16);
    })
    + path('M96 48h-6v192h6 M106 244v3h96v-3', muted, 1.3)
    + text(62, 149, '2δ', muted) + center(154, 264, 'δ', muted)
    + path('M202 40V244', gold, 2, '4 4')
    + dot(202, 144, 5.5, gold, paper) + text(215, 149, 'p', gold, 17)
    + path('M203 80H224', gold, 1.5) + text(229, 85, 'Cell 2', gold, 13))
    + panel('One cell is δ over 2 wide and 2δ over 3 tall. Its diagonal is 5δ over 6, strictly less than δ. At most six earlier points can be candidates.', 268,
      heading('Inside one cell')
      + rect(110, 50, 90, 120, warm, gold, 0)
      + path('M110 50L200 170', gold, 2.5) + path('M110 158h12v12', gold, 1.2)
      + dot(110, 50, 4, gold) + dot(200, 170, 4, gold)
      + center(155, 190, 'δ / 2', muted)
      + text(54, 114, '2δ / 3', muted)
      + path('M156 110H214', gold, 1.5, '3 3') + text(222, 115, '5δ / 6', gold, 15, 650)
      + center(160, 221, '√((δ/2)² + (2δ/3)²) = 5δ/6', ink, 15)
      + center(160, 248, '5δ/6 < δ', teal, 18));
}

function review() {
  const games = [
    ['Match the growth rate', 'Compare dominant terms.'],
    ['Count inversions', 'Find the out-of-order pairs.'],
    ['Repair a proof', 'Find the missing argument.']
  ];
  const icons = [
    path('M22 84h36M23 84V52', muted, 1) + path('M24 81Q49 80 55 51', teal, 2.5) + path('M24 80L55 64', blue, 2),
    path('M24 153q14 -32 28 0', gold, 2) + center(24, 164, 5, gold, 16) + center(52, 164, 2, gold, 16),
    dot(36, 216, 13, soft, teal) + path('M45 226l11 11M29 216l5 5 9 -10', teal, 2.5)
  ];
  return panel('Practice matching complexity, counting inversions and finding proof errors.', 266,
    heading('Three games') + games.map(([name, hint], i) => {
      const y = 65 + i * 74;
      return icons[i] + text(74, y, name, ink, 15, 650) + text(74, y + 21, hint, muted, 13)
        + (i < 2 ? path(`M19 ${y + 40}H301`, rule, 1) : '');
    }).join(''))
    + panel('The lesson includes six easy, six medium and five hard exercises, followed by 13 knowledge-check questions.', 266,
      heading('17 exercises')
      + ['Easy', 'Medium', 'Hard'].map((label, i) => {
        const y = 61 + i * 42;
        const count = i === 2 ? 5 : 6;
        return text(18, y + 5, label) + repeat(count, j => dot(108 + 27 * j, y, 8, [teal, blue, gold][i]))
          + center(288, y + 5, count);
      }).join('')
      + path('M18 175H302', rule, 1) + text(18, 204, '13 knowledge checks', ink, 16, 650)
      + repeat(13, i => rect(19 + i * 22, 222, 16, 19, soft, teal, 3)));
}

function conceptMap() {
  const branches = [
    [
      ['1', 'Contract', 'Keep all items in sorted order.'],
      ['3', 'Insertion sort', 'Insert one key per pass.'],
      ['4', 'Invariant', 'The prefix stays sorted.']
    ],
    [
      ['2', 'RAM model', 'Count comparisons and shifts.'],
      ['6', 'Input cases', 'Reverse order forces every shift.'],
      ['5', 'Growth', 'The worst case takes Θ(n²) time.']
    ]
  ];
  return branches.map((nodes, i) => {
    const tone = i === 0 ? teal : blue;
    const desc = i === 0 ? 'Lessons 1, 3 and 4 connect the sorting contract to the prefix proof. Lesson 7 asks which points a sweep can discard.'
      : 'Lessons 2, 6 and 5 connect operation counts and input cases to worst-case growth. Apply them to plane sweep for Θ(n log n) time.';
    return panel(desc, 286, heading(i ? 'How much work?' : 'Why is it correct?')
      + path('M33 59V238', tone, 1.5, '3 4')
      + nodes.map(([lesson, title, note], k) => {
        const y = 59 + 56 * k;
        return dot(33, y, 14, paper, tone) + center(33, y + 4, `L${lesson}`, tone, 12)
          + text(60, y + 2, title, tone, 15, 650) + text(60, y + 21, note, ink, 13);
      }).join('')
      + rect(12, 216, 296, 58, i ? cool : soft)
      + text(23, 238, 'L7   Apply it to plane sweep', tone, 14, 650)
        + text(23, 259, i ? 'Sort and sweep in Θ(n log n) time.' : 'Discard points too far to improve δ.', ink, 13));
  }).join('');
}

function ladder() {
  const estimates = ['1', '≈ 10', '1,000', '≈ 9,966', '1,000,000', '≈ 1.07 × 10³⁰¹', '≈ 4.02 × 10²⁵⁶⁷'];
  return panel('Slowest to fastest growth: constant, logarithmic, linear, linearithmic, quadratic, exponential, factorial.', 288,
    heading('Slowest to fastest', 'n = 1,000')
    + path('M28 54V267m-5 -6 5 6 5 -6', muted, 1.5)
    + names.map((name, i) => {
      const y = 59 + i * 34;
      return dot(28, y - 5, 5, colors[i], paper) + text(47, y, name, colors[i], 15, 650)
        + text(302, y, estimates[i], ink, 15, 550, 'end');
    }).join(''))
    + panel('The first five functions take 1, 1, 4, 4 and 7 digits when the integer part is written out. Two to the thousand has 302 digits. One thousand factorial has 2,568.', 288,
      heading('How many digits?')
      + text(18, 52, 'Count the digits before the decimal.', muted, 13)
      + ['n²', '2ⁿ', 'n!'].map((name, i) => {
        const digits = [7, 302, 2568][i];
        const y = 81 + i * 67;
        return text(18, y, name, colors[4 + i], 16, 650)
          + text(302, y, `${digits.toLocaleString('en-US')} digits`, ink, 14, 600, 'end')
          + rect(18, y + 10, 284, 15, idle, rule, 1)
          + rect(18, y + 10, 284 * digits / 2568, 15, colors[4 + i], 'none', 0);
      }).join('')
      + center(160, 271, 'Longer bars mean more digits.', muted, 13));
}

export const diagrams = {
  contract: contract(),
  maximum: maximum(),
  ram: ram(),
  nestedLoops: loopGrid(true) + loopGrid(false),
  sumCost: sumCost(),
  prefix: prefix(),
  passes: passes(),
  invariant: invariant(),
  growth: growth(),
  sets: sets(),
  sandwich: sandwich(),
  cases: cases(),
  sweep: sweep(),
  packing: packing(),
  review: review(),
  map: conceptMap(),
  ladder: ladder()
};
