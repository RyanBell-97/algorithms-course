import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RichLessonBlock } from '../../course.models';
import { MathTextComponent } from '../math-text/math-text.component';

@Component({
  selector: 'app-study-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [MathTextComponent],
  templateUrl: './study-table.component.html',
  styleUrl: './study-table.component.scss'
})
export class StudyTableComponent {
  @Input({ required: true }) block!: RichLessonBlock;
  @Input({ required: true }) captionId = '';
  practicing = false;
  readonly revealed = new Set<number>();

  togglePractice(): void {
    this.practicing = !this.practicing;
    this.revealed.clear();
  }

  toggleRow(index: number): void {
    if (this.revealed.has(index)) this.revealed.delete(index);
    else this.revealed.add(index);
  }
}
