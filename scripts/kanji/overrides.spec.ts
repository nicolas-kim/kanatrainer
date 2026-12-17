import type { JlptLevel, KanjiQuestionData } from 'app/kana/models/kanji-data.model';
import fixture from './__fixtures__/jmdict.json';
import { applyOverrides, readingOrderOf, type Overrides } from './overrides';
import { indexSentences, type SelectContext } from './select';
import { parseJmdict } from './sources/jmdict';

const dict = parseJmdict(fixture);
const jpn = new Map([
  [1, { id: 1, text: '私は学生です。', author: 'a' }],
  [2, { id: 2, text: '学は私です。', author: null }],
  [3, { id: 3, text: '私は学ぶ。', author: null }],
]);
const ctx: SelectContext = {
  levels: new Map<string, JlptLevel>(),
  dict,
  jpn,
  eng: new Map([[1001, { id: 1001, text: 'en 3', author: 'b' }]]),
  links: new Map([[3, [1001]]]),
  byKanji: indexSentences(jpn),
};
const none: Overrides = { ban: [], force: [], alone: {} };

const sentence = (id: number): KanjiQuestionData => ({
  id: `学:${id}`,
  kanji: '学',
  kind: 'sentence',
  text: 'x',
  target: [0, 1],
  readings: ['がく'],
  word: '学',
  wordReading: 'がく',
  gloss: [],
});
const alone: KanjiQuestionData = {
  ...sentence(0),
  id: '学:alone',
  kind: 'alone',
  gloss: ['study'],
};
const ids = (qs: KanjiQuestionData[]) => qs.map((q) => q.id);

describe('applyOverrides', () => {
  it('keeps alone first then sentences', () =>
    expect(ids(applyOverrides('学', [sentence(1), sentence(2)], alone, none, ctx))).toEqual([
      '学:alone',
      '学:1',
      '学:2',
    ]));

  it('removes banned sentences without backfilling', () =>
    expect(
      ids(applyOverrides('学', [sentence(1), sentence(2)], null, { ...none, ban: [1] }, ctx)),
    ).toEqual(['学:2']));

  it('adds a forced sentence with pinned readings', () => {
    const o: Overrides = {
      ...none,
      force: [
        { kanji: '学', sentenceId: 3, start: 2, end: 4, readings: ['まなぶ'] },
        { kanji: '人', sentenceId: 1, start: 0, end: 1, readings: ['x'] },
      ],
    };
    const out = applyOverrides('学', [sentence(1)], null, o, ctx);
    expect(ids(out)).toEqual(['学:3', '学:1']);
    expect(out[0]).toEqual({
      id: '学:3',
      kanji: '学',
      kind: 'sentence',
      text: '私は学ぶ。',
      target: [2, 4],
      readings: ['まなぶ'],
      word: '学ぶ',
      wordReading: 'まなぶ',
      gloss: ['to learn', 'to study', 'to take lessons in'],
      translation: 'en 3',
      source: { ja: { id: 3, author: null }, en: { id: 1001, author: 'b' } },
    });
  });

  it('glosses a forced sentence with the entry of its first reading', () => {
    const withHito: SelectContext = {
      ...ctx,
      jpn: new Map([...jpn, [4, { id: 4, text: '人です。', author: null }]]),
      links: new Map([...ctx.links, [4, [1001]]]),
    };
    const o: Overrides = {
      ...none,
      force: [{ kanji: '人', sentenceId: 4, start: 0, end: 1, readings: ['ひと'] }],
    };
    const [q] = applyOverrides('人', [], null, o, withHito);
    expect(q.gloss).toEqual(['person', 'someone', 'somebody']);
    expect(dict.bySpelling.get('人')![0].gloss).not.toEqual(q.gloss);
  });

  it('dedupes a forced sentence already selected and caps at 4', () => {
    const o: Overrides = {
      ...none,
      force: [{ kanji: '学', sentenceId: 3, start: 2, end: 4, readings: ['まなぶ'] }],
    };
    const out = applyOverrides(
      '学',
      [sentence(3), sentence(2), sentence(4), sentence(5), sentence(6)],
      null,
      o,
      ctx,
    );
    expect(ids(out)).toEqual(['学:3', '学:2', '学:4', '学:5']);
    expect(out[0].readings).toEqual(['まなぶ']);
  });

  it('throws on an unknown forced sentence', () =>
    expect(() =>
      applyOverrides(
        '学',
        [],
        null,
        { ...none, force: [{ kanji: '学', sentenceId: 99, start: 0, end: 1, readings: ['がく'] }] },
        ctx,
      ),
    ).toThrow(/forced sentence 99/));

  it('throws on a forced sentence without an English translation', () =>
    expect(() =>
      applyOverrides(
        '学',
        [],
        null,
        {
          ...none,
          force: [{ kanji: '学', sentenceId: 1, start: 2, end: 4, readings: ['がくせい'] }],
        },
        ctx,
      ),
    ).toThrow(/forced sentence 1 has no English translation/));

  it('replaces the alone question readings', () => {
    const out = applyOverrides('学', [], alone, { ...none, alone: { 学: ['まなぶ'] } }, ctx);
    expect(out[0]).toMatchObject({
      id: '学:alone',
      readings: ['まなぶ'],
      wordReading: 'まなぶ',
      gloss: ['study'],
    });
  });

  it('glosses a replaced alone reading with the entry that has it', () => {
    const out = applyOverrides(
      '人',
      [],
      { ...alone, id: '人:alone', kanji: '人' },
      { ...none, alone: { 人: ['にん'] } },
      ctx,
    );
    const nin = dict.bySpelling.get('人')!.find((w) => w.readings.includes('にん'))!;
    expect(out[0].gloss).toEqual(nin.gloss);
  });

  it('creates an alone question when absent', () => {
    const out = applyOverrides('山', [], null, { ...none, alone: { 山: ['やま'] } }, ctx);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ id: '山:alone', readings: ['やま'] });
    expect(out[0].gloss).toEqual(['mountain', 'hill']);
  });

  it('removes the alone question with null', () =>
    expect(
      applyOverrides('学', [sentence(1)], alone, { ...none, alone: { 学: null } }, ctx).map(
        (q) => q.id,
      ),
    ).toEqual(['学:1']));
});

describe('readingOrderOf', () => {
  it('keeps the alone overrides that list readings', () =>
    expect(readingOrderOf({ ...none, alone: { 文: ['ぶん', 'ふみ'], 盲: null } })).toEqual(
      new Map([['文', ['ぶん', 'ふみ']]]),
    ));
});
