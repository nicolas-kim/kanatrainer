/** function words, plus the abbreviations and placeholders JMdict glosses use */
const STOPWORDS = new Set(
  `a an the and or but nor of to in on at by for with from as into onto up down out off over
  under about than then so too very not no is are was were be been being am do does did done
  have has had having will would shall should can could may might must i me my mine you your
  yours he him his she her hers it its we us our ours they them their theirs this that these
  those there here what which who whom whose when where why how all any some each every one
  ones oneself someone something somebody anyone anything etc esp eg ie usu also just only
  if don let lets`.split(/\s+/),
);

/** Lowercased English words of `text`, minus stopwords and single letters. */
export function contentWords(text: string): Set<string> {
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  return new Set(words.filter((w) => w.length > 1 && !STOPWORDS.has(w)));
}

export interface Overlap {
  /** distinct words shared with the sentence */
  count: number;
  /** index of the first sense that shares one, -1 when none does */
  firstSense: number;
}

/** How much an entry's senses (glosses of one sense joined in one string each) share with `words`. */
export function glossOverlap(senses: string[], words: Set<string>): Overlap {
  const shared = new Set<string>();
  let firstSense = -1;
  senses.forEach((sense, i) => {
    for (const w of contentWords(sense)) {
      if (!words.has(w)) continue;
      shared.add(w);
      if (firstSense === -1) firstSense = i;
    }
  });
  return { count: shared.size, firstSense };
}
