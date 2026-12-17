export const LESSON_SIZE = 20;
export const MIN_LAST_LESSON = 10;
export const MAX_SENTENCES = 4;
export const MAX_SENTENCE_LENGTH = 30;
export const MAX_GLOSSES = 3;

export const CACHE_DIR = 'scripts/kanji/.cache';
export const OUTPUT_DIR = 'src/assets/kanji';

export const SOURCES = {
  tatoebaJpn:
    'https://downloads.tatoeba.org/exports/per_language/jpn/jpn_sentences_detailed.tsv.bz2',
  tatoebaEng:
    'https://downloads.tatoeba.org/exports/per_language/eng/eng_sentences_detailed.tsv.bz2',
  tatoebaLinks: 'https://downloads.tatoeba.org/exports/per_language/jpn/jpn-eng_links.tsv.bz2',
  tatoebaTranscriptions:
    'https://downloads.tatoeba.org/exports/per_language/jpn/jpn_transcriptions.tsv.bz2',
  kanjiData:
    'https://raw.githubusercontent.com/davidluzgouveia/kanji-data/00fd7079c3890f430759536f91aa5e854ec0ca4f/kanji.json',
  /** resolves to the jmdict-eng-<ver>.json.tgz and kanjidic2-en-<ver>.json.tgz release assets */
  jmdictSimplifiedRelease:
    'https://api.github.com/repos/scriptin/jmdict-simplified/releases/latest',
} as const;
