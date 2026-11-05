import { Injectable, signal } from '@angular/core';

type Theme = 'dark' | 'light';

declare global {
  interface Window {
    courseTheme: { readonly current: Theme; set(theme: Theme): void };
  }
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly currentTheme = signal<Theme>(window.courseTheme.current);
  readonly theme = this.currentTheme.asReadonly();

  toggle(): void {
    const next = this.currentTheme() === 'dark' ? 'light' : 'dark';
    window.courseTheme.set(next);
    this.currentTheme.set(next);
  }
}
