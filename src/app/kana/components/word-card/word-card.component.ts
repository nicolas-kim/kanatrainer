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

import { SettingsService } from 'app/kana/services/settings.service';
import { WordQuizService } from 'app/kana/services/word-quiz.service';
import { isComposing } from 'app/kana/utils/ime.util';

@Component({
  selector: 'kat-word-card',
  imports: [TranslatePipe, ButtonModule, InputTextModule],
  templateUrl: './word-card.component.html',
  styleUrl: './word-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WordCardComponent {
  protected readonly quiz = inject(WordQuizService);
  protected readonly settings = inject(SettingsService);

  private readonly answerInput = viewChild<ElementRef<HTMLInputElement>>('answerInput');

  // The answer whose card was closed; the next answer is a new object, so its card shows again.
  private readonly dismissed = signal<ReturnType<WordQuizService['last']>>(null);

  protected readonly shownLast = computed(() => {
    const last = this.quiz.last();
    return last === this.dismissed() ? null : last;
  });

  constructor() {
    // A new word never inherits the previous word's text.
    effect(() => {
      this.quiz.current();
      const input = untracked(this.answerInput);
      if (input) {
        input.nativeElement.value = '';
      }
    });

    // Focus only when the input appears (first render, or a word after the empty state).
    effect(() => this.answerInput()?.nativeElement.focus());
  }

  protected onInput(input: HTMLInputElement, event: Event): void {
    if (isComposing(event)) {
      return;
    }
    if (this.quiz.isFinalAnswer(input.value)) {
      this.quiz.submit(input.value);
      input.value = '';
    }
  }

  protected onEnter(input: HTMLInputElement, event: Event): void {
    if (isComposing(event) || input.value.trim() === '') {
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
