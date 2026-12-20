import { CommonModule } from '@angular/common';
import { afterNextRender, ChangeDetectorRef, Component, HostListener, Injector, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { COURSE } from '../course';
import { Lesson, PracticeQuestion, RichLessonBlock, Unit } from '../course.models';
import { FormulaRendererComponent } from '../components/formula-renderer/formula-renderer.component';
import { MathTextComponent } from '../components/math-text/math-text.component';
import { DerivationComponent } from '../components/derivation/derivation.component';
import { StudyTableComponent } from '../components/study-table/study-table.component';
import { AlgoDsArtifactsComponent } from '../components/interactive-artifacts/algo-ds-artifacts/algo-ds-artifacts.component';
import { ThemeService } from '../theme.service';

interface QuestionState {
  selected: number | null;
  checked: boolean;
}

const COMPLETION_KEY = 'algorithms-course.completed-lessons.v1';

@Component({
  selector: 'app-course-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    FormulaRendererComponent,
    MathTextComponent,
    DerivationComponent,
    StudyTableComponent,
    AlgoDsArtifactsComponent
  ],
  templateUrl: './course-page.component.html',
  styleUrl: './course-page.component.scss'
})
export class CoursePageComponent implements OnInit, OnDestroy {
  readonly course = COURSE;
  readonly flatLessons = this.course.units.flatMap((unit) =>
    unit.lessons.map((lesson) => ({ lesson, unit }))
  );

  unit: Unit = this.course.units[0];
  lesson: Lesson = this.unit.lessons[0];
  currentIndex = 0;
  searchTerm = '';
  menuOpen = false;
  isNarrow = window.matchMedia('(max-width: 1000px)').matches;
  lessonSections: { id: string; text: string }[] = [];
  activeSection = '';
  completed = new Set<string>();
  expandedUnits = new Set<number>([0]);
  questionStates: Record<string, QuestionState> = {};

  private routeSubscription?: Subscription;
  private svgCache = new Map<string, SafeHtml>();
  private previousOverflow: string | null = null;
  private sectionFrame = 0;
  private navigationFrame = 0;
  private focusFrame = 0;
  private focusGeneration = 0;
  private destroyed = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private sanitizer: DomSanitizer,
    private changeDetector: ChangeDetectorRef,
    private injector: Injector,
    readonly appearance: ThemeService
  ) {}

  ngOnInit(): void {
    this.completed = this.readCompletion();
    this.routeSubscription = this.route.paramMap.subscribe((params) => {
      const requestedId = params.get('id') || this.flatLessons[0].lesson.id;
      const index = this.flatLessons.findIndex(({ lesson }) => lesson.id === requestedId);
      if (index < 0) {
        void this.router.navigate(['/']);
        return;
      }

      this.currentIndex = index;
      this.lesson = this.flatLessons[index].lesson;
      this.unit = this.flatLessons[index].unit;
      this.expandedUnits = new Set([this.course.units.indexOf(this.unit)]);
      this.questionStates = {};
      const fromDrawer = this.menuOpen;
      this.closeMenu(false);
      this.lessonSections = this.lesson.richContent.flatMap((block, i) =>
        block.type === 'heading' && block.level !== 3 ? [{ id: this.sectionId(i), text: block.text || '' }] : []
      );
      if (this.lesson.practice?.length) {
        this.lessonSections.push({ id: 'knowledge-check', text: 'Knowledge check' });
      }
      this.activeSection = this.lessonSections[0]?.id || '';
      document.title = `${this.lesson.title} · Proof & Process`;
      cancelAnimationFrame(this.navigationFrame);
      this.navigationFrame = requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
      if (fromDrawer) this.focusAfterRender(() => document.querySelector<HTMLElement>('.lesson-hero h1')?.focus({ preventScroll: true }));
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.routeSubscription?.unsubscribe();
    this.closeMenu(false);
    cancelAnimationFrame(this.sectionFrame);
    cancelAnimationFrame(this.navigationFrame);
    cancelAnimationFrame(this.focusFrame);
  }

  get previousLesson(): Lesson | null {
    return this.flatLessons[this.currentIndex - 1]?.lesson ?? null;
  }

  get nextLesson(): Lesson | null {
    return this.flatLessons[this.currentIndex + 1]?.lesson ?? null;
  }

  get completionPercent(): number {
    return Math.round((this.completed.size / this.flatLessons.length) * 100);
  }

  get estimatedMinutes(): number {
    return this.lesson.estimatedMinutes || this.lesson.durationMinutes || 0;
  }

  get currentUnitIndex(): number {
    return this.course.units.indexOf(this.unit);
  }

  get usesStudyLayout(): boolean {
    return this.unit.id === 'algods-u1' || this.unit.id === 'algods-u2';
  }

  toggleUnit(unitIndex: number): void {
    const next = new Set(this.expandedUnits);
    if (next.has(unitIndex)) {
      next.delete(unitIndex);
    } else {
      next.add(unitIndex);
    }
    this.expandedUnits = next;
  }

  toggleMenu(): void {
    if (this.menuOpen) {
      this.closeMenu();
    } else if (this.isNarrow) {
      this.menuOpen = true;
      this.previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      this.focusAfterRender(() => {
        if (!this.menuOpen) return;
        document.querySelector<HTMLInputElement>('.course-search input')?.focus({ preventScroll: true });
        const navigation = document.querySelector<HTMLElement>('.unit-list');
        const activeLesson = document.querySelector<HTMLElement>('.unit-list a.is-active');
        if (!navigation || !activeLesson) return;
        const navigationBox = navigation.getBoundingClientRect();
        const lessonBox = activeLesson.getBoundingClientRect();
        navigation.scrollTop += lessonBox.top - navigationBox.top
          - (navigation.clientHeight - lessonBox.height) / 2;
      });
    }
  }

  closeMenu(restoreFocus = true): void {
    this.focusGeneration++;
    const wasOpen = this.menuOpen;
    this.menuOpen = false;
    if (this.previousOverflow !== null) {
      document.body.style.overflow = this.previousOverflow;
      this.previousOverflow = null;
    }
    if (wasOpen && restoreFocus) {
      this.focusAfterRender(() => document.querySelector<HTMLElement>('.menu-button')?.focus({ preventScroll: true }));
    }
  }

  private focusAfterRender(action: () => void): void {
    const generation = ++this.focusGeneration;
    afterNextRender(() => {
      // The drawer's visibility transition must also reach its visible frame.
      cancelAnimationFrame(this.focusFrame);
      this.focusFrame = requestAnimationFrame(() => {
        if (!this.destroyed && generation === this.focusGeneration) action();
      });
    }, { injector: this.injector });
  }

  @HostListener('window:resize')
  onResize(): void {
    this.isNarrow = window.matchMedia('(max-width: 1000px)').matches;
    if (!this.isNarrow && this.menuOpen) this.closeMenu(false);
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (this.isNarrow && !this.menuOpen) this.toggleMenu();
      else document.querySelector<HTMLInputElement>('.course-search input')?.focus();
    }
    if (!this.menuOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeMenu();
    } else if (event.key === 'Tab') {
      const elements = Array.from(document.querySelectorAll<HTMLElement>(
        '.course-sidebar a[href], .course-sidebar button:not(:disabled), .course-sidebar input'
      )).filter((element) => element.getClientRects().length > 0);
      const first = elements[0];
      const last = elements.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first?.focus();
      }
    }
  }

  sectionId(index: number): string { return `lesson-section-${index}`; }

  goToSection(event: Event, id: string): void {
    event.preventDefault();
    const section = document.getElementById(id);
    if (!section) return;
    this.activeSection = id;
    section.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    section.focus({ preventScroll: true });
  }

  skipToLesson(event: Event): void { this.goToSection(event, 'lesson-content'); }

  @HostListener('window:scroll')
  onScroll(): void {
    if (this.sectionFrame) return;
    this.sectionFrame = requestAnimationFrame(() => {
      this.sectionFrame = 0;
      let current = this.lessonSections[0]?.id || '';
      for (const section of this.lessonSections) {
        if ((document.getElementById(section.id)?.getBoundingClientRect().top ?? Infinity) <= 140) current = section.id;
      }
      if (current !== this.activeSection) {
        this.activeSection = current;
        this.changeDetector.markForCheck();
      }
    });
  }

  get hasSearchResults(): boolean { return this.course.units.some((unit) => this.hasVisibleLessons(unit)); }

  isUnitExpanded(unitIndex: number): boolean {
    return !!this.searchTerm.trim() || this.expandedUnits.has(unitIndex);
  }

  unitCompletedCount(unit: Unit): number {
    return unit.lessons.filter((lesson) => this.completed.has(lesson.id)).length;
  }

  twoDigit(value: number): string {
    return value.toString().padStart(2, '0');
  }

  visibleLessons(unit: Unit): Lesson[] {
    const query = this.searchTerm.trim().toLocaleLowerCase();
    if (!query) return unit.lessons;
    return unit.lessons.filter((lesson) =>
      `${unit.title} ${lesson.title} ${lesson.summary}`.toLocaleLowerCase().includes(query)
    );
  }

  hasVisibleLessons(unit: Unit): boolean {
    return this.visibleLessons(unit).length > 0;
  }

  isCompleted(lessonId = this.lesson.id): boolean {
    return this.completed.has(lessonId);
  }

  toggleComplete(): void {
    if (this.completed.has(this.lesson.id)) {
      this.completed.delete(this.lesson.id);
    } else {
      this.completed.add(this.lesson.id);
    }
    this.completed = new Set(this.completed);
    localStorage.setItem(COMPLETION_KEY, JSON.stringify([...this.completed]));
  }

  selectAnswer(question: PracticeQuestion, answerIndex: number): void {
    if (this.questionStates[question.id]?.checked) return;
    this.questionStates[question.id] = { selected: answerIndex, checked: false };
  }

  checkAnswer(question: PracticeQuestion): void {
    const state = this.questionStates[question.id];
    if (!state || state.selected === null) return;
    this.questionStates[question.id] = { ...state, checked: true };
  }

  retryAnswer(question: PracticeQuestion): void {
    this.questionStates[question.id] = { selected: null, checked: false };
  }

  questionState(questionId: string): QuestionState {
    return this.questionStates[questionId] ?? { selected: null, checked: false };
  }

  calloutClass(tone?: RichLessonBlock['tone']): string {
    return `rich-callout--${tone || 'tip'}`;
  }

  trustedSvg(svg?: string): SafeHtml {
    if (!svg) return '';
    const cached = this.svgCache.get(svg);
    if (cached) return cached;
    const safe = this.sanitizer.bypassSecurityTrustHtml(svg);
    this.svgCache.set(svg, safe);
    return safe;
  }

  private readCompletion(): Set<string> {
    try {
      const stored = JSON.parse(localStorage.getItem(COMPLETION_KEY) || '[]');
      if (!Array.isArray(stored)) return new Set();
      const validIds = new Set(this.flatLessons.map(({ lesson }) => lesson.id));
      return new Set(stored.filter((id): id is string => typeof id === 'string' && validIds.has(id)));
    } catch {
      return new Set();
    }
  }
}
