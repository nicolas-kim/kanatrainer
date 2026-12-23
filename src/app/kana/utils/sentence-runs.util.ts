import { FuriganaSpan } from 'app/kana/models/kanji-data.model';

/** Characters a line must not start with (closing punctuation, small kana, long vowel mark). */
const NO_LINE_START =
  /[、。，．,.・：；:;？！?!）」』】〕〉》］｝)\]}ーぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶ々ゝゞヽヾ…‥〜～]/u;

/**
 * A stretch of the sentence; rt is the furigana of a kanji part. breakBefore marks where the line
 * may wrap: each part is its own element, and Chrome finds no break between them on its own.
 */
export interface SentencePart {
  text: string;
  rt?: string;
  breakBefore: boolean;
}

/** Consecutive parts that are all, or all not, the target. */
export interface SentenceRun {
  target: boolean;
  parts: SentencePart[];
}

/**
 * Cuts `text` into runs that are or are not the target, each made of plain text and kanji with
 * their furigana. `spans` are in order and do not overlap.
 */
export function sentenceRuns(
  text: string,
  target: readonly [number, number],
  spans: readonly FuriganaSpan[],
): SentenceRun[] {
  const runs: SentenceRun[] = [];
  let at = 0;
  const push = (end: number, rt?: string): void => {
    if (end <= at) return;
    const isTarget = at >= target[0] && end <= target[1];
    let run = runs.at(-1);
    if (run?.target !== isTarget) {
      run = { target: isTarget, parts: [] };
      runs.push(run);
    }
    const breakBefore = at > 0 && !NO_LINE_START.test(text[at]);
    run.parts.push({ text: text.slice(at, end), breakBefore, ...(rt && { rt }) });
    at = end;
  };
  // plain text may cross the target's edges, so it is cut there
  const plainUntil = (end: number): void => {
    for (const edge of target) if (edge > at && edge < end) push(edge);
    push(end);
  };
  for (const [start, end, rt] of spans) {
    plainUntil(start);
    push(end, rt);
  }
  plainUntil(text.length);
  return runs;
}

/**
 * The furigana that help read a question without answering it: those over the kanji outside the
 * target, except where such a kanji is also one of the target's.
 */
export function helperFurigana(
  text: string,
  target: readonly [number, number],
  spans: readonly FuriganaSpan[],
): FuriganaSpan[] {
  const tested = new Set(Array.from(text.slice(target[0], target[1])));
  return spans.filter(
    ([start, end]) =>
      (end <= target[0] || start >= target[1]) &&
      !Array.from(text.slice(start, end)).some((ch) => tested.has(ch)),
  );
}
