# Kana Chart Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A per-script reference chart (every kana with its main romaji underneath) in a popup opened from a "Chart" button in the row grid, plus the missing ぢゃ / ヂャ / ヴャ / フュ characters and a 2×2 typeface picker on narrow screens.

**Architecture:** A pure function derives chart tables (Basic / Combos / Extended) from the existing datasets: column = row group (extended: consonant), line = final vowel of the main spelling, ん on the o line. A presentational `kat-kana-chart` component renders the tables; the existing `kat-kana-grid` owns one PrimeNG Dialog and a Chart button per script header.

**Tech Stack:** Angular 21 standalone + signals, PrimeNG 21 (Dialog, Button) with @primeuix/themes Aura presets, ngx-translate, Jest (jest-preset-angular).

**Spec:** `docs/superpowers/specs/2026-12-15-kana-chart-design.md`

## Global Constraints

- Branch `kana-trainer`, local git only — never add a remote, never push.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Imports use the `app/...` path alias; component selectors use the `kat` prefix; standalone + `ChangeDetectionStrategy.OnPush`; `inject()`; type-suffixed filenames (`*.component.ts`, `*.constant.ts`, `*.model.ts`, `*.enum.ts`, `*.preset.ts`).
- All user-visible strings go through ngx-translate keys in `src/assets/i18n/en-US.json`.
- Chart content = exactly the dataset characters; nothing hand-placed except ん → o line.
- Under each glyph: `romaji[0]` only. Glyphs use the selected typeface class `kana-font--{{ settings.font() }}` and `lang="ja"`.
- New row `dy` (combos): ぢゃ/ヂャ `ja`,`dya`; ぢゅ/ヂュ `ju`,`dyu`; ぢょ/ヂョ `jo`,`dyo`. Extended katakana adds ヴャ `vya`, ヴュ `vyu`, ヴョ `vyo`, フュ `fyu`.
- `dy` row is `defaultOn: true`; a saved `kt.selection` without it leaves it off.
- Basic columns: vowel, k, s, t, n, h, m, y, r, w, ん, g, z, d, b, p; lines a/i/u/e/o. Combos columns: ky, sh, ch, ny, hy, my, ry, gy, j, dy, by, py; lines ya/yu/yo. Extended (katakana only) columns: v, w, sh, j, ch, ts, f, t, d, ty, dy, y, vy, fy; lines a/i/u/e/o.
- Popup: PrimeNG Dialog, modal, closes on Esc / mask click / close button; sections stacked (no tabs); tables scroll sideways inside the popup; near full width on phones.
- Done = `npx jest` all green, `npm run lint` "All files pass linting.", `npx ng build` with no budget warnings.

## Review Focus

1. **Users with an existing saved selection** — the new `dy` row must be off for them and on for fresh users, with no crash or dropped rows (test in Task 1).
2. **Typing ぢゃ in the quiz** — `ja` must auto-submit as correct (no longer spelling starts with `ja`), and `dya` must also be accepted (test in Task 1).
3. **Changing the typeface while the chart is open** — glyphs must switch font live (test in Task 3).
4. **Keyboard users closing the popup** — Esc / close returns focus to the Chart button that opened it, not to the page top or the answer field (test in Task 4).
5. **360px phone width** — the popup fits the screen and only the table scrolls sideways; the typeface picker shows every label unclipped (screenshot checks in Tasks 4 and 5).

---

### Task 1: DY row and extended katakana additions

**Files:**
- Modify: `src/app/kana/enums/kana-row.enum.ts` (add `DY = 'dy'` between `JY` and `BY`)
- Modify: `src/app/kana/constants/datasets/hiragana.dataset.ts` (new `row(KanaRow.DY, …)` right after the `JY` row)
- Modify: `src/app/kana/constants/datasets/katakana.dataset.ts` (same `DY` row after `JY`; append ヴャ, ヴュ, ヴョ, フュ, in that order, at the end of the `Extended` row)
- Modify: `src/assets/i18n/en-US.json` (`kana.rows.dy`: `"DY row"`, placed after `jy`)
- Test: `src/app/kana/constants/datasets/datasets.spec.ts`, `src/app/kana/services/kana-selection.service.spec.ts`, `src/app/kana/services/quiz.service.spec.ts`

**Interfaces:**
- Produces: `KanaRow.DY = 'dy'`; group `hiragana:dy` / `katakana:dy` in `KANA_ROW_GROUPS` with `defaultOn: true`, ordered between `jy` and `by`. Totals: `HIRAGANA.length === 107`, `KATAKANA.length === 137`.

- [ ] **Step 1: Write the failing dataset tests** in `datasets.spec.ts`:

```ts
it('has the dy combo row in both scripts', () => {
  expect(find(HIRAGANA, 'ぢゃ')).toMatchObject({ row: KanaRow.DY, romaji: ['ja', 'dya'] });
  expect(find(HIRAGANA, 'ぢゅ')?.romaji).toEqual(['ju', 'dyu']);
  expect(find(HIRAGANA, 'ぢょ')?.romaji).toEqual(['jo', 'dyo']);
  expect(find(KATAKANA, 'ヂャ')).toMatchObject({ row: KanaRow.DY, romaji: ['ja', 'dya'] });
  expect(find(KATAKANA, 'ヂュ')?.romaji).toEqual(['ju', 'dyu']);
  expect(find(KATAKANA, 'ヂョ')?.romaji).toEqual(['jo', 'dyo']);
});

it('has the added extended katakana', () => {
  const ext = KATAKANA.filter((c) => c.row === KanaRow.Extended).map((c) => c.glyph);
  expect(ext.slice(-4)).toEqual(['ヴャ', 'ヴュ', 'ヴョ', 'フュ']);
  expect(find(KATAKANA, 'フュ')?.romaji).toEqual(['fyu']);
});

it('has 107 hiragana and 137 katakana', () => {
  expect(HIRAGANA).toHaveLength(107);
  expect(KATAKANA).toHaveLength(137);
});

it('orders the dy group between jy and by, on by default', () => {
  const rows = KANA_ROW_GROUPS.filter((g) => g.script === Script.Hiragana).map((g) => g.row);
  expect(rows.indexOf(KanaRow.DY)).toBe(rows.indexOf(KanaRow.JY) + 1);
  expect(rows.indexOf(KanaRow.BY)).toBe(rows.indexOf(KanaRow.DY) + 1);
  expect(KANA_ROW_GROUPS.find((g) => g.row === KanaRow.DY)?.defaultOn).toBe(true);
});
```

- [ ] **Step 2: Write the failing selection and quiz tests** (follow each spec file's existing storage-seeding / question-setup helpers):
  - `kana-selection.service.spec.ts` — `'turns the dy row on for fresh users'`: no stored value → `isActive(Script.Hiragana, KanaRow.DY)` and `isActive(Script.Katakana, KanaRow.DY)` are `true`. `'leaves the dy row off for a saved selection that predates it'`: stored `['hiragana:k']` → `isActive(Script.Hiragana, KanaRow.DY)` is `false` and `isActive(Script.Hiragana, KanaRow.K)` is `true`.
  - `quiz.service.spec.ts` — with the current question forced to ぢゃ: `isFinalAnswer('ja')` is `true`, `check('dya')` is `true`, `isFinalAnswer('j')` is `false`.

- [ ] **Step 3: Run to verify they fail**

Run: `npx jest src/app/kana/constants/datasets src/app/kana/services/kana-selection.service.spec.ts src/app/kana/services/quiz.service.spec.ts`
Expected: FAIL (`KanaRow.DY` undefined / glyphs not found / lengths 104 and 130).

- [ ] **Step 4: Add the enum value, dataset rows and i18n key** as listed under Files.

- [ ] **Step 5: Run the full suite**

Run: `npx jest`
Expected: PASS (fix any other spec that hard-codes the old group list or counts).

- [ ] **Step 6: Commit**

```bash
git add src/app/kana src/assets/i18n/en-US.json
git commit -m "feat: add dy combo row and more extended katakana"
```

---

### Task 2: Chart layout derivation

**Files:**
- Create: `src/app/kana/enums/kana-chart-table.enum.ts`
- Create: `src/app/kana/models/kana-chart.model.ts`
- Create: `src/app/kana/constants/kana-chart.constant.ts`
- Test: `src/app/kana/constants/kana-chart.constant.spec.ts`

**Interfaces:**
- Consumes: `KANA_ROW_GROUPS`, `KanaRow` (incl. `DY` from Task 1), `Script`, `KanaChar`.
- Produces:

```ts
// kana-chart-table.enum.ts
export enum KanaChartTableId { Basic = 'basic', Combos = 'combos', Extended = 'extended' }

// kana-chart.model.ts
export interface KanaChartColumn {
  /** Column header text, lowercase romaji consonant ('' for the vowel column). */
  key: string;
  /** One cell per table line, top to bottom; null = gap. */
  cells: (KanaChar | null)[];
}
export interface KanaChartTable {
  id: KanaChartTableId;
  /** ngx-translate key, format `chart.tables.<id>`. */
  titleKey: string;
  /** Line labels top to bottom: ['a','i','u','e','o'] or ['ya','yu','yo']. */
  lines: string[];
  columns: KanaChartColumn[];
}

// kana-chart.constant.ts
export function buildKanaChart(script: Script, groups?: KanaRowGroup[]): KanaChartTable[];
// groups defaults to KANA_ROW_GROUPS. Tables in order Basic, Combos, Extended; empty tables omitted.
```

Rules (the algorithm the tests pin):
- Table by row: `Extended` → Extended; `KY, SY, TY, NY, HY, MY, RY, GY, JY, DY, BY, PY` → Combos; every other row → Basic.
- Basic & Combos: one column per row group, in `KANA_ROW_GROUPS` order. Header `key`: `vowel` → `''`, `nn` → `'ん'`, `sy` → `'sh'`, `ty` → `'ch'`, `jy` → `'j'`, otherwise the row value.
- Extended: one column per consonant = `romaji[0]` minus its final letter, in order of first appearance.
- Line = last letter of `romaji[0]`; in Combos `a/u/o` map to `ya/yu/yo`. Exception: row `nn` → line `o`.
- Two chars landing in the same cell is a data error: throw `Error` naming both glyphs.

- [ ] **Step 1: Write the failing tests** in `kana-chart.constant.spec.ts`:

```ts
const cell = (t: KanaChartTable, col: string, line: string) =>
  t.columns.find((c) => c.key === col)?.cells[t.lines.indexOf(line)]?.glyph ?? null;
const table = (s: Script, id: KanaChartTableId) => buildKanaChart(s).find((t) => t.id === id)!;

it('gives hiragana Basic and Combos only', () =>
  expect(buildKanaChart(Script.Hiragana).map((t) => t.id)).toEqual([KanaChartTableId.Basic, KanaChartTableId.Combos]));
it('gives katakana all three tables', () =>
  expect(buildKanaChart(Script.Katakana).map((t) => t.id)).toEqual([KanaChartTableId.Basic, KanaChartTableId.Combos, KanaChartTableId.Extended]));
it('orders the Basic columns', () =>
  expect(table(Script.Hiragana, KanaChartTableId.Basic).columns.map((c) => c.key))
    .toEqual(['', 'k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w', 'ん', 'g', 'z', 'd', 'b', 'p']));
it('places basic cells by final vowel', () => {
  const t = table(Script.Hiragana, KanaChartTableId.Basic);
  expect(t.lines).toEqual(['a', 'i', 'u', 'e', 'o']);
  expect(cell(t, 's', 'i')).toBe('し');
  expect(cell(t, 't', 'u')).toBe('つ');
  expect(cell(t, 'w', 'o')).toBe('を');
  expect(cell(t, 'ん', 'o')).toBe('ん');
  expect(cell(t, 'y', 'i')).toBeNull();
  expect(cell(t, 'w', 'u')).toBeNull();
});
it('orders and places combos', () => {
  const t = table(Script.Hiragana, KanaChartTableId.Combos);
  expect(t.lines).toEqual(['ya', 'yu', 'yo']);
  expect(t.columns.map((c) => c.key)).toEqual(['ky', 'sh', 'ch', 'ny', 'hy', 'my', 'ry', 'gy', 'j', 'dy', 'by', 'py']);
  expect(cell(t, 'ky', 'yu')).toBe('きゅ');
  expect(cell(t, 'dy', 'ya')).toBe('ぢゃ');
});
it('orders and places extended katakana', () => {
  const t = table(Script.Katakana, KanaChartTableId.Extended);
  expect(t.columns.map((c) => c.key)).toEqual(['v', 'w', 'sh', 'j', 'ch', 'ts', 'f', 't', 'd', 'ty', 'dy', 'y', 'vy', 'fy']);
  expect(cell(t, 'v', 'u')).toBe('ヴ');
  expect(cell(t, 't', 'u')).toBe('トゥ');
  expect(cell(t, 'vy', 'o')).toBe('ヴョ');
  expect(cell(t, 'fy', 'u')).toBe('フュ');
});
it.each([Script.Hiragana, Script.Katakana])('shows every %s char exactly once', (s) => {
  const shown = buildKanaChart(s).flatMap((t) => t.columns.flatMap((c) => c.cells)).filter(Boolean);
  const all = KANA_ROW_GROUPS.filter((g) => g.script === s).flatMap((g) => g.chars);
  expect(shown).toHaveLength(all.length);
  expect(new Set(shown)).toEqual(new Set(all));
});
it('throws when two chars share a cell', () => {
  const clash: KanaRowGroup = { row: KanaRow.K, script: Script.Hiragana, labelKey: 'kana.rows.k', defaultOn: true,
    chars: [{ glyph: 'か', romaji: ['ka'], script: Script.Hiragana, row: KanaRow.K },
            { glyph: 'X', romaji: ['ka'], script: Script.Hiragana, row: KanaRow.K }] };
  expect(() => buildKanaChart(Script.Hiragana, [clash])).toThrow(/か.*X|X.*か/);
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npx jest src/app/kana/constants/kana-chart.constant.spec.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Create the enum, model and `buildKanaChart`** per the Interfaces and Rules above.

- [ ] **Step 4: Run to verify it passes**

Run: `npx jest src/app/kana/constants/kana-chart.constant.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/kana/enums/kana-chart-table.enum.ts src/app/kana/models/kana-chart.model.ts src/app/kana/constants/kana-chart.constant.ts src/app/kana/constants/kana-chart.constant.spec.ts
git commit -m "feat: derive kana chart tables from datasets"
```

---

### Task 3: Chart component

**Files:**
- Create: `src/app/kana/components/kana-chart/kana-chart.component.{ts,html,scss,spec.ts}`
- Modify: `src/assets/i18n/en-US.json` (`chart.tables.basic` "Basic", `chart.tables.combos` "Combos", `chart.tables.extended` "Extended")

**Interfaces:**
- Consumes: `buildKanaChart(script)`, `KanaChartTable`, `SettingsService.font` signal.
- Produces: `KanaChartComponent`, selector `kat-kana-chart`, required signal input `script = input.required<Script>()`; tables via `computed(() => buildKanaChart(this.script()))`.

Markup: per table an `<h3>` (`titleKey | translate`) then a `.kana-chart__scroll` wrapper (`overflow-x: auto`) around a real `<table class="kana-chart__table">`: `<thead>` row of `<th scope="col">` with column `key` (first header cell empty, over the line labels), `<tbody>` one `<tr>` per line with `<th scope="row">` line label then one `<td>` per column. A filled `<td>` holds `<span class="kana-chart__glyph kana-font--{{ settings.font() }}" lang="ja">` + `<span class="kana-chart__romaji">{{ char.romaji[0] }}</span>`; a gap is an empty `<td class="kana-chart__gap">`. Styling with existing `--kat-*` tokens: glyph large (`--kat-text-xl`), romaji small and muted, fixed min cell width so columns align.

- [ ] **Step 1: Write the failing tests** in `kana-chart.component.spec.ts` (`provideTranslateService()`; SettingsService stub `{ font: signal(KanaFont.NotoSans) }`; `fixture.componentRef.setInput('script', …)`):
  - `'renders one table per chart table'` — hiragana → 2 `table` elements and headings `chart.tables.basic`, `chart.tables.combos`; katakana → 3.
  - `'renders each glyph with its main romaji'` — hiragana: the `td` containing glyph `し` has `.kana-chart__romaji` text `shi`; `ん` cell romaji `n`.
  - `'leaves gaps empty'` — hiragana Basic has exactly 9 `.kana-chart__gap` cells (y: i, e; w: i, u, e; ん: a, i, u, e): `expect(basic.querySelectorAll('.kana-chart__gap')).toHaveLength(9)`.
  - `'applies the selected typeface and switches it live'` — every `.kana-chart__glyph` has class `kana-font--noto-sans`; after `font.set(KanaFont.ShipporiAntique)` + `fixture.detectChanges()`, every glyph has `kana-font--shippori-antique` (Review Focus 3).
  - `'marks glyphs as Japanese'` — every `.kana-chart__glyph` has `lang="ja"`.

- [ ] **Step 2: Run to verify it fails**

Run: `npx jest src/app/kana/components/kana-chart`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement the component and i18n keys.**

- [ ] **Step 4: Run to verify it passes**

Run: `npx jest src/app/kana/components/kana-chart`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/kana/components/kana-chart src/assets/i18n/en-US.json
git commit -m "feat: add kana chart component"
```

---

### Task 4: Chart button and popup in the row grid

**Files:**
- Create: `src/app/@core/constants/presets/dialog.preset.ts` (`export const DIALOG_PRESET: DialogDesignTokens = {};`, type from `@primeuix/themes/types/dialog`)
- Modify: `src/app/@core/constants/primeng-preset.constant.ts` (register `dialog: DIALOG_PRESET`)
- Modify: `src/app/kana/components/kana-grid/kana-grid.component.{ts,html,scss,spec.ts}`
- Modify: `src/assets/i18n/en-US.json` (`chart.open` "Chart", `chart.openLabel` "Show {{script}} chart", `chart.title` "{{script}} chart", `chart.close` "Close chart")
- Modify: `README.md` (one feature line: per-script kana chart)

**Interfaces:**
- Consumes: `KanaChartComponent` (`kat-kana-chart`, input `script`).
- Produces in `KanaGridComponent`: `protected readonly chartOpen = signal(false)`, `protected readonly chartScript = signal<Script>(Script.Hiragana)`, `protected openChart(script: Script, trigger: HTMLElement): void`, `protected onChartHide(): void` (refocuses the stored trigger).

Template: in each `.kana-grid__bulk`, for hiragana/katakana only, a third `p-button` (`styleClass="kana-grid__chart"`, `severity="secondary"`, `variant="text"`, `size="small"`, `icon="pi pi-table"`, `[label]="'chart.open' | translate"`, `[ariaLabel]="'chart.openLabel' | translate: { script: scriptName }"`). One `p-dialog` after the `@for`: `[visible]="chartOpen()"`, `(visibleChange)="chartOpen.set($event)"`, `(onHide)="onChartHide()"`, `[modal]="true"`, `[dismissableMask]="true"`, `[draggable]="false"`, `[header]="'chart.title' | translate: { script: ('scripts.' + chartScript() | translate) }"`, `[closeAriaLabel]="'chart.close' | translate"`, `[style]="{ width: '60rem' }"`, `[breakpoints]="{ '640px': '96vw' }"`; content `<kat-kana-chart [script]="chartScript()" />`. Keeping `chartScript` set while closing avoids a blank popup during the hide animation.

- [ ] **Step 1: Write the failing tests** in `kana-grid.component.spec.ts` (query `document.body` for dialog content, since the dialog may render outside the fixture):
  - `'shows a Chart button per kana script'` — 2 `.kana-grid__chart` buttons; first has visible text `chart.open` and `aria-label` `chart.openLabel`.
  - `'opens the chart for the clicked script'` — click the katakana Chart button, `detectChanges` → `document.body.querySelector('kat-kana-chart')` exists and has 3 `table`s.
  - `'opens hiragana after katakana'` — click katakana, close (`visibleChange` false), click hiragana → 2 tables.
  - `'returns focus to the Chart button on close'` (Review Focus 4) — click katakana Chart button, then trigger the dialog's hide (emit `visibleChange(false)` and `onHide` on the `Dialog` instance from `fixture.debugElement.query(By.directive(Dialog))`) → `document.activeElement` is inside the katakana Chart button.

- [ ] **Step 2: Run to verify they fail**

Run: `npx jest src/app/kana/components/kana-grid`
Expected: FAIL (no `.kana-grid__chart`).

- [ ] **Step 3: Implement preset, grid changes, i18n keys and README line.**

- [ ] **Step 4: Run the full suite, lint and build**

Run: `npx jest && npm run lint && npx ng build`
Expected: all tests PASS; "All files pass linting."; build with no budget warnings.

- [ ] **Step 5: Screenshot check (Review Focus 5)** — `npm start` in the background (port 4206), headless browser at 360×800 and 1280×800, open the katakana chart, save PNGs to the session scratchpad. Pass: at 360px the popup fits the viewport, the page itself does not scroll sideways, the Basic table scrolls inside the popup; at 1280px all three tables are readable. Stop the dev server you started.

- [ ] **Step 6: Commit**

```bash
git add src/app/@core/constants src/app/kana/components/kana-grid src/assets/i18n/en-US.json README.md
git commit -m "feat: open per-script kana chart from the row grid"
```

---

### Task 5: Typeface picker 2×2 on narrow screens

**Files:**
- Modify: `src/app/@core/constants/presets/togglebutton.preset.ts` (merge the duplicated `kat-selectbutton-compact` padding/min-width rule with the tile rule into one shared selector list)
- Modify: `src/app/kana/components/options-panel/options-panel.component.scss` and, if needed, `src/app/@core/constants/presets/selectbutton.preset.ts`

**Interfaces:** none new. The `kat-selectbutton-compact` styleClass stays on the picker.

First confirm which element PrimeNG puts `styleClass` on for `p-selectbutton` (root vs. inner toggle buttons) — the current `.p-togglebutton.kat-selectbutton-compact` selector may not match at all; the merged rule must actually apply. Then: below `30rem` viewport width the four options lay out as a 2×2 grid (equal cells, corner radii that still look intentional); at or above it, one row as today.

- [ ] **Step 1: Make the CSS changes.**

- [ ] **Step 2: Run the suite, lint and build**

Run: `npx jest && npm run lint && npx ng build`
Expected: all PASS, "All files pass linting.", no budget warnings.

- [ ] **Step 3: Screenshot check (Review Focus 5)** — dev server on 4206, headless browser at 360×800 and 1280×800, options panel in view, PNGs to the session scratchpad. Pass: at 360px the picker is 2×2 and "Handwritten" is fully visible; at 1280px a single row of four. Stop the dev server you started.

- [ ] **Step 4: Commit**

```bash
git add src/app/@core/constants/presets src/app/kana/components/options-panel
git commit -m "fix: wrap typeface picker to 2x2 on narrow screens"
```
