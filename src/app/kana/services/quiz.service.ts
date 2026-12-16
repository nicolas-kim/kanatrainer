import { computed, inject, Injectable } from '@angular/core';

import { KanaChar } from 'app/kana/models/kana-char.model';
import { QuizQuestion } from 'app/kana/models/quiz-question.model';
import { KanaSelectionService } from './kana-selection.service';
import { QuizEngine } from './quiz-engine';
import { SrsStatsService } from './srs-stats.service';

@Injectable({ providedIn: 'root' })
export class QuizService {
  private readonly selection = inject(KanaSelectionService);
  private readonly stats = inject(SrsStatsService);

  private readonly engine = new QuizEngine<KanaChar>({
    pool: this.selection.activePool,
    keyOf: (c) => c.glyph,
    weightFor: (c) => this.stats.weightFor(c),
    recordResult: (c, ok) => this.stats.recordResult(c, ok),
    recentWindow: () => 1,
  });

  // computed keeps the question's identity while the engine's item is unchanged.
  readonly current = computed<QuizQuestion | null>(() => {
    const char = this.engine.current();
    return char ? { char } : null;
  });
  readonly score = this.engine.score;
  readonly streak = this.engine.streak;
  readonly seen = this.engine.seen;

  next(): void {
    this.engine.next();
  }

  check(input: string): boolean {
    return this.engine.check(input);
  }

  isFinalAnswer(input: string): boolean {
    return this.engine.isFinalAnswer(input);
  }

  submit(input: string): boolean {
    return this.engine.submit(input);
  }

  skip(): void {
    this.engine.skip();
  }
}
