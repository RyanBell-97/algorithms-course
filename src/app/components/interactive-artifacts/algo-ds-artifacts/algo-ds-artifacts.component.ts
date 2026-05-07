import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// ── Classifier (L1) ─────────────────────────────────────────────────────────

interface ClassItem {
  text: string;
  isAlgo: boolean;
  reason: string;
  tests?: string[];
  fix?: string;
}

// ── RAM counter (L2) ────────────────────────────────────────────────────────

interface RamLine { code: string; cost: string; times: string; ops: number; }

// ── Insertion sort (L3) ─────────────────────────────────────────────────────

interface SortState {
  arr: number[];
  outerI: number;
  innerJ: number;
  key: number;
  phase: 'pick' | 'shift' | 'place' | 'done';
  comparisons: number;
  shifts: number;
  snapshots: number[][];
}

// ── Growth rate (L5) ─────────────────────────────────────────────────────────

type GrowthFn = 'n' | 'n log n' | 'n²' | 'n³' | '2ⁿ';

// ── Case analysis (L6) ───────────────────────────────────────────────────────

type Algorithm = 'linear-search' | 'insertion-sort';
type InputPattern = 'first' | 'last' | 'absent' | 'sorted' | 'reverse';

// ── Sweep line (L7) ──────────────────────────────────────────────────────────

interface SweepPoint { x: number; y: number; id: number; }

// ── Unit 1 review artifacts (L8) ─────────────────────────────────────────────

interface CmAlgo { id: string; label: string; sub: string; correct: string; }
interface PefScenario {
  algo: string;
  invariant: string;
  steps: { id: 'init' | 'maint' | 'term'; label: string; text: string }[];
  errorStep: 'init' | 'maint' | 'term' | 'invariant';
  errorExplain: string;
  invariantNote?: string;
}

@Component({
  selector: 'app-algo-ds-artifacts',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './algo-ds-artifacts.component.html',
  styleUrls: ['./algo-ds-artifacts.component.scss']
})
export class AlgoDsArtifactsComponent implements OnChanges {
  @Input() artifact = '';

  // ── L1: Algorithm Classifier ───────────────────────────────────────────────
  readonly classItems: ClassItem[] = [
    {
      text: 'Try numbers until one looks good.',
      isAlgo: false,
      reason: 'This is not an algorithm yet: "looks good" is subjective and there is no guaranteed stopping rule.',
      tests: ['definiteness fails', 'termination not guaranteed'],
      fix: 'Repair: define a precise predicate, then try candidates in a fixed order until the predicate is true or a finite bound is reached.'
    },
    {
      text: 'Scan A[1..n], keep track of the largest element seen so far, return it.',
      isAlgo: true,
      reason: 'This is an algorithm: the input and output are clear, the loop has exactly n positions to inspect, and each step is executable.',
      tests: ['clear input/output', 'finite loop', 'effective steps']
    },
    {
      text: 'Use the fastest sorting method.',
      isAlgo: false,
      reason: 'This is a goal, not a method. It does not say which comparisons, moves, or subroutine calls to perform.',
      tests: ['missing concrete steps', 'effectiveness fails'],
      fix: 'Repair: name a concrete algorithm such as MERGE-SORT(A) and specify its recursive split, merge, and base case.'
    },
    {
      text: 'For i = 1 to n: sum = sum + A[i]. Return sum.',
      isAlgo: true,
      reason: 'This is an algorithm once the input array and initial value sum = 0 are specified. The loop is finite and unambiguous.',
      tests: ['finite loop', 'definite update', 'clear output']
    },
    {
      text: 'Repeat until the array looks sorted.',
      isAlgo: false,
      reason: 'The phrase "looks sorted" is subjective. A computer needs a precise test such as A[i] <= A[i+1] for every adjacent pair.',
      tests: ['definiteness fails', 'ambiguous condition'],
      fix: 'Repair: repeat a specified operation, then stop only when every adjacent pair satisfies A[i] <= A[i+1].'
    },
    {
      text: 'Find the median of array A in O(n) time.',
      isAlgo: false,
      reason: 'This is a problem specification plus a desired bound. It says what to achieve, not how to achieve it.',
      tests: ['problem statement only', 'missing procedure'],
      fix: 'Repair: give a concrete selection algorithm, for example SELECT(A, k) with pivoting and recursive subproblems.'
    },
    {
      text: 'If n = 0 return 1; otherwise return n * FACTORIAL(n - 1).',
      isAlgo: true,
      reason: 'For nonnegative integer n this is a finite recursive algorithm because each recursive call decreases n and eventually reaches 0.',
      tests: ['base case', 'decreasing progress measure', 'clear output']
    },
    {
      text: 'Keep improving the answer until it is perfect.',
      isAlgo: false,
      reason: '"Perfect" is undefined, and there is no finite progress measure that forces the process to stop.',
      tests: ['ambiguous goal', 'termination not guaranteed'],
      fix: 'Repair: define an objective function and a maximum number of improvement steps, or prove that each step reaches a finite stopping condition.'
    },
  ];
  classAnswers: Record<number, boolean | null> = {};

  readonly classCriteria = [
    'finite',
    'unambiguous',
    'effective steps',
    'clear input/output'
  ];

  get classAnsweredCount(): number {
    return this.classItems.filter((_, i) => this.classAnswers[i] !== undefined && this.classAnswers[i] !== null).length;
  }

  get classCorrectCount(): number {
    return this.classItems.filter((item, i) => this.classAnswers[i] === item.isAlgo).length;
  }

  get classComplete(): boolean {
    return this.classAnsweredCount === this.classItems.length;
  }

  classPick(index: number, answer: boolean): void {
    this.classAnswers[index] = answer;
  }

  classReset(): void {
    this.classAnswers = {};
  }

  classAnswerLabel(item: ClassItem): string {
    return item.isAlgo ? 'Algorithm' : 'Not an algorithm';
  }

  classTests(item: ClassItem): string[] {
    return item.tests ?? [];
  }

  classFix(item: ClassItem): string | null {
    return item.fix ?? null;
  }

  // ── L2: RAM Cost Counter ───────────────────────────────────────────────────
  readonly ramArray = [3, 1, 4, 1, 5];
  readonly ramLines: RamLine[] = [
    { code: 'total ← 0',         cost: 'c₁', times: '1',   ops: 1 },
    { code: 'for i ← 1 to n',    cost: 'c₂', times: 'n+1', ops: 0 },
    { code: '  total ← total + A[i]', cost: 'c₃', times: 'n',   ops: 0 },
    { code: 'return total',       cost: 'c₄', times: '1',   ops: 1 },
  ];
  ramStep = 0;
  ramI = 0;
  ramTotal = 0;
  ramOps = 0;

  get ramCurrentLine(): number {
    if (this.ramStep === 0) return 0;
    if (this.ramStep === 1) return 1;
    const n = this.ramArray.length;
    const loopSteps = n * 2; // each iteration: loop check + body
    const inner = this.ramStep - 2;
    if (inner < loopSteps) return inner % 2 === 0 ? 1 : 2;
    return 3;
  }

  get ramDone(): boolean { return this.ramStep > 1 + this.ramArray.length * 2; }

  get ramTFormula(): string {
    const n = this.ramArray.length;
    return `T(${n}) = c₁ + c₂·(n+1) + c₃·n + c₄  =  Θ(n)`;
  }

  ramStepFwd(): void {
    if (this.ramDone) return;
    this.ramStep++;
    const n = this.ramArray.length;
    if (this.ramStep === 1) { this.ramTotal = 0; this.ramOps++; return; }
    const inner = this.ramStep - 2;
    if (inner >= 0 && inner < n * 2) {
      if (inner % 2 === 0) { this.ramOps++; } // loop test
      else { this.ramI = Math.floor(inner / 2); this.ramTotal += this.ramArray[this.ramI]; this.ramOps += 2; }
    } else if (inner === n * 2) { this.ramOps++; } // return
  }

  ramReset(): void { this.ramStep = 0; this.ramI = 0; this.ramTotal = 0; this.ramOps = 0; }

  ramRun(): void { while (!this.ramDone) this.ramStepFwd(); }

  // ── L3: Insertion Sort ─────────────────────────────────────────────────────
  sortInput = '5 2 4 6 1 3';
  sortState: SortState | null = null;

  get sortRunning(): boolean { return this.sortState !== null && this.sortState.phase !== 'done'; }

  sortInit(): void {
    const nums = this.sortInput.split(/\s+/).map(Number).filter(n => !isNaN(n)).slice(0, 8);
    if (nums.length < 2) return;
    this.sortState = { arr: [...nums], outerI: 1, innerJ: 1, key: nums[1], phase: 'pick', comparisons: 0, shifts: 0, snapshots: [] };
  }

  sortStep(): void {
    const s = this.sortState;
    if (!s || s.phase === 'done') return;
    const arr = s.arr;

    if (s.phase === 'pick') {
      s.key = arr[s.outerI];
      s.innerJ = s.outerI - 1;
      s.phase = 'shift';
      return;
    }
    if (s.phase === 'shift') {
      if (s.innerJ >= 0 && arr[s.innerJ] > s.key) {
        s.comparisons++;
        s.shifts++;
        arr[s.innerJ + 1] = arr[s.innerJ];
        s.innerJ--;
      } else {
        if (s.innerJ >= 0) s.comparisons++;
        s.phase = 'place';
      }
      return;
    }
    if (s.phase === 'place') {
      arr[s.innerJ + 1] = s.key;
      s.snapshots.push([...arr]);
      s.outerI++;
      if (s.outerI >= arr.length) { s.phase = 'done'; } else { s.phase = 'pick'; }
    }
  }

  sortRun(): void { if (!this.sortState) this.sortInit(); while (this.sortRunning) this.sortStep(); }

  sortReset(): void { this.sortState = null; this.sortInput = '5 2 4 6 1 3'; }

  sortCellClass(s: SortState, idx: number): string {
    if (s.phase === 'done' || idx < s.outerI) return 'sorted';
    if (idx === s.outerI && s.phase === 'pick') return 'key';
    if (idx === s.innerJ + 1 && s.phase === 'shift') return 'key';
    if (idx === s.innerJ && s.phase === 'shift') return 'compare';
    return '';
  }

  // ── L4: Loop Invariant Builder ─────────────────────────────────────────────
  liAlgo: 'linear' | 'maximum' = 'linear';
  liPhaseSelected: Record<string, string> = {};

  readonly liPhases = ['Initialization', 'Maintenance', 'Termination'];

  readonly liOptions: Record<string, { linear: string[]; maximum: string[] }> = {
    Initialization: {
      linear: [
        'Before the first iteration, no element has been examined, so it is trivially true that v has not been found in A[1..0].',
        'At start, the loop sets i = 1 which is an error.',
        'The array is already sorted before the loop begins.'
      ],
      maximum: [
        'Before the first iteration, best = A[1], which is the maximum of A[1..1].',
        'best starts at 0, which may be wrong for negative arrays.',
        'The invariant holds because we sort first.'
      ]
    },
    Maintenance: {
      linear: [
        'If A[j] = v at some j < i, we would have returned already. Otherwise we proceed, maintaining the property that v has not been found in A[1..i-1].',
        'We swap elements each step, maintaining sortedness.',
        'The loop guard is unrelated to correctness.'
      ],
      maximum: [
        'If A[i] > best we update best, so best stays the maximum of A[1..i]. Otherwise best was already that maximum.',
        'We increment i whether or not A[i] > best, which could skip elements.',
        'Maintenance holds because the array is random.'
      ]
    },
    Termination: {
      linear: [
        'When i = n + 1 the loop ends; since v was not found in A[1..n], we correctly return NOT FOUND.',
        'Termination is guaranteed because n is finite.',
        'We always terminate after exactly n² steps.'
      ],
      maximum: [
        'When i = n + 1 the invariant gives best = maximum of A[1..n], which is the required output.',
        'The loop runs at most n times so it terminates.',
        'Termination holds because A is sorted.'
      ]
    }
  };

  readonly liCorrectIndex: Record<string, Record<string, number>> = {
    Initialization: { linear: 0, maximum: 0 },
    Maintenance:    { linear: 0, maximum: 0 },
    Termination:    { linear: 0, maximum: 0 },
  };

  liChoose(phase: string, optIdx: number): void {
    this.liPhaseSelected[phase] = `${optIdx}`;
  }

  liIsCorrect(phase: string): boolean | null {
    const sel = this.liPhaseSelected[phase];
    if (sel === undefined) return null;
    return +sel === this.liCorrectIndex[phase][this.liAlgo];
  }

  liSwitchAlgo(algo: 'linear' | 'maximum'): void {
    this.liAlgo = algo; this.liPhaseSelected = {};
  }

  // ── L5: Growth Rate Explorer ──────────────────────────────────────────────
  readonly growthNs = [1, 2, 4, 8, 16, 32, 64, 128];
  readonly growthFns: GrowthFn[] = ['n', 'n log n', 'n²', '2ⁿ'];
  growthSelected: Set<GrowthFn> = new Set(['n', 'n log n', 'n²']);
  growthClassifyAnswer: string | null = null;
  growthClassifyChecked = false;

  growthVal(fn: GrowthFn, n: number): string {
    let v: number;
    switch (fn) {
      case 'n':      v = n; break;
      case 'n log n':v = n * Math.log2(n); break;
      case 'n²':     v = n * n; break;
      case 'n³':     v = n * n * n; break;
      case '2ⁿ':     v = n <= 20 ? Math.pow(2, n) : Infinity; break;
    }
    if (!isFinite(v)) return '> 10⁶';
    if (v >= 1_000_000) return (v / 1_000_000).toFixed(1) + 'M';
    if (v >= 1_000) return (v / 1_000).toFixed(1) + 'k';
    return v % 1 === 0 ? String(v) : v.toFixed(1);
  }

  toggleGrowthFn(fn: GrowthFn): void {
    if (this.growthSelected.has(fn)) { if (this.growthSelected.size > 1) this.growthSelected.delete(fn); }
    else this.growthSelected.add(fn);
  }

  checkGrowthClassify(): void { this.growthClassifyChecked = true; }

  growthClassifyReset(): void { this.growthClassifyAnswer = null; this.growthClassifyChecked = false; }

  // ── L6: Case Analysis ─────────────────────────────────────────────────────
  caseAlgo: Algorithm = 'linear-search';
  casePattern: InputPattern | null = null;

  readonly casePatterns: { id: InputPattern; label: string; algos: Algorithm[] }[] = [
    { id: 'first',   label: 'Target is first element', algos: ['linear-search'] },
    { id: 'last',    label: 'Target is last element',  algos: ['linear-search'] },
    { id: 'absent',  label: 'Target is absent',        algos: ['linear-search'] },
    { id: 'sorted',  label: 'Array already sorted',    algos: ['insertion-sort'] },
    { id: 'reverse', label: 'Array reverse-sorted',    algos: ['insertion-sort'] },
  ];

  readonly caseResults: Record<Algorithm, Record<InputPattern, { classification: string; formula: string; explanation: string }>> = {
    'linear-search': {
      first:   { classification: 'Best case', formula: 'T(n) = Θ(1)', explanation: 'Only one comparison — the target is found immediately at index 1.' },
      last:    { classification: 'Worst case', formula: 'T(n) = Θ(n)', explanation: 'All n comparisons are made before the target is found at the very last position.' },
      absent:  { classification: 'Worst case', formula: 'T(n) = Θ(n)', explanation: 'All n elements are examined and none match; the algorithm must check every element to be sure.' },
      sorted:  { classification: 'N/A for this algorithm', formula: '', explanation: 'Linear search does not exploit sortedness — it still scans left to right.' },
      reverse: { classification: 'N/A for this algorithm', formula: '', explanation: 'Same as above — linear search does not depend on order.' },
    },
    'insertion-sort': {
      first:   { classification: 'N/A for this algorithm', formula: '', explanation: 'Insertion sort is not affected by where a target "is".' },
      last:    { classification: 'N/A for this algorithm', formula: '', explanation: 'Insertion sort is not a search algorithm.' },
      absent:  { classification: 'N/A for this algorithm', formula: '', explanation: 'Insertion sort is not a search algorithm.' },
      sorted:  { classification: 'Best case', formula: 'T(n) = Θ(n)', explanation: 'When the array is already sorted, every element is already in place. The inner loop makes 0 shifts per element — only n−1 comparisons total.' },
      reverse: { classification: 'Worst case', formula: 'T(n) = Θ(n²)', explanation: 'Every element must be shifted past all previously sorted elements. The inner loop runs i−1 times for outer index i, giving n(n−1)/2 total shifts.' },
    }
  };

  get caseResult() {
    if (!this.casePattern) return null;
    return this.caseResults[this.caseAlgo][this.casePattern];
  }

  get caseAvailablePatterns() {
    return this.casePatterns.filter(p => p.algos.includes(this.caseAlgo));
  }

  selectCaseAlgo(algo: Algorithm): void { this.caseAlgo = algo; this.casePattern = null; }

  // ── L7: Sweep Line ────────────────────────────────────────────────────────
  readonly sweepPoints: SweepPoint[] = [
    {x:  50, y: 120, id: 0}, {x: 100, y: 60,  id: 1}, {x: 130, y: 180, id: 2},
    {x: 170, y: 100, id: 3}, {x: 210, y: 150, id: 4}, {x: 250, y: 80,  id: 5},
    {x: 300, y: 130, id: 6}, {x: 350, y: 50,  id: 7},
  ];
  sweepStep = 0;

  get sweepX(): number {
    if (this.sweepStep === 0) return 0;
    return this.sweepPoints[Math.min(this.sweepStep - 1, this.sweepPoints.length - 1)].x;
  }

  get sweepVisitedPoints(): SweepPoint[] {
    return this.sweepPoints.slice(0, this.sweepStep);
  }

  get sweepActiveSet(): SweepPoint[] {
    if (this.sweepStep < 2) return this.sweepVisitedPoints;
    const last = this.sweepVisitedPoints[this.sweepVisitedPoints.length - 1];
    const delta = this.sweepDelta;
    return this.sweepVisitedPoints.filter(p => last.x - p.x <= delta);
  }

  get sweepDelta(): number {
    const pts = this.sweepVisitedPoints;
    if (pts.length < 2) return Infinity;
    let min = Infinity;
    for (let i = 0; i < pts.length; i++)
      for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
        if (d < min) min = d;
      }
    return min;
  }

  get sweepDeltaLabel(): string {
    const d = this.sweepDelta;
    return isFinite(d) ? d.toFixed(1) : '∞';
  }

  get sweepDone(): boolean { return this.sweepStep >= this.sweepPoints.length; }

  sweepNext(): void { if (!this.sweepDone) this.sweepStep++; }
  sweepReset(): void { this.sweepStep = 0; }

  // ── L8: Complexity Match game ─────────────────────────────────────────────
  readonly cmComplexities = ['Θ(1)', 'Θ(log n)', 'Θ(n)', 'Θ(n log n)', 'Θ(n²)'];
  readonly cmAlgos: CmAlgo[] = [
    { id: 'a1', label: 'Linear search (worst case)',           sub: 'scan A[1..n] for v',                 correct: 'Θ(n)' },
    { id: 'a2', label: 'Binary search on a sorted array',      sub: 'halve the interval each step',        correct: 'Θ(log n)' },
    { id: 'a3', label: 'Insertion sort (worst case)',          sub: 'reverse-sorted input',                correct: 'Θ(n²)' },
    { id: 'a4', label: 'Insertion sort (best case)',           sub: 'already-sorted input',                correct: 'Θ(n)' },
    { id: 'a5', label: 'Push or pop from a stack',             sub: 'one operation, no scan',              correct: 'Θ(1)' },
    { id: 'a6', label: 'Plane-sweep closest pair',             sub: 'sort + active-set BST',               correct: 'Θ(n log n)' },
    { id: 'a7', label: 'Selection sort (any input)',           sub: 'inner loop independent of values',    correct: 'Θ(n²)' },
    { id: 'a8', label: 'Sum of array A[1..n]',                 sub: 'one accumulator pass',                correct: 'Θ(n)' },
  ];
  cmActiveAlgo: string | null = null;
  cmAssignments: Record<string, string> = {};
  cmChecked = false;

  cmPickAlgo(id: string): void {
    if (this.cmChecked) return;
    this.cmActiveAlgo = this.cmActiveAlgo === id ? null : id;
  }

  cmAssign(complexity: string): void {
    if (this.cmChecked) return;
    if (!this.cmActiveAlgo) return;
    this.cmAssignments[this.cmActiveAlgo] = complexity;
    this.cmActiveAlgo = null;
  }

  cmCheck(): void { this.cmChecked = true; }

  cmReset(): void {
    this.cmAssignments = {};
    this.cmActiveAlgo = null;
    this.cmChecked = false;
  }

  cmAssignedCount(): number {
    return Object.keys(this.cmAssignments).length;
  }

  cmCorrectCount(): number {
    return this.cmAlgos.filter(a => this.cmAssignments[a.id] === a.correct).length;
  }

  cmIsCorrect(algoId: string): boolean | null {
    if (!this.cmChecked) return null;
    if (this.cmAssignments[algoId] === undefined) return null;
    const algo = this.cmAlgos.find(a => a.id === algoId);
    return algo ? this.cmAssignments[algoId] === algo.correct : null;
  }

  // ── L8: Inversion counter ─────────────────────────────────────────────────
  invInput = '4 1 5 2 6 3';

  get invArr(): number[] {
    return this.invInput.split(/[\s,]+/).map(Number).filter(n => !isNaN(n)).slice(0, 10);
  }

  get invPairs(): { i: number; j: number }[] {
    const arr = this.invArr;
    const out: { i: number; j: number }[] = [];
    for (let i = 0; i < arr.length; i++)
      for (let j = i + 1; j < arr.length; j++)
        if (arr[i] > arr[j]) out.push({ i, j });
    return out;
  }

  get invCount(): number { return this.invPairs.length; }

  get invRuntimeNote(): string {
    const n = this.invArr.length;
    const I = this.invCount;
    const max = (n * (n - 1)) / 2;
    if (I === 0) return `0 inversions — array is already sorted. Insertion sort runs in best-case Θ(n) here.`;
    if (I === max) return `${I} inversions — the maximum possible for length ${n}. This is the reverse-sorted worst case (Θ(n²)).`;
    const pct = max > 0 ? Math.round((I / max) * 100) : 0;
    return `${I} of ${max} possible inversions (${pct}%). Insertion-sort time grows as Θ(n + I).`;
  }

  // SVG arc geometry for the inversion visualization
  invX(idx: number): number { return 32 + idx * 50; }

  invArcPath(p: { i: number; j: number }): string {
    const x1 = this.invX(p.i);
    const x2 = this.invX(p.j);
    const cx = (x1 + x2) / 2;
    const r  = Math.abs(x2 - x1) / 2;
    return `M ${x1} 60 A ${r} ${Math.min(r, 38)} 0 0 1 ${x2} 60`;
  }

  invSvgWidth(): number {
    return Math.max(360, 60 + this.invArr.length * 50);
  }

  // ── L8: Proof error finder ────────────────────────────────────────────────
  readonly pefScenarios: PefScenario[] = [
    {
      algo: 'INSERTION-SORT',
      invariant: 'At the start of iteration j, A[1..j-1] is sorted.',
      invariantNote: '(missing the permutation clause)',
      steps: [
        { id: 'init',  label: 'Initialization', text: 'Before j = 2, A[1..1] has one element which is trivially sorted. ✓' },
        { id: 'maint', label: 'Maintenance',    text: 'The while-loop shifts larger elements right and inserts key in the open slot, so A[1..j] is sorted. ✓' },
        { id: 'term',  label: 'Termination',    text: 'After j = n, A[1..n] is sorted. ✓' }
      ],
      errorStep: 'invariant',
      errorExplain: 'All three steps are technically valid for the invariant as stated. The bug is that the invariant is too weak: an algorithm that loses elements (replaces A[i] with 0 instead of shifting) would also satisfy "A[1..j-1] is sorted". The invariant must also assert "and is a permutation of the original first j-1 elements".'
    },
    {
      algo: 'LINEAR-MAX (looking for the largest element)',
      invariant: 'At the start of iteration i, best holds the maximum of A[1..i-1].',
      steps: [
        { id: 'init',  label: 'Initialization', text: 'Before i = 2, best = A[1], and the maximum of the one-element prefix A[1..1] is A[1]. ✓' },
        { id: 'maint', label: 'Maintenance',    text: 'If A[i] < best, update best ← A[i]. Otherwise keep best unchanged. So best holds the maximum of A[1..i].' },
        { id: 'term',  label: 'Termination',    text: 'After the loop, best holds the maximum of A[1..n]. ✓' }
      ],
      errorStep: 'maint',
      errorExplain: 'The maintenance step has the comparison reversed: "if A[i] < best, update best ← A[i]" would actually compute the MINIMUM, not the maximum. The correct condition for finding the maximum is "if A[i] > best, update best ← A[i]". A trace on A = [3, 7, 2] with this bug would give best = 2, not 7.'
    },
    {
      algo: 'BINARY-SEARCH',
      invariant: 'At the start of each while-iteration, if v is in A then v is in A[lo..hi].',
      steps: [
        { id: 'init',  label: 'Initialization', text: 'Before the first iteration, lo = 1 and hi = n, so A[lo..hi] is the entire array. ✓' },
        { id: 'maint', label: 'Maintenance',    text: 'After computing mid: if A[mid] < v we update lo ← mid + 1; if A[mid] > v we update hi ← mid - 1. So the invariant holds. ✓' },
        { id: 'term',  label: 'Termination',    text: 'When lo > hi the search interval is empty. We return mid (the last computed midpoint).' }
      ],
      errorStep: 'term',
      errorExplain: 'The termination step is wrong. When lo > hi the interval is empty, so by the invariant v cannot be in A — we should return NIL (or "not found"), NOT the last computed mid. Returning mid would falsely claim the array contains v.'
    }
  ];
  pefIndex = 0;
  pefSelected: 'init' | 'maint' | 'term' | 'invariant' | null = null;
  pefRevealed = false;

  pefScenario(): PefScenario { return this.pefScenarios[this.pefIndex]; }

  pefPick(choice: 'init' | 'maint' | 'term' | 'invariant'): void {
    if (this.pefRevealed) return;
    this.pefSelected = choice;
  }

  pefReveal(): void { if (this.pefSelected) this.pefRevealed = true; }

  pefNext(): void {
    this.pefIndex = (this.pefIndex + 1) % this.pefScenarios.length;
    this.pefSelected = null;
    this.pefRevealed = false;
  }

  pefIsCorrect(): boolean | null {
    if (!this.pefRevealed || !this.pefSelected) return null;
    return this.pefSelected === this.pefScenario().errorStep;
  }

  // ── Unit 2: Recursion-tree builder (L2) ────────────────────────────────
  readonly rtPresets: { label: string; a: number; b: number; fLabel: string; fExp: number; answer: string }[] = [
    { label: 'Merge sort', a: 2, b: 2, fLabel: 'n', fExp: 1, answer: 'Each level costs n. There are log₂n levels. Total = Θ(n log n).' },
    { label: 'Strassen', a: 7, b: 2, fLabel: 'n²', fExp: 2, answer: 'Leaves dominate: 7^(log₂n) = n^(lg 7) ≈ n^2.81. Total = Θ(n^(lg 7)).' },
    { label: 'Karatsuba', a: 3, b: 2, fLabel: 'n', fExp: 1, answer: 'Leaves dominate: 3^(log₂n) = n^(lg 3) ≈ n^1.58. Total = Θ(n^(lg 3)).' },
    { label: 'Binary search', a: 1, b: 2, fLabel: '1', fExp: 0, answer: 'Each level costs 1. There are log₂n levels. Total = Θ(log n).' },
    { label: 'T(n) = 4T(n/2) + n²', a: 4, b: 2, fLabel: 'n²', fExp: 2, answer: 'Each level costs n². There are log₂n levels. Total = Θ(n² log n).' },
    { label: 'T(n) = 3T(n/4) + cn²', a: 3, b: 4, fLabel: 'n²', fExp: 2, answer: 'Root dominates: geometric series shrinks. Total = Θ(n²).' }
  ];
  rtChoice = 0;
  rtShowAnswer = false;

  get rtPreset() { return this.rtPresets[this.rtChoice]; }

  get rtLevels(): { level: number; nodes: number; nodeSize: string; perNode: string; levelCost: string }[] {
    const { a, b, fLabel } = this.rtPreset;
    const maxLvl = Math.min(4, Math.ceil(Math.log(64) / Math.log(b)));
    const levels = [];
    for (let i = 0; i <= maxLvl; i++) {
      const nodes = Math.pow(a, i);
      const sizeStr = i === 0 ? 'n' : `n/${Math.pow(b, i)}`;
      const perNode = fLabel === '1' ? '1' : (i === 0 ? fLabel : `(n/${Math.pow(b, i)})${fLabel.includes('²') ? '²' : ''}`);
      const lvlCost = fLabel === '1'
        ? `${nodes}`
        : (fLabel.includes('²')
          ? `${nodes} × (n/${Math.pow(b, i)})² = ${nodes}n²/${Math.pow(b, 2 * i)}`
          : `${nodes} × n/${Math.pow(b, i)} = ${nodes}n/${Math.pow(b, i)}`);
      levels.push({ level: i, nodes, nodeSize: sizeStr, perNode, levelCost: lvlCost });
    }
    return levels;
  }

  rtSelectPreset(idx: number): void {
    this.rtChoice = idx;
    this.rtShowAnswer = false;
  }

  // ── Unit 2: Master-theorem calculator (L5) ────────────────────────────
  mtA = 2;
  mtB = 2;
  mtFExp = 1;   // exponent k in f(n) = n^k
  mtFLogK = 0;  // extra log factor: f(n) = n^k (log n)^mtFLogK
  mtChecked = false;

  get mtLogBA(): number { return Math.log(this.mtA) / Math.log(this.mtB); }

  get mtResult(): { caseNum: number; label: string; answer: string; explain: string } {
    const logba = this.mtLogBA;
    const k = this.mtFExp;
    const eps = 0.001;

    if (k < logba - eps) {
      return {
        caseNum: 1,
        label: 'Case 1 — Leaf-heavy',
        answer: `Θ(n^{${logba % 1 === 0 ? logba.toFixed(0) : logba.toFixed(2)}})`,
        explain: `f(n) = n^${k} is polynomially smaller than n^(log_${this.mtB} ${this.mtA}) ≈ n^${logba.toFixed(2)}. Leaves dominate.`
      };
    } else if (k > logba + eps) {
      return {
        caseNum: 3,
        label: 'Case 3 — Root-heavy',
        answer: `Θ(n^${k}${this.mtFLogK > 0 ? ' (log n)^' + this.mtFLogK : ''})`,
        explain: `f(n) = n^${k} is polynomially larger than n^(log_${this.mtB} ${this.mtA}) ≈ n^${logba.toFixed(2)}. Root dominates (check regularity!).`
      };
    } else {
      return {
        caseNum: 2,
        label: 'Case 2 — Balanced',
        answer: `Θ(n^${k} log${this.mtFLogK > 0 ? '^' + (this.mtFLogK + 1) : ''} n)`,
        explain: `f(n) = n^${k} matches n^(log_${this.mtB} ${this.mtA}) ≈ n^${logba.toFixed(2)}. Each level costs the same, so multiply by log n.`
      };
    }
  }

  mtCheck(): void { this.mtChecked = true; }
  mtReset(): void { this.mtA = 2; this.mtB = 2; this.mtFExp = 1; this.mtFLogK = 0; this.mtChecked = false; }

  // ── Lifecycle ────────────────────────────────────────────────────────────
  ngOnChanges(): void { this.reset(); }

  private reset(): void {
    this.classAnswers = {};
    this.ramReset();
    this.sortReset();
    this.liAlgo = 'linear'; this.liPhaseSelected = {};
    this.growthSelected = new Set(['n', 'n log n', 'n²']);
    this.growthClassifyAnswer = null; this.growthClassifyChecked = false;
    this.caseAlgo = 'linear-search'; this.casePattern = null;
    this.sweepStep = 0;
    this.cmReset();
    this.invInput = '4 1 5 2 6 3';
    this.pefIndex = 0; this.pefSelected = null; this.pefRevealed = false;
    this.rtChoice = 0; this.rtShowAnswer = false;
    this.mtA = 2; this.mtB = 2; this.mtFExp = 1; this.mtFLogK = 0; this.mtChecked = false;
  }
}
