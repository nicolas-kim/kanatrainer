import { WordLevel, WordScript } from 'app/kana/constants/word-levels.constant';
import { KanaChar } from 'app/kana/models/kana-char.model';

export interface WordEntry {
  kana: string;
  meaning: string;
  kanji?: string;
  level: WordLevel;
}

export type WordToken =
  | { kind: 'char'; char: KanaChar }
  | { kind: 'sokuon' } // っ / ッ
  | { kind: 'long' }; // ー

export interface Word extends WordEntry {
  script: WordScript;
  /** `${script}:${kana}` */
  key: string;
  tokens: WordToken[];
  /** Every accepted spelling; romaji[0] is the display reading. */
  romaji: string[];
}
