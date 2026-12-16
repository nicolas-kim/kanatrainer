import { buildKanaChart } from 'app/kana/constants/kana-chart.constant';
import { KANA_ROW_GROUPS } from 'app/kana/constants/kana-groups.constant';
import { KanaChartTableId } from 'app/kana/enums/kana-chart-table.enum';
import { KanaRow } from 'app/kana/enums/kana-row.enum';
import { Script } from 'app/kana/enums/script.enum';
import { KanaChartTable } from 'app/kana/models/kana-chart.model';
import { KanaRowGroup } from 'app/kana/models/kana-row-group.model';

const cell = (t: KanaChartTable, col: string, line: string): string | null =>
  t.columns.find((c) => c.key === col)?.cells[t.lines.indexOf(line)]?.glyph ?? null;

const table = (script: Script, id: KanaChartTableId): KanaChartTable => {
  const found = buildKanaChart(script).find((t) => t.id === id);
  if (!found) {
    throw new Error(`no ${id} table for ${script}`);
  }
  return found;
};

describe('buildKanaChart', () => {
  it('gives hiragana Basic and Combos only', () => {
    expect(buildKanaChart(Script.Hiragana).map((t) => t.id)).toEqual([
      KanaChartTableId.Basic,
      KanaChartTableId.Combos,
    ]);
  });

  it('gives katakana all three tables', () => {
    expect(buildKanaChart(Script.Katakana).map((t) => t.id)).toEqual([
      KanaChartTableId.Basic,
      KanaChartTableId.Combos,
      KanaChartTableId.Extended,
    ]);
  });

  it('sets translation keys per table', () => {
    expect(buildKanaChart(Script.Katakana).map((t) => t.titleKey)).toEqual([
      'chart.tables.basic',
      'chart.tables.combos',
      'chart.tables.extended',
    ]);
  });

  it('orders the Basic columns', () => {
    expect(table(Script.Hiragana, KanaChartTableId.Basic).columns.map((c) => c.key)).toEqual([
      '',
      'k',
      's',
      't',
      'n',
      'h',
      'm',
      'y',
      'r',
      'w',
      'ん',
      'g',
      'z',
      'd',
      'b',
      'p',
    ]);
  });

  it('places basic cells by final vowel', () => {
    const t = table(Script.Hiragana, KanaChartTableId.Basic);

    expect(t.lines).toEqual(['a', 'i', 'u', 'e', 'o']);
    expect(cell(t, '', 'a')).toBe('あ');
    expect(cell(t, 's', 'i')).toBe('し');
    expect(cell(t, 't', 'u')).toBe('つ');
    expect(cell(t, 'w', 'o')).toBe('を');
    expect(cell(t, 'ん', 'o')).toBe('ん');
    expect(cell(t, 'y', 'i')).toBeNull();
    expect(cell(t, 'w', 'u')).toBeNull();
  });

  it('orders and places combos', () => {
    const t = table(Script.Hiragana, KanaChartTableId.Combos);

    expect(t.lines).toEqual(['ya', 'yu', 'yo']);
    expect(t.columns.map((c) => c.key)).toEqual([
      'ky',
      'sh',
      'ch',
      'ny',
      'hy',
      'my',
      'ry',
      'gy',
      'j',
      'dy',
      'by',
      'py',
    ]);
    expect(cell(t, 'ky', 'yu')).toBe('きゅ');
    expect(cell(t, 'sh', 'yo')).toBe('しょ');
    expect(cell(t, 'dy', 'ya')).toBe('ぢゃ');
  });

  it('orders and places extended katakana', () => {
    const t = table(Script.Katakana, KanaChartTableId.Extended);

    expect(t.lines).toEqual(['a', 'i', 'u', 'e', 'o']);
    expect(t.columns.map((c) => c.key)).toEqual([
      'v',
      'w',
      'sh',
      'j',
      'ch',
      'ts',
      'f',
      't',
      'd',
      'ty',
      'dy',
      'y',
      'vy',
      'fy',
    ]);
    expect(cell(t, 'v', 'u')).toBe('ヴ');
    expect(cell(t, 't', 'u')).toBe('トゥ');
    expect(cell(t, 'vy', 'o')).toBe('ヴョ');
    expect(cell(t, 'fy', 'u')).toBe('フュ');
  });

  it.each([Script.Hiragana, Script.Katakana])('shows every %s char exactly once', (script) => {
    const shown = buildKanaChart(script)
      .flatMap((t) => t.columns.flatMap((c) => c.cells))
      .filter((c) => c !== null);
    const all = KANA_ROW_GROUPS.filter((g) => g.script === script).flatMap((g) => g.chars);

    expect(shown).toHaveLength(all.length);
    expect(new Set(shown)).toEqual(new Set(all));
  });

  it('throws when two chars share a cell', () => {
    const clash: KanaRowGroup = {
      row: KanaRow.K,
      script: Script.Hiragana,
      labelKey: 'kana.rows.k',
      defaultOn: true,
      chars: [
        { glyph: 'か', romaji: ['ka'], script: Script.Hiragana, row: KanaRow.K },
        { glyph: 'X', romaji: ['ka'], script: Script.Hiragana, row: KanaRow.K },
      ],
    };

    expect(() => buildKanaChart(Script.Hiragana, [clash])).toThrow(/か.*X|X.*か/);
  });

  it('throws when a main spelling has no line', () => {
    const odd: KanaRowGroup = {
      row: KanaRow.K,
      script: Script.Hiragana,
      labelKey: 'kana.rows.k',
      defaultOn: true,
      chars: [{ glyph: 'X', romaji: ['kx'], script: Script.Hiragana, row: KanaRow.K }],
    };

    expect(() => buildKanaChart(Script.Hiragana, [odd])).toThrow(/X/);
  });
});
