import { insertionTrace, SortTrace } from './insertion-trace';

export interface Prediction {
  readonly kind: 'position' | 'comparison' | 'transfer';
  readonly prompt: string;
  readonly answer: string;
  readonly explanation: string;
  readonly retry: string;
}
export type AnswerStatus = 'incorrect' | 'correct' | 'revealed' | 'skipped';
export interface PredictionResult { readonly status: AnswerStatus; readonly attempts: number; readonly feedback: string; }
export function isResolved(result?: PredictionResult): boolean {
  return !!result && result.status !== 'incorrect';
}

export function checkpoints(trace: SortTrace): ReadonlyMap<number, Prediction> {
  const result = new Map<number, Prediction>();
  for (const step of trace.steps) {
    if (step.operation === 'outer') {
      const placement = trace.steps.find(next => next.index > step.index && next.operation === 'place')!;
      const value = step.array[step.j! - 1].value;
      result.set(step.index, {
        kind: 'position', prompt: `Before this pass: where will key ${value} from A[${step.j}] finish? Enter its one-based position.`,
        answer: String(placement.insertedAt),
        explanation: `Shift only values strictly greater than ${value}. The key goes after values ≤ ${value}, at position ${placement.insertedAt}.`,
        retry: `Count the earlier values ≤ ${value}, then add 1. Equal values stay to the left because the test is strict >.`
      });
    }
    if (step.operation === 'test' && step.i! > 0) {
      result.set(step.index, {
        kind: 'comparison', prompt: `Will A[${step.i}] > key be true? Compare ${step.array[step.i! - 1].value} with saved ${step.key!.value}.`,
        answer: String(trace.steps[step.index + 1].greater),
        explanation: `${step.array[step.i! - 1].value} > ${step.key!.value} is ${trace.steps[step.index + 1].greater}. A true test shifts; a false test stops, including equality.`,
        retry: 'Use strict >, not ≥. Only a value larger than the saved key shifts right.'
      });
    }
  }
  return result;
}

export function submitAnswer(question: Prediction, previous: PredictionResult | undefined, answer: string): PredictionResult {
  if (isResolved(previous)) return previous!;
  const attempts = (previous?.attempts || 0) + 1;
  const correct = answer.trim() === question.answer;
  return { status: correct ? 'correct' : 'incorrect', attempts,
    feedback: correct ? `Correct${attempts > 1 ? ' after retry' : ''}. ${question.explanation}` : `Try again. ${question.retry}` };
}

export function resolveAnswer(question: Prediction, previous: PredictionResult | undefined, status: 'revealed' | 'skipped'): PredictionResult {
  if (isResolved(previous)) return previous!;
  return { status, attempts: previous?.attempts || 0,
    feedback: `${status === 'revealed' ? `Revealed: ${question.answer}.` : 'Skipped.'} ${question.explanation} This is not an independently correct answer.` };
}

export function practiceSummary(results: ReadonlyMap<number, PredictionResult>): { firstTry: number; retried: number; revealed: number; skipped: number } {
  const summary = { firstTry: 0, retried: 0, revealed: 0, skipped: 0 };
  for (const result of results.values()) {
    if (result.status === 'correct') summary[result.attempts === 1 ? 'firstTry' : 'retried']++;
    if (result.status === 'revealed') summary.revealed++;
    if (result.status === 'skipped') summary.skipped++;
  }
  return summary;
}

export function transferQuestion(input: readonly number[]): Prediction {
  const values = [[4, 1, 4, 2], [3, -1, 3, 0]].find(values => JSON.stringify(values) !== JSON.stringify(input))!;
  const trace = insertionTrace(values);
  const pairs = values.flatMap((value, i) => values.slice(i + 1).flatMap((right, offset) => value > right ? [`(${i + 1}, ${i + offset + 2})`] : []));
  return { kind: 'transfer', answer: String(trace.steps.at(-1)!.costs.shifts),
    prompt: `Different input: [${values.join(', ')}]. Without playing it, how many shifts will insertion sort perform in total?`,
    retry: 'Count pairs of positions (p, q) where p < q and A[p] > A[q]. Each inversion requires one shift. Equality is not an inversion.',
    explanation: `There are ${pairs.length} inversions, at position pairs ${pairs.join(', ')}. Each needs one shift, so the total is ${pairs.length}. The two equal ${values[0]}s never pass each other.` };
}
