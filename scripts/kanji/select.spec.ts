import type { JlptLevel } from 'app/kana/models/kanji-data.model';
import fixture from './__fixtures__/jmdict.json';
import { aloneQuestion, indexSentences, selectQuestions, type SelectContext } from './select';
import { parseJmdict } from './sources/jmdict';

const dict = parseJmdict(fixture);

const LEVELS = new Map<string, JlptLevel>([
  ['学', 5],
  ['生', 5],
  ['私', 5],
  ['人', 5],
  ['山', 5],
  ['亜', 2],
]);

/** sentences: [id, text, author]; every id gets an english sentence id+1000 unless listed in noEnglish */
const ctxOf = (sentences: [number, string, (string | null)?][], noEnglish: number[] = []) => {
  const jpn = new Map(
    sentences.map(([id, text, author]) => [id, { id, text, author: author ?? null }]),
  );
  const eng = new Map(
    sentences.map(([id]) => [id + 1000, { id: id + 1000, text: `en ${id}`, author: null }]),
  );
  const links = new Map(
    sentences.filter(([id]) => !noEnglish.includes(id)).map(([id]) => [id, [id + 1000]]),
  );
  const ctx: SelectContext = {
    levels: LEVELS,
    dict,
    jpn,
    eng,
    links,
    byKanji: indexSentences(jpn),
  };
  return ctx;
};

const ids = (qs: { id: string }[]) => qs.map((q) => q.id);

describe('selectQuestions', () => {
  it('skips sentences with kanji above the level', () => {
    const ctx = ctxOf([
      [1, '学生です。'],
      [2, '亜学生です。'],
    ]);
    expect(ids(selectQuestions('学', ctx))).toEqual(['学:1']);
  });

  it('skips kanji missing from the level list', () => {
    const ctx = ctxOf([[1, '学生は猫です。']]);
    expect(selectQuestions('学', ctx)).toEqual([]);
  });

  it('skips sentences without an English translation', () => {
    const ctx = ctxOf(
      [
        [1, '学生です。'],
        [2, '私は学生です。'],
      ],
      [1],
    );
    expect(ids(selectQuestions('学', ctx))).toEqual(['学:2']);
  });

  it('skips sentences longer than 30 characters', () => {
    const long = '私は学生です。' + 'あ'.repeat(24);
    const ctx = ctxOf([
      [1, long],
      [2, long.slice(0, 30)],
    ]);
    expect(long.length).toBe(31);
    expect(ids(selectQuestions('学', ctx))).toEqual(['学:2']);
  });

  it('skips sentences with ASCII letters or digits', () => {
    const ctx = ctxOf([
      [1, '学生 A です。'],
      [2, '学生は2人です。'],
    ]);
    expect(selectQuestions('学', ctx)).toEqual([]);
  });

  it('prefers a compound and a single-kanji word', () => {
    const ctx = ctxOf([
      [1, '私は学ぶ。'], // single, rank 1 (shortest)
      [2, '私は学生です。'], // compound
      [3, '私は学生ですよ。'], // 2nd 学生: same word, skipped
      [4, '学は私です。'], // single word 学
    ]);
    const qs = selectQuestions('学', ctx);
    expect(ids(qs)).toEqual(['学:2', '学:1', '学:4']);
    expect(qs.map((q) => q.word)).toEqual(['学生', '学ぶ', '学']);
  });

  it('keeps at most 4 sentence questions with distinct words', () => {
    const ctx = ctxOf([
      [1, '学生です。'],
      [2, '学生ですよ。'],
      [3, '私は学ぶ。'],
      [4, '学は私です。'],
      [5, '山は学です。'],
      [6, '学が私です。'],
    ]);
    const qs = selectQuestions('学', ctx);
    expect(qs.length).toBeLessThanOrEqual(4);
    expect(new Set(qs.map((q) => q.word)).size).toBe(qs.length);
    expect(ids(qs)).toEqual(['学:1', '学:3', '学:4']);
  });

  it('builds the sentence question and credits both authors', () => {
    const ctx = ctxOf([[10, '私は学生です。', 'alice']]);
    ctx.eng.set(20, { id: 20, text: 'I am a student.', author: null });
    ctx.links.set(10, [20, 1010]);
    const [q] = selectQuestions('学', ctx);
    expect(q).toEqual({
      id: '学:10',
      kanji: '学',
      kind: 'sentence',
      text: '私は学生です。',
      target: [2, 4],
      readings: ['がくせい'],
      word: '学生',
      wordReading: 'がくせい',
      gloss: ['student (esp. a university student)'],
      translation: 'I am a student.',
      source: { ja: { id: 10, author: 'alice' }, en: { id: 20, author: null } },
    });
    expect(q.source).toEqual({ ja: { id: 10, author: 'alice' }, en: { id: 20, author: null } });
  });

  it('leads with the reading the translation points to, else the alone override order', () => {
    const sense = (text: string) => [{ partOfSpeech: ['n'], gloss: [{ lang: 'eng', text }] }];
    const yama = parseJmdict({
      words: [
        {
          id: '1',
          kanji: [{ text: '山', common: true }],
          kana: [{ text: 'さん', common: true }],
          sense: sense('form'),
        },
        {
          id: '2',
          kanji: [{ text: '山', common: true }],
          kana: [{ text: 'やま', common: true }],
          sense: sense('mountain'),
        },
      ],
    });
    const ctx = { ...ctxOf([[1, '山です。']]), dict: yama };
    ctx.eng.set(1001, { id: 1001, text: 'It is a mountain.', author: null });
    expect(selectQuestions('山', ctx)[0]).toMatchObject({
      readings: ['やま', 'さん'],
      wordReading: 'やま',
      gloss: ['mountain'],
    });

    ctx.eng.set(1001, { id: 1001, text: 'It is big.', author: null });
    expect(selectQuestions('山', ctx)[0].readings).toEqual(['さん', 'やま']);
    const ordered = { ...ctx, readingOrder: new Map([['山', ['やま', 'さん']]]) };
    expect(selectQuestions('山', ordered)[0]).toMatchObject({
      readings: ['やま', 'さん'],
      gloss: ['mountain'],
    });
  });

  it('drops readings that do not tokenize', () => {
    const odd = parseJmdict({
      words: [
        {
          id: '1',
          kanji: [{ text: '学' }],
          kana: [
            { text: 'がく', common: true },
            { text: 'ゐ', common: true },
          ],
          sense: [{ partOfSpeech: ['n'], gloss: [{ lang: 'eng', text: 'study' }] }],
        },
      ],
    });
    const ctx = { ...ctxOf([[1, '学は私です。']]), dict: odd };
    expect(selectQuestions('学', ctx)[0].readings).toEqual(['がく']);
    const onlyOdd = parseJmdict({
      words: [
        {
          id: '1',
          kanji: [{ text: '学' }],
          kana: [{ text: 'ゐ', common: true }],
          sense: [{ partOfSpeech: ['n'], gloss: [] }],
        },
      ],
    });
    expect(selectQuestions('学', { ...ctx, dict: onlyOdd })).toEqual([]);
  });
});

describe('aloneQuestion', () => {
  it('builds the alone question without suffix readings', () => {
    expect(aloneQuestion('人', dict)!.readings).toEqual(['ひと']);
  });
  it('fills the question fields', () => {
    expect(aloneQuestion('山', dict)).toMatchObject({
      id: '山:alone',
      kind: 'alone',
      text: '山',
      target: [0, 1],
      word: '山',
      wordReading: 'やま',
    });
  });
  it('drops katakana readings and glosses the entry of the main reading', () => {
    const rice = parseJmdict({
      words: [
        {
          id: '1',
          kanji: [{ text: '米', common: true }],
          kana: [{ text: 'メートル', common: true }],
          sense: [{ partOfSpeech: ['n'], gloss: [{ lang: 'eng', text: 'metre' }] }],
        },
        {
          id: '2',
          kanji: [{ text: '米', common: true }],
          kana: [{ text: 'こめ', common: true }],
          sense: [{ partOfSpeech: ['n'], gloss: [{ lang: 'eng', text: 'rice' }] }],
        },
      ],
    });
    expect(aloneQuestion('米', rice)).toMatchObject({ readings: ['こめ'], gloss: ['rice'] });
  });
  it('returns no alone question when the bare kanji spelling is not common', () => {
    const rare = parseJmdict({
      words: [
        {
          id: '1',
          kanji: [{ text: '明', common: false }],
          kana: [{ text: 'みょう', common: true }],
          sense: [{ partOfSpeech: ['n'], gloss: [{ lang: 'eng', text: 'vidya' }] }],
        },
      ],
    });
    expect(aloneQuestion('明', rare)).toBeNull();
  });
  it('returns no alone question for a kanji that is only a suffix', () =>
    expect(aloneQuestion('達', dict)).toBeNull());
  it('returns no alone question for an unknown kanji', () =>
    expect(aloneQuestion('亜', dict)).toBeNull());
});
