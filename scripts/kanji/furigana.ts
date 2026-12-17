import type { FuriganaSpan } from 'app/kana/models/kanji-data.model';
import { isKanji, toHiragana } from './kana';

const BRACKET = /\[([^|\]]+)\|([^\]]*)\]/g;

/** True when every character of `s` is hiragana or katakana (no reading needed). */
const isKana = (s: string): boolean => /^[ぁ-ゖァ-ヺー]+$/u.test(s);

/**
 * Reads Tatoeba furigana markup into the plain sentence and its reading spans (UTF-16 offsets).
 * `[場所|ば|しょ]` gives one span per character; `[今日|きょう]` stays whole. Kana inside a
 * bracket get no span.
 */
export function parseTranscription(markup: string): { text: string; spans: FuriganaSpan[] } {
  const spans: FuriganaSpan[] = [];
  let text = '';
  let last = 0;
  for (const m of markup.matchAll(BRACKET)) {
    text += markup.slice(last, m.index);
    last = m.index + m[0].length;
    const [, base, rawReadings] = m;
    const readings = rawReadings.split('|').map(toHiragana);
    const chars = Array.from(base);
    if (readings.length > 1 && readings.length === chars.length) {
      let at = text.length;
      chars.forEach((ch, i) => {
        if (readings[i] && !isKana(ch)) spans.push([at, at + ch.length, readings[i]]);
        at += ch.length;
      });
    } else if (readings.join('')) {
      spans.push([text.length, text.length + base.length, readings.join('')]);
    }
    text += base;
  }
  text += markup.slice(last);
  return { text, spans };
}

/**
 * Places `reading` over the kanji of `word` (which starts at `offset` in the sentence): each run of
 * kanji gets the part of the reading between the kana around it. Falls back to one span over the
 * whole word when the kana do not line up with the reading.
 */
export function targetFurigana(word: string, offset: number, reading: string): FuriganaSpan[] {
  const runs: { start: number; end: number }[] = [];
  let pattern = '';
  let i = 0;
  while (i < word.length) {
    if (isKanji(word[i])) {
      const start = i;
      while (i < word.length && isKanji(word[i])) i++;
      runs.push({ start, end: i });
      pattern += '(.+?)';
    } else {
      pattern += toHiragana(word[i]).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      i++;
    }
  }
  const match = new RegExp(`^${pattern}$`, 'u').exec(reading);
  if (!match || runs.length === 0) return [[offset, offset + word.length, reading]];
  return runs.map((run, k) => [offset + run.start, offset + run.end, match[k + 1]]);
}

/**
 * Furigana for a sentence question: the transcription's spans outside the target, and our own
 * reading over the target. Without a transcription, or when its text is not the sentence's, only
 * the target gets furigana.
 */
export function buildFurigana(
  question: { text: string; target: [number, number]; readings: string[] },
  markup: string | undefined,
): FuriganaSpan[] {
  const [start, end] = question.target;
  const own = targetFurigana(question.text.slice(start, end), start, question.readings[0]);
  if (!markup) return own;
  const parsed = parseTranscription(markup);
  if (parsed.text !== question.text) return own;
  const others = parsed.spans.filter(([s, e]) => e <= start || s >= end);
  return [...others, ...own].sort((a, b) => a[0] - b[0]);
}
