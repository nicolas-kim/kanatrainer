import { KanaChartTableId } from 'app/kana/enums/kana-chart-table.enum';
import { KanaChar } from 'app/kana/models/kana-char.model';

export interface KanaChartColumn {
  /** Column header text, lowercase romaji consonant ('' for the vowel column). */
  key: string;
  /** One cell per table line, top to bottom; null = gap. */
  cells: (KanaChar | null)[];
}

export interface KanaChartTable {
  id: KanaChartTableId;
  /** ngx-translate key, format `chart.tables.<id>`. */
  titleKey: string;
  /** Line labels top to bottom: ['a','i','u','e','o'] or ['ya','yu','yo']. */
  lines: string[];
  columns: KanaChartColumn[];
}
