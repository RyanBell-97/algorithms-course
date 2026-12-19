import { leafPower, recurrenceLevels } from '../../../recurrence';
import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MathTextComponent } from '../../math-text/math-text.component';
import { FormsModule } from '@angular/forms';

type MethodId = 'iteration' | 'tree' | 'substitution' | 'transform' | 'master';

interface RuleLine {
  id: string;
  text: string;
}

interface IterationPreset {
  id: string;
  label: string;
  recurrence: string;
  baseCase: string;
  steps: { title: string; expression: string; rule: string; active: string }[];
  series: string;
  closed: string;
  theta: string;
  trap: string;
}

interface RecurrencePreset {
  id: string;
  label: string;
  recurrence: string;
  a: number;
  b: number;
  k: number;
  fLabel: string;
  example: string;
}

interface ProofScenario {
  id: string;
  label: string;
  recurrence: string;
  claim: string;
  answer: string;
  steps: { phase: string; statement: string; active: string; note: string }[];
  mistakes: { label: string; fix: string }[];
}

interface TransformScenario {
  id: string;
  label: string;
  original: string;
  substitution: string;
  transformed: string;
  solved: string;
  back: string;
  rows: { item: string; before: string; after: string }[];
}

interface ReviewProblem {
  id: string;
  recurrence: string;
  method: MethodId;
  cue: string;
  answer: string;
  why: string;
}

@Component({
  selector: 'app-unit2-lab',
  standalone: true,
  imports: [CommonModule, FormsModule, MathTextComponent],
  templateUrl: './unit2-lab.component.html',
  styleUrls: ['./unit2-lab.component.scss']
})
export class Unit2LabComponent implements OnChanges {
  @Input() artifact = '';

  ngOnChanges(): void {
    this.resetForArtifact();
  }

  private resetForArtifact(): void {
    this.iterIdx = 0;
    this.iterStep = 0;
    this.treeIdx = 0;
    this.treeLevel = 0;
    this.proofIdx = 0;
    this.proofStep = 0;
    this.transformIdx = 0;
    this.transformStep = 0;
    this.mtA = 2;
    this.mtB = 2;
    this.mtK = 1;
    this.mtLogPower = 0;
    this.mtChecked = false;
    this.reviewAnswers = {};
    this.reviewChecked = false;
  }

  readonly methodNames: Record<MethodId, string> = {
    iteration: 'Iteration / unrolling',
    tree: 'Recursion tree',
    substitution: 'Substitution proof',
    transform: 'Variable transform',
    master: 'Master theorem'
  };

  readonly sourceRules: RuleLine[] = [
    { id: 'base', text: '1. Identify the base case and the stopping depth.' },
    { id: 'expand', text: '2. Replace recursive T(...) terms using the same recurrence.' },
    { id: 'collect', text: '3. Collect non-recursive work into a level sum or series.' },
    { id: 'solve-sum', text: '4. Evaluate the arithmetic/geometric/logarithmic sum.' },
    { id: 'theta', text: '5. State the tight asymptotic bound.' }
  ];

  /* ------------------------------------------------------------------
   * L1: iteration / unrolling
   * ------------------------------------------------------------------ */
  readonly iterationPresets: IterationPreset[] = [
    {
      id: 'linear-sum',
      label: '$T(n) = T(n-1) + n$',
      recurrence: '$T(n) = T(n - 1) + n$',
      baseCase: '$T(1) = c$',
      steps: [
        { title: 'Start', expression: '$T(n) = T(n - 1) + n$', rule: 'The recurrence says: solve size n-1, then pay n work.', active: 'expand' },
        { title: 'First substitution', expression: '$T(n) = T(n - 2) + (n - 1) + n$', rule: 'Replace T(n-1) by T(n-2) + (n-1).', active: 'expand' },
        { title: 'After i substitutions', expression: '$T(n) = T(n - i) + (n - i + 1) + \\cdots + (n - 1) + n$', rule: 'The added terms form the tail of the arithmetic series.', active: 'collect' },
        { title: 'Stop at the base case', expression: '$T(n) = T(1) + 2 + 3 + \\cdots + n$', rule: 'Stop when n - i = 1, so i = n - 1.', active: 'base' },
        { title: 'Evaluate the sum', expression: '$T(n) = c + 2 + \\cdots + n = n(n + 1)/2 + c - 1$', rule: 'Use the arithmetic-series identity.', active: 'solve-sum' },
        { title: 'Asymptotic result', expression: '$T(n) = \\Theta(n^2)$', rule: 'The n² term dominates.', active: 'theta' }
      ],
      series: '$1 + 2 + \\cdots + n = n(n + 1)/2$',
      closed: '$n(n + 1)/2 + c - 1$',
      theta: '$\\Theta(n^2)$',
      trap: 'There are $n-1$ expansions. Each contributes a different amount of work, so counting expansions alone misses the quadratic sum.'
    },
    {
      id: 'geometric',
      label: '$T(n) = 2T(n/2) + 1$',
      recurrence: '$T(n) = 2T(n / 2) + 1$',
      baseCase: '$T(1) = c$',
      steps: [
        { title: 'Start', expression: '$T(n) = 2T(n/2) + 1$', rule: 'Two subproblems of half size, plus constant work.', active: 'expand' },
        { title: 'First substitution', expression: '$T(n) = 4T(n/4) + 2 + 1$', rule: 'Each of the two T(n/2) terms expands again.', active: 'expand' },
        { title: 'After i substitutions', expression: '$T(n) = 2^i T(n / 2^i) + (2^i - 1)$', rule: 'The constants form $1+2+4+\\cdots+2^{i-1}$.', active: 'collect' },
        { title: 'Stop at leaves', expression: '$n / 2^i = 1 \\Rightarrow i = \\lg n$', rule: 'The tree depth is lg n.', active: 'base' },
        { title: 'Evaluate', expression: '$T(n) = nT(1) + (n - 1)$', rule: 'Substitute $2^i=n$.', active: 'solve-sum' },
        { title: 'Asymptotic result', expression: '$T(n) = \\Theta(n)$', rule: 'The total number of leaves is n.', active: 'theta' }
      ],
      series: '$1 + 2 + 4 + \\cdots + n/2 = n - 1$',
      closed: '$nT(1) + n - 1$',
      theta: '$\\Theta(n)$',
      trap: 'The depth is $\\lg n$. There are $n$ leaves and $n-1$ internal calls. Both contribute linear work.'
    },
    {
      id: 'squares',
      label: '$T(n) = T(n-1) + n^2$',
      recurrence: '$T(n) = T(n - 1) + n^2$',
      baseCase: '$T(1) = c$',
      steps: [
        { title: 'Start', expression: '$T(n) = T(n - 1) + n^2$', rule: 'The current level pays n² work.', active: 'expand' },
        { title: 'First substitution', expression: '$T(n) = T(n - 2) + (n - 1)^2 + n^2$', rule: 'Replace T(n-1) with its recurrence.', active: 'expand' },
        { title: 'Pattern', expression: '$T(n) = T(n - i) + (n - i + 1)^2 + \\cdots + n^2$', rule: 'The terms form a sum of squares.', active: 'collect' },
        { title: 'Base case', expression: '$T(n) = T(1) + 2^2 + 3^2 + \\cdots + n^2$', rule: 'Stop when n - i = 1.', active: 'base' },
        { title: 'Evaluate', expression: '$T(n) = n(n+1)(2n+1)/6 + c - 1$', rule: 'Use the sum-of-squares identity.', active: 'solve-sum' },
        { title: 'Asymptotic result', expression: '$T(n) = \\Theta(n^3)$', rule: 'The cubic term dominates.', active: 'theta' }
      ],
      series: '$1^2 + 2^2 + \\cdots + n^2 = n(n+1)(2n+1)/6$',
      closed: '$n(n+1)(2n+1)/6 + c - 1$',
      theta: '$\\Theta(n^3)$',
      trap: 'The last term is $n^2$. The full sum grows as $n^3$.'
    }
  ];
  iterIdx = 0;
  iterStep = 0;

  get iterPreset(): IterationPreset { return this.iterationPresets[this.iterIdx]; }
  get iterFrame() { return this.iterPreset.steps[this.iterStep]; }
  iterSelect(index: number): void { this.iterIdx = index; this.iterStep = 0; }
  iterPrev(): void { this.iterStep = Math.max(0, this.iterStep - 1); }
  iterNext(): void { this.iterStep = Math.min(this.iterPreset.steps.length - 1, this.iterStep + 1); }
  iterReset(): void { this.iterStep = 0; }

  /* ------------------------------------------------------------------
   * L2: recursion tree
   * ------------------------------------------------------------------ */
  readonly treePresets: RecurrencePreset[] = [
    { id: 'merge', label: 'Merge sort', recurrence: '$T(n) = 2T(n/2) + n$', a: 2, b: 2, k: 1, fLabel: 'n', example: 'Uniform: each level costs n.' },
    { id: 'binary', label: 'Binary search', recurrence: '$T(n) = T(n/2) + 1$', a: 1, b: 2, k: 0, fLabel: '1', example: 'One unit per level, including the final leaf.' },
    { id: 'root-heavy', label: 'Root-heavy', recurrence: '$T(n) = 3T(n/4) + n^2$', a: 3, b: 4, k: 2, fLabel: 'n^2', example: 'Work shrinks by 3/16 each level.' },
    { id: 'leaf-heavy', label: 'Leaf-heavy', recurrence: '$T(n) = 4T(n/2) + n$', a: 4, b: 2, k: 1, fLabel: 'n', example: 'Work doubles each level; leaves dominate.' },
    { id: 'strassen', label: 'Strassen shape', recurrence: '$T(n) = 7T(n/2) + n^2$', a: 7, b: 2, k: 2, fLabel: 'n^2', example: 'Work grows by a factor of 7/4 at each level.' }
  ];
  treeIdx = 0;
  treeLevel = 0;

  get treePreset(): RecurrencePreset { return this.treePresets[this.treeIdx]; }
  readonly treeHeight = 5;
  get treeRatio(): number { return this.treePreset.a / Math.pow(this.treePreset.b, this.treePreset.k); }
  get treePattern(): 'root' | 'flat' | 'leaf' {
    const r = this.treeRatio;
    if (r === 1) return 'flat';
    return r < 1 ? 'root' : 'leaf';
  }
  get treeAnswer(): string {
    const p = this.treePreset;
    if (this.treePattern === 'leaf') return `$\\Theta(${leafPower(p.a, p.b)})$ — leaves dominate.`;
    if (this.treePattern === 'flat') {
      return p.k === 0 ? '$\\Theta(\\lg n)$ — constant work at each depth.' : `$\\Theta(${p.fLabel}\\lg n)$ — every level has the same cost.`;
    }
    return `$\\Theta(${p.fLabel})$ — root work dominates.`;
  }
  // Group crowded rows into a labelled band instead of drawing a partial tree.
  readonly maxNodes = 16;
  readonly trees = this.treePresets.map(preset =>
    recurrenceLevels(preset.a, preset.b, preset.k, this.treeHeight).map(row => ({
      ...row,
      positions: row.nodes > this.maxNodes ? [] :
        Array.from({ length: row.nodes }, (_, i) => 32 + (i + 0.5) * 272 / row.nodes)
    }))
  );
  get treeLevels() { return this.trees[this.treeIdx]; }
  get treeVisibleLevels() { return this.treeLevels.slice(0, this.treeLevel + 1); }
  get treeWork() { return this.treeVisibleLevels.reduce((sum, row) => sum + row.total, 0); }

  parentX(level: number, index: number) {
    return this.treeLevels[level - 1].positions[Math.floor(index / this.treePreset.a)];
  }
  treeSelect(index: number): void { this.treeIdx = index; this.treeLevel = 0; }
  treePrev(): void { this.treeLevel = Math.max(0, this.treeLevel - 1); }
  treeNext(): void { this.treeLevel = Math.min(this.treeHeight, this.treeLevel + 1); }
  treeReset(): void { this.treeLevel = 0; }

  /* ------------------------------------------------------------------
   * L3: substitution proof
   * ------------------------------------------------------------------ */
  readonly proofScenarios: ProofScenario[] = [
    {
      id: 'merge-proof',
      label: 'Merge-sort upper bound',
      recurrence: '$T(n) = 2T(n/2) + n$',
      claim: 'For powers of two $n\\ge2$, prove $T(n)\\le cn\\lg n$.',
      answer: '$T(n)=O(n\\lg n)$. The tree gives a matching lower bound.',
      steps: [
        { phase: 'Guess', statement: 'Each of the $\\lg n$ internal levels costs $n$.', active: 'guess', note: 'The tree gives the shape n lg n.' },
        { phase: 'Induction hypothesis', statement: 'Assume $T(k)\\le ck\\lg k$ for powers of two $2\\le k<n$.', active: 'ih', note: 'Strong induction applies to recursive subproblem sizes.' },
        { phase: 'Substitute', statement: '$T(n)\\le 2c(n/2)\\lg(n/2)+n=cn\\lg n-cn+n$.', active: 'sub', note: 'Use lg(n/2) = lg n − 1 to separate the two terms.' },
        { phase: 'Choose constants', statement: 'If $c\\ge1$, then $-cn+n\\le0$, so $T(n)\\le cn\\lg n$.', active: 'constant', note: 'The negative slack absorbs the +n.' },
        { phase: 'Base range', statement: 'Start at $n=2$. Choose $c\\ge\\max\\{1,T(2)/2\\}$.', active: 'base', note: 'For n ≥ 4, both child sizes are at least 2.' }
      ],
      mistakes: [
        { label: 'Forgetting the -c n slack', fix: 'Use lg(n/2) = lg n - 1. That subtraction is what absorbs the +n.' },
        { label: 'Claiming Theta from one upper proof', fix: 'An O proof is only an upper bound. Add a lower bound from the recursion tree.' }
      ]
    },
    {
      id: 'linear-proof',
      label: 'Arithmetic-series upper bound',
      recurrence: '$T(n) = T(n-1) + n$',
      claim: 'Prove $T(n)\\le cn^2$ for $n\\ge1$.',
      answer: '$T(n)=O(n^2)$. Iteration gives $\\Theta(n^2)$.',
      steps: [
        { phase: 'Guess', statement: 'Unrolling gives $T(1)+2+\\cdots+n$, so try a quadratic bound.', active: 'guess', note: 'Iteration supplies the target form.' },
        { phase: 'Induction hypothesis', statement: 'Assume $T(n-1)\\le c(n-1)^2$.', active: 'ih', note: 'Only the smaller argument n-1 is allowed.' },
        { phase: 'Substitute', statement: '$T(n)\\le c(n-1)^2+n=cn^2-2cn+c+n$.', active: 'sub', note: 'Expand carefully; this is where algebra errors happen.' },
        { phase: 'Choose constants', statement: 'For $c\\ge1$ and $n\\ge2$, we have $-2cn+c+n\\le0$.', active: 'constant', note: 'The negative linear term absorbs the extra +n.' },
        { phase: 'Conclusion', statement: 'Therefore $T(n)\\le cn^2$ for all $n\\ge1$.', active: 'base', note: 'Take c ≥ max(1, T(1)) to cover the base as well.' }
      ],
      mistakes: [
        { label: 'Using T(n) in the IH', fix: 'The IH only applies to smaller arguments, here T(n-1).' },
        { label: 'Ignoring base range', fix: 'State that c is chosen large enough for the finite base range.' }
      ]
    },
    {
      id: 'unequal-proof',
      label: 'Unequal split upper bound',
      recurrence: '$T(n) = T(n/3) + T(2n/3) + n$',
      claim: 'Prove $T(n)\\le cn\\lg n$ for $n\\ge2$ with bounded base costs below $6$.',
      answer: '$T(n)=O(n\\lg n)$. The two children have different sizes.',
      steps: [
        { phase: 'Guess', statement: 'The tree has $O(\\lg n)$ levels. Internal calls at any one depth cost at most $n$ in total.', active: 'guess', note: 'The tree still gives the right guess.' },
        { phase: 'Induction hypothesis', statement: 'Assume the claim for $n/3$ and $2n/3$.', active: 'ih', note: 'For n ≥ 6, both children are at least 2 and smaller than n.' },
        { phase: 'Substitute', statement: '$T(n)\\le c(n/3)\\lg(n/3)+c(2n/3)\\lg(2n/3)+n$.', active: 'sub', note: 'The two recursive terms keep their own sizes.' },
        { phase: 'Slack term', statement: '$T(n)\\le cn\\lg n-cn[\\lg 3-(2/3)\\lg 2]+n$.', active: 'constant', note: 'The bracket is a positive constant.' },
        { phase: 'Choose c', statement: 'Take $c\\ge1/(\\lg 3-2/3)$ and cover $2\\le n<6$.', active: 'base', note: 'The logarithmic bound holds on this base range for sufficiently large c.' }
      ],
      mistakes: [
        { label: 'Applying standard Master theorem', fix: 'The subproblems are n/3 and 2n/3, not a copies of n/b.' },
        { label: 'Replacing both subproblems by n/2', fix: 'That changes the recurrence. Keep n/3 and 2n/3 in the proof.' }
      ]
    }
  ];
  proofIdx = 0;
  proofStep = 0;
  get proofScenario(): ProofScenario { return this.proofScenarios[this.proofIdx]; }
  get proofFrame() { return this.proofScenario.steps[this.proofStep]; }
  proofSelect(index: number): void { this.proofIdx = index; this.proofStep = 0; }
  proofPrev(): void { this.proofStep = Math.max(0, this.proofStep - 1); }
  proofNext(): void { this.proofStep = Math.min(this.proofScenario.steps.length - 1, this.proofStep + 1); }

  /* ------------------------------------------------------------------
   * L4: variable transformation
   * ------------------------------------------------------------------ */
  readonly transformScenarios: TransformScenario[] = [
    {
      id: 'sqrt-one',
      label: '$T(n) = T(\\sqrt n) + 1$',
      original: '$T(n) = T(\\sqrt n) + 1$',
      substitution: 'Set $m = \\lg n$ and $S(m) = T(2^m)$.',
      transformed: '$S(m) = S(m/2) + 1$',
      solved: '$S(m) = \\Theta(\\lg m)$',
      back: '$T(n) = \\Theta(\\lg \\lg n)$',
      rows: [
        { item: 'Input', before: '$n$', after: '$2^m$' },
        { item: 'Size', before: '$\\sqrt n$', after: '$2^{m/2}$' },
        { item: 'Call', before: '$T(\\sqrt n)$', after: '$S(m/2)$' },
        { item: 'Work', before: '$+ 1$', after: '$+ 1$' }
      ]
    },
    {
      id: 'sqrt-merge',
      label: '$T(n) = 2T(\\sqrt n) + \\lg n$',
      original: '$T(n) = 2T(\\sqrt n) + \\lg n$',
      substitution: 'Set $m = \\lg n$ and $S(m) = T(2^m)$.',
      transformed: '$S(m) = 2S(m/2) + m$',
      solved: '$S(m) = \\Theta(m \\lg m)$',
      back: '$T(n) = \\Theta(\\lg n \\cdot \\lg \\lg n)$',
      rows: [
        { item: 'Input', before: '$n$', after: '$2^m$' },
        { item: 'Size', before: '$\\sqrt n$', after: '$2^{m/2}$' },
        { item: 'Call', before: '$T(\\sqrt n)$', after: '$S(m/2)$' },
        { item: 'Work', before: '$\\lg n$', after: '$m$' }
      ]
    },
    {
      id: 'cube-root',
      label: '$T(n) = T(n^{1/3}) + 1$',
      original: '$T(n) = T(n^{1/3}) + 1$',
      substitution: 'Set $m = \\lg n$ and $S(m) = T(2^m)$.',
      transformed: '$S(m) = S(m/3) + 1$',
      solved: '$S(m) = \\Theta(\\log_3 m)$',
      back: '$T(n) = \\Theta(\\lg \\lg n)$',
      rows: [
        { item: 'Input', before: '$n$', after: '$2^m$' },
        { item: 'Size', before: '$n^{1/3}$', after: '$2^{m/3}$' },
        { item: 'Call', before: '$T(n^{1/3})$', after: '$S(m/3)$' },
        { item: 'Work', before: '$+ 1$', after: '$+ 1$' }
      ]
    }
  ];
  transformIdx = 0;
  transformStep = 0;
  get transformScenario(): TransformScenario { return this.transformScenarios[this.transformIdx]; }
  transformSelect(index: number): void { this.transformIdx = index; this.transformStep = 0; }
  transformPrev(): void { this.transformStep = Math.max(0, this.transformStep - 1); }
  transformNext(): void { this.transformStep = Math.min(4, this.transformStep + 1); }

  /* ------------------------------------------------------------------
   * L5: Master theorem classifier
   * ------------------------------------------------------------------ */
  mtA = 2;
  mtB = 2;
  mtK = 1;
  mtLogPower = 0;
  mtChecked = false;

  get mtValid(): boolean {
    return Number.isInteger(this.mtA) && this.mtA >= 1 && this.mtA <= 20
      && Number.isInteger(this.mtB) && this.mtB >= 2 && this.mtB <= 20
      && Number.isFinite(this.mtK) && this.mtK >= 0 && this.mtK <= 8 && Number.isInteger(this.mtK * 2)
      && Number.isInteger(this.mtLogPower) && this.mtLogPower >= 0 && this.mtLogPower <= 4;
  }
  get mtCritical(): number { return Math.log(this.mtA) / Math.log(this.mtB); }
  get mtFLabel(): string {
    const base = this.mtK === 0 ? '1' : (this.mtK === 1 ? 'n' : `n^{${this.mtK}}`);
    if (this.mtLogPower === 0) return base;
    const log = this.mtLogPower === 1 ? '\\lg n' : `\\lg^{${this.mtLogPower}} n`;
    return base === '1' ? log : `${base} ${log}`;
  }
  get mtRecurrence(): string {
    return `$T(n)=${this.mtA === 1 ? '' : this.mtA}T(n/${this.mtB})+${this.mtFLabel}$`;
  }
  get mtResult(): { caseName: string; answer: string; explanation: string; tone: string; regularity: string } {
    const k = this.mtK;
    // With integer a, b and half-integer k, square both sides to avoid rounding log_b(a).
    const compare = this.mtB ** (2 * k) - this.mtA ** 2;
    if (compare < 0) {
      return {
        caseName: 'Case 1: leaf-heavy',
        answer: `$\\Theta(${leafPower(this.mtA, this.mtB)})$`,
        explanation: `$f(n)=${this.mtFLabel}$ is polynomially smaller than $n^{\\log_b a}$. Leaves dominate.`,
        tone: 'leaf',
        regularity: 'No regularity check is needed for Case 1.'
      };
    }
    if (compare === 0) {
      const logPower = this.mtLogPower + 1;
      const base = k === 0 ? '' : (k === 1 ? 'n ' : `n^{${k}} `);
      const log = logPower === 1 ? '\\lg n' : `\\lg^{${logPower}} n`;
      const logFactor = this.mtLogPower === 0 ? 'one log factor' : `one more log factor, from $\\lg^{${this.mtLogPower}} n$ to $${log}$`;
      return {
        caseName: 'Case 2: balanced',
        answer: `$\\Theta(${base}${log})$`,
        explanation: `The polynomial exponents match. Add ${logFactor}.`,
        tone: 'flat',
        regularity: 'This is the extended CLRS-style Case 2 for nonnegative log powers.'
      };
    }
    return {
      caseName: 'Case 3: root-heavy',
      answer: `$\\Theta(${this.mtFLabel})$`,
      explanation: `$f(n)$ is polynomially larger than $n^{\\log_b a}$. Root work dominates if the regularity condition holds.`,
      tone: 'root',
      regularity: `For $n>b$ the log factor cannot increase after a split. The ratio $a f(n/b)/f(n)$ is at most $${this.mtA}/${this.mtB}^{${this.mtK}}<1$.`
    };
  }
  mtClassify(): void { this.mtChecked = this.mtValid; }
  mtReset(): void { this.mtA = 2; this.mtB = 2; this.mtK = 1; this.mtLogPower = 0; this.mtChecked = false; }

  /* ------------------------------------------------------------------
   * L6: review / method selection
   * ------------------------------------------------------------------ */
  readonly reviewProblems: ReviewProblem[] = [
    { id: 'r1', cue: 'Expand the successive square costs directly.', recurrence: '$T(n) = T(n-1) + n^2$', method: 'iteration', answer: '$\\Theta(n^3)$', why: 'Unroll the recurrence and sum the squares.' },
    { id: 'r2', cue: 'Classify the two equal calls with the three cases.', recurrence: '$T(n) = 2T(n/2) + n$', method: 'master', answer: '$\\Theta(n \\lg n)$', why: 'Standard Master form; Case 2.' },
    { id: 'r3', cue: 'Prove a proposed upper bound by induction.', recurrence: '$T(n) = T(n/3) + T(2n/3) + n$', method: 'substitution', answer: '$\\Theta(n \\lg n)$', why: 'Unequal split, so standard Master theorem does not apply. Tree gives the guess; substitution proves it.' },
    { id: 'r4', cue: 'Rewrite the sizes using m = lg n.', recurrence: '$T(n) = 2T(\\sqrt n) + \\lg n$', method: 'transform', answer: '$\\Theta(\\lg n \\lg \\lg n)$', why: 'With $m=\\lg n$, solve $S(m)=2S(m/2)+m$.' },
    { id: 'r5', cue: 'Check the regularity condition for Case 3.', recurrence: '$T(n) = 3T(n/4) + n^2$', method: 'master', answer: '$\\Theta(n^2)$', why: 'The exponent 2 exceeds log₄ 3. Regularity holds because 3(n/4)² = (3/16)n².' },
    { id: 'r6', cue: 'Draw the calls and compare the work at each depth.', recurrence: '$T(n) = 4T(n/2) + n$', method: 'tree', answer: '$\\Theta(n^2)$', why: 'Master works too, but the tree makes the leaf-heavy geometric growth obvious.' },
    { id: 'r7', cue: 'Test the critical exponent using the three cases.', recurrence: '$T(n) = T(n/2) + 1$', method: 'master', answer: '$\\Theta(\\lg n)$', why: 'a=1, b=2, critical exponent 0; Case 2.' },
    { id: 'r8', cue: 'Repeatedly expand until the base case.', recurrence: '$T(n) = T(n-1) + 1$', method: 'iteration', answer: '$\\Theta(n)$', why: 'Unroll into 1+1+...+1.' }
  ];
  readonly methodOrder: MethodId[] = ['iteration', 'tree', 'substitution', 'transform', 'master'];
  reviewAnswers: Record<string, MethodId> = {};
  reviewChecked = false;
  reviewPick(problemId: string, method: MethodId): void { if (!this.reviewChecked) this.reviewAnswers[problemId] = method; }
  reviewCheck(): void { this.reviewChecked = true; }
  reviewReset(): void { this.reviewAnswers = {}; this.reviewChecked = false; }
  get reviewCorrect(): number {
    return this.reviewProblems.filter(p => this.reviewAnswers[p.id] === p.method).length;
  }

  reviewState(problem: ReviewProblem): 'correct' | 'wrong' | null {
    if (!this.reviewChecked || !this.reviewAnswers[problem.id]) return null;
    return this.reviewAnswers[problem.id] === problem.method ? 'correct' : 'wrong';
  }
}
