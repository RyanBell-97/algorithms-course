export interface SortItem { readonly value: number; readonly id: number; }
export interface SortCosts { readonly comparisons: number; readonly shifts: number; readonly writes: number; }
export type SortOperation = 'start' | 'outer' | 'lift' | 'set-i' | 'test' | 'test-result' | 'shift' | 'decrement' | 'place' | 'done';
export interface SortStep {
  readonly index: number;
  readonly operation: SortOperation;
  /** Rendered row: 0 = header, 3 = comment; executable rows keep the existing lab labels. */
  readonly line: number;
  readonly array: readonly SortItem[];
  readonly j: number | null;
  readonly i: number | null;
  readonly key: SortItem | null;
  readonly gap: number | null;
  readonly costs: SortCosts;
  readonly explanation: string;
  readonly inBounds?: boolean;
  readonly greater?: boolean;
  readonly insertedAt?: number;
}
export interface SortTrace {
  readonly input: readonly number[];
  readonly inversions: number;
  readonly steps: readonly SortStep[];
}

export const SORT_CODE = Object.freeze([
  'INSERTION-SORT(A)', 'for j = 2 to A.length', '    key = A[j]',
  '    // insert A[j] into the sorted A[1..j-1]', '    i = j - 1',
  '    while i > 0 and A[i] > key', '        A[i + 1] = A[i]',
  '        i = i - 1', '    A[i + 1] = key'
]);
export const SORT_LINES: Readonly<Record<SortOperation, number>> = Object.freeze({
  start: 0, outer: 1, lift: 2, 'set-i': 4, test: 5, 'test-result': 5,
  shift: 6, decrement: 7, place: 8, done: 1
});
export const SORT_PRESETS = [
  { id: 'sorted', label: 'Sorted', values: [1, 2, 3, 4, 5, 6, 7] },
  { id: 'reverse', label: 'Reverse', values: [7, 6, 5, 4, 3, 2, 1] },
  { id: 'random', label: 'Random', values: [5, 2, 4, 6, 1, 3] },
  { id: 'nearly', label: 'Nearly sorted', values: [1, 2, 4, 3, 5, 7, 6] },
  { id: 'dups', label: 'Duplicates', values: [4, 2, 4, 2, 3, 4, 1] }
] as const;

export function inversionCount(values: readonly number[]): number {
  let count = 0;
  for (let i = 0; i < values.length; i++) {
    for (let j = i + 1; j < values.length; j++) if (values[i] > values[j]) count++;
  }
  return count;
}

/** All exposed indices are one-based. Raw storage at gap is excluded from logical items. */
export function insertionTrace(values: readonly number[]): SortTrace {
  if (!Array.isArray(values) || Array.from(values).some(value => typeof value !== 'number' || !Number.isFinite(value))) {
    throw new TypeError('Trace input must be an array of finite numbers.');
  }
  const array = values.map((value, index) => Object.freeze({ value, id: index + 1 }));
  const steps: SortStep[] = [];
  let j: number | null = null, i: number | null = null, key: SortItem | null = null, gap: number | null = null;
  const costs = { comparisons: 0, shifts: 0, writes: 0 };
  function emit(operation: SortOperation, explanation: string, extra: Partial<Pick<SortStep, 'inBounds' | 'greater' | 'insertedAt'>> = {}): void {
    steps.push(Object.freeze({
      index: steps.length, operation, line: SORT_LINES[operation], array: Object.freeze([...array]),
      j, i, key, gap, costs: Object.freeze({ ...costs }), explanation, ...extra
    }));
  }
  emit('start', 'Start. A[1] alone is a sorted prefix if the array is nonempty. All positions and variables use one-based indexing.');
  for (j = 2; j <= array.length; j++) {
    i = null; key = null; gap = null;
    emit('outer', `Pass j = ${j}: A[1..${j - 1}] is a sorted permutation of the original first ${j - 1} items. Next, insert A[${j}].`);
    key = array[j - 1]; gap = j;
    emit('lift', `Save ${key.value} (#${key.id}) outside the array. Position ${gap} is now a logical gap; its raw stored value is ignored.`);
    i = j - 1;
    emit('set-i', `i = j − 1 = ${i}. The scan starts at the right end of the sorted prefix.`);
    while (true) {
      emit('test', i > 0
        ? `The bound i > 0 holds. Next evaluate A[${i}] > key; no element comparison has been counted yet.`
        : 'i = 0: the bound fails. Short-circuit evaluation never reads A[0] and adds no element comparison.');
      const inBounds = i > 0;
      const greater = inBounds && array[i - 1].value > key.value;
      if (inBounds) costs.comparisons++;
      emit('test-result', inBounds
        ? `${array[i - 1].value} > ${key.value} is ${greater ? 'true: shift this larger item.' : 'false: stop shifting. Equal values stay before the saved key.'}`
        : 'The while-condition is false at the left boundary. Insert at position 1.', { inBounds, greater });
      if (!greater) break;
      array[i] = array[i - 1]; gap = i;
      costs.shifts++; costs.writes++;
      emit('shift', `Copy A[${i}] into A[${i + 1}]. The gap moves to ${gap}. Raw storage has a duplicate; the logical items plus the saved key are preserved.`);
      i--;
      emit('decrement', `Decrease i to ${i}. The logical gap is at i + 1 = ${gap}.`);
    }
    array[i] = key; gap = null; costs.writes++;
    emit('place', `Place ${key.value} (#${key.id}) at A[${i + 1}]. A[1..${j}] is now sorted and contains the original first ${j} items.`, { insertedAt: i + 1 });
  }
  j = array.length + 1; i = null; key = null; gap = null;
  emit('done', array.length < 2 ? 'No passes are needed: an empty or one-item array is already sorted.'
    : `The outer loop exits with j = n + 1 = ${j}. The entire array is sorted, with every original identity preserved.`);
  return Object.freeze({ input: Object.freeze([...values]), inversions: inversionCount(values), steps: Object.freeze(steps) });
}

export function parseSortInput(text: string): number[] {
  // Whitespace separates numbers; a comma must have a nonempty group on both sides.
  // Unlike /[\s,]+/, this does not hide missing items in "1,,2" or a trailing comma.
  const groups = text.trim().split(',');
  if (groups.some(group => !group.trim())) throw new Error('Enter 1–9 numbers. A comma must have a number on both sides.');
  const tokens = groups.flatMap(group => group.trim().split(/\s+/));
  if (tokens.length > 9) throw new Error('Use at most 9 numbers; the input has not been truncated.');
  return tokens.map((token, index) => {
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(token)) {
      throw new Error(`Item ${index + 1} is invalid. Use finite numbers separated by spaces or commas.`);
    }
    const value = Number(token);
    if (!Number.isFinite(value) || Math.abs(value) > 999) throw new Error(`Item ${index + 1} must be finite and between −999 and 999.`);
    return value;
  });
}
