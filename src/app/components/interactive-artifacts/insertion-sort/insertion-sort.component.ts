import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, HostListener, inject, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { parseSortInput, SORT_CODE, SORT_PRESETS, SortItem } from './insertion-trace';
import { SortPlayer } from './insertion-player';
import { isResolved, practiceSummary, PredictionResult, resolveAnswer, submitAnswer, transferQuestion } from './insertion-practice';

@Component({
  selector: 'app-insertion-sort', standalone: true, imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './insertion-sort.component.html', styleUrls: ['./insertion-sort.component.scss']
})
export class InsertionSortComponent implements OnDestroy {
  private readonly cdr = inject(ChangeDetectorRef);
  @ViewChild('checkpointFeedback') private feedback?: ElementRef<HTMLElement>;
  positionAnswer = '';
  private lastCursor = -1;
  readonly player = new SortPlayer(SORT_PRESETS[2].values, model => {
    if (model.cursor !== this.lastCursor) { this.positionAnswer = ''; this.lastCursor = model.cursor; }
    this.cdr.markForCheck(); // Required for timer-driven updates in this OnPush child.
  });
  readonly pseudocode = SORT_CODE;
  readonly presets = SORT_PRESETS;
  readonly speeds = [0.5, 1, 2];
  presetId = 'random';
  input = '5 2 4 6 1 3';
  inputError = '';
  transfer = transferQuestion(this.player.trace.input);
  transferAnswer = '';
  transferResult?: PredictionResult;
  readonly isResolved = isResolved;
  get step() { return this.player.step; }
  get summary() { return practiceSummary(this.player.results); }
  get result() { return this.player.results.get(this.player.cursor); }
  get prefixEnd(): number {
    if (this.step.gap !== null) return 0;
    return this.player.done ? this.step.array.length : this.step.operation === 'place' ? this.step.j! : (this.step.j ?? 2) - 1;
  }
  get rawStorage(): string {
    return this.step.array.map((item, index) => `${item.value} (#${item.id})${index + 1 === this.step.gap ? ' [ignored gap]' : ''}`).join(', ');
  }
  cellLabel(item: SortItem, position: number): string {
    return `Position ${position}: ${this.step.gap === position ? 'logical gap' : `value ${item.value}, original identity #${item.id}`}${this.step.i === position ? ', scan i' : ''}${this.step.j === position ? ', outer j' : ''}${position <= this.prefixEnd ? ', sorted prefix' : ''}`;
  }
  preset(id: string): void {
    const preset = this.presets.find(preset => preset.id === id);
    if (preset) { this.load(preset.values); this.presetId = id; }
  }
  applyInput(): void {
    try { this.load(parseSortInput(this.input)); this.presetId = 'custom'; }
    catch (error) { this.player.pause(); this.inputError = (error as Error).message; }
  }
  private load(values: readonly number[]): void {
    this.player.load(values); this.input = values.join(' '); this.inputError = ''; this.positionAnswer = ''; this.resetTransfer();
  }
  restart(): void { this.player.reset(); this.positionAnswer = ''; this.resetTransfer(); }
  setGuided(enabled: boolean): void { this.positionAnswer = ''; this.player.setGuided(enabled); }
  answer(value: string): void { this.player.answer(value); this.feedback?.nativeElement.focus(); }
  resolve(status: 'revealed' | 'skipped'): void { this.player.resolve(status); this.feedback?.nativeElement.focus(); }
  private resetTransfer(): void {
    this.transfer = transferQuestion(this.player.trace.input); this.transferAnswer = ''; this.transferResult = undefined;
  }
  checkTransfer(): void { this.transferResult = submitAnswer(this.transfer, this.transferResult, this.transferAnswer); }
  revealTransfer(): void { this.transferResult = resolveAnswer(this.transfer, this.transferResult, 'revealed'); }
  @HostListener('document:visibilitychange') onVisibilityChange(): void { if (document.hidden) this.player.pause(); }
  ngOnDestroy(): void { this.player.destroy(); }
}
