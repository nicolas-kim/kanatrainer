import { buildFurigana, parseTranscription, targetFurigana } from './furigana';

describe('parseTranscription', () => {
  it('returns the plain text and one span per bracket', () => {
    expect(parseTranscription('[俺|おれ]がトムを[殺|ころ]した')).toEqual({
      text: '俺がトムを殺した',
      spans: [
        [0, 1, 'おれ'],
        [5, 6, 'ころ'],
      ],
    });
  });

  it('splits a bracket per kanji when the reading is given per character', () => {
    expect(parseTranscription('[場所|ば|しょ]').spans).toEqual([
      [0, 1, 'ば'],
      [1, 2, 'しょ'],
    ]);
  });

  it('keeps a bracket whole when its reading does not split per character', () => {
    expect(parseTranscription('[今日|きょう]は').spans).toEqual([[0, 2, 'きょう']]);
  });

  it('writes readings in hiragana', () => {
    expect(parseTranscription('[円|エン]').spans).toEqual([[0, 1, 'えん']]);
  });

  it('reads a bracket with an empty reading as plain text', () => {
    expect(parseTranscription('[２|][０|][代|だい]だ。')).toEqual({
      text: '２０代だ。',
      spans: [[2, 3, 'だい']],
    });
  });

  it('drops kana inside a bracket, which need no reading', () => {
    expect(parseTranscription('[見る|み|る]').spans).toEqual([[0, 1, 'み']]);
  });
});

describe('targetFurigana', () => {
  it('puts the reading over the kanji only, not the okurigana', () => {
    expect(targetFurigana('行く', 0, 'いく')).toEqual([[0, 1, 'い']]);
  });

  it('splits kanji runs around kana', () => {
    expect(targetFurigana('取り消す', 3, 'とりけす')).toEqual([
      [3, 4, 'と'],
      [5, 6, 'け'],
    ]);
  });

  it('keeps a compound whole', () => {
    expect(targetFurigana('外国', 0, 'がいこく')).toEqual([[0, 2, 'がいこく']]);
  });

  it('matches katakana in the word against the hiragana reading', () => {
    expect(targetFurigana('十円ハゲ', 0, 'じゅうえんはげ')).toEqual([[0, 2, 'じゅうえん']]);
  });

  it('falls back to the whole word when the reading does not align', () => {
    expect(targetFurigana('行く', 0, 'ゆかない')).toEqual([[0, 2, 'ゆかない']]);
  });
});

describe('buildFurigana', () => {
  const question = {
    text: '外国に行く気？',
    target: [3, 5] as [number, number],
    readings: ['いく'],
  };

  it('uses the transcription outside the target and our reading on it', () => {
    expect(buildFurigana(question, '[外国|がい|こく]に[行|ゆ]く[気|き]？')).toEqual([
      [0, 1, 'がい'],
      [1, 2, 'こく'],
      [3, 4, 'い'],
      [5, 6, 'き'],
    ]);
  });

  it('keeps only the target when the transcription text differs from the sentence', () => {
    expect(buildFurigana(question, '[外国|がいこく]へ[行|い]く[気|き]？')).toEqual([[3, 4, 'い']]);
  });

  it('keeps only the target without a transcription', () => {
    expect(buildFurigana(question, undefined)).toEqual([[3, 4, 'い']]);
  });
});
