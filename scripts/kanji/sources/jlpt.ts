import type { JlptLevel } from 'app/kana/models/kanji-data.model';

const LEVELS: readonly number[] = [1, 2, 3, 4, 5];

/** kanji-data (kanji.json): only the `jlpt_new` field is read. */
export function parseJlpt(json: unknown): Map<string, JlptLevel> {
  const levels = new Map<string, JlptLevel>();
  for (const [kanji, entry] of Object.entries((json ?? {}) as Record<string, unknown>)) {
    const level = (entry as { jlpt_new?: unknown } | null)?.jlpt_new;
    if (typeof level === 'number' && LEVELS.includes(level)) {
      levels.set(kanji, level as JlptLevel);
    }
  }
  return levels;
}
