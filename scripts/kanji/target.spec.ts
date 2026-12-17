import fixture from './__fixtures__/jmdict.json';
import { parseJmdict } from './sources/jmdict';
import { findTarget } from './target';

const dict = parseJmdict(fixture);
const dictWithout学生 = parseJmdict({
  ...fixture,
  words: fixture.words.filter((w) => !w.kanji.some((k) => k.text === '学生')),
});

const pick = (text: string, kanji: string) => {
  const t = findTarget(text, text.indexOf(kanji), dict)!;
  return { span: text.slice(t.start, t.end), readings: t.readings };
};

describe('findTarget', () => {
  it('matches a compound', () =>
    expect(pick('私は学生です。', '学')).toEqual({ span: '学生', readings: ['がくせい'] }));
  it('cuts an inflected verb to the shared okurigana', () =>
    expect(pick('パンを食べました。', '食')).toEqual({ span: '食べ', readings: ['たべ'] }));
  it('keeps only the kanji when okurigana diverges at once', () =>
    expect(pick('手紙を書きます。', '書')).toEqual({ span: '書', readings: ['か'] }));
  it('accepts every common reading', () =>
    expect(pick('今日は暑い。', '今').readings).toEqual(['きょう', 'こんにち']));
  it('targets the occurrence at the given index', () => {
    const t = findTarget('人は人を助ける。', 2, dict)!;
    expect([t.start, t.end]).toEqual([2, 3]);
  });
  it('refuses a span inside a longer kanji run', () =>
    expect(findTarget('学生達', 0, dictWithout学生)).toBeNull());
  it('returns null when no dictionary word covers the kanji', () =>
    expect(findTarget('亜', 0, dict)).toBeNull());
});

describe('findTarget on inflections and boundaries', () => {
  const word = (
    spelling: string,
    reading: string,
    pos: string[],
    { kanjiCommon = true, kanaCommon = true, misc = [] as string[] } = {},
  ) => ({
    id: spelling + reading,
    kanji: [{ text: spelling, common: kanjiCommon }],
    kana: [{ text: reading, common: kanaCommon }],
    sense: [{ partOfSpeech: pos, misc, gloss: [{ lang: 'eng', text: spelling }] }],
  });
  const pickIn = (words: ReturnType<typeof word>[], text: string, kanji: string) => {
    const t = findTarget(text, text.indexOf(kanji), parseJmdict({ words }))!;
    return { span: text.slice(t.start, t.end), readings: t.readings };
  };

  it('ignores a longer word whose okurigana only partly matches', () =>
    expect(
      pickIn(
        [word('食べる', 'たべる', ['v1']), word('食べなれる', 'たべなれる', ['v1'])],
        '食べなさい。',
        '食',
      ),
    ).toEqual({ span: '食べ', readings: ['たべ'] }));

  it('cuts only verbs and i-adjectives to their stem', () =>
    expect(
      pickIn(
        [word('人', 'ひと', ['n']), word('人がいい', 'ひとがいい', ['adj-ix'])],
        '人がいる。',
        '人',
      ),
    ).toEqual({ span: '人', readings: ['ひと'] }));

  it('cuts an i-adjective before its inflection', () =>
    expect(pickIn([word('暑い', 'あつい', ['adj-i'])], '暑くない。', '暑')).toEqual({
      span: '暑',
      readings: ['あつ'],
    }));

  it('prefers the inflected verb over a noun with the same span', () =>
    expect(
      pickIn([word('歩', 'ほ', ['n']), word('歩く', 'あるく', ['v5k'])], '歩いた。', '歩'),
    ).toEqual({ span: '歩', readings: ['ある'] }));

  it('only accepts the sound change of the verb ending (作った is つくった, not なした)', () =>
    expect(
      pickIn([word('作す', 'なす', ['v5s']), word('作る', 'つくる', ['v5r'])], '作った。', '作'),
    ).toEqual({ span: '作', readings: ['つく'] }));

  it('accepts the sound change of 行く', () =>
    expect(pickIn([word('行く', 'いく', ['v5k-s'])], '行った。', '行')).toEqual({
      span: '行',
      readings: ['い'],
    }));

  it('keeps the noun when the next kana cannot inflect the verb', () =>
    expect(
      pickIn([word('話', 'はなし', ['n']), word('話す', 'はなす', ['v5s'])], '話をした。', '話'),
    ).toEqual({ span: '話', readings: ['はなし'] }));

  it('accepts a kanji right after a word that ends in kana', () =>
    expect(pickIn([word('既に', 'すでに', ['adv'])], '既に眠った。', '既')).toEqual({
      span: '既に',
      readings: ['すでに'],
    }));

  it('takes the gloss and dictionary reading from the entry of the main reading', () => {
    const dict2 = parseJmdict({
      words: [word('米', 'メートル', ['n']), word('米', 'こめ', ['n'])],
    });
    const t = findTarget('米です。', 0, dict2)!;
    expect([t.readings, t.wordReading, t.word.readings]).toEqual([['こめ'], 'こめ', ['こめ']]);
  });

  it('gives the dictionary-form reading of an inflected word', () =>
    expect(
      findTarget('食べた。', 0, parseJmdict({ words: [word('食べる', 'たべる', ['v1'])] }))!
        .wordReading,
    ).toBe('たべる'));

  it('skips words whose reading is not hiragana', () =>
    expect(
      pickIn(
        [word('東', 'ひがし', ['n']), word('東アジア', 'ひがしアジア', ['n'])],
        '東アジアです。',
        '東',
      ),
    ).toEqual({ span: '東', readings: ['ひがし'] }));

  it('only counts a reading as common when its kanji spelling is common too', () =>
    expect(
      pickIn(
        [word('秋', 'とき', ['n'], { kanjiCommon: false }), word('秋', 'あき', ['n'])],
        '秋です。',
        '秋',
      ),
    ).toEqual({ span: '秋', readings: ['あき'] }));

  it('falls back to the first reading of the first entry whose spelling is common', () =>
    expect(
      pickIn(
        [
          word('娘', 'じょう', ['n'], { kanjiCommon: false }),
          word('娘', 'むすめ', ['n'], { kanaCommon: false }),
        ],
        '娘です。',
        '娘',
      ),
    ).toEqual({ span: '娘', readings: ['むすめ'] }));

  it('skips suffix, prefix and counter entries', () =>
    expect(
      pickIn([word('人', 'じん', ['suf']), word('人', 'ひと', ['n'])], '人がいる。', '人'),
    ).toEqual({ span: '人', readings: ['ひと'] }));

  it('refuses a span next to a digit', () => {
    const dict2 = parseJmdict({ words: [word('円', 'えん', ['n']), word('時', 'じ', ['n'])] });
    expect(findTarget('５０円です。', 2, dict2)).toBeNull();
    expect(findTarget('時２回', 0, dict2)).toBeNull();
  });

  it('skips expressions, idioms and proverbs so the word inside matches', () => {
    const words = [
      word('夜が明ける', 'よがあける', ['exp', 'v1']),
      word('明ける', 'あける', ['v1']),
      word('明るい未来', 'あかるいみらい', ['n'], { misc: ['id'] }),
    ];
    expect(pickIn(words, '夜が明けた。', '明')).toEqual({ span: '明け', readings: ['あけ'] });
    expect(findTarget('明るい未来だ。', 0, parseJmdict({ words }))).toBeNull();
  });

  it('skips a spelling when one of its entries is an expression', () =>
    expect(
      pickIn(
        [
          word('男の子', 'おとこのこ', ['exp', 'n']),
          word('男の子', 'おのこ', ['n'], { kanjiCommon: false }),
          word('男', 'おとこ', ['n']),
        ],
        '男の子です。',
        '男',
      ),
    ).toEqual({ span: '男', readings: ['おとこ'] }));

  it('prefers a verb or adjective in its full dictionary form over a cut longer verb', () =>
    expect(
      pickIn(
        [word('強いる', 'しいる', ['v1']), word('強い', 'つよい', ['adj-i'])],
        '風が強いな。',
        '強',
      ),
    ).toEqual({ span: '強い', readings: ['つよい'] }));

  it('prefers a common spelling over a longer rare one across a word boundary', () =>
    expect(
      pickIn(
        [word('と金', 'ときん', ['n'], { kanjiCommon: false }), word('金', 'かね', ['n'])],
        'もっと金をくれ。',
        '金',
      ),
    ).toEqual({ span: '金', readings: ['かね'] }));

  it('lets a rare spelling win when no common one covers the kanji', () =>
    expect(
      pickIn([word('入山', 'にゅうざん', ['n'], { kanjiCommon: false })], '入山した。', '山'),
    ).toEqual({ span: '入山', readings: ['にゅうざん'] }));

  it('cuts an ichidan verb before any kana but a case particle (食べに行く)', () => {
    const words = [word('食', 'しょく', ['n']), word('食べる', 'たべる', ['v1'])];
    expect(pickIn(words, '食べに行こう。', '食')).toEqual({ span: '食べ', readings: ['たべ'] });
    expect(pickIn(words, '食べすぎた。', '食')).toEqual({ span: '食べ', readings: ['たべ'] });
  });

  it('never cuts 来る, whose stem reading changes (来い is こい, 来ます is き)', () =>
    expect(
      findTarget('来い！', 0, parseJmdict({ words: [word('来る', 'くる', ['vk'])] })),
    ).toBeNull());

  it('lets a rare spelling extend a common one over its okurigana (発つ)', () =>
    expect(
      pickIn(
        [word('発', 'はつ', ['n']), word('発つ', 'たつ', ['v5t'], { kanjiCommon: false })],
        '私は日曜日に発つ。',
        '発',
      ),
    ).toEqual({ span: '発つ', readings: ['たつ'] }));

  it('does not extend a common spelling over a particle (彼の…)', () =>
    expect(
      pickIn(
        [word('彼', 'かれ', ['pn']), word('彼の娘', 'あのこ', ['n'], { kanjiCommon: false })],
        '彼の娘です。',
        '彼',
      ),
    ).toEqual({ span: '彼', readings: ['かれ'] }));

  it('keeps a word when only some of its senses are idioms (空気)', () => {
    const kuuki = {
      id: '空気',
      kanji: [{ text: '空気', common: true }],
      kana: [{ text: 'くうき', common: true }],
      sense: [
        { partOfSpeech: ['n'], gloss: [{ lang: 'eng', text: 'air' }] },
        { partOfSpeech: ['n'], misc: ['id'], gloss: [{ lang: 'eng', text: 'mood' }] },
      ],
    };
    const t = findTarget(
      '空気が悪い。',
      0,
      parseJmdict({ words: [kuuki, word('空', 'そら', ['n'])] }),
    )!;
    expect(['空気が悪い。'.slice(t.start, t.end), t.readings]).toEqual(['空気', ['くうき']]);
  });
});

describe('findTarget with the sentence translation', () => {
  /** an entry with one sense per gloss list */
  const entry = (id: string, spelling: string, reading: string, senses: string[][]) => ({
    id,
    kanji: [{ text: spelling, common: true }],
    kana: [{ text: reading, common: true }],
    sense: senses.map((glosses) => ({
      partOfSpeech: ['n'],
      gloss: glosses.map((text) => ({ lang: 'eng', text })),
    })),
  });
  const zou = parseJmdict({
    words: [
      entry('1351820', '象', 'しょう', [['form', 'shape', 'figure', 'appearance', 'phenomenon']]),
      entry('1351830', '象', 'ぞう', [['elephant (Elephantidae spp.)']]),
    ],
  });
  const yuka = parseJmdict({
    words: [
      entry('1349370', '床', 'とこ', [
        ['bed', 'bedding'],
        ['sickbed'],
        ['alcove'],
        ['riverbed'],
        ['seedbed'],
        ['straw "core" of a tatami mat'],
        ['floor'],
      ]),
      entry('1349380', '床', 'ゆか', [
        ['floor'],
        ['stage (for the narrator and the shamisen player)'],
      ]),
    ],
  });
  const haku = parseJmdict({
    words: [
      {
        ...entry('1444150', '吐く', 'つく', [
          ['to breathe out', 'to breathe'],
          ['to tell (a lie)', 'to use (foul language)'],
          ['to vomit', 'to throw up', 'to spit up'],
        ]),
        sense: [
          ['to breathe out', 'to breathe'],
          ['to tell (a lie)', 'to use (foul language)'],
          ['to vomit', 'to throw up', 'to spit up'],
        ].map((g) => ({ partOfSpeech: ['v5k'], gloss: g.map((text) => ({ lang: 'eng', text })) })),
      },
      {
        ...entry('2646460', '吐く', 'はく', []),
        sense: [
          {
            partOfSpeech: ['v5k'],
            gloss: ['to vomit', 'to throw up', 'to spit up'].map((text) => ({ lang: 'eng', text })),
          },
        ],
      },
    ],
  });
  const find = (
    text: string,
    kanji: string,
    d: typeof zou,
    hint: Parameters<typeof findTarget>[3],
  ) => {
    const t = findTarget(text, text.indexOf(kanji), d, hint)!;
    return { readings: t.readings, wordReading: t.wordReading, gloss: t.word.gloss };
  };

  it('leads with the entry whose glosses share a word with the translation (象 elephant)', () =>
    expect(find('象は鼻が長い。', '象', zou, { english: 'An elephant has a long nose.' })).toEqual({
      readings: ['ぞう', 'しょう'],
      wordReading: 'ぞう',
      gloss: ['elephant (Elephantidae spp.)'],
    }));

  it('on equal overlap, prefers the entry that matches in an earlier sense (床 floor)', () =>
    expect(find('床は冷たい。', '床', yuka, { english: 'The floor is cold.' })).toEqual({
      readings: ['ゆか', 'とこ'],
      wordReading: 'ゆか',
      gloss: ['floor'],
    }));

  it('ranks an inflected verb by its glosses too (吐く vomit)', () =>
    expect(
      find('吐きそう。', '吐', haku, { english: "I think I'm going to throw up." }).readings,
    ).toEqual(['は', 'つ']));

  it('keeps the dictionary order when no gloss shares a word', () =>
    expect(find('象だ。', '象', zou, { english: 'It is big.' }).readings).toEqual([
      'しょう',
      'ぞう',
    ]));

  it('ignores stopwords when comparing (a, the, to…)', () =>
    expect(find('床だ。', '床', yuka, { english: 'It is the bed.' }).readings).toEqual([
      'とこ',
      'ゆか',
    ]));

  it('falls back to the alone override order when the translation decides nothing', () => {
    const readingOrder = new Map([['象', ['ぞう', 'しょう']]]);
    expect(find('象だ。', '象', zou, { english: 'It is big.', readingOrder })).toEqual({
      readings: ['ぞう', 'しょう'],
      wordReading: 'ぞう',
      gloss: ['elephant (Elephantidae spp.)'],
    });
  });

  it('ignores a match on an entry that gives no accepted reading (文 あや)', () => {
    const bun = parseJmdict({
      words: [
        entry('1505080', '文', 'ふみ', [['letter', 'note', 'mail']]),
        entry('1505090', '文', 'ぶん', [['sentence']]),
        {
          ...entry('2034990', '文', 'あや', [['figure', 'design'], ['style']]),
          kanji: [{ text: '文', common: false }],
        },
      ],
    });
    const readingOrder = new Map([['文', ['ぶん', 'ふみ']]]);
    expect(
      find('文は人なり。', '文', bun, { english: 'The style is the man himself.', readingOrder })
        .readings,
    ).toEqual(['ぶん', 'ふみ']);
  });

  it('lets the translation win over the alone override order', () => {
    const readingOrder = new Map([['床', ['とこ', 'ゆか']]]);
    expect(
      find('床は冷たい。', '床', yuka, { english: 'The floor is cold.', readingOrder }).readings,
    ).toEqual(['ゆか', 'とこ']);
  });
});
