import { Component, Input, OnDestroy } from '@angular/core';
import { DerivationStep } from '../../course.models';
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
  @Input({ required: true }) title = '';
  @Input({ required: true }) steps: DerivationStep[] = [];
  copied = false;
  manualCopy = '';
  private reset?: ReturnType<typeof setTimeout>;

  async copy(): Promise<void> {
    const lines = this.steps.map(step => step.latex).join(' \\\\\n');
    const latex = '\\begin{gathered}\n' + lines + '\n\\end{gathered}';
    try {
      await navigator.clipboard.writeText(latex);
      this.manualCopy = '';
      this.copied = true;
      clearTimeout(this.reset);
      this.reset = setTimeout(() => this.copied = false, 2000);
    } catch {
      this.manualCopy = latex;
    }
  }

  ngOnDestroy(): void {
    clearTimeout(this.reset);
  }
}
