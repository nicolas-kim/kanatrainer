import fixture from '../__fixtures__/jmdict.json';
import { parseJmdict } from './jmdict';

describe('parseJmdict', () => {
  const idx = parseJmdict(fixture);

  it('keeps common readings of a spelling', () => {
    const word = idx.bySpelling.get('今日')![0];
    expect(word.readings).toEqual(['きょう', 'こんにち', 'こんち', 'こんじつ']);
    expect(word.commonReadings).toEqual(['きょう', 'こんにち']);
    expect(word.pos).toEqual(['n', 'adv']);
    expect(word.gloss.length).toBeGreaterThan(0);
  });

  it('counts a reading as common only when its kanji spelling is common', () => {
    const rare = parseJmdict({
      words: [
        {
          id: '1',
          kanji: [{ text: '秋', common: false }],
          kana: [{ text: 'とき', common: true }],
          sense: [{ partOfSpeech: ['n'], misc: ['id'], gloss: [] }],
        },
      ],
    }).bySpelling.get('秋')![0];
    expect(rare).toMatchObject({ commonReadings: [], kanjiCommon: false, senseMisc: [['id']] });
  });

  it('keeps suffix-only entries and skips readings that apply to no kanji', () => {
    const entries = idx.bySpelling.get('人')!;
    expect(entries.map((w) => w.pos)).toContainEqual(['suf']);
    const hito = entries.find((w) => w.id === '1580640')!;
    expect(hito.readings).toEqual(['ひと']);
  });

  it('indexes every kanji spelling of an entry and limits glosses', () => {
    expect(idx.bySpelling.get('學生')![0].id).toBe('1206900');
    expect(idx.bySpelling.get('喰べる')![0].readings).toEqual(['たべる']);
    expect(idx.bySpelling.get('日')!.every((w) => w.gloss.length <= 3)).toBe(true);
  });

  it('maps each kanji to the spellings containing it', () => {
    expect(idx.spellingsWithKanji.get('食')).toContain('食べる');
    expect(idx.spellingsWithKanji.get('食')).toContain('食');
    expect(idx.spellingsWithKanji.get('べ')).toBeUndefined();
  });
});
