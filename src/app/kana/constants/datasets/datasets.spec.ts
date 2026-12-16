import { KANA_ROW_GROUPS } from 'app/kana/constants/kana-groups.constant';
import { HIRAGANA } from 'app/kana/constants/datasets/hiragana.dataset';
import { KATAKANA } from 'app/kana/constants/datasets/katakana.dataset';
import { KANJI_STUB } from 'app/kana/constants/datasets/kanji.dataset.stub';
import { KanaRow } from 'app/kana/enums/kana-row.enum';
import { Script } from 'app/kana/enums/script.enum';
import { KanaChar } from 'app/kana/models/kana-char.model';

const GOJUON_ROWS = [
  KanaRow.Vowel,
  KanaRow.K,
  KanaRow.S,
  KanaRow.T,
  KanaRow.N,
  KanaRow.H,
  KanaRow.M,
  KanaRow.Y,
  KanaRow.R,
  KanaRow.W,
  KanaRow.NN,
];

const find = (chars: KanaChar[], glyph: string): KanaChar | undefined =>
  chars.find((c) => c.glyph === glyph);

describe('kana datasets', () => {
  it('has 46 hiragana gojuon base characters', () => {
    // Arrange / Act
    const count = HIRAGANA.filter((c) => GOJUON_ROWS.includes(c.row)).length;
    // Assert
    expect(count).toBe(46);
  });

  it('has 46 katakana gojuon base characters', () => {
    const count = KATAKANA.filter((c) => GOJUON_ROWS.includes(c.row)).length;
    expect(count).toBe(46);
  });

  it('tags every char with its dataset script', () => {
    expect(HIRAGANA.every((c) => c.script === Script.Hiragana)).toBe(true);
    expect(KATAKANA.every((c) => c.script === Script.Katakana)).toBe(true);
  });

  it('has non-empty lowercase ascii romaji arrays', () => {
    // Arrange
    const all = [...HIRAGANA, ...KATAKANA];
    // Act / Assert
    for (const c of all) {
      expect(c.romaji.length).toBeGreaterThan(0);
      for (const r of c.romaji) {
        expect(r).toMatch(/^[a-z]+$/);
      }
    }
  });

  it('lists multiple accepted spellings', () => {
    expect(find(HIRAGANA, 'し')?.romaji).toEqual(expect.arrayContaining(['shi', 'si']));
    expect(find(HIRAGANA, 'つ')?.romaji).toEqual(expect.arrayContaining(['tsu', 'tu']));
    expect(find(HIRAGANA, 'を')?.romaji).toEqual(expect.arrayContaining(['wo', 'o']));
    expect(find(HIRAGANA, 'しゃ')?.romaji).toEqual(expect.arrayContaining(['sha', 'sya']));
    expect(find(KATAKANA, 'シ')?.romaji).toEqual(expect.arrayContaining(['shi', 'si']));
  });

  it('has no duplicate glyph within a script', () => {
    for (const set of [HIRAGANA, KATAKANA]) {
      const glyphs = set.map((c) => c.glyph);
      expect(new Set(glyphs).size).toBe(glyphs.length);
    }
  });

  it('has the dy combo row in both scripts', () => {
    expect(find(HIRAGANA, 'ぢゃ')).toMatchObject({ row: KanaRow.DY, romaji: ['ja', 'dya'] });
    expect(find(HIRAGANA, 'ぢゅ')?.romaji).toEqual(['ju', 'dyu']);
    expect(find(HIRAGANA, 'ぢょ')?.romaji).toEqual(['jo', 'dyo']);
    expect(find(KATAKANA, 'ヂャ')).toMatchObject({ row: KanaRow.DY, romaji: ['ja', 'dya'] });
    expect(find(KATAKANA, 'ヂュ')?.romaji).toEqual(['ju', 'dyu']);
    expect(find(KATAKANA, 'ヂョ')?.romaji).toEqual(['jo', 'dyo']);
  });

  it('has the added extended katakana', () => {
    const ext = KATAKANA.filter((c) => c.row === KanaRow.Extended).map((c) => c.glyph);
    expect(ext.slice(-4)).toEqual(['ヴャ', 'ヴュ', 'ヴョ', 'フュ']);
    expect(find(KATAKANA, 'ヴャ')?.romaji).toEqual(['vya']);
    expect(find(KATAKANA, 'ヴュ')?.romaji).toEqual(['vyu']);
    expect(find(KATAKANA, 'ヴョ')?.romaji).toEqual(['vyo']);
    expect(find(KATAKANA, 'フュ')?.romaji).toEqual(['fyu']);
  });

  it('has 107 hiragana and 137 katakana', () => {
    expect(HIRAGANA).toHaveLength(107);
    expect(KATAKANA).toHaveLength(137);
  });

  it('has an empty kanji stub', () => {
    expect(KANJI_STUB).toEqual([]);
  });

  it('uses string enum values for scripts and rows', () => {
    expect(Script.Hiragana).toBe('hiragana');
    expect(Script.Katakana).toBe('katakana');
    expect(Script.Kanji).toBe('kanji');
    expect(KanaRow.K).toBe('k');
    expect(KanaRow.KY).toBe('ky');
  });
});

describe('KANA_ROW_GROUPS', () => {
  it('contains every char exactly once', () => {
    // Arrange
    const grouped = KANA_ROW_GROUPS.flatMap((g) => g.chars);
    // Act / Assert
    expect(grouped.length).toBe(HIRAGANA.length + KATAKANA.length);
    for (const c of [...HIRAGANA, ...KATAKANA]) {
      expect(grouped).toContain(c);
    }
  });

  it('keeps each group homogeneous in script and row', () => {
    for (const g of KANA_ROW_GROUPS) {
      expect(g.chars.length).toBeGreaterThan(0);
      expect(g.chars.every((c) => c.script === g.script && c.row === g.row)).toBe(true);
      expect(g.labelKey).toBe(`kana.rows.${g.row}`);
    }
  });

  it('has unique script+row pairs and lists hiragana before katakana', () => {
    const keys = KANA_ROW_GROUPS.map((g) => `${g.script}:${g.row}`);
    expect(new Set(keys).size).toBe(keys.length);
    const firstKata = KANA_ROW_GROUPS.findIndex((g) => g.script === Script.Katakana);
    expect(KANA_ROW_GROUPS.slice(0, firstKata).every((g) => g.script === Script.Hiragana)).toBe(
      true,
    );
  });

  it('turns extended groups off and all others on', () => {
    // Arrange
    const extended = KANA_ROW_GROUPS.filter((g) => g.row === KanaRow.Extended);
    // Act / Assert
    expect(extended.length).toBeGreaterThan(0);
    expect(extended.every((g) => g.defaultOn === false)).toBe(true);
    expect(
      KANA_ROW_GROUPS.filter((g) => g.row !== KanaRow.Extended).every((g) => g.defaultOn),
    ).toBe(true);
  });

  it('orders the dy group between jy and by, on by default', () => {
    for (const script of [Script.Hiragana, Script.Katakana]) {
      const rows = KANA_ROW_GROUPS.filter((g) => g.script === script).map((g) => g.row);
      expect(rows.indexOf(KanaRow.DY)).toBe(rows.indexOf(KanaRow.JY) + 1);
      expect(rows.indexOf(KanaRow.BY)).toBe(rows.indexOf(KanaRow.DY) + 1);
    }
    const dy = KANA_ROW_GROUPS.filter((g) => g.row === KanaRow.DY);
    expect(dy).toHaveLength(2);
    expect(dy.every((g) => g.defaultOn)).toBe(true);
  });
});
