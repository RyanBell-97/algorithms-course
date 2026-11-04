import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, HostListener, inject, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BFS_CODE, BFS_PRESETS, BfsPreset, currentPath } from './bfs-trace';
import { BfsPlayer } from './bfs-player';
import { answerPrediction, bfsSummary, bfsTransfer, BfsResult, resolved, revealPrediction } from './bfs-practice';
@Component({ selector: 'app-bfs', standalone: true, imports: [CommonModule, FormsModule], changeDetection: ChangeDetectionStrategy.OnPush,
    templateUrl: './bfs.component.html', styleUrls: ['./bfs.component.scss'] })
export class BfsComponent implements OnDestroy {
    private readonly cdr = inject(ChangeDetectorRef);
    @ViewChild('predictionFeedback')
    private feedback?: ElementRef<HTMLElement>;
    answer = '';
    private lastCursor = -1;
    readonly player = new BfsPlayer(BFS_PRESETS[0], 's', model => {
        if (model.cursor !== this.lastCursor) {
            this.answer = '';
            this.lastCursor = model.cursor;
        }
        this.cdr.markForCheck();
    });
    readonly presets = BFS_PRESETS;
    readonly code = BFS_CODE;
    readonly speeds = [0.5, 1, 2];
    readonly Infinity = Number.POSITIVE_INFINITY;
    preset: BfsPreset = BFS_PRESETS[0];
    target = 'f';
    readonly transfer = bfsTransfer();
    transferAnswer = '';
    transferResult?: BfsResult;
    readonly resolved = resolved;
    get step() { return this.player.step; }
    get path() { return currentPath(this.step, this.player.trace.source, this.target); }
    get summary() { return bfsSummary(this.player.results); }
    get result() { return this.player.results.get(this.player.cursor); }
    get lineLabel() { const lines = this.step.lines; return lines.length > 1 ? `Grouped rows ${lines[0]}–${lines.at(-1)}` : `Row ${lines[0] === 0 ? 'header' : lines[0]}`; }
    get edges() {
        const graph = this.player.trace.graph;
        return graph.vertices.flatMap((from, i) => graph.adjacency[from].filter(to => graph.directed || i <= graph.vertices.indexOf(to)).map(to => {
            const a = this.preset.positions[from], b = this.preset.positions[to], length = Math.hypot(b.x - a.x, b.y - a.y), offset = 27;
            const x1 = a.x + (b.x - a.x) * offset / length, y1 = a.y + (b.y - a.y) * offset / length, x2 = b.x - (b.x - a.x) * offset / length, y2 = b.y - (b.y - a.y) * offset / length;
            return { from, to, x1, y1, x2, y2 };
        }));
    }
    isActiveEdge(from: string, to: string): boolean { return !!this.step.edge && ((this.step.edge.from === from && this.step.edge.to === to) || (!this.player.trace.graph.directed && this.step.edge.from === to && this.step.edge.to === from)); }
    isPathEdge(from: string, to: string): boolean {
        const path = this.path.vertices;
        return path.some((id, i) => i > 0 && ((path[i - 1] === from && id === to) || (!this.player.trace.graph.directed && path[i - 1] === to && id === from)));
    }
    changePreset(id: string): void {
        const preset = this.presets.find(preset => preset.id === id);
        if (!preset)
            return;
        this.player.load(preset, preset.vertices[0]);
        this.preset = preset;
        this.target = preset.vertices.at(-1)!;
        this.resetAnswers();
    }
    changeSource(source: string): void { this.player.load(this.preset, source); this.resetAnswers(); }
    changeTarget(target: string): void { this.player.pause(); this.target = target; }
    private resetAnswers(): void { this.answer = ''; this.transferAnswer = ''; this.transferResult = undefined; }
    restart(): void { this.player.reset(); this.resetAnswers(); }
    guided(enabled: boolean): void { this.answer = ''; this.player.setGuided(enabled); }
    check(): void { this.player.answer(this.answer); this.feedback?.nativeElement.focus(); }
    resolve(status: 'revealed' | 'skipped'): void { this.player.resolve(status); this.feedback?.nativeElement.focus(); }
    checkTransfer(): void { this.transferResult = answerPrediction(this.transfer, this.transferResult, this.transferAnswer); }
    revealTransfer(): void { this.transferResult = revealPrediction(this.transfer, this.transferResult, 'revealed'); }
    @HostListener('document:visibilitychange')
    visibility(): void { if (document.hidden)
        this.player.pause(); }
    ngOnDestroy(): void { this.player.destroy(); }
}
