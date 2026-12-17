import { MAX_GLOSSES } from '../config';
import { isKanji } from '../kana';

export interface DictWord {
  id: string;
  spelling: string;
  readings: string[];
  /** readings marked common, kept only when this kanji spelling is common too */
  commonReadings: string[];
  /** this kanji spelling is marked common */
  kanjiCommon: boolean;
  pos: string[];
  /** misc tags (id, proverb, uk…) of each sense that applies to this spelling */
  senseMisc: string[][];
  gloss: string[];
  /** every English gloss of each applicable sense, one '; '-joined string per sense */
  senseGloss: string[];
}

export interface DictIndex {
  bySpelling: Map<string, DictWord[]>;
  /** kanji -> spellings containing it */
  spellingsWithKanji: Map<string, string[]>;
}

interface RawWord {
  id: string;
  kanji?: { text: string; common?: boolean }[];
  kana?: { text: string; common: boolean; appliesToKanji?: string[] }[];
  sense?: {
    partOfSpeech?: string[];
    misc?: string[];
    appliesToKanji?: string[];
    gloss?: { lang: string; text: string }[];
  }[];
}

const applies = (list: string[] | undefined, spelling: string): boolean =>
  (list ?? ['*']).some((k) => k === '*' || k === spelling);

const AFFIX_POS = new Set(['suf', 'pref', 'ctr']);
const PHRASE_MISC = new Set(['id', 'proverb']);

/** A suffix, prefix or counter only (人 じん), not a word on its own. */
export const isAffix = (w: DictWord): boolean => !w.pos.some((p) => !AFFIX_POS.has(p));

/**
 * A multi-word expression, idiom or proverb (夜が明ける, 親の心子知らず). In jmdict-simplified
 * 'exp' is a part of speech that comes with the inflection class (exp + v1), while 'id' and
 * 'proverb' are misc tags of a sense: a word counts only when every sense is one (空気 "air"
 * stays a word although one of its senses is an idiom).
 */
export const isPhrase = (w: DictWord): boolean =>
  w.pos.includes('exp') ||
  (w.senseMisc.length > 0 && w.senseMisc.every((m) => m.some((t) => PHRASE_MISC.has(t))));

/** jmdict-simplified jmdict-eng: one DictWord per (entry, kanji spelling). */
export function parseJmdict(json: unknown): DictIndex {
  const bySpelling = new Map<string, DictWord[]>();
  const spellingsWithKanji = new Map<string, string[]>();
  const words = ((json ?? {}) as { words?: RawWord[] }).words ?? [];

  for (const entry of words) {
    for (const { text: spelling, common: kanjiCommon = false } of entry.kanji ?? []) {
      const kana = (entry.kana ?? []).filter((k) => applies(k.appliesToKanji, spelling));
      const senses = (entry.sense ?? []).filter((s) => applies(s.appliesToKanji, spelling));
      const word: DictWord = {
        id: entry.id,
        spelling,
        readings: kana.map((k) => k.text),
        commonReadings: kanjiCommon ? kana.filter((k) => k.common).map((k) => k.text) : [],
        kanjiCommon,
        pos: [...new Set(senses.flatMap((s) => s.partOfSpeech ?? []))],
        senseMisc: senses.map((s) => s.misc ?? []),
        gloss: (senses[0]?.gloss ?? [])
          .filter((g) => g.lang === 'eng')
          .slice(0, MAX_GLOSSES)
          .map((g) => g.text),
        senseGloss: senses.map((s) =>
          (s.gloss ?? [])
            .filter((g) => g.lang === 'eng')
            .map((g) => g.text)
            .join('; '),
        ),
      };
      const list = bySpelling.get(spelling) ?? [];
      list.push(word);
      bySpelling.set(spelling, list);

      for (const ch of new Set([...spelling].filter(isKanji))) {
        const spellings = spellingsWithKanji.get(ch) ?? [];
        if (!spellings.includes(spelling)) spellings.push(spelling);
        spellingsWithKanji.set(ch, spellings);
      }
    }
  }
  return { bySpelling, spellingsWithKanji };
}
