export const JLPT_LEVELS = [5, 4, 3, 2, 1] as const; // N5 first
export type JlptLevel = (typeof JLPT_LEVELS)[number];

/** author is null when the sentence has no owner on Tatoeba */
export interface SentenceCredit {
  id: number;
  author: string | null;
}

/** hiragana shown over text.slice(start, end), a run of kanji */
export type FuriganaSpan = [start: number, end: number, reading: string];

/** one kanji of entries.json; its lesson, if any, is in index.json */
export interface KanjiEntryData {
  glyph: string;
  level: JlptLevel;
  meanings: string[];
  onyomi: string[];
  kunyomi: string[];
  strokes: number;
}

export interface KanjiQuestionData {
  /** `${kanji}:${sentenceId}` or `${kanji}:alone` */
  id: string;
  kanji: string;
  kind: 'sentence' | 'alone';
  /** the sentence, or the kanji itself for 'alone' */
  text: string;
  /** UTF-16 offsets into text (String.slice) */
  target: [start: number, end: number];
  /** hiragana; readings[0] is the main reading */
  readings: string[];
  /** dictionary form (食べる) */
  word: string;
  /** dictionary-form main reading (たべる) */
  wordReading: string;
  /** English, at most 3 */
  gloss: string[];
  /** 'sentence' only */
  translation?: string;
  /**
   * 'sentence' only: Tatoeba ids and authors; furiganaBy names the person who wrote or reviewed
   * the furigana, absent when they are automatic
   */
  source?: { ja: SentenceCredit; en: SentenceCredit; furiganaBy?: string };
  /** 'sentence' only: readings over every kanji of text, in order; the target's are ours */
  furigana?: FuriganaSpan[];
}

export interface KanjiLessonData {
  level: JlptLevel;
  lesson: number;
  kanji: string[];
  questionCount: number;
}

export interface KanjiIndexFile {
  version: 1;
  sources: Record<string, string>;
  lessons: KanjiLessonData[];
}

/** entries.json: every kanji of every level, N5 first */
export interface KanjiEntriesFile {
  version: 1;
  kanji: KanjiEntryData[];
}

export interface KanjiLevelFile {
  version: 1;
  level: JlptLevel;
  questions: KanjiQuestionData[];
}
