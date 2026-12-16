# Kana Trainer

A client-side drill for reading hiragana and katakana. Pick the rows you want to practice, read
the glyph on the flashcard and type its romaji. It is an original design.

![Kana Trainer: flashcard on the left, row selection grid on the right](docs/screenshot.png)

## Features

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
- Everything persists in `localStorage`. There is no backend and no account.

## Getting started

```bash
npm install
npm start          # dev server on http://localhost:4206
npm test           # Jest unit and integration specs
npm run lint       # ESLint + Prettier (angular-eslint)
npm run build      # production build in dist/kanatrainer
```

## Architecture

- **Angular 21** standalone components, strict TypeScript and `strictTemplates`, PrimeNG
  (Aura preset) and ngx-translate. All user-facing text lives in `src/assets/i18n/en-US.json`.
- **Scrolling**: the whole page scrolls inside one [ngx-scrollbar](https://github.com/MurhafSousli/ngx-scrollbar)
  (`appearance="compact"`), so the scrollbar floats over the content instead of taking width.
  Its colours are in `src/styles/layout/_scrollbar.scss`.
- **State** is held in signal services under `src/app/kana/services/`. An `effect` in each
  service writes its state to `localStorage`:

  | Service                | Key            | Holds                         |
  | ---------------------- | -------------- | ----------------------------- |
  | `SettingsService`      | `kt.settings`  | kana typeface, hint on/off    |
  | `KanaSelectionService` | `kt.selection` | active `script:row` keys      |
  | `SrsStatsService`      | `kt.stats`     | `{ seen, correct }` per glyph |

  Stored values are sanitized on read. Corrupt or unknown data falls back to the defaults.

- **`QuizService`** draws the next card from the active pool. It never shows the same card twice
  in a row unless only one kana is selected, and it redraws when the current card leaves the
  pool. Each draw is weighted by `SrsStatsService.weightFor`:

  ```
  weight = 0.05 + 1 − (correct + 1) / (seen + 2)
  ```

  Laplace smoothing gives a new kana a weight of 0.55. Misses push the weight towards 1.05, and
  correct answers push it down towards the 0.05 floor, so a mastered kana still shows up now
  and then.

- **Kanji** is scaffolded behind a feature flag (`FEATURE_FLAGS.kanji` in
  `src/app/kana/constants/feature-flags.constant.ts`, `false` by default). While the flag is
  off, the `/kanji` route redirects to `/trainer` and the grid shows no kanji section.

## Fonts

The kana typefaces are bundled and subset to the kana ranges. Each is licensed under the
[SIL Open Font License 1.1](https://openfontlicense.org), and the licence texts are in
`src/assets/fonts/`:

- [Noto Sans JP](https://fonts.google.com/noto/specimen/Noto+Sans+JP) — `OFL-NotoSansJP.txt`
- [Noto Serif JP](https://fonts.google.com/noto/specimen/Noto+Serif+JP) — `OFL-NotoSerifJP.txt`
- [Klee One](https://fonts.google.com/specimen/Klee+One) — `OFL-KleeOne.txt`
- [Shippori Antique](https://fonts.google.com/specimen/Shippori+Antique) — `OFL-ShipporiAntique.txt`
