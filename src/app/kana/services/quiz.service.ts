import { effect, inject, Injectable, signal, untracked } from '@angular/core';

import { KanaChar } from 'app/kana/models/kana-char.model';
import { QuizQuestion } from 'app/kana/models/quiz-question.model';
import { KanaSelectionService } from './kana-selection.service';
import { SrsStatsService } from './srs-stats.service';

/** NFKC folds full-width romaji (ｓｈｉ) and the ideographic space to ASCII. */
const normalize = (input: string): string => input.normalize('NFKC').trim().toLowerCase();

@Injectable({ providedIn: 'root' })
export class QuizService {
  private readonly selection = inject(KanaSelectionService);
  private readonly stats = inject(SrsStatsService);

  private readonly _current = signal<QuizQuestion | null>(null);
  private readonly _score = signal(0);
  private readonly _streak = signal(0);
  private readonly _seen = signal(0);

  readonly current = this._current.asReadonly();
  readonly score = this._score.asReadonly();
  readonly streak = this._streak.asReadonly();
  readonly seen = this._seen.asReadonly();

  constructor() {
    // Depends only on the pool: `current` is read untracked, and next() only runs when the
    // question is missing or stale, so the signal write inside cannot re-trigger the effect.
    effect(() => {
      const pool = this.selection.activePool();
      untracked(() => {
        const char = this._current()?.char;
        if (pool.length === 0) {
          this._current.set(null);
        } else if (!char || !pool.some((c) => c.glyph === char.glyph)) {
          this.next();
        }
      });
    });
  }

  next(): void {
    const pool = this.selection.activePool();
    if (pool.length === 0) {
      this._current.set(null);
      return;
    }
    const previous = this._current()?.char;
    const candidates = pool.length > 1 ? pool.filter((c) => c.glyph !== previous?.glyph) : pool;
    this._current.set({ char: this.pickWeighted(candidates) });
  }

  check(input: string): boolean {
    const char = this._current()?.char;
    const answer = normalize(input);
    return !!char && answer !== '' && char.romaji.includes(answer);
  }

  /**
   * True when the input is correct and no other accepted spelling of the current char extends
   * it, so it can be auto-submitted while typing. For ん, 'n' waits: 'nn' is also accepted.
   */
  isFinalAnswer(input: string): boolean {
    const char = this._current()?.char;
    const answer = normalize(input);
    return (
      !!char && this.check(answer) && !char.romaji.some((r) => r !== answer && r.startsWith(answer))
    );
  }

  submit(input: string): boolean {
    const char = this._current()?.char;
    if (!char) {
      return false;
    }
    const correct = this.check(input);
    this.stats.recordResult(char, correct);
    this._seen.update((n) => n + 1);
    if (correct) {
      this._score.update((n) => n + 1);
      this._streak.update((n) => n + 1);
    } else {
      this._streak.set(0);
    }
    this.next();
    return correct;
  }

  skip(): void {
    const char = this._current()?.char;
    if (!char) {
      return;
    }
    this.stats.recordResult(char, false);
    this._streak.set(0);
    this._seen.update((n) => n + 1);
    this.next();
  }

  private pickWeighted(candidates: KanaChar[]): KanaChar {
    const weights = candidates.map((c) => this.stats.weightFor(c));
    const total = weights.reduce((sum, w) => sum + w, 0);
    let threshold = Math.random() * total;
    for (let i = 0; i < candidates.length; i++) {
      threshold -= weights[i];
      if (threshold < 0) {
        return candidates[i];
      }
    }
    return candidates[candidates.length - 1];
  }
}
