import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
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

import { KanaChar } from 'app/kana/models/kana-char.model';
import { QuizService } from 'app/kana/services/quiz.service';
import { SettingsService } from 'app/kana/services/settings.service';
import { isComposing } from 'app/kana/utils/ime.util';

const REVEAL_DURATION_MS = 1500;

@Component({
  selector: 'kat-flashcard',
  imports: [TranslatePipe, ButtonModule, InputTextModule],
  templateUrl: './flashcard.component.html',
  styleUrl: './flashcard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FlashcardComponent {
  protected readonly quiz = inject(QuizService);
  protected readonly settings = inject(SettingsService);

  /** The char just missed or skipped, shown with its answer after the card advances. */
  protected readonly revealed = signal<KanaChar | null>(null);

  private readonly answerInput = viewChild<ElementRef<HTMLInputElement>>('answerInput');
  private revealTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.revealTimer));

    // A new question (submit, skip or pool redraw) never inherits the previous card's text.
    effect(() => {
      this.quiz.current();
      const input = untracked(this.answerInput);
      if (input) {
        input.nativeElement.value = '';
      }
    });

    // Focus only when the input appears (first render, or a question after the empty state).
    // Pool-driven redraws keep the same input and must leave focus where the user is (the grid).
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
    const value = input.value;
    if (isComposing(event) || value.trim() === '') {
      return;
    }
    const answered = this.quiz.current()?.char;
    const correct = this.quiz.submit(value);
    input.value = '';
    if (answered && !correct) {
      this.reveal(answered);
    }
  }

  protected onSkip(): void {
    const missed = this.quiz.current()?.char;
    this.quiz.skip();
    if (missed) {
      this.reveal(missed);
    }
    this.answerInput()?.nativeElement.focus();
  }

  private reveal(char: KanaChar): void {
    clearTimeout(this.revealTimer);
    this.revealed.set(char);
    this.revealTimer = setTimeout(() => this.revealed.set(null), REVEAL_DURATION_MS);
  }
}
