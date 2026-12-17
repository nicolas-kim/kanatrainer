import { computed, inject, Injectable, signal } from '@angular/core';

import { KanjiQuestion } from 'app/kana/models/kanji-question.model';
import { KanjiLessonSelectionService } from './kanji-lesson-selection.service';
import { KanjiStatsService } from './kanji-stats.service';
import { QuizEngine } from './quiz-engine';

@Injectable({ providedIn: 'root' })
export class KanjiQuizService {
  private readonly selection = inject(KanjiLessonSelectionService);
  private readonly stats = inject(KanjiStatsService);

  private readonly countPerKanji = computed(() => {
    const counts = new Map<string, number>();
    for (const q of this.selection.activePool()) {
      counts.set(q.kanji, (counts.get(q.kanji) ?? 0) + 1);
    }
    return counts;
  });

  private readonly engine = new QuizEngine<KanjiQuestion>({
    pool: this.selection.activePool,
    keyOf: (q) => q.id,
    // each kanji keeps its SRS weight in total, however many questions it has
    weightFor: (q) => this.stats.weightFor(q) / (this.countPerKanji().get(q.kanji) ?? 1),
    recordResult: (q, ok) => this.stats.recordResult(q, ok),
    recentWindow: (n) => Math.max(1, Math.min(10, Math.floor(n / 2))),
    // Romaji, or the reading itself typed in kana (a Japanese keyboard); readings are hiragana.
    answersOf: (q) => [...q.romaji, ...q.readings],
  });

  private readonly _last = signal<{ question: KanjiQuestion; correct: boolean } | null>(null);

  readonly current = this.engine.current;
  readonly score = this.engine.score;
  readonly streak = this.engine.streak;
  /** The question answered or skipped most recently, for showing its explanation. */
  readonly last = this._last.asReadonly();

  check(input: string): boolean {
    return this.engine.check(input);
  }

  isFinalAnswer(input: string): boolean {
    return this.engine.isFinalAnswer(input);
  }

  submit(input: string): boolean {
    const question = this.engine.current();
    const correct = this.engine.submit(input);
    if (question) {
      this._last.set({ question, correct });
    }
    return correct;
  }

  skip(): void {
    const question = this.engine.current();
    this.engine.skip();
    if (question) {
      this._last.set({ question, correct: false });
    }
  }
}
