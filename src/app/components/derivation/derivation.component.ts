import { Component, computed, input, OnDestroy } from '@angular/core';
import { RichLessonBlock } from '../../course.models';
import { FormulaRendererComponent } from '../formula-renderer/formula-renderer.component';
import { MathTextComponent } from '../math-text/math-text.component';

@Component({
  selector: 'app-derivation',
  standalone: true,
  imports: [FormulaRendererComponent, MathTextComponent],
  templateUrl: './derivation.component.html',
  styleUrl: './derivation.component.scss'
})
export class DerivationComponent implements OnDestroy {
  readonly block = input.required<RichLessonBlock>();
  showNotes = true;
  readonly listing = computed(() => (this.block().lines ?? []).map(({ code, note }) => {
    const body = code.trimStart();
    return {
      note,
      indent: (code.length - body.length) / 2,
      tokens: body.split(/(\b(?:for|each|to|in|while|and|if|else|return|NIL|infinity|true|false)\b)/)
    };
  }));
  copied = false;
  manualCopy = '';
  private reset?: ReturnType<typeof setTimeout>;

  private copyText(): string {
    const { lines, steps, title } = this.block();
    if (lines) return [title, ...lines.map(line => '  ' + line.code)].join('\n');
    const equations = (steps ?? []).map(step => step.latex).join(' \\\\\n');
    return '\\begin{gathered}\n' + equations + '\n\\end{gathered}';
  }

  async copy(): Promise<void> {
    const text = this.copyText();
    try {
      await navigator.clipboard.writeText(text);
      this.manualCopy = '';
      this.copied = true;
      clearTimeout(this.reset);
      this.reset = setTimeout(() => this.copied = false, 2000);
    } catch {
      this.manualCopy = text;
    }
  }

  ngOnDestroy(): void {
    clearTimeout(this.reset);
  }
}
