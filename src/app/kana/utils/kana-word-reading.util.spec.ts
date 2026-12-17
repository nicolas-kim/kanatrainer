import { Script } from 'app/kana/enums/script.enum';
import { KanaWordFeature } from 'app/kana/enums/kana-word-feature.enum';
import { featuresOf, spellingsOf, tokenize, toKanaWord } from './kana-word-reading.util';

const spell = (kana: string): string[] => spellingsOf(tokenize(kana));

describe('kana-word-reading util', () => {
  describe('spellingsOf', () => {
    it.each([
      ['いぬ', ['inu']],
      ['きって', ['kitte']],
      ['ほん', ['hon']],
    ])('%s has exactly the expected spellings', (kana, expected) => {
      expect(spell(kana)).toEqual(expected);
    });

    it.each([
      ['でんしゃ', 'densha', ['densha', 'densya', 'dennsha', "den'sha"]],
      ['マッチ', 'matchi', ['macchi', 'matti']],
      ['コーヒー', 'koohii', ['ko-hi-', 'ko-hii']],
      ['きんえん', "kin'en", ['kinnen']],
      ['ファッション', 'fasshon', ['hwassyon']],
    ])('%s displays %s and accepts alternatives', (kana, first, others) => {
      const result = spell(kana);
      expect(result[0]).toBe(first);
      expect(result).toEqual(expect.arrayContaining(others));
    });

    it('does not accept ん before a vowel as a plain n', () => {
      expect(spell('きんえん')).not.toContain('kinen');
    });

    it('accepts ん before a y-sound only as n-apostrophe or nn', () => {
      const result = spell('こんや');

      expect(result).toEqual(expect.arrayContaining(["kon'ya", 'konnya']));
      expect(result).not.toContain('konya');
    });

    it('throws on a sokuon before a vowel', () => {
      expect(() => spell('あっあ')).toThrow();
    });

    it.each(['ーア', 'ーー', 'ンー'])('throws on a misplaced long mark in %s', (kana) => {
      expect(() => spell(kana)).toThrow();
    });

    it('throws on a sokuon at the end', () => {
      expect(() => spell('あっ')).toThrow();
    });
  });

  describe('tokenize', () => {
    it('throws on unknown kana', () => {
      expect(() => tokenize('あX')).toThrow('Unknown kana "X"');
    });
  });

  describe('featuresOf', () => {
    it.each([
      ['じしょ', [KanaWordFeature.Dakuten, KanaWordFeature.Yoon]],
      [
        'パーティー',
        [KanaWordFeature.Dakuten, KanaWordFeature.LongVowel, KanaWordFeature.Extended],
      ],
      ['おかあさん', []],
      ['きって', [KanaWordFeature.Sokuon]],
    ])('%s', (kana, expected) => {
      expect(featuresOf(tokenize(kana))).toEqual(new Set(expected));
    });
  });

  describe('toKanaWord', () => {
    it('builds key, tokens and romaji', () => {
      const word = toKanaWord(
        { kana: 'ねこ', meaning: 'cat', kanji: '猫', level: 1 },
        Script.Hiragana,
      );

      expect(word.key).toBe('hiragana:ねこ');
      expect(word.romaji).toEqual(['neko']);
      expect(word.tokens).toHaveLength(2);
    });
  });
});
