# Kanji Reading Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Kanji page where the learner reads a highlighted kanji word in a sentence (or a kanji on its own) and types its reading, for every JLPT level N5–N1, with content generated from open data by a re-runnable script.

**Architecture:** A Node generator (`scripts/kanji/`) turns KANJIDIC2, JMdict, Tatoeba and the JLPT lists into `src/assets/kanji/index.json` + one JSON file per level. The Angular app loads the index with the page and a level file the first time one of its lessons is selected, then runs the existing `QuizEngine` over the selected lessons' questions, weighted per kanji. A Sources page and footer line carry the licence credits; a monthly workflow regenerates the data as a pull request.

**Tech Stack:** Angular 21 (standalone, signals, OnPush), PrimeNG, ngx-translate, Jest + jest-preset-angular; generator in TypeScript run with `tsx` (honours the `app/*` path alias), `unbzip2-stream` and `tar` for decompression.

**Spec:** `docs/superpowers/specs/2026-12-17-kanji-reading-design.md`

## Global Constraints

- Only these data sources: KANJIDIC2 + JMdict (EDRDG, CC BY-SA 4.0, read through the `scriptin/jmdict-simplified` JSON releases, same data and licence), Tatoeba detailed sentences + links (CC BY 2.0 FR), JLPT levels from `davidluzgouveia/kanji-data` pinned at commit `00fd7079c3890f430759536f91aa5e854ec0ca4f`, field `jlpt_new` only (Jonathan Waller, CC BY).
- Never read or ship: Tatoeba `jpn_indices`, KANJIDIC2 SKIP / Pinyin / Four Corner / Morohashi / Korean / De Roo / Spahn-Hadamitzky fields, non-English glosses, Tatoeba audio, any other kanji-data field.
- Generated data is CC BY-SA 4.0: `src/assets/kanji/LICENSE` and `SOURCES.md` ship with it.
- Answers are typed in romaji; spellings come from `tokenize` + `spellingsOf` in `app/kana/utils/word-reading.util.ts`, never typed by hand.
- Kanji render with the existing `.kanji-fallback` class (system font). The typeface setting applies to kana only.
- Several common readings (今日 きょう/こんにち): accept every reading JMdict marks common for that spelling; none common → first listed reading only. Main reading = first common reading of the first entry.
- Kanji-alone readings exclude JMdict entries whose applicable senses are only `suf`, `pref` or `ctr`.
- Lessons: 20 kanji, ordered by KANJIDIC2 frequency (no frequency last, then strokes, then code point); a final lesson under 10 kanji merges into the previous one.
- Per kanji: up to 4 sentence questions + 1 kanji-alone question. Sentences ≤ 30 UTF-16 code units, every kanji in them at the question's JLPT level or easier.
- Storage keys: `kt.kanji-lessons`, `kt.kanji-stats`. All UI text in `src/assets/i18n/en-US.json`.
- The generator is deterministic: same inputs → byte-identical output.
- Initial bundle budget (600 kB warning) must still pass: kanji data is fetched, never imported.

## Review Focus

1. **A level file fails to load** (offline, 404 after deploy): the picker shows an error with Retry for that level; lessons of loaded levels keep working. → Task 7 test `marks a level as error and retries`.
2. **Stored lesson keys that no longer exist** after a regeneration reshuffles lessons (`n5:99`): no crash, unknown keys match nothing, the empty state shows. → Task 8 test `ignores unknown lesson keys`.
3. **The kanji appears twice in a sentence** (人は人を…): the highlight covers the occurrence the question was built for, not the first match. → Task 3 test `targets the occurrence at the given index`.
4. **A JMdict reading the kana datasets cannot spell** (ゐ, ゑ, ゎ, ゔ, a trailing っ): the generator drops it instead of shipping an unanswerable question. → Task 4 test `drops readings that do not tokenize` and Task 6 data spec.
5. **Switching lessons while a level file is loading**: the current card stays; new questions join the pool when the file arrives; deselecting every lesson empties the pool. → Task 8 test `adds questions when a level finishes loading`.

---

## File Structure

```
scripts/kanji/
  tsconfig.json              # Node/tsx settings for the generator (paths: app/* → src/app/*)
  config.ts                  # source URLs, pinned versions, limits (LESSON_SIZE = 20 …)
  download.ts                # fetch + cache + decompress (no tests: network)
  sources/jlpt.ts            # kanji-data → Map<kanji, JlptLevel>
  sources/kanjidic.ts        # kanjidic2-en JSON → Map<kanji, KanjiInfo>
  sources/jmdict.ts          # jmdict-eng JSON → DictIndex
  sources/tatoeba.ts         # TSV lines → sentences, translations, links
  kana.ts                    # isKanji, isReadable (tokenize check)
  lessons.ts                 # buildLessons
  target.ts                  # findTarget (span + readings at one kanji occurrence)
  select.ts                  # selectQuestions, aloneQuestion
  overrides.ts + overrides.json
  write.ts                   # deterministic JSON + LICENSE + SOURCES.md
  generate.ts                # CLI entry
  *.spec.ts + __fixtures__/  # unit tests on small fixtures
src/assets/kanji/            # generated, committed: index.json, n5.json … n1.json, LICENSE, SOURCES.md
src/app/kana/
  models/kanji-data.model.ts # JSON shapes shared by generator and app
  models/kanji-question.model.ts
  constants/kanji-data.spec.ts           # validates the committed data
  services/kanji-data.service.ts
  services/kanji-lesson-selection.service.ts
  services/kanji-stats.service.ts
  services/kanji-quiz.service.ts
  components/kanji-card/            # quiz card + meaning pop-in
  components/kanji-meaning/         # meaning card body
  components/kanji-lesson-picker/
  components/kanji-stats-view/
  pages/kanji/                      # replaces the coming-soon page
src/app/sources/sources.component.* # /sources page
.github/workflows/kanji-data.yml    # monthly regeneration PR
```

---

### Task 1: Data model and generator scaffold

**Files:**
- Create: `src/app/kana/models/kanji-data.model.ts`, `scripts/kanji/tsconfig.json`, `scripts/kanji/config.ts`, `scripts/kanji/kana.ts`, `scripts/kanji/kana.spec.ts`
- Modify: `package.json` (devDeps `tsx`, `unbzip2-stream`, `@types/unbzip2-stream`, `tar`; script `"kanji:generate": "tsx --tsconfig scripts/kanji/tsconfig.json scripts/kanji/generate.ts"`), `tsconfig.spec.json` (include `scripts/**/*.ts`), `angular.json` lint patterns (+ `scripts/**/*.ts`), `.gitignore` (+ `scripts/kanji/.cache/`)

**Interfaces:**
- Produces (`kanji-data.model.ts`, imported by generator and app):

```ts
export const JLPT_LEVELS = [5, 4, 3, 2, 1] as const; // N5 first
export type JlptLevel = (typeof JLPT_LEVELS)[number];

export interface SentenceCredit { id: number; author: string | null } // null = no owner on Tatoeba

export interface KanjiEntryData {
  glyph: string; level: JlptLevel; lesson: number; // lesson is 1-based within the level
  meanings: string[]; onyomi: string[]; kunyomi: string[]; strokes: number;
}

export interface KanjiQuestionData {
  id: string;                 // `${kanji}:${sentenceId}` or `${kanji}:alone`
  kanji: string;
  kind: 'sentence' | 'alone';
  text: string;               // the sentence, or the kanji itself for 'alone'
  target: [start: number, end: number]; // UTF-16 offsets into text (String.slice)
  readings: string[];         // hiragana; readings[0] is the main reading
  word: string;               // dictionary form (食べる)
  wordReading: string;        // dictionary-form main reading (たべる)
  gloss: string[];            // English, at most 3
  translation?: string;       // 'sentence' only
  source?: { ja: SentenceCredit; en: SentenceCredit }; // 'sentence' only
}

export interface KanjiLessonData { level: JlptLevel; lesson: number; kanji: string[]; questionCount: number }
export interface KanjiIndexFile { version: 1; sources: Record<string, string>; lessons: KanjiLessonData[] }
export interface KanjiLevelFile { version: 1; level: JlptLevel; kanji: KanjiEntryData[]; questions: KanjiQuestionData[] }
```

- Produces (`scripts/kanji/kana.ts`): `isKanji(ch: string): boolean` (U+4E00–U+9FFF, U+3400–U+4DBF, 々), `toHiragana(kana: string): string` (katakana → hiragana, ー kept), `isReadable(reading: string): boolean` (true when `spellingsOf(tokenize(reading))` does not throw and returns ≥ 1 spelling).
- Produces (`config.ts`): `LESSON_SIZE = 20`, `MIN_LAST_LESSON = 10`, `MAX_SENTENCES = 4`, `MAX_SENTENCE_LENGTH = 30`, `MAX_GLOSSES = 3`, `CACHE_DIR`, `OUTPUT_DIR = 'src/assets/kanji'`, and `SOURCES` with these URLs:
  - `https://downloads.tatoeba.org/exports/per_language/jpn/jpn_sentences_detailed.tsv.bz2`
  - `https://downloads.tatoeba.org/exports/per_language/eng/eng_sentences_detailed.tsv.bz2`
  - `https://downloads.tatoeba.org/exports/per_language/jpn/jpn-eng_links.tsv.bz2`
  - `https://raw.githubusercontent.com/davidluzgouveia/kanji-data/00fd7079c3890f430759536f91aa5e854ec0ca4f/kanji.json`
  - jmdict-simplified latest release assets `jmdict-eng-<ver>.json.tgz` and `kanjidic2-en-<ver>.json.tgz`, resolved through `https://api.github.com/repos/scriptin/jmdict-simplified/releases/latest`.

- [ ] **Step 1: Install dev dependencies and wire config files** (package.json, tsconfig.spec.json, angular.json, .gitignore, `scripts/kanji/tsconfig.json` extending the root with `"module": "nodenext"`, `"moduleResolution": "nodenext"`, `"noEmit": true`, `"types": ["node"]`).

Run: `npm i -D tsx unbzip2-stream @types/unbzip2-stream tar`
Expected: installs without peer errors.

- [ ] **Step 2: Write failing tests `scripts/kanji/kana.spec.ts`**

```ts
it('detects kanji and the repeat mark', () => {
  expect(isKanji('山')).toBe(true); expect(isKanji('々')).toBe(true);
  expect(isKanji('や')).toBe(false); expect(isKanji('ア')).toBe(false);
});
it('converts katakana readings to hiragana', () => {
  expect(toHiragana('ジン')).toBe('じん'); expect(toHiragana('ひと')).toBe('ひと');
});
it('accepts readings the kana datasets can spell', () => {
  expect(isReadable('がっこう')).toBe(true); expect(isReadable('きょう')).toBe(true);
});
it('rejects readings the kana datasets cannot spell', () => {
  expect(isReadable('ゐる')).toBe(false); expect(isReadable('いっ')).toBe(false);
});
```

- [ ] **Step 3: Run** `npx jest scripts/kanji/kana.spec.ts` → FAIL (module not found).
- [ ] **Step 4: Implement** `kanji-data.model.ts`, `config.ts`, `kana.ts`.
- [ ] **Step 5: Run** `npx jest scripts/kanji/kana.spec.ts` → PASS; `npm run lint` → no errors.
- [ ] **Step 6: Commit** `feat(kanji): data model and generator scaffold`

---

### Task 2: Source parsers

**Files:**
- Create: `scripts/kanji/sources/jlpt.ts`, `kanjidic.ts`, `jmdict.ts`, `tatoeba.ts`, matching `*.spec.ts`, and `scripts/kanji/__fixtures__/` (`kanji-data.json`, `kanjidic2.json`, `jmdict.json`, `jpn.tsv`, `eng.tsv`, `links.tsv`, each with a handful of real-shaped records: 人, 山, 日, 今, 学, 生, 食, 書, 明)

**Interfaces:**
- Consumes: `JlptLevel`, `toHiragana`.
- Produces:

```ts
// jlpt.ts
parseJlpt(json: unknown): Map<string, JlptLevel>      // jlpt_new 1..5 only; null/other dropped
// kanjidic.ts
interface KanjiInfo { meanings: string[]; onyomi: string[]; kunyomi: string[]; strokes: number; frequency: number | null }
parseKanjidic(json: unknown): Map<string, KanjiInfo>   // lang 'en' meanings; ja_on (katakana) / ja_kun (hiragana, okurigana marker '.')
// jmdict.ts
interface DictWord { id: string; spelling: string; readings: string[]; commonReadings: string[]; pos: string[]; gloss: string[] }
interface DictIndex { bySpelling: Map<string, DictWord[]>; spellingsWithKanji: Map<string, string[]> } // kanji → spellings containing it
parseJmdict(json: unknown): DictIndex
// tatoeba.ts
interface Sentence { id: number; text: string; author: string | null }
parseSentences(lines: Iterable<string>): Map<number, Sentence>  // '\N' author → null
parseLinks(lines: Iterable<string>): Map<number, number[]>       // jpn id → eng ids, ascending
```

`DictWord` is one (entry, kanji spelling) pair: `readings` are the kana elements whose `appliesToKanji` is `*` or contains the spelling (JMdict order); `commonReadings` the subset with `common: true`; `pos` and `gloss` are from the senses applying to that spelling (English glosses, first `MAX_GLOSSES` of the first applicable sense). Entries keep JMdict order inside `bySpelling`.

- [ ] **Step 1: Write failing tests** (one file per parser). Key assertions:

```ts
// jlpt.spec.ts
expect(parseJlpt(fixture).get('人')).toBe(5);
expect(parseJlpt({ '亜': { jlpt_new: null } }).has('亜')).toBe(false);
// kanjidic.spec.ts
const 人 = parseKanjidic(fixture).get('人')!;
expect(人.onyomi).toEqual(['ジン', 'ニン']); expect(人.kunyomi).toContain('ひと');
expect(人.meanings).toContain('person'); expect(人.strokes).toBe(2);
expect(Object.keys(人)).toEqual(['meanings', 'onyomi', 'kunyomi', 'strokes', 'frequency']); // no other fields
// jmdict.spec.ts
const idx = parseJmdict(fixture);
expect(idx.bySpelling.get('今日')![0].commonReadings).toEqual(['きょう', 'こんにち']);
expect(idx.bySpelling.get('人')!.map((w) => w.pos)).toContainEqual(['suf']);
expect(idx.spellingsWithKanji.get('食')).toContain('食べる');
// tatoeba.spec.ts
expect(parseSentences(['4702\tjpn\t何かしてみましょう。\tmookeee\t\\N\t2011-08-26']).get(4702))
  .toEqual({ id: 4702, text: '何かしてみましょう。', author: 'mookeee' });
expect(parseSentences(['1\tjpn\tテスト。\t\\N\t\\N\t\\N']).get(1)!.author).toBeNull();
expect(parseLinks(['1\t9', '1\t4']).get(1)).toEqual([4, 9]);
```

- [ ] **Step 2: Run** `npx jest scripts/kanji/sources` → FAIL.
- [ ] **Step 3: Implement the four parsers.** Field names follow the jmdict-simplified 3.x schema (`words[].kanji[].text`, `kana[].appliesToKanji`, `kana[].common`, `sense[].partOfSpeech`, `sense[].appliesToKanji`, `sense[].gloss[].text`; `characters[].literal`, `misc.strokeCounts[0]`, `misc.frequency`, `readingMeaning.groups[].readings[].type|value`, `.meanings[].lang|value`). Check them against a real release file once and shape the fixtures from it.
- [ ] **Step 4: Run** `npx jest scripts/kanji/sources` → PASS.
- [ ] **Step 5: Commit** `feat(kanji): parsers for JLPT, KANJIDIC2, JMdict and Tatoeba`

---

### Task 3: Target word matching

**Files:**
- Create: `scripts/kanji/target.ts`, `scripts/kanji/target.spec.ts`

**Interfaces:**
- Consumes: `DictIndex`, `DictWord`, `isKanji`.
- Produces:

```ts
interface Target { start: number; end: number; readings: string[]; word: DictWord }
findTarget(text: string, kanjiIndex: number, dict: DictIndex): Target | null
```

Algorithm (not determined by the signature):
- Candidates are `dict.spellingsWithKanji.get(text[kanjiIndex])`. For each spelling `w`, `stem` = `w` up to and including its last kanji, `tail` = the rest.
- For each placement where `text.slice(i, i + stem.length) === stem` and `i ≤ kanjiIndex < i + stem.length`, let `shared` = the longest common prefix of `tail` and `text.slice(i + stem.length)`. The span is `[i, i + stem.length + shared.length]`.
- Reject the placement if `text[i - 1]` is a kanji, or if `shared === tail` and `text[span end]` is a kanji (the span must not cut a longer kanji run).
- Readings: take every `DictWord` with that spelling, use their `commonReadings` (or, if no entry has any, the first entry's `readings[0]`), and strip the uninflected rest `tail.slice(shared.length)` from the end. Reject a reading that doesn't end with that rest. Dedupe, keeping order.
- Choose the candidate with the longest stem, then the longest span, then the earliest `bySpelling` order. Return `null` when nothing matches or no reading survives.

- [ ] **Step 1: Write failing tests**

```ts
it('matches a compound', () => expect(pick('私は学生です。', '学')).toEqual({ span: '学生', readings: ['がくせい'] }));
it('cuts an inflected verb to the shared okurigana', () =>
  expect(pick('パンを食べました。', '食')).toEqual({ span: '食べ', readings: ['たべ'] }));
it('keeps only the kanji when okurigana diverges at once', () =>
  expect(pick('手紙を書きます。', '書')).toEqual({ span: '書', readings: ['か'] }));
it('accepts every common reading', () =>
  expect(pick('今日は暑い。', '今').readings).toEqual(['きょう', 'こんにち']));
it('targets the occurrence at the given index', () => {
  const t = findTarget('人は人を助ける。', 2, dict)!;
  expect([t.start, t.end]).toEqual([2, 3]);
});
it('refuses a span inside a longer kanji run', () => expect(findTarget('学生達', 0, dictWithout学生)).toBeNull());
it('returns null when no dictionary word covers the kanji', () => expect(findTarget('亜', 0, dict)).toBeNull());
```

(`pick(text, kanji)` is a test helper: `findTarget(text, text.indexOf(kanji), dict)` mapped to `{ span: text.slice(start, end), readings }`; `dict` is the Task 2 fixture.)

- [ ] **Step 2: Run** `npx jest scripts/kanji/target.spec.ts` → FAIL.
- [ ] **Step 3: Implement `findTarget`.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(kanji): find the target word around a kanji`

---

### Task 4: Lessons and question selection

**Files:**
- Create: `scripts/kanji/lessons.ts`, `scripts/kanji/select.ts`, `scripts/kanji/overrides.ts`, `scripts/kanji/overrides.json` (`{ "ban": [], "force": [], "alone": {} }`), specs for each

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces:

```ts
// lessons.ts
buildLessons(levels: Map<string, JlptLevel>, info: Map<string, KanjiInfo>): Map<string, { level: JlptLevel; lesson: number }>
// select.ts
interface SelectContext {
  levels: Map<string, JlptLevel>; dict: DictIndex; jpn: Map<number, Sentence>;
  eng: Map<number, Sentence>; links: Map<number, number[]>;
  byKanji: Map<string, number[]>;   // kanji → ids of jpn sentences containing it, ascending
}
indexSentences(jpn: Map<number, Sentence>): Map<string, number[]>
selectQuestions(kanji: string, ctx: SelectContext): KanjiQuestionData[]   // sentence questions, ≤ MAX_SENTENCES
aloneQuestion(kanji: string, dict: DictIndex): KanjiQuestionData | null
// overrides.ts
interface Overrides {
  ban: number[];                                                    // Tatoeba sentence ids
  force: { kanji: string; sentenceId: number; start: number; end: number; readings: string[] }[];
  alone: Record<string, string[] | null>;                          // kanji → readings, null = no alone question
}
applyOverrides(kanji: string, questions: KanjiQuestionData[], alone: KanjiQuestionData | null, o: Overrides, ctx: SelectContext): KanjiQuestionData[]
```

Selection rules (`selectQuestions`):
- A candidate sentence has `text.length ≤ MAX_SENTENCE_LENGTH`, no ASCII letters or digits, at least one linked English sentence (use the lowest id), and every kanji in it is in `levels` with level ≥ the kanji's level (N5 = 5 is easiest).
- Its target comes from `findTarget` at the first occurrence of the kanji, and every reading must pass `isReadable` (unreadable readings are dropped; if none are left, the sentence is skipped).
- Rank candidates by (text length, id). Walk them with one distinct `word.spelling` per question: first pick the best compound span (≥ 2 kanji), then the best span with 1 kanji, then fill in rank order up to `MAX_SENTENCES`.
- `aloneQuestion`: use the `DictWord`s whose spelling is exactly the kanji and whose `pos` has some tag outside `suf`/`pref`/`ctr`. Readings follow the Task 3 rule, filtered by `isReadable`; with no word or no reading left, return `null`. `text` = `target` covering the kanji, `id` = `${kanji}:alone`.
- Questions come out in a stable order: the alone question first, then the sentence questions in pick order.

- [ ] **Step 1: Write failing tests**

```ts
// lessons.spec.ts
it('cuts 45 kanji into lessons of 20, 25', ...);        // last chunk 5 < 10 merges
it('cuts 50 kanji into 20, 20, 10', ...);
it('orders by frequency, then strokes, then code point', ...);
// select.spec.ts
it('skips sentences with kanji above the level', ...);   // N5 kanji, sentence also has an N2 kanji → excluded
it('skips sentences without an English translation', ...);
it('skips sentences longer than 30 characters', ...);
it('prefers a compound and a single-kanji word', ...);   // 学: 学生 sentence + 学ぶ sentence picked before a 2nd compound
it('keeps at most 4 sentence questions with distinct words', ...);
it('credits both sentence authors', () => expect(q.source).toEqual({ ja: { id: 10, author: 'alice' }, en: { id: 20, author: null } }));
it('drops readings that do not tokenize', ...);
it('builds the alone question without suffix readings', () => expect(aloneQuestion('人', dict)!.readings).toEqual(['ひと']));
it('returns no alone question for a kanji that is only a suffix', () => expect(aloneQuestion('達', dict)).toBeNull());
// overrides.spec.ts
it('removes banned sentences', ...); it('adds a forced sentence with pinned readings', ...);
it('replaces or removes the alone question', ...);
```

- [ ] **Step 2: Run** `npx jest scripts/kanji/lessons.spec.ts scripts/kanji/select.spec.ts scripts/kanji/overrides.spec.ts` → FAIL.
- [ ] **Step 3: Implement** the three modules.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(kanji): lessons, question selection and overrides`

---

### Task 5: Download, write and generate

**Files:**
- Create: `scripts/kanji/download.ts`, `scripts/kanji/write.ts`, `scripts/kanji/write.spec.ts`, `scripts/kanji/generate.ts`

**Interfaces:**
- Consumes: everything above.
- Produces:

```ts
// download.ts
interface DownloadedSources { jpn: string; eng: string; links: string; kanjiData: string; jmdict: string; kanjidic: string; versions: Record<string, string> } // file paths + version labels
downloadSources(opts: { offline: boolean }): Promise<DownloadedSources>
// write.ts
serialize(value: unknown): string             // JSON.stringify(value) + '\n', keys in insertion order
writeOutput(dir: string, index: KanjiIndexFile, levels: KanjiLevelFile[], versions: Record<string, string>): void
// generate.ts — CLI: `npm run kanji:generate [-- --offline]`
```

- `download.ts`: caches under `CACHE_DIR`. Each file is downloaded once and reused with `--offline`. `.bz2` goes through `unbzip2-stream`, `.tgz` through `tar`. The jmdict-simplified version comes from the GitHub releases API. `versions` records the Tatoeba download date (from the `Last-Modified` header), the jmdict-simplified tag, and the kanji-data commit.
- `writeOutput` writes `index.json`, `n5.json` … `n1.json`, `LICENSE` (the CC BY-SA 4.0 legal-code URL plus a notice naming the sources), and `SOURCES.md` (each source, its licence, its version, and the EDRDG URLs from the spec).
- `generate.ts` steps: parse every source; `buildLessons`; for each kanji, `aloneQuestion` + `selectQuestions` + `applyOverrides`; fill `KanjiEntryData` from `KanjiInfo` (on'yomi stay in katakana, kun'yomi in hiragana, as in the spec); write. Then print a report with kanji per level, questions per level, every kanji that has 0 questions, and file sizes.

- [ ] **Step 1: Write failing test** `write.spec.ts`: `serialize` gives the same output on two calls; `writeOutput` into a temp dir creates exactly `index.json, n5.json, n4.json, n3.json, n2.json, n1.json, LICENSE, SOURCES.md`; `SOURCES.md` contains `CC BY-SA 4.0`, `CC BY 2.0 FR`, `Jonathan Waller`, and `https://www.edrdg.org/wiki/index.php/KANJIDIC_Project`.
- [ ] **Step 2: Run** `npx jest scripts/kanji/write.spec.ts` → FAIL.
- [ ] **Step 3: Implement** `download.ts`, `write.ts`, `generate.ts`.
- [ ] **Step 4: Run** `npx jest scripts/kanji` → PASS.
- [ ] **Step 5: Commit** `feat(kanji): download sources and write level files`

---

### Task 6: Generate the data and validate it

**Files:**
- Create: `src/assets/kanji/*` (generated), `src/app/kana/constants/kanji-data.spec.ts`
- Modify: `scripts/kanji/overrides.json`, `scripts/kanji/config.ts` (only if tuning is needed)

**Interfaces:**
- Consumes: the generated files and `tokenize` / `spellingsOf`.

- [ ] **Step 1: Write the data spec** `kanji-data.spec.ts`. It reads the files with `fs` from `src/assets/kanji` and checks:
  - the index has lessons for all 5 levels, and every lesson's kanji appear in that level's file;
  - kanji counts per level are within ±5 of N5 79 / N4 166 / N3 367 / N2 367 / N1 1232;
  - every question's `text.slice(...target)` contains `question.kanji`;
  - every reading is hiragana and gives ≥ 1 spelling through `spellingsOf(tokenize(r))`;
  - every kanji in a sentence question's `text` is at the question's level or easier (levels come from the level files);
  - every sentence question has a `translation` and `source.ja.id` / `source.en.id`;
  - question ids are unique;
  - at most 4 sentence questions and 1 alone question per kanji;
  - each level file is under 1.5 MB.
- [ ] **Step 2: Run** `npx jest src/app/kana/constants/kanji-data.spec.ts` → FAIL (no files).
- [ ] **Step 3: Run the generator** `npm run kanji:generate` → report printed, files written.
- [ ] **Step 4: Review the output.** Spot-check 10 random questions per level, plus 今日, 明日, 一人, 人, 山, 食 and 書. Fix what you find through `overrides.json` or by tuning `config.ts`, then rerun with `--offline`. Write down the final 0-question count per level for the PR description.
- [ ] **Step 5: Run** `npx jest src/app/kana/constants/kanji-data.spec.ts` → PASS. Run the generator twice with `--offline` and check `git diff --stat src/assets/kanji` shows no change after the second run.
- [ ] **Step 6: Commit** `feat(kanji): generated kanji data for N5–N1`

---

### Task 7: KanjiDataService

**Files:**
- Create: `src/app/kana/models/kanji-question.model.ts`, `src/app/kana/services/kanji-data.service.ts`, `.spec.ts`

**Interfaces:**
- Consumes: `KanjiIndexFile`, `KanjiLevelFile`, `tokenize`, `spellingsOf`.
- Produces:

```ts
// kanji-question.model.ts
export interface KanjiQuestion extends KanjiQuestionData { level: JlptLevel; lesson: number; romaji: string[] } // romaji = union of spellings of every reading, readings[0] first
export type LevelStatus = 'idle' | 'loading' | 'ready' | 'error';
// KanjiDataService (providedIn root)
readonly lessons: Signal<KanjiLessonData[]>;               // [] until the index loads
readonly indexStatus: Signal<LevelStatus>;
levelStatus(level: JlptLevel): LevelStatus;                 // reads a signal
readonly questions: Signal<KanjiQuestion[]>;               // questions of every loaded level
entry(glyph: string): KanjiEntryData | undefined;           // from loaded levels
loadIndex(): void;                                          // idempotent
ensureLevel(level: JlptLevel): void;                        // idle|error → loading → ready|error; no-op when loading/ready
```

URLs: `assets/kanji/index.json`, `assets/kanji/n${level}.json` (relative, so the GitHub Pages base href applies; same as the i18n loader).

- [ ] **Step 1: Write failing tests** with `HttpTestingController`:
  - `loads the index once`;
  - `fetches a level only once`, even when `ensureLevel(5)` is called twice;
  - `builds romaji for every reading` (今日 question has `romaji` containing `kyou` and `konnichi`, with `kyou` first);
  - `marks a level as error and retries` (flush a 500 → `levelStatus(5) === 'error'`; a second `ensureLevel(5)` sends a new request);
  - `keeps questions of other loaded levels when one fails`.
- [ ] **Step 2: Run** `npx jest src/app/kana/services/kanji-data.service.spec.ts` → FAIL.
- [ ] **Step 3: Implement.** Attach `level`/`lesson` from the level file's `kanji` entries.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(kanji): data service loading levels on demand`

---

### Task 8: Lesson selection, stats and quiz services

**Files:**
- Create: `src/app/kana/services/kanji-lesson-selection.service.ts`, `kanji-stats.service.ts`, `kanji-quiz.service.ts`, specs

**Interfaces:**
- Consumes: `KanjiDataService`, `SrsStore`, `QuizEngine`, `LocalStorageService`.
- Produces:

```ts
// KanjiLessonSelectionService — key 'kt.kanji-lessons', default ['n5:1']
lessonKey(level: JlptLevel, lesson: number): string          // `n${level}:${lesson}` (exported function)
readonly activeKeys: WritableSignal<Set<string>>;
readonly activePool: Signal<KanjiQuestion[]>;                 // loaded questions whose lesson key is active
isActive(level, lesson): boolean; toggle(level, lesson): void; setLevel(level, on: boolean): void;
// constructor effect: loadIndex(), and ensureLevel(l) for every level with an active key
// KanjiStatsService extends SrsStore<{ kanji: string }> — key 'kt.kanji-stats', keyOf = (k) => k.kanji
// KanjiQuizService — same public surface as WordQuizService:
current, score, streak, last: Signal<{ question: KanjiQuestion; correct: boolean } | null>,
check(input), isFinalAnswer(input), submit(input), skip()
```

- Sanitizing `kt.kanji-lessons`: a non-array falls back to the default; otherwise keep only strings matching `/^n[1-5]:\d+$/` (an empty array is a valid choice).
- Quiz engine config: `keyOf = q.id`. `weightFor = stats.weightFor(q) / (number of questions in the pool for q.kanji)`, so every kanji gets its SRS weight however many questions it has. `recordResult = stats.recordResult(q, ok)`. `recentWindow = n => Math.max(1, Math.min(10, Math.floor(n / 2)))`.

- [ ] **Step 1: Write failing tests**
  - selection: `defaults to N5 lesson 1`; `ignores unknown lesson keys` (stored `['n5:99', 'x']` → `activePool()` empty, no throw); `keeps an empty selection`; `setLevel turns every lesson of one level on and off`; `requests the level of each active lesson`.
  - quiz: `adds questions when a level finishes loading` (select a lesson, flush the level file → `current()` becomes non-null); `records results per kanji` (submitting two different questions of 人 → `stats()['人'].seen === 2`); `splits a kanji's weight across its questions`; `deselecting every lesson empties the pool`.
- [ ] **Step 2: Run** `npx jest src/app/kana/services/kanji-` → FAIL.
- [ ] **Step 3: Implement** the three services.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(kanji): lesson selection, stats and quiz services`

---

### Task 9: Kanji card and meaning pop-in

**Files:**
- Create: `src/app/kana/components/kanji-card/kanji-card.component.{ts,html,scss,spec.ts}`, `src/app/kana/components/kanji-meaning/kanji-meaning.component.{ts,html,scss,spec.ts}`
- Modify: `src/assets/i18n/en-US.json` (`kanji.*` keys below)

**Interfaces:**
- Consumes: `KanjiQuizService`, `KanjiDataService.entry`, `SettingsService.font`, `dropLineBreaks`, `isLineBreak`, `isComposing`.
- Produces: `<kat-kanji-card />`; `<kat-kanji-meaning [result]="{ question, correct }" (closed)="…" />`.

`kanji-card` copies `word-card`'s structure and behaviour: score/streak, a one-row textarea that auto-submits on `isFinalAnswer`, Enter commits, Skip, the dismissed-card logic, focus handling, and the same pop-in / phone layout classes.
- Sentence questions: the sentence renders in `.kanji-fallback` with the target wrapped in `<u class="kanji-card__target">`.
- Alone questions: the kanji renders large, alone.

`kanji-meaning` shows:
- the status (correct / missed);
- the sentence with `<ruby>` furigana (`readings[0]`) on the target;
- the translation;
- the word, its `wordReading` and `gloss`, plus "also read: …" when `readings.length > 1`;
- one block per kanji of the target span that has an `entry()`: glyph, meanings, on'yomi, kun'yomi, JLPT level, strokes;
- the credit line linking `https://tatoeba.org/en/sentences/show/<id>` for ja and en, with "Tatoeba contributors" when `author` is null.

i18n keys: `kanji.emptyState` ("Pick at least one lesson to start practicing."), `kanji.prompt` ("Type the reading of the underlined word"), `kanji.promptAlone` ("Type the reading of this kanji"), `kanji.correct`, `kanji.missed`, `kanji.closeMeaning`, `kanji.translationLabel`, `kanji.wordLabel`, `kanji.alsoRead` ("Also read: {{readings}}"), `kanji.on` ("On"), `kanji.kun` ("Kun"), `kanji.level` ("N{{level}}"), `kanji.strokes` ("{{count}} strokes"), `kanji.credit` ("Sentence #{{jaId}} by {{jaAuthor}}, translation #{{enId}} by {{enAuthor}}, Tatoeba, CC BY 2.0 FR"), `kanji.unknownAuthor` ("Tatoeba contributors").

- [ ] **Step 1: Write failing tests** (provide a stub `KanjiQuizService`, as `word-card.component.spec.ts` does)
  - card: `underlines the target in a sentence`, where `u.kanji-card__target` text is `今日`; `shows a lone kanji without a sentence`; `submits a complete correct reading while typing` (`kyou`); `commits a wrong answer on Enter`; `shows the empty state`.
  - meaning: `puts the main reading over the target` (`rt` = `きょう`); `lists the other readings` (text contains `こんにち`); `shows each kanji of the word with on and kun readings`; `links both sentences on Tatoeba`; `credits Tatoeba contributors when the author is unknown`; `hides translation and credit for an alone question`.
- [ ] **Step 2: Run** `npx jest src/app/kana/components/kanji-card src/app/kana/components/kanji-meaning` → FAIL.
- [ ] **Step 3: Implement** both components and the i18n keys.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(kanji): quiz card and meaning pop-in`

---

### Task 10: Lesson picker, stats view and the Kanji page

**Files:**
- Create: `src/app/kana/components/kanji-lesson-picker/*`, `src/app/kana/components/kanji-stats-view/*`
- Modify: `src/app/kana/pages/kanji/kanji.component.{ts,html,scss,spec.ts}` (replace the coming-soon page), `src/app/kana/components/options-panel/options-panel.component.{ts,html}` (variant `'kanji'`: hides the hint toggle, resets `KanjiStatsService`), `src/assets/i18n/en-US.json` (drop `kanji.comingSoon`; add the keys below)

**Interfaces:**
- Consumes: `KanjiLessonSelectionService`, `KanjiDataService` (`lessons`, `indexStatus`, `levelStatus`, `ensureLevel`), `KanjiStatsService`, `KanjiDataService.entry`.
- Produces: `<kat-kanji-lesson-picker />`, `<kat-kanji-stats-view />`, the page using the `.words` grid layout (card left; picker, options, stats right).

- **Picker:** one block per level, N5 first. Each block has a title `N5` and All/None buttons (`setLevel`), plus one `p-togglebutton` tile per lesson styled like the word level tiles. A tile shows "Lesson {{n}}", the lesson's kanji (in `.kanji-fallback`) and its question count.
  - While the index loads, the picker shows a loading line.
  - For a level in `error`, it shows a message with a Retry button (`ensureLevel`).
- **Stats view:** mirrors `word-stats-view`. It shows accuracy per level (from `stats()` entries whose kanji has a loaded `entry()`) and the 10 weakest kanji (seen ≥ 2), each with its glyph and first meaning. Kanji from unloaded levels are left out of the weakest list.
- **i18n keys:** `kanji.lessons.title` ("Lessons"), `kanji.lessons.lesson` ("Lesson {{lesson}}"), `kanji.lessons.count` ("{{count}} questions"), `kanji.lessons.tileLabel` ("N{{level}} lesson {{lesson}}, {{count}} questions"), `kanji.lessons.allLabel` / `noneLabel` ("Select / Clear all N{{level}} lessons"), `kanji.lessons.loading` ("Loading lessons…"), `kanji.lessons.error` ("Could not load N{{level}}."), `kanji.lessons.retry` ("Retry"), `kanji.stats.title` ("Kanji stats"), `kanji.stats.weakest` ("Weakest kanji"), `kanji.stats.empty` ("Answer a few kanji to see your stats.").

- [ ] **Step 1: Write failing tests**
  - picker: `renders one block per level, N5 first`; `toggles a lesson`; `shows a retry button for a level that failed`.
  - stats: `shows accuracy per level`; `lists the weakest kanji`; `shows the empty state`.
  - page: `renders card, picker, options and stats`.
  - options panel: `kanji variant resets kanji stats`.
- [ ] **Step 2: Run** `npx jest src/app/kana/components/kanji-lesson-picker src/app/kana/components/kanji-stats-view src/app/kana/pages/kanji src/app/kana/components/options-panel` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(kanji): lesson picker, stats and page`

---

### Task 11: Navigation, Sources page, footer, scaffold cleanup, flag on

**Files:**
- Create: `src/app/sources/sources.component.{ts,html,scss,spec.ts}`
- Modify: `src/app/@shared/enums/route.enum.ts` (+ `Sources`), `src/app/@shared/constants/routes.constant.ts` (`/sources`, title `sources.title`), `src/app/app.routes.ts` (lazy `/sources`), `src/app/app.component.{ts,html,scss,spec.ts}` (Kanji nav link when `FEATURE_FLAGS_TOKEN.kanji`; footer), `src/app/kana/constants/feature-flags.constant.ts` (`kanji: true`), `src/app/kana/components/kana-grid/kana-grid.component.{ts,html,spec.ts}` (remove the kanji section), `src/app/kana/enums/script.enum.ts` (remove `Kanji` if nothing else uses it), `src/assets/i18n/en-US.json` (`nav.kanji`, `sources.*`, `footer.*`; remove `scripts.kanji` if unused)
- Delete: `src/app/kana/constants/datasets/kanji.dataset.stub.ts` and its `datasets.spec.ts` assertions

**Interfaces:**
- Produces: the route `/sources`; the footer in `app.component.html` after `<router-outlet />`.

**Footer copy** (`footer.credit`): "Kanji data: KANJIDIC2 & JMdict (EDRDG, CC BY-SA 4.0), Tatoeba (CC BY 2.0 FR), JLPT lists by Jonathan Waller (CC BY)". Then a link `footer.sources` ("Sources") to `/sources`.

**Sources page:** one section per source with the name, what it is used for, the licence name linked to its legal code, and the links:
- EDRDG: `https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project`, `https://www.edrdg.org/wiki/index.php/KANJIDIC_Project`, `https://www.edrdg.org/edrdg/licence.html`;
- jmdict-simplified: `https://github.com/scriptin/jmdict-simplified`;
- Tatoeba: `https://tatoeba.org`, `https://tatoeba.org/en/terms_of_use`;
- JLPT: Jonathan Waller, `https://www.tanos.co.uk/jlpt/`, via `https://github.com/davidluzgouveia/kanji-data`;
- the four OFL fonts, already listed in the README.

Add a closing line: "The kanji data generated from these sources is published under CC BY-SA 4.0." Follow EDRDG's sample wording at `edrdg.org/edrdg/sample.html` for the EDRDG paragraph.

- [ ] **Step 1: Write failing tests**
  - app: `shows the Kanji link when the flag is on`; `hides it when the flag is off` (override `FEATURE_FLAGS_TOKEN`); `renders the footer credit with a Sources link`.
  - sources: `links every source and licence` (asserts the EDRDG, Tatoeba and kanji-data hrefs are present, plus the text `CC BY-SA 4.0`).
  - routes: `/sources` resolves; `/kanji` no longer redirects with the default flags.
- [ ] **Step 2: Run** `npx jest src/app/app src/app/sources src/app/@shared` → FAIL.
- [ ] **Step 3: Implement**, remove the scaffold, and turn the flag on. Keep the guard: it still protects `/kanji` if the flag goes back off.
- [ ] **Step 4: Run** `npm test` → all PASS; `npm run lint` → clean; `npm run build` → succeeds within the initial budget.
- [ ] **Step 5: Commit** `feat(kanji): navigation, sources page and footer credit`

---

### Task 12: Monthly regeneration workflow and docs

**Files:**
- Create: `.github/workflows/kanji-data.yml`
- Modify: `README.md` (Kanji section in Features, storage keys table, "Data" section with credits, `npm run kanji:generate`), `docs/superpowers/specs/2026-12-17-kanji-reading-design.md` (Data sources: note that JMdict/KANJIDIC2 are read through jmdict-simplified, marked as the builder's call), `docs/screenshot-kanji.png`

**Workflow:**
- Triggers: `schedule: cron '0 6 2 * *'` and `workflow_dispatch`.
- Permissions: `contents: write`, `pull-requests: write`.
- Steps: checkout → setup-node 24 with npm cache → `npm ci` → `npm run kanji:generate` → `npm test` → if `git status --porcelain src/assets/kanji` is non-empty, push branch `chore/kanji-data-<yyyy-mm>` and run `gh pr create --title "chore: refresh kanji data (<yyyy-mm>)" --body "<generator report>"` with `GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}`.

- [ ] **Step 1: Write the workflow.** Validate it with `npx --yes action-validator .github/workflows/kanji-data.yml` (or GitHub's workflow syntax check once pushed) → no errors.
- [ ] **Step 2: Update README and the spec note.** Take the screenshot with `npm start` on `/kanji`, with one lesson selected and the meaning pop-in visible.
- [ ] **Step 3: Run** `npm test && npm run lint && npm run build` → all green.
- [ ] **Step 4: Commit** `ci: monthly kanji data refresh` and `docs: kanji page in README`
- [ ] **Step 5: After merge, trigger the workflow once by hand** (`gh workflow run kanji-data.yml`). Expected: it finishes green, and either opens no PR (data unchanged) or opens a PR whose tests passed in the job.
