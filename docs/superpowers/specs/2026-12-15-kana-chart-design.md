# Kana Chart — Design

**Date:** 2026-12-15
**Status:** Approved 2026-12-15
**Size:** small feature (short design)

## Intent & why

A reference chart per script (hiragana, katakana) showing every kana with its
romaji underneath, for **learning visually** instead of only through the quiz.
It can be opened at any time, including mid-session. Layout follows the
standard textbook arrangement the user showed (consonant rows as
columns, vowels running down), in this app's own visual style.

## Goals

- A **Chart** button in each script header of the row grid (next to All / None)
  opens a popup with that script's chart.
- Chart content = exactly the characters the quiz can ask (the datasets), so
  chart and quiz never disagree.
- Layout (per script):
  1. **Basic** table — columns: vowel, k, s, t, n, h, m, y, r, w, ん, then
     g, z, d, b, p; lines a / i / u / e / o; empty cells blank
     (や・ゆ・よ, わ・を gaps). ん sits on the o line.
  2. **Combos** table — one column per yōon row (ky, sh, ch, ny, hy, my, ry,
     gy, j, dy, by, py); lines ya / yu / yo.
  3. **Extended** table (katakana only) — columns by consonant
     (v, w, sh, j, ch, ts, f, t, d, ty, dy, y, vy, fy); lines a / i / u / e / o.
- Under each glyph: the main spelling (`romaji[0]`) only, small.
- Glyphs drawn in the typeface currently selected in Options.
- Add the characters standard kana charts have that we lack, so they are also quizzable:
  - ぢゃ ぢゅ ぢょ / ヂャ ヂュ ヂョ — new row `dy` (combos), main spelling
    `ja` / `ju` / `jo`, also accepting `dya` / `dyu` / `dyo`.
  - ヴャ ヴュ ヴョ (`vya` / `vyu` / `vyo`), フュ (`fyu`) — extended katakana.

## Side fix (same branch, approved)

- Options typeface picker (4 options since Shippori Antique) clips the
  "Handwritten" label at 360px. On narrow screens, wrap the options into a
  2×2 grid; keep one row on wider screens. Merge the duplicated
  `kat-selectbutton-compact` CSS rule in `togglebutton.preset.ts` (it
  repeats the padding / min-width of the tile rule) into a shared selector.

## Non-goals

- No quiz-from-chart, no click-to-select rows from the chart.
- No alternative spellings in the chart (quiz still accepts them).
- No kanji chart.

## Anti-goals

- A chart that drifts from the quiz data (hence: derived, not hand-written).
- Copying another site's visual styling — reuse the standard *structure* only.

## Approaches (user picked 1)

1. **Derive cell positions from the datasets** *(chosen)* — column = the
   char's row group (extended: split by consonant = main spelling minus its
   final vowel); line = final vowel of the main spelling (yōon: a→ya, u→yu,
   o→yo); single exception ん → o line. Never drifts; no new lists.
2. Hand-written fixed 2-D grids per table — exact control, but duplicates the
   datasets and can drift. Rejected.

## Design (calls marked *mine* are open to correction)

- Popup: PrimeNG Dialog (modal, closes on Esc / mask click / close button),
  plus a small `dialog` theme preset like the other components. *mine*
- Sections stacked in one scrolling popup with headings (Basic / Combos /
  Extended) rather than tabs. *mine*
- Narrow screens: each table scrolls sideways inside the popup; the popup is
  near full width on phones. *mine*
- New `dy` row tile is on by default like the other combo rows; users with a
  saved selection simply see it off until they turn it on. *mine*
- Button: text button with a table icon, label "Chart", accessible name
  "Show hiragana chart" / "Show katakana chart" (i18n). *mine*
- All strings via i18n (en-US.json).
- Tests: chart-layout spec (し at s/i, を at w/o, ん at ん/o, きゅ at ky/yu,
  every dataset char appears exactly once per script, extended columns);
  dataset spec updated for the new chars; grid spec (Chart button opens the
  dialog for the right script); chart component spec (glyph + romaji rendered,
  font class applied).

## Left to the builder

- File/component names, the exact column-ordering code, table markup and
  accessibility details (real `<table>` with header cells preferred), styling
  within the existing design tokens.
