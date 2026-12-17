import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';

import { KanjiDataService } from 'app/kana/services/kanji-data.service';
import { KanjiLessonSelectionService } from 'app/kana/services/kanji-lesson-selection.service';
import { KanjiQuizService } from 'app/kana/services/kanji-quiz.service';
import { dropLineBreaks, isLineBreak } from 'app/kana/utils/answer-field.util';
import { isComposing } from 'app/kana/utils/ime.util';
import { KanjiMeaningComponent } from '../kanji-meaning/kanji-meaning.component';

@Component({
  selector: 'kat-kanji-card',
  imports: [TranslatePipe, ButtonModule, InputTextModule, KanjiMeaningComponent],
  templateUrl: './kanji-card.component.html',
  styleUrl: './kanji-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KanjiCardComponent {
  protected readonly quiz = inject(KanjiQuizService);
  private readonly selection = inject(KanjiLessonSelectionService);
  private readonly data = inject(KanjiDataService);

  private readonly answerInput = viewChild<ElementRef<HTMLTextAreaElement>>('answerInput');

  // The answer whose card was closed; the next answer is a new object, so its card shows again.
  private readonly dismissed = signal<ReturnType<KanjiQuizService['last']>>(null);

  protected readonly shownLast = computed(() => {
    const last = this.quiz.last();
    return last === this.dismissed() ? null : last;
  });

  /** Why there is no question: nothing selected, data still loading, or data that failed. */
  protected readonly emptyMessage = computed(() => {
    const levels = this.selection.activeLevels();
    if (levels.length === 0) {
      return 'kanji.emptyState';
    }
    const statuses = [this.data.indexStatus(), ...levels.map((l) => this.data.levelStatus(l))];
    if (statuses.some((s) => s === 'loading' || s === 'idle')) {
      return 'kanji.loadingState';
    }
    if (statuses.includes('error')) {
      return 'kanji.errorState';
    }
    return 'kanji.emptyState';
  });

  protected readonly parts = computed(() => {
    const question = this.quiz.current();
    if (!question) {
      return null;
    }
    const [start, end] = question.target;
    return {
      before: question.text.slice(0, start),
      target: question.text.slice(start, end),
      after: question.text.slice(end),
    };
  });

  constructor() {
    // A new question never inherits the previous question's text.
    effect(() => {
      this.quiz.current();
      const input = untracked(this.answerInput);
      if (input) {
        input.nativeElement.value = '';
      }
    });

    // Focus only when the input appears (first render, or a question after the empty state).
    effect(() => this.answerInput()?.nativeElement.focus());
  }

  protected onInput(input: HTMLTextAreaElement, event: Event): void {
    if (isComposing(event)) {
      return;
    }
    dropLineBreaks(input);
    if (this.quiz.isFinalAnswer(input.value)) {
      this.quiz.submit(input.value);
      input.value = '';
    }
  }

  /** The keyboard's action key can insert a line without a keydown Enter (Android). */
  protected onBeforeInput(input: HTMLTextAreaElement, event: Event): void {
    if (isLineBreak(event)) {
      this.onEnter(input, event);
    }
  }

  protected onEnter(input: HTMLTextAreaElement, event: Event): void {
    // The Enter that confirms an IME composition belongs to the IME.
    if (isComposing(event)) {
      return;
    }
    event.preventDefault();
    if (input.value.trim() === '') {
      return;
    }
    this.quiz.submit(input.value);
    input.value = '';
  }

  protected onCloseMeaning(): void {
    this.dismissed.set(this.quiz.last());
    this.answerInput()?.nativeElement.focus();
  }

  protected onSkip(): void {
    this.quiz.skip();
    this.answerInput()?.nativeElement.focus();
  }
}
