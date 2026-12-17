import { HIRAGANA_WORDS } from 'app/kana/constants/datasets/kana-words/hiragana-words.dataset';
import { KATAKANA_WORDS } from 'app/kana/constants/datasets/kana-words/katakana-words.dataset';
import { Script } from 'app/kana/enums/script.enum';
import { KanaWord } from 'app/kana/models/kana-word.model';
import { toKanaWord } from 'app/kana/utils/kana-word-reading.util';

export const KANA_WORDS: KanaWord[] = [
  ...HIRAGANA_WORDS.map((e) => toKanaWord(e, Script.Hiragana)),
  ...KATAKANA_WORDS.map((e) => toKanaWord(e, Script.Katakana)),
];
