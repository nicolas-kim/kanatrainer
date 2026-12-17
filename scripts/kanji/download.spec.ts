import { requestHeaders } from './download';

describe('requestHeaders', () => {
  const API = 'https://api.github.com/repos/scriptin/jmdict-simplified/releases/latest';

  it('authenticates GitHub API calls with GH_TOKEN or GITHUB_TOKEN', () => {
    expect(requestHeaders(API, { GH_TOKEN: 'a' })['Authorization']).toBe('Bearer a');
    expect(requestHeaders(API, { GITHUB_TOKEN: 'b' })['Authorization']).toBe('Bearer b');
    expect(requestHeaders(API, { GH_TOKEN: 'a', GITHUB_TOKEN: 'b' })['Authorization']).toBe(
      'Bearer a',
    );
  });

  it('sends no token without one, nor to any other host', () => {
    expect(requestHeaders(API, {})['Authorization']).toBeUndefined();
    for (const url of [
      'https://downloads.tatoeba.org/exports/per_language/jpn/jpn_sentences_detailed.tsv.bz2',
      'https://github.com/scriptin/jmdict-simplified/releases/download/x/jmdict-eng.json.tgz',
      'https://raw.githubusercontent.com/davidluzgouveia/kanji-data/x/kanji.json',
    ]) {
      expect(requestHeaders(url, { GH_TOKEN: 'a' })['Authorization']).toBeUndefined();
    }
  });

  it('always names the client', () =>
    expect(requestHeaders(API, {})['User-Agent']).toBe('kanatrainer-generator'));
});
