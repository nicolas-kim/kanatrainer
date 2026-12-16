# Word Levels Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new `/words` page that quizzes graded hiragana/katakana words (levels 1–5 per script, multi-select), with generated romaji spellings, an English meaning card, and per-word weighted stats.

**Architecture:** The quiz logic in `QuizService` moves into a generic `QuizEngine<T>` (plain class, built in an injection context) that both the kana trainer and the new `WordQuizService` instantiate with their own pool, stats store and repeat window. Words are static datasets of `WordEntry`; pure utils tokenize each word against the existing kana datasets to derive accepted spellings and difficulty features, and a dataset spec enforces the level rules. The Words page mirrors the trainer layout with its own card, level picker and stats panel.

**Tech Stack:** Angular 21 standalone + signals, PrimeNG 21, ngx-translate, Jest (`jest-preset-angular`).

**Spec:** `docs/superpowers/specs/2026-12-16-word-levels-design.md`

## Global Constraints

- Angular standalone only, OnPush, strict TS/templates; selector prefix `kat`; imports via `app/...` alias.
- All UI strings through ngx-translate (`src/assets/i18n/en-US.json`); word meanings are English content in the datasets, not i18n.
- Kana trainer behaviour unchanged: every existing spec passes without edits to its assertions (only import paths/providers may change where a file moved).
- Existing localStorage keys `kt.selection`, `kt.stats`, `kt.settings` untouched. New keys: `kt.word-levels`, `kt.word-stats`.
- Weight formula (both stores): `0.05 + 1 - (correct + 1) / (seen + 2)`.
- Input normalisation as today: `input.normalize('NFKC').trim().toLowerCase()`.
- Tests follow repo style: `TestBed`, Arrange/Act/Assert comments where the file already uses them.
- Commit after each task (Conventional Commits, attribution line `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`).

## Review Focus

1. **Pool smaller than the repeat window** (one level with few words left, or pool of 1): the draw must still return a word, never loop or return null while the pool is non-empty. → Task 2 test `falls back when every candidate is in the recent window`.
2. **ん before a vowel / y**: `kin'en` and `kinnen` accepted for きんえん, `kinen` rejected; word-final ん auto-submits on `n`. → Task 3 tests.
3. **IME-style and full-width input**: `ko-hi-` and `ＫＯＯＨＩＩ` both correct for コーヒー. → Task 6 test `accepts IME long-vowel dashes and full-width input`.
4. **Stale stored data**: `kt.word-levels` with unknown keys / non-array, and `kt.word-stats` entries for words no longer in the dataset, must not crash or appear in stats. → Task 6 sanitize tests, Task 9 test `ignores stats for unknown words`.
5. **Long words on a narrow screen**: a 10-kana word stays on one line in the card at 360px. → Task 8 test asserts the `--word-length` style var; visual check in Task 10 at 360px.

---

### Task 1: Shared SRS store

Pull the persistence + weight logic out of `SrsStatsService` so word stats reuse it.

**Files:**
- Create: `src/app/kana/services/srs-store.ts`
- Modify: `src/app/kana/services/srs-stats.service.ts`
- Test: `src/app/kana/services/srs-store.spec.ts` (existing `srs-stats.service.spec.ts` must pass unchanged)

**Interfaces:**
- Produces:
  - `export const srsWeight = (stat: SrsStat): number` — the formula above.
  - `export abstract class SrsStore<T>` with `protected constructor(storageKey: string, keyOf: (item: T) => string)`; public `stats: Signal<Record<string, SrsStat>>`, `recordResult(item: T, correct: boolean): void`, `statFor(item: T): SrsStat`, `weightFor(item: T): number`, `reset(): void`. Reads/sanitises storage in the constructor (uses `inject(LocalStorageService)`, so subclasses are DI-created), persists with an `effect`, removes the key when empty — exactly today's behaviour.
  - `SrsStatsService extends SrsStore<KanaChar>` → `super('kt.stats', (c) => c.glyph)`; public API identical.

- [ ] **Step 1: Write failing tests** in `srs-store.spec.ts` using a tiny test subclass `@Injectable() class TestStore extends SrsStore<{ id: string }> { constructor() { super('kt.test', (i) => i.id); } }` provided via `TestBed`:
  - `srsWeight({ seen: 0, correct: 0 })` → `0.55`; `srsWeight({ seen: 8, correct: 8 })` → `0.05 + 1 - 9/10` (≈0.15).
  - `records under keyOf(item)` → after `recordResult({id:'x'}, true)`, `stats()` equals `{ x: { seen: 1, correct: 1 } }`.
  - `persists to its own storage key` → after `TestBed.tick()`, `localStorage.getItem('kt.test')` parses to the same object.
  - `drops invalid stored entries` → seed `kt.test` with `{ a: { seen: 1, correct: 2 }, b: { seen: 2, correct: 1 } }` → `stats()` is `{ b: … }`.
- [ ] **Step 2:** Run `npx jest src/app/kana/services/srs-store.spec.ts` → FAIL (module not found).
- [ ] **Step 3:** Implement `srs-store.ts` by moving `sanitize`, `ZERO`, `WEIGHT_FLOOR` and the method bodies out of `srs-stats.service.ts`; reduce `SrsStatsService` to the subclass.
- [ ] **Step 4:** Run `npx jest src/app/kana/services` → all PASS (new + existing srs/quiz specs).
- [ ] **Step 5:** Commit `refactor: extract generic SRS store from SrsStatsService`.

---

### Task 2: Generic quiz engine

**Files:**
- Create: `src/app/kana/services/quiz-engine.ts`
- Modify: `src/app/kana/services/quiz.service.ts`
- Test: `src/app/kana/services/quiz-engine.spec.ts` (existing `quiz.service.spec.ts`, `quiz-integration.spec.ts`, flashcard specs pass unchanged)

**Interfaces:**
- Consumes: nothing new.
- Produces:
  ```ts
  export interface QuizEngineConfig<T> {
    pool: Signal<T[]>;
    keyOf: (item: T) => string;
    weightFor: (item: T) => number;
    recordResult: (item: T, correct: boolean) => void;
    /** How many most-recent draws are excluded from the next draw. */
    recentWindow: (poolSize: number) => number;
  }
  export class QuizEngine<T extends { romaji: string[] }> {
    constructor(config: QuizEngineConfig<T>); // must run in an injection context (uses effect)
    readonly current: Signal<T | null>;
    readonly score: Signal<number>;
    readonly streak: Signal<number>;
    readonly seen: Signal<number>;
    next(): void;
    check(input: string): boolean;
    isFinalAnswer(input: string): boolean;
    submit(input: string): boolean;
    skip(): void;
  }
  export const normalizeAnswer = (input: string): string; // NFKC, trim, lowercase
  ```
- `QuizService` keeps its exact public API (`current: Signal<QuizQuestion | null>` etc.), holds `private readonly engine = new QuizEngine<KanaChar>({ pool: selection.activePool, keyOf: c => c.glyph, weightFor: c => this.stats.weightFor(c), recordResult: (c, ok) => this.stats.recordResult(c, ok), recentWindow: () => 1 })`, and exposes `current = computed(() => { const c = this.engine.current(); return c ? { char: c } : null; })` (computed keeps identity while the engine's item is unchanged, which an existing test asserts).

Draw rule (the part the signature doesn't fix): the engine keeps the keys of its last draws. Candidates = pool minus the last `recentWindow(pool.length)` keys; if that is empty, pool minus the current item; if still empty, the whole pool. Then weighted pick as today. With window 1 this is exactly today's kana behaviour. The pool effect redraws when the current key is no longer in the pool (compare by `keyOf`, not identity).

- [ ] **Step 1: Write failing tests** in `quiz-engine.spec.ts` (create the engine via `TestBed.runInInjectionContext`, items `{ key: string; romaji: string[] }`, `Math.random` spied where needed):
  - `never redraws an item inside the recent window` → pool of 6, window 3, 50 `skip()` calls: no key appears twice within any 4 consecutive draws.
  - `falls back when every candidate is in the recent window` → pool of 2, window 5: 10 `next()` calls always yield a non-null item and alternate.
  - `redraws when the current key leaves the pool` → replace pool with new objects having different keys → `current()` is one of them after `TestBed.tick()`.
  - `submit records via config and advances` → `recordResult` called with `(item, true)`, `score()` 1, `streak()` 1.
  - `isFinalAnswer waits when another accepted answer extends the input` → item romaji `['n','nn']`: `isFinalAnswer('n')` false, `isFinalAnswer('nn')` true.
- [ ] **Step 2:** Run `npx jest src/app/kana/services/quiz-engine.spec.ts` → FAIL.
- [ ] **Step 3:** Implement `quiz-engine.ts` (moving `normalize`, `pickWeighted`, `check`, `isFinalAnswer`, `submit`, `skip`, the pool effect from `quiz.service.ts`), then rewrite `QuizService` as the wrapper above.
- [ ] **Step 4:** Run `npx jest src/app/kana` → all PASS.
- [ ] **Step 5:** Commit `refactor: extract generic QuizEngine from QuizService`.

---

### Task 3: Word model and reading utils

Pure functions: tokenize a word against the kana datasets, generate accepted spellings, detect difficulty features.

**Files:**
- Create: `src/app/kana/models/word.model.ts`, `src/app/kana/enums/word-feature.enum.ts`, `src/app/kana/constants/word-levels.constant.ts`, `src/app/kana/utils/word-reading.util.ts`
- Test: `src/app/kana/utils/word-reading.util.spec.ts`

**Interfaces:**
- Produces:
  ```ts
  // word-levels.constant.ts
  export const WORD_LEVELS = [1, 2, 3, 4, 5] as const;
  export type WordLevel = (typeof WORD_LEVELS)[number];
  export const WORD_SCRIPTS = [Script.Hiragana, Script.Katakana] as const;
  export type WordScript = (typeof WORD_SCRIPTS)[number];

  // word.model.ts
  export interface WordEntry { kana: string; meaning: string; kanji?: string; level: WordLevel; }
  export type WordToken =
    | { kind: 'char'; char: KanaChar }
    | { kind: 'sokuon' }   // っ / ッ
    | { kind: 'long' };    // ー
  export interface Word extends WordEntry {
    script: WordScript;
    key: string;        // `${script}:${kana}`
    tokens: WordToken[];
    romaji: string[];   // every accepted spelling; romaji[0] = display reading
  }

  // word-feature.enum.ts
  export enum WordFeature { Dakuten = 'dakuten', Yoon = 'yoon', Sokuon = 'sokuon', LongVowel = 'long-vowel', Extended = 'extended' }

  // word-reading.util.ts
  export function tokenize(kana: string): WordToken[];              // throws Error(`Unknown kana "${x}" in "${kana}"`)
  export function spellingsOf(tokens: WordToken[]): string[];       // throws on sokuon at end / before a vowel
  export function featuresOf(tokens: WordToken[]): Set<WordFeature>;
  export function toWord(entry: WordEntry, script: WordScript): Word;
  ```

Rules (from the spec):
- `tokenize`: longest match (2 chars, then 1) over a glyph map built from `HIRAGANA` + `KATAKANA`; `っ`/`ッ` → sokuon, `ー` → long.
- `spellingsOf`: cartesian product of per-token options, deduplicated, preferred option first in each slot so `romaji[0]` is the Hepburn display reading:
  - char: its dataset `romaji`; except row `NN` (ん/ン): last token → `['n']`; next token's first spelling starts with a vowel or `y` → `["n'", 'nn']`; otherwise `['n', 'nn', "n'"]`.
  - sokuon: merges with the next char token: for each next spelling `s`, `s[0] + s`; if `s` starts with `ch`, `'t' + s` comes first (`tchi`, `cchi`).
  - long: `[v, '-']` where `v` = last letter of the previous token's first spelling.
- `featuresOf`: Dakuten = row in G, Z, D, B, P, GY, JY, DY, BY, PY; Yoon = row in KY…PY; Extended = row Extended; Sokuon = sokuon token; LongVowel = long token (hiragana vowel lengthening is not detected — curated by hand).

- [ ] **Step 1: Write failing tests** (`it.each` table, `spellingsOf(tokenize(kana))` unless noted):
  - `いぬ` → `['inu']`; `でんしゃ` → contains `densha`, `densya`, `dennsha`, `den'sha`, romaji[0] `densha`.
  - `きって` → `['kitte']`; `マッチ` → romaji[0] `matchi`, contains `macchi`, `matti`.
  - `コーヒー` → romaji[0] `koohii`, contains `ko-hi-`, `ko-hii`.
  - `きんえん` → contains `kin'en`, `kinnen`; does **not** contain `kinen`; romaji[0] `kin'en`.
  - `ほん` → exactly `['hon']`.
  - `ファッション` → romaji[0] `fasshon`, contains `hwassyon`.
  - `tokenize('あX')` throws `Unknown kana "X"`; `spellingsOf(tokenize('あっ'))` throws.
  - `featuresOf(tokenize('じしょ'))` equals `{Dakuten, Yoon}`; `パーティー` → `{Dakuten, LongVowel, Extended}`; `おかあさん` → empty set.
  - `toWord({ kana: 'ねこ', meaning: 'cat', kanji: '猫', level: 1 }, Script.Hiragana)` → `key` `'hiragana:ねこ'`, `romaji` `['neko']`.
- [ ] **Step 2:** `npx jest src/app/kana/utils` → FAIL.
- [ ] **Step 3:** Implement the files.
- [ ] **Step 4:** `npx jest src/app/kana/utils` → PASS.
- [ ] **Step 5:** Commit `feat: word model and romaji generation from kana datasets`.

---

### Task 4: Level rules + hiragana word list

**Files:**
- Create: `src/app/kana/utils/word-level-rules.util.ts`, `src/app/kana/constants/datasets/words/hiragana-words.dataset.ts`, `src/app/kana/constants/words.constant.ts`
- Test: `src/app/kana/utils/word-level-rules.util.spec.ts`, `src/app/kana/constants/datasets/words/words.datasets.spec.ts`

**Interfaces:**
- Consumes: Task 3 (`tokenize`, `featuresOf`, `toWord`, `WordEntry`, `WordLevel`).
- Produces:
  - `export function levelViolation(word: Word): string | null` — `null` if the word fits its level, else a human-readable reason (used in test failure messages).
  - `export const HIRAGANA_WORDS: WordEntry[]`
  - `export const WORDS: Word[]` in `words.constant.ts` = `HIRAGANA_WORDS` mapped with `toWord(e, Script.Hiragana)` (Task 5 appends katakana).

Level rules (`levelViolation`), "tokens" = `word.tokens.length`, F = `featuresOf`:

| Script | Level | Must | Must not |
|---|---|---|---|
| hiragana | 1 | 2–4 tokens | any F |
| hiragana | 2 | Dakuten | Yoon, Sokuon |
| hiragana | 3 | Yoon | Sokuon |
| hiragana | 4 | — (っ or long vowel, curated) | — |
| hiragana | 2–4 | — | ≥5 tokens **and** ≥2 kinds in F (that's L5) |
| hiragana | 5 | ≥5 tokens and ≥2 kinds in F | — |
| katakana | 1 | 2–4 tokens | any F |
| katakana | 2 | Dakuten | LongVowel, Yoon, Sokuon, Extended |
| katakana | 3 | LongVowel | Yoon, Sokuon, Extended |
| katakana | 4 | Yoon or Sokuon | Extended |
| katakana | 2–4 | ≤5 tokens | — |
| katakana | 5 | Extended, or ≥6 tokens | — |

Word list content (hiragana): 60–80 words per level (target 70), common vocabulary (JLPT N5/N4, everyday words), meaning = short lowercase English gloss of 1–4 words (`'train'`, `'post office'`), `kanji` set when the word is normally written in kanji. No duplicates. Avoid hiragana long vowels in L1–L3 (not machine-checked). No を, ゐ, ゑ. File grouped by level with a comment header per level.

- [ ] **Step 1: Write failing tests:**
  - `word-level-rules.util.spec.ts`: `it.each` of known cases → `levelViolation` null for `ねこ`/1, `かぎ`/2, `でんしゃ`/3, `きって`/4, `しょうがっこう`/5 (hiragana); `メモ`/1, `テレビ`/2, `コーヒー`/3, `シャツ`/4, `パーティー`/5 (katakana); non-null for `かぎ`/1, `でんしゃ`/2, `ちゅうしゃじょう`/3, `コーヒー`/2, `ファッション`/4.
  - `words.datasets.spec.ts`, parameterised over `[Script.Hiragana, HIRAGANA_WORDS]` (Task 5 adds katakana):
    - `every word tokenizes and has spellings` (map `toWord`, expect no throw, `romaji.length > 0`).
    - `every word fits its level` → collect `levelViolation` results, `expect(violations).toEqual([])` (message lists all offenders).
    - `has at least 60 words per level` for each `WORD_LEVELS`.
    - `has no duplicate kana`.
    - `every meaning is non-empty and lowercase-trimmed`.
- [ ] **Step 2:** `npx jest src/app/kana/utils/word-level-rules src/app/kana/constants/datasets/words` → FAIL.
- [ ] **Step 3:** Implement `levelViolation`, write the hiragana list, create `WORDS`.
- [ ] **Step 4:** Same command → PASS. Fix words (move level / replace) until no violations, rather than loosening rules.
- [ ] **Step 5:** Commit `feat: hiragana word list with level rules`.

---

### Task 5: Katakana word list

**Files:**
- Create: `src/app/kana/constants/datasets/words/katakana-words.dataset.ts`
- Modify: `src/app/kana/constants/words.constant.ts`, `src/app/kana/constants/datasets/words/words.datasets.spec.ts`

**Interfaces:**
- Produces: `export const KATAKANA_WORDS: WordEntry[]`; `WORDS` now = hiragana then katakana.

Content: same counts and meaning style as Task 4. Everyday loanwords (`kanji` normally absent; set it only for native words commonly written in katakana that have a kanji form, e.g. none required). Respect the ≤5-token cap for L2–L4.

- [ ] **Step 1:** Add `[Script.Katakana, KATAKANA_WORDS]` to the dataset spec's parameter table (file exports `[]` for now).
- [ ] **Step 2:** `npx jest src/app/kana/constants/datasets/words` → katakana cases FAIL (count).
- [ ] **Step 3:** Write the list; append to `WORDS`.
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5:** Commit `feat: katakana word list`.

---

### Task 6: Word services

**Files:**
- Create: `src/app/kana/services/word-level-selection.service.ts`, `src/app/kana/services/word-stats.service.ts`, `src/app/kana/services/word-quiz.service.ts`
- Test: one `*.spec.ts` beside each

**Interfaces:**
- Consumes: `WORDS`, `Word`, `WordLevel`, `WordScript`, `WORD_LEVELS`, `WORD_SCRIPTS` (Tasks 3–5); `SrsStore` (Task 1); `QuizEngine` (Task 2).
- Produces:
  - `WordLevelSelectionService` (root): storage `kt.word-levels` (array of `` `${script}:${level}` `` strings), default `['hiragana:1', 'katakana:1']`, sanitised like `KanaSelectionService` (non-array → default; unknown keys dropped; `[]` kept). API: `activeKeys: WritableSignal<Set<string>>`, `activePool: Signal<Word[]>`, `isActive(script: WordScript, level: WordLevel): boolean`, `toggle(script, level): void`, `setAll(script: WordScript, on: boolean): void`, `countFor(script, level): number`.
  - `WordStatsService extends SrsStore<Word>` → `super('kt.word-stats', (w) => w.key)`.
  - `WordQuizService` (root): `current: Signal<Word | null>`, `score`, `streak`, `check`, `isFinalAnswer`, `submit(input): boolean`, `skip(): void`, plus `last: Signal<{ word: Word; correct: boolean } | null>` set by `submit` and `skip` (skip → `correct: false`). Engine `recentWindow: (n) => Math.max(1, Math.min(10, Math.floor(n / 2)))`.

- [ ] **Step 1: Write failing tests:**
  - selection: `defaults to hiragana and katakana level 1`; `activePool is the union of active levels` (toggle hiragana 2 → pool contains every hiragana L1+L2 word and nothing else of hiragana); `setAll(Katakana, false)` leaves hiragana keys; `sanitises stored data` (`'nope'` → default; `['hiragana:9', 'katakana:3']` → only `katakana:3`; `[]` → empty); `persists to kt.word-levels`.
  - stats: `keys stats by word key` → `recordResult(word, true)` → `stats()[word.key]` `{seen:1, correct:1}`; `kt.stats` untouched.
  - quiz (real `WORDS`, real selection with one level):
    - `submit sets last with the answered word` → correct answer `romaji[0]` → `last()` `{ word, correct: true }`; wrong → `correct: false`; skip → `correct: false`.
    - `accepts IME long-vowel dashes and full-width input` → with current forced to `コーヒー` (filter selection pool, or spy `Math.random`), `check('ko-hi-')` and `check('ＫＯＯＨＩＩ')` true.
    - `does not repeat a word within the last 10 draws` → hiragana L1 only, 30 `skip()`s, no key repeated within any 11-draw window.
- [ ] **Step 2:** `npx jest src/app/kana/services/word` → FAIL.
- [ ] **Step 3:** Implement the three services.
- [ ] **Step 4:** `npx jest src/app/kana` → PASS.
- [ ] **Step 5:** Commit `feat: word level selection, stats and quiz services`.

---

### Task 7: Route, header switch, page shell

**Files:**
- Modify: `src/app/@shared/enums/route.enum.ts` (add `Words`), `src/app/@shared/constants/routes.constant.ts` (`[RouteEnum.Words]: { fullPath: '/words', path: 'words', title: 'words.title' }`), `src/app/kana/kana.routes.ts` (lazy `loadComponent` → `WordsComponent`), `src/app/app.component.{ts,html,scss}`, `src/assets/i18n/en-US.json`
- Create: `src/app/kana/pages/words/words.component.{ts,html,scss}` (shell: `<main class="words">` with the trainer's grid layout, empty for now)
- Test: `src/app/app.routes.spec.ts`, `src/app/app.component.spec.ts`

**Interfaces:**
- Produces: route `/words` rendering `kat-words`; i18n keys `words.title` ("Words"), `nav.label` ("Practice mode"), `nav.kana` ("Kana"), `nav.words` ("Words").

Header: a `<nav [attr.aria-label]="'nav.label' | translate">` with two `routerLink`s (`ROUTES[RouteEnum.Trainer].fullPath`, `ROUTES[RouteEnum.Words].fullPath`), `routerLinkActive="app-nav__link--active"` and `ariaCurrentWhenActive="page"`, styled as a compact segmented switch at the header's right (`margin-left: auto`). Kanji is not linked.

- [ ] **Step 1: Write failing tests:**
  - routes: `navigates to /words and renders the words page` → `harness.navigateByUrl('/words')`, `routeNativeElement.tagName` `KAT-WORDS`.
  - app component: `header links to kana and words` → two links with `href` `/trainer` and `/words`; after navigating to `/words`, that link has `aria-current="page"`.
- [ ] **Step 2:** `npx jest src/app/app` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npx jest src/app` → PASS (incl. `routes.constant.spec` which now covers `Words`).
- [ ] **Step 5:** Commit `feat: words route and kana/words header switch`.

---

### Task 8: Word card with meaning card

**Files:**
- Create: `src/app/kana/utils/ime.util.ts` (move `isComposing` + `IME_PROCESS_KEY_CODE` from the flashcard), `src/app/kana/components/word-card/word-card.component.{ts,html,scss}`
- Modify: `src/app/kana/components/flashcard/flashcard.component.ts` (import `isComposing`), `src/styles/layout/_fonts.scss`, `src/assets/i18n/en-US.json`
- Test: `src/app/kana/components/word-card/word-card.component.spec.ts`

**Interfaces:**
- Consumes: `WordQuizService` (Task 6), `SettingsService.font`.
- Produces: `<kat-word-card />` (no inputs).

Behaviour: same input handling as `FlashcardComponent` (auto-submit via `isFinalAnswer`, Enter submits non-empty input, Skip, clear input on new word, focus only when the input appears). No 1.5 s reveal: the meaning card renders `quiz.last()` and stays until the next answer.

Template outline: stats (score/streak, reuse `flashcard.score|streak` keys) → sheet with `.word-card__word.kana-font--{font}` whose style sets `--word-length: {{ word.kana.length }}` and CSS `font-size: min(40cqi, calc(88cqi / var(--word-length)))` → input + Skip → `.word-card__meaning` (`--correct` / `--missed` modifier; kana in selected font, `romaji[0]`, meaning, kanji in `.kanji-fallback` when present) with `aria-live="polite"` → empty state `words.emptyState` ("Pick at least one level to start practicing.").

`_fonts.scss` adds `.kanji-fallback { font-family: 'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Yu Gothic', YuGothic, Meiryo, 'Noto Sans CJK JP', sans-serif; }` — do **not** list `'Noto Sans JP'`: that name is bound to the kana-only subset.

i18n: `words.emptyState`, `words.lastLabel` ("Last word"), `words.meaningLabel` ("Meaning").

- [ ] **Step 1: Write failing tests** (mock `WordQuizService` with signals, as the flashcard spec does):
  - `auto-submits a complete answer` → type `neko` → `submit('neko')` called, input cleared.
  - `ignores input while composing` → `InputEvent('input', { isComposing: true })` → no submit.
  - `Enter submits a wrong answer` → `submit('xx')` called.
  - `shows the last word with meaning and kanji` → `last` = `{ word: ねこ, correct: true }` → meaning card contains `ねこ`, `neko`, `cat`, `猫`, has `--correct`; kanji element has class `kanji-fallback`.
  - `marks a missed word` → `correct: false` → `--missed`.
  - `sets --word-length from the word` → current `ちゅうしゃじょう` → style var `8`.
  - `shows the empty state when there is no word`.
- [ ] **Step 2:** `npx jest src/app/kana/components/word-card src/app/kana/components/flashcard` → word-card FAIL, flashcard PASS.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5:** Commit `feat: word card with meaning card`.

---

### Task 9: Level picker, word stats, options variant

**Files:**
- Create: `src/app/kana/components/word-level-picker/word-level-picker.component.{ts,html,scss}`, `src/app/kana/components/word-stats-view/word-stats-view.component.{ts,html,scss}`
- Modify: `src/app/kana/components/options-panel/options-panel.component.{ts,html}`, `src/assets/i18n/en-US.json`
- Test: spec beside each new component; `options-panel.component.spec.ts` (add cases)

**Interfaces:**
- Consumes: `WordLevelSelectionService`, `WordStatsService`, `WORDS`, `WORD_LEVELS`, `WORD_SCRIPTS`.
- Produces:
  - `<kat-word-level-picker />`: per script a header (`scripts.<script>`) with All / None text buttons (reuse `grid.all`, `grid.none`, `grid.allLabel`, `grid.noneLabel`), then 5 `p-togglebutton` tiles (`kat-togglebutton-tile`), each showing `words.levels.level` ("Level {{level}}") and `words.levels.count` ("{{count}} words"). Title `words.levels.title` ("Levels to practice").
  - `<kat-word-stats-view />`: title `words.stats.title` ("Word stats"); a row per (script, level) that has any seen word: label + accuracy % (sum correct / sum seen); a "weakest words" list (`words.stats.weakest`): words with `seen >= 2`, sorted by accuracy ascending then seen descending, top 10, showing kana (selected font), meaning, accuracy %. Empty state `words.stats.empty` ("Answer a few words to see your stats."). Stats keys not in `WORDS` are ignored.
  - `OptionsPanelComponent`: new `variant = input<'kana' | 'words'>('kana')`; `'words'` hides the hint toggle and makes reset call `WordStatsService.reset()` instead of `SrsStatsService.reset()`.

- [ ] **Step 1: Write failing tests:**
  - picker: `renders 5 level tiles per script with counts` → 10 toggles, first label contains `Level 1` and `countFor` value; `toggling a tile calls toggle(script, level)`; `None clears that script only`.
  - stats: `groups accuracy by level` → stats for 2 hiragana L1 words (1/2 and 2/2) → one row, `75%`; `lists weakest words seen twice or more` (a word seen once is excluded; order ascending); `ignores stats for unknown words` → key `hiragana:ないことば` present → no row, no crash; empty state when no stats.
  - options: `words variant hides the hint toggle`; `words variant resets word stats only` → confirm → `WordStatsService.reset` called, `SrsStatsService.reset` not.
- [ ] **Step 2:** `npx jest src/app/kana/components` → new cases FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5:** Commit `feat: word level picker, word stats and options variant`.

---

### Task 10: Assemble the Words page and verify

**Files:**
- Modify: `src/app/kana/pages/words/words.component.{ts,html,scss}`
- Test: `src/app/kana/pages/words/words.component.spec.ts`

**Interfaces:**
- Consumes: `kat-word-card`, `kat-word-level-picker`, `kat-options-panel variant="words"`, `kat-word-stats-view`.

Layout mirrors `trainer.component.html/scss`: card column (sticky from laptop-l) + panels column (picker, options, stats).

- [ ] **Step 1: Write failing test** `renders card, level picker, options (words variant) and stats` (real child components, `provideTranslateService()`, cleared localStorage) → all four selectors present; options panel has no hint toggle.
- [ ] **Step 2:** `npx jest src/app/kana/pages/words` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Full verification:
  - `npm test` → all suites pass.
  - `npm run lint` → no errors.
  - `npm run build` → succeeds, no new budget warnings beyond the existing ones.
  - `npm start`, open `http://localhost:4206/words`: answer a few words (correct, Enter-wrong, Skip) and check the meaning card; toggle levels; switch Kana ↔ Words via the header and check the trainer still works and its stats are unaffected; at 360px width, select hiragana L5 and check a long word stays on one line.
- [ ] **Step 5:** Commit `feat: words page`.
