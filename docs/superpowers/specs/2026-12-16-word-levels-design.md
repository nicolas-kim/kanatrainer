# Word Levels — Design

**Date:** 2026-12-16
**Status:** Approved 2026-12-16
**Size:** project (full design)

## Intent & why

The trainer drills single kana. The next step for a learner is **reading real
words**: the same characters in context, chaining sounds, with the spelling
rules (dakuten, combined sounds, small っ, long vowels) that single-character
drills never exercise. The user asked for graded word levels:
**level 1 = easy words, level 5 = difficult**, per script
(hiragana, katakana), with **several levels selectable at once**, and **enough
words that the user rarely sees repeats**.

Each word also comes with its **English meaning**, shown after answering, so
the drill teaches vocabulary as a side effect.

Same dual goal as the app itself: a study tool the user actually uses, built
to portfolio standard.

The level scheme below follows the common teaching order used across kana
courses.

## Goals

- A new **Words** page, separate from the kana trainer, reachable from a
  **Kana | Words** switch in the app header.
- **10 level toggles**: Hiragana L1–L5 and Katakana L1–L5, any combination.
  The quiz pool is the union of the checked levels. Selection persists.
- **Difficulty = kana complexity, cumulative**: each level adds one new
  reading difficulty and keeps everything from the levels below (rules below).
- **~70 words per level per script** (minimum 60, target 70–80) →
  roughly 700 words total. Common everyday vocabulary, so the meanings are
  worth learning.
- Same interaction as the kana trainer: type romaji, auto-submit on a
  complete correct answer, Enter commits a wrong answer, Skip reveals.
- **Every valid spelling is accepted**, generated automatically from the
  existing kana datasets (never typed by hand per word).
- **Meaning card**: after each answer (right or wrong) a card under the input
  shows the last word: kana, reading, English meaning, and its usual kanji
  spelling when it has one (ねこ → 猫). It stays until the next answer.
- Per-word stats with the same weighted draw (weaker words come up more),
  stored separately from per-character stats.
- The selected typeface applies to the quizzed word (kana) too.

## Non-goals

- No translated meanings: meanings are English only (UI strings stay i18n).
- No audio, no example sentences, no kanji quizzing (kanji is shown as
  information only).
- No user-defined word lists, no import.
- No change to how the kana trainer page looks or behaves.

## Anti-goals (a failure even if it works)

- A word whose accepted spellings disagree with the kana datasets (e.g. し
  accepted as `shi` in the trainer but not in a word). Hence: generated.
- A word sitting in the wrong level (a L1 word containing が). Hence: the
  level rules are enforced by tests over the whole dataset.
- Seeing the same handful of words over and over.
- A refactor that changes kana-trainer behaviour or breaks its existing tests.

## Level rules

"Token" = one kana unit as the datasets know it: a basic kana, a yōon combo
(しゃ), an extended katakana combo (ファ), or a sokuon (っ/ッ), or ー. Word
length is counted in tokens.

Feature kinds:
- **dakuten**: any char from a dakuten/handakuten row (g, z, d, b, p and
  their combos).
- **yōon**: any combo char (small ゃゅょ / ャュョ).
- **sokuon**: っ / ッ.
- **long vowel**: ー in katakana; in hiragana, an explicit vowel lengthening
  (おかあさん, きょう, せんせい).
- **extended**: any char from the extended katakana row (ファ, ティ, ヴ…).

### Hiragana

| Level | New difficulty | Allowed | Examples |
|---|---|---|---|
| 1 | basic kana only | gojūon + ん, 2–4 tokens | いぬ, さかな, ねこ |
| 2 | dakuten / handakuten | + dakuten | かぎ, えんぴつ, ごはん |
| 3 | combined sounds | + yōon | でんしゃ, おちゃ, じしょ |
| 4 | small っ, long vowels | + sokuon, long vowel | きって, おかあさん, きょう |
| 5 | long words mixing all | ≥5 tokens, ≥2 feature kinds | ちゅうしゃじょう, しょうがっこう |

### Katakana

ー appears in most loanwords, so it comes earlier than in hiragana.

| Level | New difficulty | Allowed | Examples |
|---|---|---|---|
| 1 | basic kana only | gojūon + ン, no ー, 2–4 tokens | メモ, カメラ, ホテル |
| 2 | dakuten / handakuten | + dakuten | テレビ, ペン, ラジオ |
| 3 | long vowel mark | + ー | コーヒー, ノート, ケーキ |
| 4 | combined sounds, small ッ | + yōon, sokuon | シャツ, ベッド, チョコレート |
| 5 | foreign sounds, long words | + extended, or ≥6 tokens | パーティー, ファッション |

### Enforced by tests (whole dataset)

1. Every word tokenizes completely using the existing kana datasets.
2. No word contains a feature kind introduced **above** its level.
3. Every word in L2–L4 contains **its level's new** feature kind; L1 words
   are 2–4 tokens; L5 words meet the L5 rule.
4. Length keeps L5 the hard level: katakana L2–L4 words are ≤5 tokens;
   hiragana L2–L4 words must not meet the hiragana L5 rule (≥5 tokens with
   ≥2 auto-detectable feature kinds). *(My call, from the review.)*
5. Each (script, level) has ≥60 words; no duplicate kana within a script.
6. Every word has a non-empty meaning.

Hiragana long vowels cannot be detected reliably by code (かお is not a long
vowel, かあ is), so rules 2–3 skip that feature for hiragana: it is curated
by hand.

## Accepted spellings

Generated from the tokens. A word's accepted answers = every combination of
each token's accepted spellings, with these word rules:

- **Per token**: the spellings the kana datasets already accept (し →
  `shi`/`si`, つ → `tsu`/`tu`, ファ → `fa`/`hwa`, を → `wo`/`o`…).
- **っ / ッ**: doubles the first consonant of the next token's spelling
  (きって → `kitte`; before ち: `cchi` and `tchi`). Not allowed at the end of
  a word or before a vowel (excluded from the data).
- **ー**: repeats the previous token's final vowel (コーヒー → `koohii`), or
  `-` as typed with a Japanese IME (`ko-hi-`). *(My call.)* No macrons.
- **ん / ン mid-word**: `n`, `nn`, or `n'` — except **before a vowel or a
  y-sound** (な-row/や-row ambiguity: きんえん vs きねん, ほんや vs ほにゃ),
  where only `nn` or `n'` is accepted, as a Japanese IME requires. *(My call,
  from the review.)*
- **ん / ン at the end of a word**: `n` only, so the answer auto-submits as
  soon as it's complete. Accepting `nn` there would hold every such word
  waiting for a possible second n. *(My call.)*
- Input normalised as today (NFKC, trimmed, lowercased).
- Display spelling (meaning card, reveal) = the first spelling of each token
  joined, ー shown as the repeated vowel (`koohii`).

Auto-submit uses the existing rule: submit when the input is an accepted
answer and no other accepted answer extends it.

## Approaches

Three ways to place words mode were weighed:

- **A. New Words page + shared quiz engine** *(chosen by the user)* — own
  route, own level picker, flashcard and meaning card. The quiz logic
  (matching, auto-submit, Enter, skip, score/streak, weighted draw) is pulled
  out of `QuizService` into one shared engine; the kana page and the words
  page each feed it their own items and stats. Kana trainer unchanged;
  kanji can reuse the engine later. Costs an engine refactor and a header
  switch.
- **B. One page with a Kana / Words mode switch** — rejected: two selection
  panels and two stats views on one page, mode checks leaking into every
  component, no direct link to words.
- **C. Words mixed into the kana draw** — rejected: characters and words in
  one quiz is confusing and their stats are not comparable.

## Design

### Routing & navigation

- `RouteEnum.Words`, `ROUTES[RouteEnum.Words] = { fullPath: '/words',
  path: 'words', title: 'words.title' }`, registered in `kana.routes.ts`
  (lazy page component). Same `ROUTES` pattern, no hardcoded paths.
- Header gets a **Kana | Words** switch (router links, active state from the
  router). Kanji stays hidden behind its flag.
- Words live inside the existing `kana` feature folder (it is kana reading
  practice): `kana/pages/words`, `kana/constants/datasets/words/…`. *(My call.)*

### Data

`WordEntry` model:

```ts
interface WordEntry {
  kana: string;          // 'でんしゃ'
  meaning: string;       // 'train' — short English gloss, 1–4 words
  kanji?: string;        // '電車' — usual written form, when it has one
  script: Script;        // Hiragana | Katakana
  level: WordLevel;      // 1–5
}
```

- Datasets: `hiragana-words.dataset.ts`, `katakana-words.dataset.ts`
  (one array per script, grouped by level in the file).
- A tokenizer (longest match over the kana datasets, plus っ/ッ and ー) turns
  `kana` into tokens; spellings are generated from tokens (rules above).
  Computed once at load, not per keystroke.
- Word choice: common vocabulary first (JLPT N5/N4 range and everyday
  loanwords). Hiragana words that are normally written in kanji are fine
  (that's how learners meet them in kana) and carry `kanji`.

### Quiz engine (refactor)

- Extract the shared logic of `QuizService` into one engine working on a
  generic quiz item: `{ key, prompt, romaji: string[] }` plus whatever the
  card needs. `key` identifies the item for stats (kana: glyph, as today;
  words: `script:kana`).
- The engine takes its pool (signal) and its stats store as inputs. Kana
  trainer: pool = selected rows, stats = existing `kt.stats`. Words: pool =
  selected levels, stats = new `kt.word-stats` with the same shape and the
  same weight formula.
- **Repeat avoidance** (words): besides the weighted draw, a word drawn in
  the last *N* questions is not drawn again, with N = min(10, pool size / 2).
  *(My call.)* The kana trainer keeps today's "no immediate repeat".
- Each page has its own session score / streak.
- Kana trainer behaviour and its existing tests stay the same; existing
  localStorage keys (`kt.selection`, `kt.stats`, `kt.settings`) are untouched.

### Words page

```
┌ header ─────────────────────────────  [Kana | Words] ┐

        score 12 · streak 4
        ┌──────────────┐
        │   でんしゃ    │        ← word, selected typeface
        └──────────────┘
        [ densha        ] [Skip]

        ┌ last ───────────────────────┐
        │ ねこ  neko   cat   猫        │  ← green: correct / red: missed
        └─────────────────────────────┘

  Levels                     Options        Stats
  Hiragana  [1][2][3][4][5]  typeface ...   per level accuracy
            All · None                      weakest words
  Katakana  [1][2][3][4][5]                 reset
            All · None
```

- **Level picker**: two rows of 5 toggles (each shows its word count), with
  All / None per script, same look as the row grid. Persisted in
  `kt.word-levels`. Default: Hiragana L1 + Katakana L1.
- **Card**: shows the word in the selected typeface; must fit words up to
  ~10 kana on one line at 360px width (glyph size scales with length).
- **Meaning card** replaces the current 1.5 s reveal on this page: it shows
  the last word whether right or missed, coloured accordingly, and stays
  until the next answer. Kanji shown when present. *(Placement revised
  after the first build, see "Revision: meaning card placement" below.)*
- **Kanji font**: the bundled typefaces are kana-only subsets (no kanji), so
  the kanji line uses the system's Japanese font through an explicit
  fallback stack (Yu Gothic / Hiragino / Noto Sans JP / sans-serif), not
  the selected typeface. *(User's choice, "for now": subsetting the bundled
  fonts with the dataset's kanji, or loading full fonts on this page, are
  possible later.)*
- **Options**: typeface picker (shared setting with the trainer). The hint
  toggle is not offered on this page.
- **Stats**: a per-word grid would be ~700 cells, so instead: accuracy per
  (script, level) and a short "weakest words" list (lowest accuracy, seen at
  least twice). Reset clears word stats only.
- Empty state when no level is selected, as on the trainer.

### i18n

All UI strings in `en-US.json` (`words.*`, `nav.*`). Meanings are content in
the dataset, English only.

## Left to the builder

- Exact word lists, within the level rules and counts above.
- Engine shape (class instantiated per page vs. generic service), as long as
  matching, auto-submit and weighted draw exist once.
- Whether the words card reuses the flashcard component (with inputs) or is a
  sibling component sharing its input handling.
- Generating spellings as a set vs. a matcher, provided accepted / rejected
  answers are identical and auto-submit works.
- Visual details of the switch, picker and meaning card, matching the
  existing style.

## Revision: meaning card placement (2026-12-16, after first build)

**Why.** On wide screens the meaning card sat under the answer field and
made the quiz column taller than the side panels, so the card could not
stay pinned while scrolling (fixed first in `aafd38f` by pinning only the
quiz block). The user then asked for the meaning card to sit *next to*
the quiz on wide screens, as a closable pop-in over the right column. On
phones it stays where it is, under the answer field.

**Approaches considered.**
- **A. Floating pop-in over the right column (chosen by the user).** Pinned
  beside the quiz while scrolling; covers the top of the level picker
  until closed; nothing on the page moves when it appears.
- B. Card at the top of the right column, pushing the panels down. Never
  covers anything, but the panels jump on every answer and on close.

**Design.**
- Wide screens (the side-by-side breakpoint, `from-laptop-l`): the score,
  word and answer field form the pinned quiz block; the meaning card is
  positioned out of flow, top-aligned with the quiz block, starting at the
  right column's left edge, about 22rem wide, on the sheet colour with a
  shadow, above the panels.
- Phones and narrow screens: under the answer field in flow (made compact, see "Phones and the on-screen keyboard" below).
- A close button (×, labelled "Hide last word") hides the current card and
  returns focus to the answer field. The next answer shows the card again:
  closing dismisses one card, it is not a setting.
- The polite live region stays in place whether the card is shown or not.
- To check on phones: with the virtual keyboard open, whether the answer
  field and the meaning card stay visible (emulated with a short viewport;
  a real device check is left to the user).

### Phones and the on-screen keyboard (2026-12-16)

**Finding.** With the keyboard open (emulated as a 360×360 viewport) the
square word box (328px) and the answer field fill the screen and the
meaning card is fully hidden; even at 360×640 with no keyboard only its
first lines show.

**Options considered.** A. shorter word box plus a one-line card (chosen
by the user); B. a strip pinned to the top of the screen (always visible,
but covers the score and the word); C. leave it.

**Design (below the side-by-side breakpoint only; wide screens keep the
square box and the pop-in).**
- The word box is 3:2 instead of square (words are wide; glyph sizing is
  width-based so nothing else changes).
- The meaning card is one centred line, wrapping only for long words:
  status icon, kana, reading, meaning (bold), kanji; close button at the
  end. "Correct"/"Missed", "Last word" and "Meaning" stay in the markup for
  screen readers but are visually hidden; the ✓/✕ icon shapes carry the
  outcome visually, not colour alone.
- The answer field gets a bottom scroll margin the height of that line, so
  when the browser scrolls the focused field into view above the keyboard
  the line under it comes along. *My call; browsers that ignore scroll
  margin when the keyboard opens would still hide the line. To check on a
  real phone.*
