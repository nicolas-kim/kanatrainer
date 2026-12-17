export interface KanjiInfo {
  meanings: string[];
  onyomi: string[];
  kunyomi: string[];
  strokes: number;
  frequency: number | null;
}

interface RawCharacter {
  literal: string;
  misc?: { strokeCounts?: number[]; frequency?: number | null };
  readingMeaning?: {
    groups?: {
      readings?: { type: string; value: string }[];
      meanings?: { lang: string; value: string }[];
    }[];
  } | null;
}

/** jmdict-simplified kanjidic2. Only the fields of KanjiInfo are kept (licence constraint). */
export function parseKanjidic(json: unknown): Map<string, KanjiInfo> {
  const result = new Map<string, KanjiInfo>();
  const characters = ((json ?? {}) as { characters?: RawCharacter[] }).characters ?? [];
  for (const c of characters) {
    const groups = c.readingMeaning?.groups ?? [];
    const readings = groups.flatMap((g) => g.readings ?? []);
    result.set(c.literal, {
      meanings: groups
        .flatMap((g) => g.meanings ?? [])
        .filter((m) => m.lang === 'en')
        .map((m) => m.value),
      onyomi: readings.filter((r) => r.type === 'ja_on').map((r) => r.value),
      kunyomi: readings.filter((r) => r.type === 'ja_kun').map((r) => r.value),
      strokes: c.misc?.strokeCounts?.[0] ?? 0,
      frequency: c.misc?.frequency ?? null,
    });
  }
  return result;
}
