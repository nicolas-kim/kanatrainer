# Kana Trainer

A client-side drill for reading Japanese, from kana to JLPT kanji. Pick the hiragana and katakana
rows you want to practice, read the glyph on the flashcard and type its romaji, move on to whole
words written in kana, then read kanji words in real sentences, lesson by lesson from JLPT N5
to N1. It is an original design.

**Live:** <https://nicolas-kim.github.io/kanatrainer/>

![Kana page: flashcard on the left, row selection grid on the right](docs/screenshot.png)

![Kana words page: word card on the left, meaning pop-in over the level picker, kana word stats below](docs/screenshot-kana-words.png)

![Kanji page: sentence on a ruled sheet on the left, meaning pop-in with furigana over the lesson picker](docs/screenshot-kanji.png)

## Features

The header switches between three pages, **Kana**, **Kana words** and **Kanji**. All follow the system light or
dark colour scheme, and so does the favicon.

### Kana

- **Row selection grid**: one tile per kana row for each script, from the basic rows to the
  dakuten, combo (きゃ…) and extended katakana rows. Each script has **All** / **None** buttons.
  Hiragana and katakana rows share one practice pool.
- **Kana chart**: a **Chart** button per script opens a reference table of every kana with its
  romaji underneath (basic, combos and, for katakana, extended), in the selected typeface.
- **Flashcard**: a correct romaji is submitted as you type, with no Enter needed. Enter submits a
  wrong answer, and Skip gives up on the card. Either way the answer is shown under the card.
  Hepburn, Kunrei and Nihon-shiki spellings are all accepted (`shi` / `si`, `tsu` / `tu`, …), and
  so is full-width input. For ん / ン, a single `n` waits for a second `n` or for Enter.
- **Weighted review**: kana you miss come up more often, and kana you know come up less.
- **Options**: a choice of kana typeface (sans, serif, handwritten or antique), an optional script and row
  hint, and a stats reset.
- **Accuracy by kana**: the per-character accuracy for everything you have answered.

### Kana words

- **Word levels**: read whole words written in hiragana or katakana, five levels per script, any
  mix of levels at once. There are 728 words, 69 to 75 per level. Each level adds one reading
  difficulty and keeps those below it:

  | Level | Hiragana                    | Katakana                                   |
  | ----- | --------------------------- | ------------------------------------------ |
  | 1     | basic kana                  | basic kana                                 |
  | 2     | + dakuten                   | + dakuten                                  |
  | 3     | + combined sounds (きゃ…)   | + long-vowel mark (ー)                     |
  | 4     | + small tsu and long vowels | + combined sounds and small tsu            |
  | 5     | long mixed words            | extended kana (ファ, ティ…) and long words |

- **Word sheet**: the word on one row of practice squares, one per kana (a small kana or ー gets
  its own). The squares shrink to fit long words, and the sheet keeps one height, so the answer
  field never moves.
- **Meaning card**: after each answer, the word's outcome, kana, reading, English meaning and
  kanji. On wide screens it is a closable pop-in beside the quiz. On phones it is a one-line card
  under the word. A speaker button reads the word aloud.
- **Accepted spellings** are built from the kana data: every spelling each kana accepts, small
  tsu as a doubled consonant, `n'` or `nn` for ん before a vowel, and the long-vowel mark as a
  repeated vowel or `-`.
- **Kana word stats**: accuracy per level and a list of your weakest words.

### Kanji

- **JLPT lessons**: kanji are grouped by JLPT level, N5 to N1, in lessons of 20. Pick any mix of
  lessons to practise.
- **Reading questions**: type the reading of a kanji word shown inside a Tatoeba sentence, on a
  ruled notebook sheet with the target word underlined, or of the kanji on its own, in a practice
  square on the same sheet (山 → やま). Readings are typed in romaji or, with a Japanese
  keyboard, in kana (hiragana or katakana), and every accepted common reading of the target is
  checked.
- **Meaning pop-in**: after each answer, the sentence with furigana over every kanji (Tatoeba's
  transcription, with our reading over the tested word, which stays underlined), its English
  translation, the kanji details (meanings, on and kun readings, strokes, JLPT level) and the
  sentence credit. Like the Kana words page, it is a closable pop-in on wide screens, where it
  scrolls when it is taller than the screen, and a card on phones, where the kanji details fold
  behind a **Show kanji details** toggle to keep the card short. Speaker buttons read the
  sentence and the word aloud, from the furigana, so the reading heard is the one taught.
- **Weighted review**: kanji you miss come up more often, per kanji, as on the other pages.
- **Kanji stats**: accuracy per level and a list of your weakest kanji.
- **Sources page**: `/sources`, linked from the footer of every page, credits the dictionaries,
  sentences and JLPT lists the kanji data comes from.

Everything persists in `localStorage`. There is no backend and no account.

The speaker buttons use the browser's own speech synthesis and only appear where it has a
Japanese voice. Chrome on desktop brings one (an online voice); otherwise it depends on the
system: phones and macOS usually have one, and on Windows a Japanese voice can be added in
Settings → Time & language → Speech.

### Install and offline

- **Installable**: the site has a web app manifest and icons, so browsers offer to install it
  (Add to Home Screen on phones), and it opens in its own window.
- **Offline**: a service worker caches the app on the first visit. The other typefaces and the
  kanji data of each JLPT level are cached the first time they are used, so the pages and lessons
  you have opened once keep working without a connection. A new version downloads in the
  background and is used from the next visit.
- **Link previews**: a page description and an Open Graph image (`public/og-image.png`), so a
  shared link shows a card instead of a bare title.

## Getting started

```bash
npm install
npm start          # dev server on http://localhost:4206
npm test           # Jest unit and integration specs
npm run lint       # ESLint + Prettier (angular-eslint)
npm run build      # production build in dist/kanatrainer
npm run kanji:generate  # rebuild the kanji data (see Data)
```

Every push to `main` runs the tests, builds the app and deploys it to GitHub Pages
(`.github/workflows/deploy.yml`). The build uses the repository name as its base href, and a
copy of `index.html` served as `404.html` lets deep links such as `/kana-words` load.

The service worker (`ngsw-config.json`) is only in production builds: `npm start` runs without
it. To try offline use locally, serve `dist/kanatrainer/browser` with any static server after
`npm run build`. The icons and the preview image in `public/` were drawn from `favicon.svg`.

## Architecture

- **Angular 21** standalone components, strict TypeScript and `strictTemplates`, PrimeNG
  (Aura preset) and ngx-translate. All user-facing text lives in `src/assets/i18n/en-US.json`.
- **Scrolling**: the whole page scrolls inside one [ngx-scrollbar](https://github.com/MurhafSousli/ngx-scrollbar)
  (`appearance="compact"`), so the scrollbar floats over the content instead of taking width.
  Its colours are in `src/styles/layout/_scrollbar.scss`.
- **State** is held in signal services under `src/app/kana/services/`. An `effect` in each
  service writes its state to `localStorage`:

  | Service                         | Key                   | Holds                         |
  | ------------------------------- | --------------------- | ----------------------------- |
  | `SettingsService`               | `kt.settings`         | kana typeface, hint on/off    |
  | `KanaSelectionService`          | `kt.selection`        | active `script:row` keys      |
  | `SrsStatsService`               | `kt.stats`            | `{ seen, correct }` per glyph |
  | `KanaWordLevelSelectionService` | `kt.kana-word-levels` | active `script:level` keys    |
  | `KanaWordStatsService`          | `kt.kana-word-stats`  | `{ seen, correct }` per word  |
  | `KanjiLessonSelectionService`   | `kt.kanji-lessons`    | active lesson keys            |
  | `KanjiStatsService`             | `kt.kanji-stats`      | `{ seen, correct }` per kanji |

  Stored values are sanitized on read. Corrupt or unknown data falls back to the defaults.
  The keys `kt.word-levels` and `kt.word-stats`, used before the Words page became Kana words,
  are moved to their new names the first time those services start.

- **`QuizEngine`** (`quiz-engine.ts`) is the quiz shared by all three pages: weighted draws,
  answer checking, score and streak. `QuizService` (kana), `KanaWordQuizService` (kana
  words) and `KanjiQuizService` (kanji) each wrap one.
  The engine redraws when the current card leaves the pool and keeps recent cards out of the
  draw: the kana quiz never shows the same card twice in a row unless only one kana is selected,
  and the kana word and kanji quizzes hold back the last 10 cards (at most half the pool). All
  three stats services extend `SrsStore` (`srs-store.ts`), which weights each draw:

  ```
  weight = 0.05 + 1 − (correct + 1) / (seen + 2)
  ```

  Laplace smoothing gives a new kana a weight of 0.55. Misses push the weight towards 1.05, and
  correct answers push it down towards the 0.05 floor, so a mastered kana still shows up now
  and then. A kanji's weight is split across its questions, so a kanji with five questions is
  drawn no more often than one with a single question.

- **Kanji data** is loaded on demand: `KanjiDataService` fetches `src/assets/kanji/index.json`
  (the lessons) and `entries.json` (meanings and readings of every kanji, for the meaning card
  and the stats), then a level file of questions (`n5.json` … `n1.json`) only once a lesson of
  that level is selected, so the kanji data stays out of the main bundle.

- **Kanji feature flag** (`FEATURE_FLAGS.kanji` in
  `src/app/kana/constants/feature-flags.constant.ts`) is `true` by default. The guard stays in
  place: setting it to `false` redirects the `/kanji` route to `/kana` and hides the kanji
  entry points.

## Data

The kanji data in `src/assets/kanji/` is generated, not hand-written. It is published under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/legalcode), and the credits are
shown on the `/sources` page and in `src/assets/kanji/SOURCES.md`:

- [KANJIDIC2](https://www.edrdg.org/wiki/index.php/KANJIDIC_Project) and
  [JMdict](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project) (EDRDG, CC BY-SA 4.0),
  read through the [jmdict-simplified](https://github.com/scriptin/jmdict-simplified) releases and
  used in conformance with the [EDRDG licence](https://www.edrdg.org/edrdg/licence.html)
- [Tatoeba](https://tatoeba.org) sentences, translations and furigana transcriptions (CC BY 2.0 FR),
  each sentence credits its authors and, when a person wrote them, its furigana
- JLPT kanji lists by Jonathan Waller (tanos.co.uk, CC BY), via
  [kanji-data](https://github.com/davidluzgouveia/kanji-data)

Rebuild it with `npm run kanji:generate`. Each run downloads every source again into the
git-ignored `scripts/kanji/.cache`, replacing the cached copies, then writes `src/assets/kanji/`
and prints a report. Add `-- --offline` to reuse the cached files without any download. When
`GH_TOKEN` or `GITHUB_TOKEN` is set, the GitHub API call that finds the latest jmdict-simplified
release is authenticated, which avoids the anonymous rate limit. Manual corrections live in
`scripts/kanji/overrides.json`, with the reason for each in `scripts/kanji/overrides.notes.md`.

The data is refreshed by hand: run the **Refresh kanji data** workflow
(`.github/workflows/kanji-data.yml`) from the Actions tab, or `gh workflow run kanji-data.yml`. It
regenerates the data, runs the tests and, when something changed, opens a pull request whose body
is the generator report. That pull request closes the earlier refreshes still open. Lessons are
cut only from kanji that have questions, so a refresh can shift the later lessons of a level:
check the lesson counts in the report.

## Fonts

The kana typefaces are bundled and subset to the kana ranges, so kanji are shown in the system's
Japanese font. Each typeface is licensed under the
[SIL Open Font License 1.1](https://openfontlicense.org), and the licence texts are in
`src/assets/fonts/`:

- [Noto Sans JP](https://fonts.google.com/noto/specimen/Noto+Sans+JP) — `OFL-NotoSansJP.txt`
- [Noto Serif JP](https://fonts.google.com/noto/specimen/Noto+Serif+JP) — `OFL-NotoSerifJP.txt`
- [Klee One](https://fonts.google.com/specimen/Klee+One) — `OFL-KleeOne.txt`
- [Shippori Antique](https://fonts.google.com/specimen/Shippori+Antique) — `OFL-ShipporiAntique.txt`
