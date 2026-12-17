import type { JlptLevel } from 'app/kana/models/kanji-data.model';
import { LESSON_SIZE, MIN_LAST_LESSON } from './config';
import type { KanjiInfo } from './sources/kanjidic';

export interface LessonSlot {
  level: JlptLevel;
  lesson: number;
}

const rank = (info: Map<string, KanjiInfo>, k: string): [number, number] => {
  const i = info.get(k);
  return [i?.frequency ?? Infinity, i?.strokes || Infinity];
};

/** Splits each level into lessons of LESSON_SIZE, ordered by frequency, strokes, code point. */
export function buildLessons(
  levels: Map<string, JlptLevel>,
  info: Map<string, KanjiInfo>,
): Map<string, LessonSlot> {
  const byLevel = new Map<JlptLevel, string[]>();
  for (const [kanji, level] of levels) byLevel.set(level, [...(byLevel.get(level) ?? []), kanji]);

  const result = new Map<string, LessonSlot>();
  for (const [level, list] of byLevel) {
    list.sort((a, b) => {
      const [fa, sa] = rank(info, a);
      const [fb, sb] = rank(info, b);
      return (
        (fa === fb ? 0 : fa < fb ? -1 : 1) ||
        (sa === sb ? 0 : sa < sb ? -1 : 1) ||
        a.codePointAt(0)! - b.codePointAt(0)!
      );
    });
    list.forEach((kanji, i) => {
      let lesson = Math.floor(i / LESSON_SIZE) + 1;
      const full = Math.floor(list.length / LESSON_SIZE);
      const remainder = list.length % LESSON_SIZE;
      if (full > 0 && remainder > 0 && remainder < MIN_LAST_LESSON && lesson > full) lesson = full;
      result.set(kanji, { level, lesson });
    });
  }
  return result;
}
