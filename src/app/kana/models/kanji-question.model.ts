import { JlptLevel, KanjiQuestionData } from './kanji-data.model';

export interface KanjiQuestion extends KanjiQuestionData {
  level: JlptLevel;
  lesson: number;
  /** union of the romaji spellings of every reading, readings[0] first */
  romaji: string[];
}

export type LevelStatus = 'idle' | 'loading' | 'ready' | 'error';
