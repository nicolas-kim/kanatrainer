import { Script } from 'app/kana/enums/script.enum';

export const KANA_WORD_LEVELS = [1, 2, 3, 4, 5] as const;
export type KanaWordLevel = (typeof KANA_WORD_LEVELS)[number];

export const KANA_WORD_SCRIPTS = [Script.Hiragana, Script.Katakana] as const;
export type KanaWordScript = (typeof KANA_WORD_SCRIPTS)[number];
