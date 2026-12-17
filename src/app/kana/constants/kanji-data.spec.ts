import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  JLPT_LEVELS,
  JlptLevel,
  KanjiEntriesFile,
  KanjiIndexFile,
  KanjiLevelFile,
} from 'app/kana/models/kanji-data.model';
import { spellingsOf, tokenize } from 'app/kana/utils/kana-word-reading.util';

const DIR = join(process.cwd(), 'src/assets/kanji');
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const COUNT_TOLERANCE = 5;
const EXPECTED_COUNTS: Record<JlptLevel, number> = { 5: 79, 4: 166, 3: 367, 2: 367, 1: 1232 };
const HIRAGANA = /^[ぁ-ゖー]+$/;

const levelPath = (level: JlptLevel): string => join(DIR, `n${level}.json`);
const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;

const isKanji = (ch: string): boolean => {
  const code = ch.codePointAt(0) ?? 0;
  return (code >= 0x4e00 && code <= 0x9fff) || (code >= 0x3400 && code <= 0x4dbf);
};

const readable = (reading: string): boolean => {
  try {
    return spellingsOf(tokenize(reading)).length >= 1;
  } catch {
    return false;
  }
};

describe('generated kanji data', () => {
  const index = readJson<KanjiIndexFile>(join(DIR, 'index.json'));
  const entries = readJson<KanjiEntriesFile>(join(DIR, 'entries.json'));
  const files = JLPT_LEVELS.map((level) => readJson<KanjiLevelFile>(levelPath(level)));
  const levelOf = new Map(entries.kanji.map((k) => [k.glyph, k.level] as const));
  const questions = files.flatMap((f) => f.questions.map((q) => ({ level: f.level, q })));

  it('has one entry per kanji', () => {
    expect(levelOf.size).toBe(entries.kanji.length);
  });

  it('has an entry for every kanji of every lesson and every target', () => {
    const glyphs = [
      ...index.lessons.flatMap((l) => l.kanji),
      ...questions.flatMap(({ q }) => [...q.text.slice(q.target[0], q.target[1])].filter(isKanji)),
    ];
    expect([...new Set(glyphs.filter((g) => !levelOf.has(g)))]).toEqual([]);
  });

  it('puts each question in the level file of its kanji', () => {
    const bad = questions
      .filter(({ level, q }) => levelOf.get(q.kanji) !== level)
      .map(({ q }) => q.id);
    expect(bad).toEqual([]);
  });

  it('has lessons for all 5 levels, each kanji of the lesson level', () => {
    expect([...new Set(index.lessons.map((l) => l.level))].sort()).toEqual([1, 2, 3, 4, 5]);
    const missing = index.lessons.flatMap((l) =>
      l.kanji.filter((k) => levelOf.get(k) !== l.level).map((k) => `N${l.level}:${k}`),
    );
    expect(missing).toEqual([]);
  });

  it('puts exactly the kanji that have questions in lessons, each in one lesson', () => {
    const withQuestions = [...new Set(questions.map(({ q }) => q.kanji))].sort();
    const inLessons = index.lessons.flatMap((l) => l.kanji);
    expect(inLessons.length).toBe(new Set(inLessons).size);
    expect([...inLessons].sort()).toEqual(withQuestions);
  });

  it.each(JLPT_LEVELS)('has the expected number of kanji for N%i', (level) => {
    const count = entries.kanji.filter((k) => k.level === level).length;
    expect(Math.abs(count - EXPECTED_COUNTS[level])).toBeLessThanOrEqual(COUNT_TOLERANCE);
  });

  it('highlights a span that contains the question kanji', () => {
    const bad = questions
      .filter(({ q }) => !q.text.slice(q.target[0], q.target[1]).includes(q.kanji))
      .map(({ q }) => q.id);
    expect(bad).toEqual([]);
  });

  it('only has hiragana readings that give at least one romaji spelling', () => {
    const bad = questions.flatMap(({ q }) =>
      q.readings.filter((r) => !HIRAGANA.test(r) || !readable(r)).map((r) => `${q.id}:${r}`),
    );
    expect(bad).toEqual([]);
  });

  it('only uses kanji of the question level or easier in sentences', () => {
    const bad = questions
      .filter(({ q }) => q.kind === 'sentence')
      .flatMap(({ level, q }) =>
        [...q.text]
          .filter(isKanji)
          .filter((ch) => (levelOf.get(ch) ?? 0) < level)
          .map((ch) => `${q.id}:${ch}`),
      );
    expect(bad).toEqual([]);
  });

  it('gives every sentence a translation and Tatoeba ids', () => {
    const bad = questions
      .filter(({ q }) => q.kind === 'sentence')
      .filter(({ q }) => !q.translation || !q.source?.ja.id || !q.source?.en.id)
      .map(({ q }) => q.id);
    expect(bad).toEqual([]);
  });

  it('has unique question ids', () => {
    const ids = questions.map(({ q }) => q.id);
    expect(ids.length).toBe(new Set(ids).size);
  });

  it('has at most 4 sentence questions and 1 alone question per kanji', () => {
    const counts = new Map<string, { sentence: number; alone: number }>();
    for (const { q } of questions) {
      const c = counts.get(q.kanji) ?? { sentence: 0, alone: 0 };
      c[q.kind]++;
      counts.set(q.kanji, c);
    }
    const bad = [...counts].filter(([, c]) => c.sentence > 4 || c.alone > 1).map(([k]) => k);
    expect(bad).toEqual([]);
  });

  it.each(JLPT_LEVELS)('keeps the N%i file under 2 MB', (level) => {
    expect(statSync(levelPath(level)).size).toBeLessThan(MAX_FILE_BYTES);
  });

  it('keeps entries.json under 2 MB', () => {
    expect(statSync(join(DIR, 'entries.json')).size).toBeLessThan(MAX_FILE_BYTES);
  });
});
