import { KanaWordLevel, KanaWordScript } from 'app/kana/constants/kana-word-levels.constant';
import { KanaChar } from 'app/kana/models/kana-char.model';

export interface KanaWordEntry {
  kana: string;
  meaning: string;
  kanji?: string;
  level: KanaWordLevel;
}

export type KanaWordToken =
  | { kind: 'char'; char: KanaChar }
  | { kind: 'sokuon' } // っ / ッ
  | { kind: 'long' }; // ー

export interface KanaWord extends KanaWordEntry {
  script: KanaWordScript;
  /** `${script}:${kana}` */
  key: string;
  tokens: KanaWordToken[];
  /** Every accepted spelling; romaji[0] is the display reading. */
  romaji: string[];
}
