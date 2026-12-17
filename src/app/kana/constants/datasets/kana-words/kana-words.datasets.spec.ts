import { HIRAGANA_WORDS } from 'app/kana/constants/datasets/kana-words/hiragana-words.dataset';
import { KATAKANA_WORDS } from 'app/kana/constants/datasets/kana-words/katakana-words.dataset';
import { KANA_WORD_LEVELS, KanaWordScript } from 'app/kana/constants/kana-word-levels.constant';
import { Script } from 'app/kana/enums/script.enum';
import { KanaWordEntry } from 'app/kana/models/kana-word.model';
import { levelViolation } from 'app/kana/utils/kana-word-level-rules.util';
import { toKanaWord } from 'app/kana/utils/kana-word-reading.util';

const DATASETS: [KanaWordScript, KanaWordEntry[]][] = [
  [Script.Hiragana, HIRAGANA_WORDS],
  [Script.Katakana, KATAKANA_WORDS],
];

describe.each(DATASETS)('%s word dataset', (script, entries) => {
  it('every word tokenizes and has spellings', () => {
    for (const entry of entries) {
      expect(() => toKanaWord(entry, script)).not.toThrow();
      expect(toKanaWord(entry, script).romaji.length).toBeGreaterThan(0);
    }
  });

  it('every word fits its level', () => {
    const violations = entries
      .map((entry) => toKanaWord(entry, script))
      .map((word) => {
        const reason = levelViolation(word);
        return reason ? `${word.kana} (L${word.level}): ${reason}` : null;
      })
      .filter((v): v is string => v !== null);

    expect(violations).toEqual([]);
  });

  if (script === Script.Hiragana) {
    const LONG_VOWEL = /aa|ii|uu|ei|ou|oo|ee/;
    it('long vowels and small tsu only appear from level 4', () => {
      const bad = entries
        .map((entry) => toKanaWord(entry, script))
        .filter((w) => {
          const long = LONG_VOWEL.test(w.romaji[0]);
          return w.level === 4 ? !(w.kana.includes('っ') || long) : w.level < 4 && long;
        })
        .map((w) => `${w.kana} (L${w.level}): ${w.romaji[0]}`);

      expect(bad).toEqual([]);
    });
  }

  it.each(KANA_WORD_LEVELS)('has at least 60 words at level %i', (level) => {
    expect(entries.filter((e) => e.level === level).length).toBeGreaterThanOrEqual(60);
  });

  it('has no duplicate kana', () => {
    const duplicates = entries.map((e) => e.kana).filter((kana, i, all) => all.indexOf(kana) !== i);

    expect(duplicates).toEqual([]);
  });

  it('every meaning is non-empty and trimmed', () => {
    const invalid = entries
      .filter((e) => e.meaning.length === 0 || e.meaning !== e.meaning.trim())
      .map((e) => `${e.kana}: "${e.meaning}"`);

    expect(invalid).toEqual([]);
  });
});
