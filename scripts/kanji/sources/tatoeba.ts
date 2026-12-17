export interface Sentence {
  id: number;
  text: string;
  author: string | null;
}

const NULL = '\\N';

/** Tatoeba *_sentences_detailed.tsv: id, lang, text, username, date added, date modified. */
export function parseSentences(lines: Iterable<string>): Map<number, Sentence> {
  const sentences = new Map<number, Sentence>();
  for (const line of lines) {
    const [rawId, , text, author] = line.split('\t');
    const id = Number(rawId);
    if (!Number.isInteger(id) || !text) continue;
    sentences.set(id, { id, text, author: author && author !== NULL ? author : null });
  }
  return sentences;
}

/** Tatoeba jpn-eng_links.tsv: jpn id, eng id. */
export function parseLinks(lines: Iterable<string>): Map<number, number[]> {
  const links = new Map<number, number[]>();
  for (const line of lines) {
    const [a, b] = line.split('\t').map(Number);
    if (!Number.isInteger(a) || !Number.isInteger(b)) continue;
    const list = links.get(a) ?? [];
    list.push(b);
    links.set(a, list);
  }
  for (const list of links.values()) list.sort((x, y) => x - y);
  return links;
}

export interface Transcription {
  /** Tatoeba furigana markup: [漢字|かん|じ] or [今日|きょう] around each kanji run */
  text: string;
  /** null for an automatic transcription nobody has reviewed */
  author: string | null;
}

/** Tatoeba jpn_transcriptions.tsv: id, lang, script, username, transcription. */
export function parseTranscriptions(lines: Iterable<string>): Map<number, Transcription> {
  const transcriptions = new Map<number, Transcription>();
  for (const line of lines) {
    const [rawId, lang, script, author, text] = line.split('\t');
    const id = Number(rawId);
    if (!Number.isInteger(id) || lang !== 'jpn' || script !== 'Hrkt' || !text) continue;
    transcriptions.set(id, { text, author: author && author !== NULL ? author : null });
  }
  return transcriptions;
}
