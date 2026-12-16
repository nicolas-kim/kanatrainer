import { Script } from 'app/kana/enums/script.enum';

export const WORD_LEVELS = [1, 2, 3, 4, 5] as const;
export type WordLevel = (typeof WORD_LEVELS)[number];

export const WORD_SCRIPTS = [Script.Hiragana, Script.Katakana] as const;
export type WordScript = (typeof WORD_SCRIPTS)[number];
