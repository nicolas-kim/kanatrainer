import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { KANA_ROW_GROUPS } from 'app/kana/constants/kana-groups.constant';
import { SrsStatsService } from 'app/kana/services/srs-stats.service';

/** Glyph -> position in dataset order (hiragana then katakana, textbook row order). */
const DATASET_ORDER = new Map<string, number>(
  KANA_ROW_GROUPS.flatMap((group) => group.chars).map((char, index) => [char.glyph, index]),
);

@Component({
  selector: 'kat-stats-view',
  imports: [TranslatePipe],
  templateUrl: './stats-view.component.html',
  styleUrl: './stats-view.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatsViewComponent {
  private readonly srsStats = inject(SrsStatsService);

  protected readonly cells = computed(() =>
    Object.entries(this.srsStats.stats())
      .map(([glyph, { seen, correct }]) => ({
        glyph,
        accuracy: seen === 0 ? 0 : Math.round((correct / seen) * 100),
      }))
      // Glyphs no longer in the dataset sort last, keeping their relative order.
      .sort(
        (a, b) =>
          (DATASET_ORDER.get(a.glyph) ?? Infinity) - (DATASET_ORDER.get(b.glyph) ?? Infinity) || 0,
      ),
  );
}
