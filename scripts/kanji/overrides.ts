import type { KanjiQuestionData } from 'app/kana/models/kanji-data.model';
import { MAX_SENTENCES } from './config';
import { englishFor, type SelectContext } from './select';

export interface Overrides {
  /** Tatoeba sentence ids */
  ban: number[];
  force: { kanji: string; sentenceId: number; start: number; end: number; readings: string[] }[];
  /** kanji -> readings; null = no alone question */
  alone: Record<string, string[] | null>;
}

const glossOf = (word: string, ctx: SelectContext): string[] =>
  ctx.dict.bySpelling.get(word)?.[0]?.gloss ?? [];

/** Gloss of the first entry of `word` that has `reading`, if any. */
const glossWithReading = (word: string, reading: string, ctx: SelectContext): string[] | null =>
  ctx.dict.bySpelling.get(word)?.find((w) => w.readings.includes(reading))?.gloss ?? null;

function forcedQuestion(f: Overrides['force'][number], ctx: SelectContext): KanjiQuestionData {
  const sentence = ctx.jpn.get(f.sentenceId);
  if (!sentence) {
    throw new Error(
      `overrides.json: forced sentence ${f.sentenceId} (${f.kanji}) not found in Tatoeba data`,
    );
  }
  const english = englishFor(f.sentenceId, ctx);
  if (!english) {
    throw new Error(`overrides.json: forced sentence ${f.sentenceId} has no English translation`);
  }
  const word = sentence.text.slice(f.start, f.end);
  return {
    id: `${f.kanji}:${sentence.id}`,
    kanji: f.kanji,
    kind: 'sentence',
    text: sentence.text,
    target: [f.start, f.end],
    readings: f.readings,
    word,
    wordReading: f.readings[0],
    gloss: glossWithReading(word, f.readings[0], ctx) ?? glossOf(word, ctx),
    translation: english.text,
    source: {
      ja: { id: sentence.id, author: sentence.author },
      en: { id: english.id, author: english.author },
    },
  };
}

/** Reading order of each alone override, which also orders sentence targets spelled with that kanji. */
export function readingOrderOf(o: Overrides): Map<string, string[]> {
  return new Map(
    Object.entries(o.alone).filter((e): e is [string, string[]] => Array.isArray(e[1])),
  );
}

export function applyOverrides(
  kanji: string,
  questions: KanjiQuestionData[],
  alone: KanjiQuestionData | null,
  o: Overrides,
  ctx: SelectContext,
): KanjiQuestionData[] {
  const banned = new Set(o.ban);
  const kept = questions.filter((q) => !banned.has(Number(q.id.split(':')[1])));
  const forced = o.force.filter((f) => f.kanji === kanji).map((f) => forcedQuestion(f, ctx));

  const sentences: KanjiQuestionData[] = [];
  const ids = new Set<string>();
  for (const q of [...forced, ...kept]) {
    if (sentences.length >= MAX_SENTENCES) break;
    if (ids.has(q.id)) continue;
    ids.add(q.id);
    sentences.push(q);
  }

  let aloneOut = alone;
  if (Object.hasOwn(o.alone, kanji)) {
    const readings = o.alone[kanji];
    aloneOut = readings
      ? {
          id: `${kanji}:alone`,
          kanji,
          kind: 'alone',
          text: kanji,
          target: [0, 1],
          readings,
          word: kanji,
          wordReading: readings[0],
          gloss: glossWithReading(kanji, readings[0], ctx) ?? alone?.gloss ?? glossOf(kanji, ctx),
        }
      : null;
  }
  return aloneOut ? [aloneOut, ...sentences] : sentences;
}
