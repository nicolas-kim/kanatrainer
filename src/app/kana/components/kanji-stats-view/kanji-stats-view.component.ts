import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { JLPT_LEVELS, JlptLevel, KanjiEntryData } from 'app/kana/models/kanji-data.model';
import { KanjiDataService } from 'app/kana/services/kanji-data.service';
import { KanjiStatsService } from 'app/kana/services/kanji-stats.service';

const WEAKEST_LIMIT = 10;
const WEAKEST_MIN_SEEN = 2;

const percent = (correct: number, seen: number): number =>
  seen === 0 ? 0 : Math.round((correct / seen) * 100);

@Component({
  selector: 'kat-kanji-stats-view',
  imports: [TranslatePipe],
  templateUrl: './kanji-stats-view.component.html',
  styleUrl: './kanji-stats-view.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KanjiStatsViewComponent {
  private readonly kanjiStats = inject(KanjiStatsService);
  private readonly data = inject(KanjiDataService);

  /** Stats of kanji in entries.json, whatever their level or selection; others are skipped. */
  private readonly known = computed(() =>
    Object.entries(this.kanjiStats.stats()).flatMap(([glyph, stat]) => {
      const entry: KanjiEntryData | undefined = this.data.entry(glyph);
      return entry ? [{ entry, ...stat }] : [];
    }),
  );

  protected readonly levels = computed(() => {
    const known = this.known();
    const rows: { level: JlptLevel; accuracy: number }[] = [];
    for (const level of JLPT_LEVELS) {
      const group = known.filter((e) => e.entry.level === level);
      const seen = group.reduce((sum, e) => sum + e.seen, 0);
      if (seen > 0) {
        const correct = group.reduce((sum, e) => sum + e.correct, 0);
        rows.push({ level, accuracy: percent(correct, seen) });
      }
    }
    return rows;
  });

  protected readonly weakest = computed(() =>
    this.known()
      .filter((e) => e.seen >= WEAKEST_MIN_SEEN)
      .map((e) => ({
        entry: e.entry,
        seen: e.seen,
        ratio: e.correct / e.seen,
        accuracy: percent(e.correct, e.seen),
      }))
      .sort((a, b) => a.ratio - b.ratio || b.seen - a.seen)
      .slice(0, WEAKEST_LIMIT),
  );
}
