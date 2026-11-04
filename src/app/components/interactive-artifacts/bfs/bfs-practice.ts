import { BfsGraph, BfsTrace, bfsTrace } from './bfs-trace';
export interface BfsPrediction {
    readonly kind: 'dequeue' | 'distance' | 'decision' | 'transfer';
    readonly prompt: string;
    readonly answer: string;
    readonly retry: string;
    readonly explanation: string;
}
export interface BfsResult {
    readonly status: 'correct' | 'incorrect' | 'revealed' | 'skipped';
    readonly attempts: number;
    readonly feedback: string;
}
export function resolved(result?: BfsResult): boolean { return !!result && result.status !== 'incorrect'; }
export function bfsCheckpoints(trace: BfsTrace): ReadonlyMap<number, BfsPrediction> {
    const questions = new Map<number, BfsPrediction>();
    let dequeueQuestions = 0, distanceQuestion = false, decisionQuestion = false;
    for (const step of trace.steps) {
        if (step.operation === 'before-dequeue' && dequeueQuestions < 2) {
            dequeueQuestions++;
            questions.set(step.index, { kind: 'dequeue', prompt: 'Which vertex will be dequeued next?', answer: trace.steps[step.index + 1].active!,
                retry: 'BFS removes the leftmost item at the labeled queue front, not the most recently added item.',
                explanation: `${step.queue[0]} is at the front of this FIFO queue. Neighbor order determines enqueue order when distances tie.` });
        }
        if (step.operation === 'edge') {
            const after = trace.steps[step.index + 1];
            if (after.operation === 'discover' && !distanceQuestion) {
                distanceQuestion = true;
                const vertex = after.vertices.find(vertex => vertex.id === step.edge!.to)!;
                questions.set(step.index, { kind: 'distance', prompt: `${step.edge!.to} is WHITE. What distance will it receive from ${step.active}?`, answer: String(vertex.distance),
                    retry: 'On first discovery, use d[v] = d[u] + 1. Each edge contributes one unit of distance.',
                    explanation: `d[${vertex.id}] becomes d[${step.active}] + 1 = ${vertex.distance}; parent ${step.active} records that shortest path.` });
            }
            if (after.operation === 'skip' && !decisionQuestion) {
                decisionQuestion = true;
                questions.set(step.index, { kind: 'decision', prompt: `On ${step.edge!.from} → ${step.edge!.to}, should BFS discover/enqueue the neighbor or skip discovery?`, answer: 'skip',
                    retry: 'Only WHITE vertices are newly discovered. GRAY and BLACK vertices have already been discovered.',
                    explanation: `${step.edge!.to} is already discovered, so skip discovery and preserve its first parent. No second enqueue is needed.` });
            }
        }
    }
    return questions;
}
function normalized(answer: string): string { return ['infinity', 'inf', '∞'].includes(answer.trim().toLowerCase()) ? '∞' : answer.trim(); }
export function answerPrediction(question: BfsPrediction, previous: BfsResult | undefined, answer: string): BfsResult {
    if (resolved(previous))
        return previous!;
    const attempts = (previous?.attempts || 0) + 1, correct = normalized(answer) === question.answer;
    return { status: correct ? 'correct' : 'incorrect', attempts, feedback: correct ? `Correct${attempts > 1 ? ' after retry' : ''}. ${question.explanation}` : `Try again. ${question.retry}` };
}
export function revealPrediction(question: BfsPrediction, previous: BfsResult | undefined, status: 'revealed' | 'skipped'): BfsResult {
    if (resolved(previous))
        return previous!;
    return { status, attempts: previous?.attempts || 0, feedback: `${status === 'revealed' ? `Revealed: ${question.answer}.` : 'Skipped.'} ${question.explanation} This is not an independently correct answer.` };
}
export function bfsSummary(results: ReadonlyMap<number, BfsResult>) {
    const summary = { firstTry: 0, retried: 0, revealed: 0, skipped: 0 };
    for (const result of results.values()) {
        if (result.status === 'correct')
            summary[result.attempts === 1 ? 'firstTry' : 'retried']++;
        if (result.status === 'revealed')
            summary.revealed++;
        if (result.status === 'skipped')
            summary.skipped++;
    }
    return summary;
}
export const TRANSFER_GRAPH: BfsGraph = { directed: true, vertices: ['w', 'x', 'y', 'z'], adjacency: { w: ['x', 'y'], x: ['z'], y: ['z'], z: [] } };
export function bfsTransfer(): BfsPrediction {
    const trace = bfsTrace(TRANSFER_GRAPH, 'x'), final = trace.steps.at(-1)!;
    const distance = final.vertices.find(vertex => vertex.id === 'y')!.distance;
    return { kind: 'transfer', prompt: 'Different directed graph: w → x, w → y, x → z, y → z. Start at x. What is the final distance d[y]? Use ∞ if unreachable.',
        answer: Number.isFinite(distance) ? String(distance) : '∞', retry: 'Respect arrow directions. List what can be reached by following outgoing edges from x; use ∞ when no directed path exists.',
        explanation: `From x only x and z are reachable. There is no edge back to w, so y is unreachable and d[y] = ∞. A path from w to y does not imply a path from x to y.` };
}
