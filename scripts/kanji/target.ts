import { isKanji, isReadable } from './kana';
import { contentWords, glossOverlap } from './overlap';
import { isAffix, isPhrase, type DictIndex, type DictWord } from './sources/jmdict';

export interface Target {
  start: number;
  end: number;
  readings: string[];
  /** the entry of the main reading */
  word: DictWord;
  /** dictionary-form main reading (たべる for 食べ) */
  wordReading: string;
}

export interface Readings {
  readings: string[];
  word: DictWord;
  wordReading: string;
}

/** What decides which accepted reading leads (the furigana) and whose gloss is shown. */
export interface ReadingHint {
  /** English translation of the sentence */
  english?: string;
  /** reading order used when no entry shares a word with `english` */
  order?: readonly string[];
}

export interface TargetHint {
  english?: string;
  /** single-kanji spelling -> reading order of its alone override */
  readingOrder?: ReadonlyMap<string, readonly string[]>;
}

const DIGIT = /\p{Nd}/u;
const HIRAGANA = /^[\u3041-\u3096ー]+$/;
const GODAN_ROWS = [
  'かきくけこ',
  'がぎぐげご',
  'さしすせそ',
  'たちつてと',
  'なにぬねの',
  'ばびぶべぼ',
  'まみむめも',
  'らりるれろ',
  'わいうえお',
];
/** sound change of a godan stem before た/て, by dictionary ending: 書いた, 買った, 読んだ */
const GODAN_EUPHONIC: Record<string, string> = {
  く: 'い',
  ぐ: 'い',
  う: 'っ',
  つ: 'っ',
  る: 'っ',
  ぬ: 'ん',
  ぶ: 'ん',
  む: 'ん',
};
/** an ichidan stem (食べ) is followed by any kana (食べた, 食べに, 食べすぎ…) but a case particle */
const ICHIDAN_NOT_NEXT = 'をがの';
const HIRAGANA_CHAR = /^[\u3041-\u3096]$/;
/** what follows an i-adjective stem: 暑かった, 暑く, 暑けれ, 暑さ, 暑すぎ, 暑そう, 暑がる, 暑げ, 暑み, 暑め */
const ADJECTIVE_NEXT = 'かくけさすそがげみめ';

const commonPrefixLength = (a: string, b: string): number => {
  let n = 0;
  while (n < a.length && n < b.length && a[n] === b[n]) n++;
  return n;
};

const lastKanjiIndex = (spelling: string): number => {
  for (let i = spelling.length - 1; i >= 0; i--) if (isKanji(spelling[i])) return i;
  return -1;
};

const isDigitAt = (text: string, i: number): boolean => DIGIT.test(text[i] ?? '');

const isKanjiAt = (text: string, i: number): boolean =>
  i >= 0 && i < text.length && isKanji(text[i]);

/** True when `next` can follow the stem left once the dictionary-form ending `rest` is inflected away. */
function inflectsWith(pos: string[], rest: string, next: string): boolean {
  if (rest.length !== 1 || next === '') return false;
  if (rest === 'い' && pos.includes('adj-i')) return ADJECTIVE_NEXT.includes(next);
  // 来る (vk) is never cut: its stem reading changes with the form (来ます き, 来ない こ)
  if (rest === 'る' && pos.some((p) => p.startsWith('v1'))) {
    return HIRAGANA_CHAR.test(next) && !ICHIDAN_NOT_NEXT.includes(next);
  }
  if (pos.some((p) => p.startsWith('v5'))) {
    const row = GODAN_ROWS.find((r) => r.includes(rest));
    const euphonic = pos.includes('v5k-s') ? 'っ' : (GODAN_EUPHONIC[rest] ?? '');
    return !!row && (row.includes(next) || euphonic.includes(next));
  }
  return false;
}

/**
 * Entries sorted by how many content words their glosses share with `english`, then by the
 * earliest sense that shares one; ties keep the dictionary order. `hits`: the entries sharing one.
 */
function rankByTranslation(
  entries: DictWord[],
  english: string | undefined,
): { ranked: DictWord[]; hits: Set<DictWord> } {
  if (!english || entries.length < 2) return { ranked: entries, hits: new Set() };
  const words = contentWords(english);
  const scored = entries.map((w, i) => ({ w, i, ...glossOverlap(w.senseGloss, words) }));
  scored.sort((a, b) => b.count - a.count || a.firstSense - b.firstSense || a.i - b.i);
  return {
    ranked: scored.map((s) => s.w),
    hits: new Set(scored.filter((s) => s.count > 0).map((s) => s.w)),
  };
}

/**
 * Readable hiragana readings of a spelling's entries, minus the uninflected rest of its okurigana:
 * the common ones, else the first reading of the first entry whose spelling is common, else of the
 * first entry. `word` is the entry of the main reading. The entry whose glosses best match the
 * translation leads; when none matches, `hint.order` (an alone override) orders the readings.
 */
export function readingsOf(
  entries: DictWord[],
  rest = '',
  hint: ReadingHint = {},
): Readings | null {
  const anyCommon = entries.some((w) => w.commonReadings.length > 0);
  const fallback = entries.find((w) => w.kanjiCommon) ?? entries[0];
  const { ranked, hits } = rankByTranslation(entries, hint.english);
  const base = anyCommon
    ? ranked.flatMap((w) => w.commonReadings.map((full) => ({ w, full })))
    : (fallback?.readings.slice(0, 1).map((full) => ({ w: fallback, full })) ?? []);
  const kept = base
    .filter(({ full }) => full.endsWith(rest))
    .map(({ w, full }) => ({ w, full, r: full.slice(0, full.length - rest.length) }))
    .filter(({ r }) => HIRAGANA.test(r) && isReadable(r));
  if (kept.length === 0) return null;
  // the translation decided only if an entry that gives an accepted reading shares a word
  const order = hint.order;
  if (order && !kept.some((k) => hits.has(k.w))) {
    const rankOf = (r: string): number => {
      const i = order.indexOf(r);
      return i === -1 ? order.length : i;
    };
    kept.sort((a, b) => rankOf(a.r) - rankOf(b.r));
  }
  return {
    readings: [...new Set(kept.map((k) => k.r))],
    word: kept[0].w,
    wordReading: kept[0].full,
  };
}

/**
 * [common kanji spelling, stem length, span length, full dictionary form of a verb or adjective,
 * spelling length]: compared in that order, larger wins; on a full tie the first found stays.
 * A rare spelling (人知) only wins when no common one (人) covers the kanji.
 */
type Rank = [number, number, number, number, number];

const isInflectable = (pos: string[]): boolean =>
  pos.some((p) => p === 'adj-i' || p === 'vk' || p.startsWith('v1') || p.startsWith('v5'));

/** particles after which a longer spelling is a different word (彼の娘), not okurigana */
const PARTICLES = 'のがをはにとでもへやか';

type Candidate = Target & { rank: Rank };

const outranks = (a: Rank, b: Rank): boolean => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
};

/**
 * Finds the dictionary word covering the kanji at `kanjiIndex`, cut to its inflection-safe span.
 * A word whose okurigana differs from the sentence only matches as a verb or i-adjective whose
 * last kana is inflected away, and only when the next kana is a possible inflection. Suffixes,
 * prefixes, counters and expressions are not targets, nor is a span next to a digit. A common
 * spelling beats a rare one, except a rare one running on over the winner's okurigana (発つ).
 */
export function findTarget(
  text: string,
  kanjiIndex: number,
  dict: DictIndex,
  hint: TargetHint = {},
): Target | null {
  const spellings = dict.spellingsWithKanji.get(text[kanjiIndex]) ?? [];
  const candidates: Candidate[] = [];

  for (const w of spellings) {
    const lastKanji = lastKanjiIndex(w);
    const stem = w.slice(0, lastKanji + 1);
    const tail = w.slice(lastKanji + 1);
    const all = dict.bySpelling.get(w) ?? [];
    // a spelling that is also an expression (男の子 おとこのこ) is skipped whole, so its rare
    // leftover entries (男の子 おのこ) do not take over
    if (all.some(isPhrase)) continue;
    const entries = all.filter((e) => !isAffix(e));
    if (entries.length === 0) continue;

    for (let i = text.indexOf(stem); i !== -1; i = text.indexOf(stem, i + 1)) {
      if (kanjiIndex < i || kanjiIndex >= i + stem.length) continue;
      const after = text.slice(i + stem.length);
      const shared = tail.slice(0, commonPrefixLength(tail, after));
      const rest = tail.slice(shared.length);
      const end = i + stem.length + shared.length;
      if (isKanjiAt(text, i - 1)) continue;
      if (isDigitAt(text, i - 1) || isDigitAt(text, end)) continue;
      if (shared.length === 0 && isKanjiAt(text, end)) continue;
      const pos = entries.flatMap((e) => e.pos);
      if (rest !== '' && !inflectsWith(pos, rest, text[end] ?? '')) continue;

      const found = readingsOf(entries, rest, {
        english: hint.english,
        order: hint.readingOrder?.get(w),
      });
      if (!found) continue;

      const fullForm = rest === '' && tail !== '' && isInflectable(pos) ? 1 : 0;
      const common = entries.some((e) => e.kanjiCommon) ? 1 : 0;
      candidates.push({
        start: i,
        end,
        ...found,
        rank: [common, stem.length, end - i, fullForm, w.length],
      });
    }
  }

  const pick = (list: Candidate[]): Candidate | null =>
    list.reduce<Candidate | null>((b, c) => (!b || outranks(c.rank, b.rank) ? c : b), null);
  let best = pick(candidates);
  if (!best) return null;
  // okurigana exception: a spelling that starts at the same place and runs on over the hiragana
  // after the winner (発 + つ, 係 + り) wins even if rare, unless that hiragana is a particle
  const next = text[best.end] ?? '';
  if (HIRAGANA_CHAR.test(next) && !PARTICLES.includes(next)) {
    const winner = best;
    best = pick(candidates.filter((c) => c.start === winner.start && c.end > winner.end)) ?? best;
  }
  const { start, end, readings, word, wordReading } = best;
  return { start, end, readings, word, wordReading };
}
