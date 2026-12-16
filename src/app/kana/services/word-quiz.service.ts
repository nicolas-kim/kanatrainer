import { inject, Injectable, signal } from '@angular/core';

import { Word } from 'app/kana/models/word.model';
import { QuizEngine } from './quiz-engine';
import { WordLevelSelectionService } from './word-level-selection.service';
import { WordStatsService } from './word-stats.service';

@Injectable({ providedIn: 'root' })
export class WordQuizService {
  private readonly selection = inject(WordLevelSelectionService);
  private readonly stats = inject(WordStatsService);

  private readonly engine = new QuizEngine<Word>({
    pool: this.selection.activePool,
    keyOf: (w) => w.key,
    weightFor: (w) => this.stats.weightFor(w),
    recordResult: (w, ok) => this.stats.recordResult(w, ok),
    recentWindow: (n) => Math.max(1, Math.min(10, Math.floor(n / 2))),
  });

  private readonly _last = signal<{ word: Word; correct: boolean } | null>(null);

  readonly current = this.engine.current;
  readonly score = this.engine.score;
  readonly streak = this.engine.streak;
  /** The word answered or skipped most recently, for showing its reading and meaning. */
  readonly last = this._last.asReadonly();

  check(input: string): boolean {
    return this.engine.check(input);
  }

  isFinalAnswer(input: string): boolean {
    return this.engine.isFinalAnswer(input);
  }

  submit(input: string): boolean {
    const word = this.engine.current();
    const correct = this.engine.submit(input);
    if (word) {
      this._last.set({ word, correct });
    }
    return correct;
  }

  skip(): void {
    const word = this.engine.current();
    this.engine.skip();
    if (word) {
      this._last.set({ word, correct: false });
    }
  }
}
