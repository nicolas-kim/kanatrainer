import { KanaWordLevel, KanaWordScript } from 'app/kana/constants/kana-word-levels.constant';
import { Script } from 'app/kana/enums/script.enum';
import { levelViolation } from './kana-word-level-rules.util';
import { toKanaWord } from './kana-word-reading.util';

const word = (kana: string, level: KanaWordLevel, script: KanaWordScript) =>
  toKanaWord({ kana, meaning: 'test', level }, script);

describe('levelViolation', () => {
  it.each<[string, KanaWordLevel, KanaWordScript]>([
    ['ねこ', 1, Script.Hiragana],
    ['かぎ', 2, Script.Hiragana],
    ['でんしゃ', 3, Script.Hiragana],
    ['きって', 4, Script.Hiragana],
    ['しょうがっこう', 5, Script.Hiragana],
    ['メモ', 1, Script.Katakana],
    ['テレビ', 2, Script.Katakana],
    ['コーヒー', 3, Script.Katakana],
    ['シャツ', 4, Script.Katakana],
    ['パーティー', 5, Script.Katakana],
  ])('accepts %s at level %i (%s)', (kana, level, script) => {
    expect(levelViolation(word(kana, level, script))).toBeNull();
  });

  it.each<[string, KanaWordLevel, KanaWordScript]>([
    ['かぎ', 1, Script.Hiragana],
    ['でんしゃ', 2, Script.Hiragana],
    ['ちゅうしゃじょう', 3, Script.Hiragana],
    ['コーヒー', 2, Script.Katakana],
    ['ファッション', 4, Script.Katakana],
  ])('rejects %s at level %i (%s)', (kana, level, script) => {
    expect(levelViolation(word(kana, level, script))).toEqual(expect.any(String));
  });
});
