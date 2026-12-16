import { HIRAGANA_WORDS } from 'app/kana/constants/datasets/words/hiragana-words.dataset';
import { KATAKANA_WORDS } from 'app/kana/constants/datasets/words/katakana-words.dataset';
import { Script } from 'app/kana/enums/script.enum';
import { Word } from 'app/kana/models/word.model';
import { toWord } from 'app/kana/utils/word-reading.util';

export const WORDS: Word[] = [
  ...HIRAGANA_WORDS.map((e) => toWord(e, Script.Hiragana)),
  ...KATAKANA_WORDS.map((e) => toWord(e, Script.Katakana)),
];
