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

import { KanaWordMeaningComponent } from 'app/kana/components/kana-word-meaning/kana-word-meaning.component';
import { SettingsService } from 'app/kana/services/settings.service';
import { KanaWordQuizService } from 'app/kana/services/kana-word-quiz.service';
import { dropLineBreaks, isLineBreak } from 'app/kana/utils/answer-field.util';
import { isComposing } from 'app/kana/utils/ime.util';

@Component({
  selector: 'kat-kana-word-card',
  imports: [TranslatePipe, ButtonModule, InputTextModule, KanaWordMeaningComponent],
  templateUrl: './kana-word-card.component.html',
  styleUrl: './kana-word-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KanaWordCardComponent {
  protected readonly quiz = inject(KanaWordQuizService);
  protected readonly settings = inject(SettingsService);

  private readonly answerInput = viewChild<ElementRef<HTMLTextAreaElement>>('answerInput');

  // The answer whose card was closed; the next answer is a new object, so its card shows again.
  private readonly dismissed = signal<ReturnType<KanaWordQuizService['last']>>(null);

  protected readonly shownLast = computed(() => {
    const last = this.quiz.last();
    return last === this.dismissed() ? null : last;
  });

  /** The word as one practice square per kana; a small kana or ー gets its own square. */
  protected readonly cells = computed(() => [...(this.quiz.current()?.kana ?? '')]);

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
