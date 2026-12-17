import { parseLinks, parseSentences, parseTranscriptions } from './tatoeba';

describe('tatoeba parsers', () => {
  it('parses a sentence line', () => {
    expect(
      parseSentences(['4702\tjpn\t何かしてみましょう。\tmookeee\t\\N\t2011-08-26']).get(4702),
    ).toEqual({ id: 4702, text: '何かしてみましょう。', author: 'mookeee' });
  });

  it('maps a null author to null', () => {
    expect(parseSentences(['1\tjpn\tテスト。\t\\N\t\\N\t\\N']).get(1)!.author).toBeNull();
  });

  it('skips blank and malformed lines', () => {
    expect(parseSentences(['', 'x\tjpn\ty']).size).toBe(0);
  });

  it('parses a transcription line with its author', () => {
    expect(
      parseTranscriptions(['4738018\tjpn\tHrkt\ttommy_san\t[俺|おれ]がトムを[殺|ころ]した']).get(
        4738018,
      ),
    ).toEqual({ text: '[俺|おれ]がトムを[殺|ころ]した', author: 'tommy_san' });
  });

  it('maps an automatic transcription to a null author', () => {
    expect(parseTranscriptions(['5\tjpn\tHrkt\t\t[山|やま]']).get(5)!.author).toBeNull();
    expect(parseTranscriptions(['5\tjpn\tHrkt\t\\N\t[山|やま]']).get(5)!.author).toBeNull();
  });

  it('keeps only Japanese Hrkt transcriptions', () => {
    expect(parseTranscriptions(['5\tcmn\tLatn\tx\tshan', '', 'x\tjpn\tHrkt\ty\tz']).size).toBe(0);
  });

  it('groups links by jpn id in ascending order', () => {
    expect(parseLinks(['1\t9', '1\t4', '', '2\t3']).get(1)).toEqual([4, 9]);
    expect(parseLinks(['2\t3']).get(2)).toEqual([3]);
  });
});
