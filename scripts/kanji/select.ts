import type { JlptLevel, KanjiQuestionData } from 'app/kana/models/kanji-data.model';
import { MAX_SENTENCE_LENGTH, MAX_SENTENCES } from './config';
import { isKanji } from './kana';
import { isAffix, type DictIndex } from './sources/jmdict';
import type { Sentence } from './sources/tatoeba';
import { findTarget, readingsOf } from './target';

export interface SelectContext {
  levels: Map<string, JlptLevel>;
  dict: DictIndex;
  jpn: Map<number, Sentence>;
  eng: Map<number, Sentence>;
  links: Map<number, number[]>;
  /** kanji -> ids of jpn sentences containing it, ascending */
  byKanji: Map<string, number[]>;
  /** single kanji -> reading order of its alone override, used when the translation decides nothing */
  readingOrder?: ReadonlyMap<string, readonly string[]>;
}

export function indexSentences(jpn: Map<number, Sentence>): Map<string, number[]> {
  const index = new Map<string, number[]>();
  for (const id of [...jpn.keys()].sort((a, b) => a - b)) {
    for (const ch of new Set([...jpn.get(id)!.text].filter(isKanji))) {
      const list = index.get(ch) ?? [];
      list.push(id);
      index.set(ch, list);
    }
  }
  return index;
}

/** Lowest-id English translation present in `eng`, or null. */
export function englishFor(jpnId: number, ctx: SelectContext): Sentence | null {
  for (const id of ctx.links.get(jpnId) ?? []) {
    const s = ctx.eng.get(id);
    if (s) return s;
  }
  return null;
}

const countKanji = (s: string): number => [...s].filter(isKanji).length;

interface Candidate {
  question: KanjiQuestionData;
  kanjiCount: number;
}

function candidate(kanji: string, sentence: Sentence, ctx: SelectContext): Candidate | null {
  const { text } = sentence;
  const level = ctx.levels.get(kanji);
  if (level === undefined || text.length > MAX_SENTENCE_LENGTH || /[A-Za-z0-9]/.test(text)) {
    return null;
  }
  for (const ch of text) {
    if (!isKanji(ch) || ch === '々') continue;
    const l = ctx.levels.get(ch);
    if (l === undefined || l < level) return null;
  }
  const english = englishFor(sentence.id, ctx);
  if (!english) return null;

  const target = findTarget(text, text.indexOf(kanji), ctx.dict, {
    english: english.text,
    readingOrder: ctx.readingOrder,
  });
  if (!target) return null;

  return {
    kanjiCount: countKanji(text.slice(target.start, target.end)),
    question: {
      id: `${kanji}:${sentence.id}`,
      kanji,
      kind: 'sentence',
      text,
      target: [target.start, target.end],
      readings: target.readings,
      word: target.word.spelling,
      wordReading: target.wordReading,
      gloss: target.word.gloss,
      translation: english.text,
      source: {
        ja: { id: sentence.id, author: sentence.author },
        en: { id: english.id, author: english.author },
      },
    },
  };
}

export function selectQuestions(kanji: string, ctx: SelectContext): KanjiQuestionData[] {
  const candidates = (ctx.byKanji.get(kanji) ?? [])
    .map((id) => ctx.jpn.get(id))
    .filter((s): s is Sentence => !!s)
    .map((s) => ({ s, c: candidate(kanji, s, ctx) }))
    .filter((x): x is { s: Sentence; c: Candidate } => x.c !== null)
    .sort((a, b) => a.s.text.length - b.s.text.length || a.s.id - b.s.id)
    .map((x) => x.c);

  const picked: Candidate[] = [];
  const words = new Set<string>();
  const take = (c: Candidate | undefined): void => {
    if (!c || picked.length >= MAX_SENTENCES || words.has(c.question.word)) return;
    picked.push(c);
    words.add(c.question.word);
  };
  take(candidates.find((c) => c.kanjiCount >= 2 && !words.has(c.question.word)));
  take(candidates.find((c) => c.kanjiCount === 1 && !words.has(c.question.word)));
  for (const c of candidates) take(c);
  return picked.map((c) => c.question);
}

export function aloneQuestion(kanji: string, dict: DictIndex): KanjiQuestionData | null {
  const words = (dict.bySpelling.get(kanji) ?? []).filter((w) => !isAffix(w));
  if (!words.some((w) => w.kanjiCommon)) return null;
  const found = readingsOf(words);
  if (!found) return null;
  const { readings } = found;
  return {
    id: `${kanji}:alone`,
    kanji,
    kind: 'alone',
    text: kanji,
    target: [0, 1],
    readings,
    word: kanji,
    wordReading: readings[0],
    gloss: found.word.gloss,
  };
}
