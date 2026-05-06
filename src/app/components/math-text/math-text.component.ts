import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges } from '@angular/core';

interface MathPart {
  kind: 'text' | 'math' | 'fraction';
  value?: string;
  sign?: string;
  numerator?: string;
  denominator?: string;
}

@Component({
  selector: 'app-math-text',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './math-text.component.html',
  styleUrls: ['./math-text.component.scss']
})
export class MathTextComponent implements OnChanges {
  @Input() text: string | number | boolean | string[] | null | undefined = '';

  parts: MathPart[] = [];

  ngOnChanges(): void {
    this.parts = this.parse(this.stringify(this.text));
  }

  stringify(value: string | number | boolean | string[] | null | undefined): string {
    if (Array.isArray(value)) return value.join('، ');
    if (typeof value === 'boolean') return value ? 'صح' : 'خطأ';
    if (value === null || value === undefined) return '';
    return String(value);
  }

  parse(text: string): MathPart[] {
    const parts: MathPart[] = [];
    const normalizedText = text.replace(/−/g, '-');
    const fractionPattern = /\{\{frac:([^:}]+):([^}]+)\}\}|(^|[^\p{L}\p{N}_:/.-])([+-]?(?:\d+(?:\^\d+)?|[A-Za-z]+))\s*\/\s*([+-]?(?:\d+(?:\^\d+)?|[A-Za-z]+))(?=$|[^\p{L}\p{N}_:/.-]|\.(?!\d))/gu;
    let cursor = 0;
    let match: RegExpExecArray | null;

    while ((match = fractionPattern.exec(normalizedText)) !== null) {
      const full = match[0];
      const prefix = match[3] || '';

      this.pushTextParts(parts, normalizedText.slice(cursor, match.index));
      if (prefix) this.pushTextParts(parts, prefix);

      const numerator = match[1] ?? match[4];
      const denominator = match[2] ?? match[5];
      parts.push(this.buildFraction(numerator, denominator));

      cursor = match.index + full.length;
    }

    this.pushTextParts(parts, normalizedText.slice(cursor));
    return parts.filter((part) => part.kind !== 'text' || part.value !== '');
  }

  pushTextParts(parts: MathPart[], text: string): void {
    if (!text) return;
    const mathPattern = /(?:[A-Za-z∠Δ()\[\]{}+\-−×÷=<>≤≥^°]|\d)(?:[\dA-Za-z∠Δ()\[\]{}+\-−×÷=<>≤≥^°.,]|\s(?=[\dA-Za-z∠Δ()\[\]{}+\-−×÷=<>≤≥^°]))*/gu;
    let cursor = 0;
    let match: RegExpExecArray | null;

    while ((match = mathPattern.exec(text)) !== null) {
      const value = match[0];
      parts.push({ kind: 'text', value: text.slice(cursor, match.index) });
      parts.push({ kind: 'math', value });
      cursor = match.index + value.length;
    }

    parts.push({ kind: 'text', value: text.slice(cursor) });
  }

  buildFraction(rawNumerator: string, rawDenominator: string): MathPart {
    let numerator = rawNumerator.trim();
    let denominator = rawDenominator.trim();
    let negative = false;

    if (numerator.startsWith('-')) {
      negative = !negative;
      numerator = numerator.slice(1);
    } else if (numerator.startsWith('+')) {
      numerator = numerator.slice(1);
    }

    if (denominator.startsWith('-')) {
      negative = !negative;
      denominator = denominator.slice(1);
    } else if (denominator.startsWith('+')) {
      denominator = denominator.slice(1);
    }

    return {
      kind: 'fraction',
      sign: negative ? '-' : '',
      numerator,
      denominator
    };
  }
}
