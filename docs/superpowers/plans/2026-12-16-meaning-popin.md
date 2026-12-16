# Meaning Card Pop-in Implementation Plan

> **For agentic workers:** small single-task change, executed inline (superpowers:executing-plans). Steps use checkbox (`- [ ]`) syntax.

**Goal:** On wide screens show the words page's meaning card as a closable pop-in beside the quiz, over the right column; keep it under the answer field on phones.

**Architecture:** The meaning slot moves inside the word card's quiz block. From `from-laptop-l` the quiz block is sticky and the slot is absolutely positioned to its right, over the panels. A `dismissed` signal in `WordCardComponent` hides the current card until `quiz.last()` changes.

**Tech Stack:** Angular 21 signals, PrimeNG 21 `p-button`, SCSS, Jest.

**Spec:** `docs/superpowers/specs/2026-12-16-word-levels-design.md`, section "Revision: meaning card placement".

## Global Constraints

- New UI strings in `src/assets/i18n/en-US.json` under `words.*`: `"closeMeaning": "Hide last word"`.
- No change to the trainer (Kana) page.
- Narrow layout unchanged (meaning card in flow under the answer field).

## Review Focus

- Closing a card must not suppress the next one (a new answer is a new `last` object).
- Focus returns to the answer field after closing, so typing continues.
- The pop-in must sit above the level picker (stacking), and stay beside the quiz while scrolling.
- The `aria-live` region must stay mounted when the card is hidden.
- At 961px (smallest wide layout) the pop-in must fit inside the right column.

---

### Task 1: Closable meaning pop-in

**Files:**
- Modify: `src/app/kana/components/word-card/word-card.component.{ts,html,scss,spec.ts}`
- Modify: `src/app/kana/pages/words/words.component.scss` (only if the card rules need it)
- Modify: `src/assets/i18n/en-US.json`

- [x] **Step 1: Failing tests** in `word-card.component.spec.ts`:
  - `hides the meaning card when closed and refocuses the input`: set `last`, click `.word-card__meaning-close`, expect no `.word-card__meaning`, `document.activeElement === input()`, and `.word-card__meaning-slot[aria-live]` still present.
  - `shows the meaning card again on the next answer`: set `last`, close, set `last` to a new object, expect `.word-card__meaning` present.
- [x] **Step 2:** `npx jest src/app/kana/components/word-card` → both FAIL.
- [x] **Step 3: Implement** `dismissed = signal<LastAnswer | null>(null)`, `shownLast = computed(...)` (null when `last === dismissed`), `onCloseMeaning()` (sets dismissed, focuses input); move the slot into `.word-card__quiz`; close button `p-button` with `styleClass="word-card__meaning-close"`, `icon="pi pi-times"`, `variant="text"`, `[rounded]="true"`, `[ariaLabel]="'words.closeMeaning' | translate"`; wide-screen SCSS as in the spec revision; drop the opaque band from `aafd38f` (nothing scrolls under the quiz any more).
- [x] **Step 4:** tests PASS; full `npm test`, `npm run lint`, `npx ng build` clean.
- [x] **Step 5: Browser check** (headless Chrome on the dev server): pop-in beside the quiz and above the picker at 1600×800 and 961×800, stays beside the quiz after scrolling, close works; phone 360×640 and 360×360 (keyboard open) screenshots.
- [x] **Step 6: Commit** `feat: meaning card as a closable pop-in on wide screens`.

### Task 2: Compact card on phones

**Files:**
- Modify: `src/styles/mixins/breakpoints.scss` (add `below-laptop-l`, `max-width: 960px`)
- Modify: `src/app/kana/components/word-card/word-card.component.{html,scss,spec.ts}`

- [x] **Step 1: Failing test** `keeps the outcome text in its own element for screen readers`: set `last` missed; expect `.word-card__meaning-status-text` text `words.missed` (translation key passthrough).
- [x] **Step 2:** run → FAIL (element missing).
- [x] **Step 3: Implement** (scroll margin widened to two lines after the browser check: long words wrap): wrap the status text in `.word-card__meaning-status-text`; under `below-laptop-l`: sheet `aspect-ratio: 3 / 2`; meaning slot `min-height: 3rem`; meaning card `display: flex; flex-wrap: wrap; justify-content: center; align-items: baseline`, right padding for the close button, close button vertically centred; status text and labels visually hidden; input `scroll-margin-bottom` covering the line and the gap.
- [x] **Step 4:** tests, lint, build clean.
- [x] **Step 5: Browser check**: at 360×360 after scrolling the focused input into view, the meaning line is fully inside the viewport; screenshots at 360×640 and 360×360; wide screens unchanged at 1600×800.
- [x] **Step 6: Commit** `feat: compact meaning line and shorter word box on phones`.
