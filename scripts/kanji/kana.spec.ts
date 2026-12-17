import { isKanji, isReadable, toHiragana } from './kana';

describe('kana helpers', () => {
  it('detects kanji and the repeat mark', () => {
    expect(isKanji('山')).toBe(true);
    expect(isKanji('々')).toBe(true);
    expect(isKanji('や')).toBe(false);
    expect(isKanji('ア')).toBe(false);
  });

  it('converts katakana readings to hiragana', () => {
    expect(toHiragana('ジン')).toBe('じん');
    expect(toHiragana('ひと')).toBe('ひと');
  });

  it('accepts readings the kana datasets can spell', () => {
    expect(isReadable('がっこう')).toBe(true);
    expect(isReadable('きょう')).toBe(true);
  });

  it('rejects readings the kana datasets cannot spell', () => {
    expect(isReadable('ゐる')).toBe(false);
    expect(isReadable('いっ')).toBe(false);
  });
});
