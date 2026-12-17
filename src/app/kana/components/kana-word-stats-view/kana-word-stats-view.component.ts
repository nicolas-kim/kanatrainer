import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import {
  KANA_WORD_LEVELS,
  KANA_WORD_SCRIPTS,
  KanaWordLevel,
  KanaWordScript,
} from 'app/kana/constants/kana-word-levels.constant';
import { KANA_WORDS } from 'app/kana/constants/kana-words.constant';
import { KanaWord } from 'app/kana/models/kana-word.model';
import { SettingsService } from 'app/kana/services/settings.service';
import { KanaWordStatsService } from 'app/kana/services/kana-word-stats.service';

const WEAKEST_LIMIT = 10;
const WEAKEST_MIN_SEEN = 2;

const WORD_BY_KEY = new Map<string, KanaWord>(KANA_WORDS.map((w) => [w.key, w]));
const percent = (correct: number, seen: number): number =>
  seen === 0 ? 0 : Math.round((correct / seen) * 100);

@Component({
  selector: 'kat-kana-word-stats-view',
  imports: [TranslatePipe],
  templateUrl: './kana-word-stats-view.component.html',
  styleUrl: './kana-word-stats-view.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KanaWordStatsViewComponent {
  private readonly kanaWordStats = inject(KanaWordStatsService);
  protected readonly settings = inject(SettingsService);

  /** Stats entries that still map to a word in the dataset. */
  private readonly known = computed(() =>
    Object.entries(this.kanaWordStats.stats()).flatMap(([key, stat]) => {
      const word = WORD_BY_KEY.get(key);
      return word ? [{ word, ...stat }] : [];
    }),
  );

  protected readonly levels = computed(() => {
    const known = this.known();
    const rows: { script: KanaWordScript; level: KanaWordLevel; accuracy: number }[] = [];
    for (const script of KANA_WORD_SCRIPTS) {
      for (const level of KANA_WORD_LEVELS) {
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
