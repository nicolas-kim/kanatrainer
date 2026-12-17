import { spellingsOf, tokenize } from 'app/kana/utils/kana-word-reading.util';

const KATAKANA_START = 0x30a1;
const KATAKANA_END = 0x30f6;
const KATA_TO_HIRA_OFFSET = 0x60;

export function isKanji(ch: string): boolean {
  const code = ch.codePointAt(0) ?? 0;
  return (code >= 0x4e00 && code <= 0x9fff) || (code >= 0x3400 && code <= 0x4dbf) || ch === '々';
}

export function toHiragana(kana: string): string {
  return [...kana]
    .map((ch) => {
      const code = ch.codePointAt(0) ?? 0;
      return code >= KATAKANA_START && code <= KATAKANA_END
        ? String.fromCodePoint(code - KATA_TO_HIRA_OFFSET)
        : ch;
    })
    .join('');
}

export function isReadable(reading: string): boolean {
  try {
    return spellingsOf(tokenize(reading)).length >= 1;
  } catch {
    return false;
  }
}
