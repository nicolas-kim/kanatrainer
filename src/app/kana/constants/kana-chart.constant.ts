import { KANA_ROW_GROUPS } from 'app/kana/constants/kana-groups.constant';
import { KanaChartTableId } from 'app/kana/enums/kana-chart-table.enum';
import { KanaRow } from 'app/kana/enums/kana-row.enum';
import { Script } from 'app/kana/enums/script.enum';
import { KanaChar } from 'app/kana/models/kana-char.model';
import { KanaChartTable } from 'app/kana/models/kana-chart.model';
import { KanaRowGroup } from 'app/kana/models/kana-row-group.model';

const VOWEL_LINES = ['a', 'i', 'u', 'e', 'o'];
const YOON_LINES = ['ya', 'yu', 'yo'];

const COMBO_ROWS = new Set<KanaRow>([
  KanaRow.KY,
  KanaRow.SY,
  KanaRow.TY,
  KanaRow.NY,
  KanaRow.HY,
  KanaRow.MY,
  KanaRow.RY,
  KanaRow.GY,
  KanaRow.JY,
  KanaRow.DY,
  KanaRow.BY,
  KanaRow.PY,
]);

/** Column headers that differ from the row value (Hepburn consonant for the column). */
const ROW_HEADERS: Partial<Record<KanaRow, string>> = {
  [KanaRow.Vowel]: '',
  [KanaRow.NN]: 'ん',
  [KanaRow.SY]: 'sh',
  [KanaRow.TY]: 'ch',
  [KanaRow.JY]: 'j',
};

const tableOf = (row: KanaRow): KanaChartTableId =>
  row === KanaRow.Extended
    ? KanaChartTableId.Extended
    : COMBO_ROWS.has(row)
      ? KanaChartTableId.Combos
      : KanaChartTableId.Basic;

const mainSpelling = (char: KanaChar): string => char.romaji[0];

/** Line a char sits on: the final vowel of its main spelling (yōon: ya/yu/yo); ん sits on o. */
const lineOf = (char: KanaChar, id: KanaChartTableId): string => {
  if (char.row === KanaRow.NN) {
    return 'o';
  }
  const vowel = mainSpelling(char).slice(-1);
  return id === KanaChartTableId.Combos ? `y${vowel}` : vowel;
};

/** Column a char sits in: its row group, or for extended katakana its consonant. */
const columnOf = (char: KanaChar, id: KanaChartTableId): string =>
  id === KanaChartTableId.Extended
    ? mainSpelling(char).slice(0, -1)
    : (ROW_HEADERS[char.row] ?? char.row);

/**
 * Lays one script's chars out as reference tables (Basic, Combos, Extended), derived from the
 * datasets so the chart never disagrees with the quiz. Empty tables are omitted.
 */
export function buildKanaChart(
  script: Script,
  groups: KanaRowGroup[] = KANA_ROW_GROUPS,
): KanaChartTable[] {
  const tables = new Map<KanaChartTableId, KanaChartTable>();
  for (const id of Object.values(KanaChartTableId)) {
    tables.set(id, {
      id,
      titleKey: `chart.tables.${id}`,
      lines: id === KanaChartTableId.Combos ? YOON_LINES : VOWEL_LINES,
      columns: [],
    });
  }

  for (const char of groups.filter((g) => g.script === script).flatMap((g) => g.chars)) {
    const id = tableOf(char.row);
    const table = tables.get(id) as KanaChartTable;
    const key = columnOf(char, id);
    let column = table.columns.find((c) => c.key === key);
    if (!column) {
      column = { key, cells: table.lines.map(() => null) };
      table.columns.push(column);
    }
    const line = table.lines.indexOf(lineOf(char, id));
    if (line < 0) {
      throw new Error(`kana chart: no ${id} line for ${char.glyph} (${mainSpelling(char)})`);
    }
    const taken = column.cells[line];
    if (taken) {
      throw new Error(`kana chart: ${taken.glyph} and ${char.glyph} share a ${id} cell`);
    }
    column.cells[line] = char;
  }

  return [...tables.values()].filter((t) => t.columns.length > 0);
}
