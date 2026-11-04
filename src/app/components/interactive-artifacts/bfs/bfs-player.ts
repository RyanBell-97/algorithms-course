import { bfsTrace, BfsGraph, BfsStep, BfsTrace } from './bfs-trace';
import { bfsCheckpoints, resolved, BfsPrediction, BfsResult, revealPrediction, answerPrediction } from './bfs-practice';
export interface BfsScheduler {
    setTimeout(callback: () => void, delay: number): unknown;
    clearTimeout(handle: unknown): void;
}
const defaultScheduler: BfsScheduler = {
    setTimeout: (callback, delay) => globalThis.setTimeout(callback, delay),
    clearTimeout: handle => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>)
};
/** Execution states never depend on playback speed. Epochs also reject already-queued stale callbacks. */
export class BfsPlayer {
    trace!: BfsTrace;
    questions!: ReadonlyMap<number, BfsPrediction>;
    results = new Map<number, BfsResult>();
    cursor = 0;
    speed = 1;
    guided = false;
    playing = false;
    viewedEnd = false;
    private epoch = 0;
    private timer: unknown = null;
    private disposed = false;
    constructor(graph: BfsGraph, source: string, private readonly onChange: (player: BfsPlayer) => void = () => { }, private readonly scheduler: BfsScheduler = defaultScheduler) { this.load(graph, source); }
    get step(): BfsStep { return this.trace.steps[this.cursor]; }
    get checkpoint(): BfsPrediction | undefined { return this.questions.get(this.cursor); }
    get done(): boolean { return this.cursor === this.trace.steps.length - 1; }
    get blocked(): boolean { return this.guided && !!this.checkpoint && !resolved(this.results.get(this.cursor)); }
    private notify(): void { if (!this.disposed)
        this.onChange(this); }
    private cancel(): void {
        this.epoch++;
        if (this.timer !== null)
            this.scheduler.clearTimeout(this.timer);
        this.timer = null;
    }
    pause(): void { this.cancel(); this.playing = false; this.notify(); }
    load(graph: BfsGraph, source: string): void {
        const trace = bfsTrace(graph, source); // Validate before changing a valid session.
        this.cancel();
        this.playing = false;
        this.trace = trace;
        this.questions = bfsCheckpoints(trace);
        this.cursor = 0;
        this.results = new Map();
        this.viewedEnd = false;
        this.notify();
    }
    reset(): void { this.load(this.trace.graph, this.trace.source); }
    private advance(): void {
        if (this.blocked || this.done)
            return;
        this.cursor++;
        if (this.done)
            this.viewedEnd = true;
    }
    next(): void { this.cancel(); this.playing = false; this.advance(); this.notify(); }
    private invalidateFromCursor(): void {
        for (const index of this.results.keys())
            if (index >= this.cursor)
                this.results.delete(index);
    }
    previous(): void {
        this.cancel();
        this.playing = false;
        this.cursor = Math.max(0, this.cursor - 1);
        this.invalidateFromCursor();
        this.notify();
    }
    setGuided(enabled: boolean): void {
        this.cancel();
        this.playing = false;
        if (enabled !== this.guided)
            this.invalidateFromCursor();
        this.guided = enabled;
        this.notify();
    }
    setSpeed(speed: number): void {
        if (![0.5, 1, 2].includes(speed))
            throw new Error('Unsupported playback speed.');
        this.speed = speed;
        this.cancel();
        if (this.playing)
            this.schedule();
        this.notify();
    }
    play(): void {
        if (this.disposed)
            return;
        this.cancel();
        this.playing = !this.blocked && !this.done;
        if (this.playing)
            this.schedule();
        this.notify();
    }
    private schedule(): void {
        const epoch = this.epoch;
        this.timer = this.scheduler.setTimeout(() => {
            if (epoch !== this.epoch || !this.playing || this.disposed)
                return;
            this.timer = null;
            this.advance();
            if (this.blocked || this.done)
                this.playing = false;
            else
                this.schedule();
            this.notify();
        }, 900 / this.speed);
    }
    answer(value: string): void {
        if (!this.guided || !this.checkpoint)
            return;
        this.results.set(this.cursor, answerPrediction(this.checkpoint, this.results.get(this.cursor), value));
        this.notify();
    }
    resolve(status: 'revealed' | 'skipped'): void {
        if (!this.guided || !this.checkpoint)
            return;
        this.results.set(this.cursor, revealPrediction(this.checkpoint, this.results.get(this.cursor), status));
        this.notify();
    }
    destroy(): void { this.cancel(); this.playing = false; this.disposed = true; }
}
