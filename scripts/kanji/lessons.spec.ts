import type { JlptLevel } from 'app/kana/models/kanji-data.model';
import { buildLessons } from './lessons';
import type { KanjiInfo } from './sources/kanjidic';

const info = (frequency: number | null, strokes = 5): KanjiInfo => ({
  meanings: [],
  onyomi: [],
  kunyomi: [],
  strokes,
  frequency,
});

const make = (n: number) => {
  const levels = new Map<string, JlptLevel>();
  const infos = new Map<string, KanjiInfo>();
  for (let i = 0; i < n; i++) {
    const k = String.fromCodePoint(0x4e00 + i);
    levels.set(k, 5);
    infos.set(k, info(i + 1));
  }
  return { levels, infos };
};

const sizes = (n: number) => {
  const { levels, infos } = make(n);
  const counts = new Map<number, number>();
  for (const { lesson } of buildLessons(levels, infos).values()) {
    counts.set(lesson, (counts.get(lesson) ?? 0) + 1);
  }
  return [...counts.values()];
};

describe('buildLessons', () => {
  it('cuts 45 kanji into lessons of 20, 25', () => expect(sizes(45)).toEqual([20, 25]));
  it('cuts 50 kanji into 20, 20, 10', () => expect(sizes(50)).toEqual([20, 20, 10]));
  it('keeps a single short lesson', () => expect(sizes(5)).toEqual([5]));
  it('orders by frequency, then strokes, then code point', () => {
    const levels = new Map<string, JlptLevel>([
      ['d', 4],
      ['c', 4],
      ['b', 4],
      ['a', 4],
      ['e', 3],
    ]);
    const infos = new Map([
      ['a', info(null, 1)],
      ['b', info(2, 9)],
      ['c', info(2, 3)],
      ['d', info(2, 3)],
      ['e', info(1)],
    ]);
    const lessons = buildLessons(levels, infos);
    expect(lessons.get('e')).toEqual({ level: 3, lesson: 1 });
    // all fit in one lesson, so check ordering through a size-1 view
    expect([...lessons.keys()].filter((k) => lessons.get(k)!.level === 4)).toEqual([
      'c',
      'd',
      'b',
      'a',
    ]);
  });
});
