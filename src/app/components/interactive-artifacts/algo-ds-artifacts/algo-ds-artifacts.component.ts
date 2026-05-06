import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// ── Classifier (L1) ─────────────────────────────────────────────────────────

interface ClassItem { text: string; isAlgo: boolean; reason: string; }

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
    { text: 'Try numbers until one looks good.', isAlgo: false, reason: 'No unambiguous stopping rule; may never halt.' },
    { text: 'Scan A[1..n], keep track of the largest element seen so far, return it.', isAlgo: true, reason: 'Finite (n steps), definite, effective, clear I/O.' },
    { text: 'Use the fastest sorting method.', isAlgo: false, reason: 'Does not specify any steps — it is a goal, not a method.' },
    { text: 'For i = 1 to n: sum ← sum + A[i]. Return sum.', isAlgo: true, reason: 'Every step is unambiguous and the loop always terminates.' },
    { text: 'Repeat until the array looks sorted.', isAlgo: false, reason: '"Looks sorted" is subjective; termination is not guaranteed.' },
    { text: 'Find the median of array A in O(n) time.', isAlgo: false, reason: 'This is a problem specification, not an algorithm.' },
  ];
  classAnswers: Record<number, boolean | null> = {};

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
  }
}
