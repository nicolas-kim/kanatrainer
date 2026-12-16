import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import {
  WORD_LEVELS,
  WORD_SCRIPTS,
  WordLevel,
  WordScript,
} from 'app/kana/constants/word-levels.constant';
import { WORDS } from 'app/kana/constants/words.constant';
import { Word } from 'app/kana/models/word.model';
import { SettingsService } from 'app/kana/services/settings.service';
import { WordStatsService } from 'app/kana/services/word-stats.service';

const WEAKEST_LIMIT = 10;
const WEAKEST_MIN_SEEN = 2;

const WORD_BY_KEY = new Map<string, Word>(WORDS.map((w) => [w.key, w]));
const percent = (correct: number, seen: number): number =>
  seen === 0 ? 0 : Math.round((correct / seen) * 100);

@Component({
  selector: 'kat-word-stats-view',
  imports: [TranslatePipe],
  templateUrl: './word-stats-view.component.html',
  styleUrl: './word-stats-view.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WordStatsViewComponent {
  private readonly wordStats = inject(WordStatsService);
  protected readonly settings = inject(SettingsService);

  /** Stats entries that still map to a word in the dataset. */
  private readonly known = computed(() =>
    Object.entries(this.wordStats.stats()).flatMap(([key, stat]) => {
      const word = WORD_BY_KEY.get(key);
      return word ? [{ word, ...stat }] : [];
    }),
  );

  protected readonly levels = computed(() => {
    const known = this.known();
    const rows: { script: WordScript; level: WordLevel; accuracy: number }[] = [];
    for (const script of WORD_SCRIPTS) {
      for (const level of WORD_LEVELS) {
        const group = known.filter((e) => e.word.script === script && e.word.level === level);
        const seen = group.reduce((sum, e) => sum + e.seen, 0);
        if (seen > 0) {
          const correct = group.reduce((sum, e) => sum + e.correct, 0);
          rows.push({ script, level, accuracy: percent(correct, seen) });
        }
      }
    }
    return rows;
  });

  protected readonly weakest = computed(() =>
    this.known()
      .filter((e) => e.seen >= WEAKEST_MIN_SEEN)
      .map((e) => ({
        word: e.word,
        seen: e.seen,
        ratio: e.correct / e.seen,
        accuracy: percent(e.correct, e.seen),
      }))
      .sort((a, b) => a.ratio - b.ratio || b.seen - a.seen)
      .slice(0, WEAKEST_LIMIT),
  );
}
