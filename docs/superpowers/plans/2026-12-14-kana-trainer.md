# Kana Trainer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A client-side Angular app that drills Japanese kana (hiragana + katakana) recognition, with per-row selection, SRS-weighted quiz, and localStorage persistence.

**Architecture:** Fresh Angular 21 standalone project reusing compliance-front conventions (folder layout, `ROUTES`/`RouteEnum`, PrimeNG + `@primeuix/themes`, ngx-translate, `styles/` structure, tooling). No backend: static typed datasets + signal-based services replace the Hydra/HTTP data layer. Kanji is scaffolded but flag-disabled.

**Tech Stack:** Angular 21 (standalone, `strictStandalone`), PrimeNG 21 + `@primeuix/themes` (Aura), ngx-translate, Angular signals, Jest (`jest-preset-angular`), ESLint + Prettier.

**Spec:** `docs/superpowers/specs/2026-12-14-kana-trainer-design.md`

## Global Constraints

- Angular 21, **standalone components only** — `strictStandalone: true`, no NgModules.
- Strict TypeScript + `strictTemplates: true` (mirror compliance-front `tsconfig.json`).
- Path alias: `"paths": { "*": ["./src/*"] }` — imports written as `app/@core/...`, `app/kana/...`.
- Selector prefix **`kat`**, kebab-case element selectors; directives camelCase attribute selectors.
- Type-suffixed filenames: `*.component.ts`, `*.service.ts`, `*.dataset.ts`, `*.enum.ts`, `*.model.ts`, `*.constant.ts`, `*.strategy.ts`, `*.guard.ts`.
- PrimeNG 21 + `@primeuix/themes` Aura preset via `PRIMENG_PRESET` in `app.config.ts`; per-component presets under `@core/constants/presets/`.
- i18n: all user-facing strings are ngx-translate keys in `src/assets/i18n/en-US.json`; **default locale `en-US`**. Route titles are i18n keys applied by `CustomTitleStrategy`.
- **No backend, no HTTP data layer, no auth, no interceptors, no service worker.**
- Tests: `TestBed`, `jest.spyOn`, `fakeAsync`/`tick` for async, Arrange/Act/Assert bodies.
- Commits: Conventional Commits.

## Review Focus

- **Empty selection** — zero rows checked → quiz pool empty. Flashcard/trainer must render a "select rows to start" state, never crash or draw `undefined`. (Task 7 + Task 8-trainer)
- **Corrupt / unavailable localStorage** — bad JSON or storage throwing → every persisted service must fall back to its default, never throw at construction. (Task 2 `LocalStorageService`)
- **Answer normalization** — input `" SHI "` must match accepted `shi`; compare case-insensitively and trimmed, against the full romaji set. (Task 7 `QuizService.check`)
- **Brand-new character weighting** — `weightFor` on a char with zero recorded attempts must return a finite, high default weight (no division by zero, no NaN). (Task 6 `SrsStatsService`)
- **Direct nav to disabled kanji URL** — visiting `/kanji` while the flag is off must redirect to the trainer, not render blank. (Task 9 `kanjiDisabledGuard`)

---

### Task 1: Project scaffold + tooling

**Files:**
- Create: whole Angular workspace at repo root (`angular.json`, `package.json`, `tsconfig*.json`, `src/main.ts`, `src/index.html`, `src/styles/`).
- Create: `src/app/app.config.ts`, `src/app/app.component.{ts,html,scss}`, `src/app/app.routes.ts` (minimal placeholder route).
- Create: `src/app/@core/constants/primeng-preset.constant.ts` + `@core/constants/presets/*.preset.ts` (port the subset actually used: button, inputtext, togglebutton, selectbutton, panel, toast, tag, message, divider, primary).
- Create: `src/assets/i18n/en-US.json` with `{ "title": "Kana Trainer" }`.
- Create: `src/styles/{styles.scss, layout/, mixins/}` (port structure from compliance-front).
- Create: `eslint.config.js`, `prettier.config.js`, `setup-jest.ts`, Jest config in `package.json`.
- Test: `src/app/app.component.spec.ts`.

**Interfaces:**
- Produces: a booting Angular app; `appConfig` providing router, `provideAnimationsAsync`, `providePrimeNG({ theme: { preset: PRIMENG_PRESET } })`, `provideTranslateService` + `TranslateHttpLoader`, `LOCALE_ID: 'en-US'`, `TitleStrategy: CustomTitleStrategy` (added in Task 2). No `provideHttpClient` interceptors, no service worker.

- [ ] **Step 1:** Scaffold with `npx @angular/cli@21 new kanatrainer --standalone --style=scss --routing --skip-tests=false` into the existing repo dir (or `ng new` in a temp dir and move `src/`, configs in). Then `npm i primeng@^21 @primeuix/themes primeicons @ngx-translate/core @ngx-translate/http-loader` and dev-deps for Jest (`jest`, `jest-preset-angular`, `@types/jest`, `jest-environment-jsdom`) + eslint/prettier matching compliance-front `package.json`. Remove Karma/Jasmine.
- [ ] **Step 2:** Port `tsconfig.json` compiler + `angularCompilerOptions` verbatim from compliance-front (path alias, `strictStandalone`, `strictTemplates`, `types: ["jest","node"]`). Port `eslint.config.js`, `prettier.config.js`, `setup-jest.ts`, and the `jest` block in `package.json`.
- [ ] **Step 3:** Write `app.component.spec.ts` asserting the component creates and renders a `<router-outlet>`.
- [ ] **Step 4:** Run `npx jest src/app/app.component.spec.ts` → expect FAIL (component/config not ready).
- [ ] **Step 5:** Implement `AppComponent` (selector `kat-root`, standalone, imports `RouterOutlet`), `app.config.ts` (providers above, `CustomTitleStrategy` wired in Task 2 — leave a placeholder `provideRouter([])` for now), minimal `app.routes.ts`, `styles.scss` importing layout/mixins, `en-US.json`.
- [ ] **Step 6:** Run `npx jest` → PASS. Run `npm run lint` → clean. Run `ng build` → succeeds.
- [ ] **Step 7:** Commit: `chore: scaffold angular 21 standalone project with primeng, ngx-translate, jest`.

---

### Task 2: Routing skeleton + generic localStorage service + title strategy

**Files:**
- Create: `src/app/@shared/enums/route.enum.ts`, `@shared/models/route.model.ts`, `@shared/constants/routes.constant.ts`.
- Create: `src/app/@core/strategies/custom-title.strategy.ts`.
- Create: `src/app/@core/services/local-storage.service.ts`.
- Modify: `src/app/app.routes.ts`, `src/app/app.config.ts`.
- Test: `local-storage.service.spec.ts`, `routes.constant.spec.ts`.

**Interfaces:**
- `Route { fullPath: string; path: string; title: string }` (identical to compliance-front).
- `enum RouteEnum { Default, Trainer, Kanji }`.
- `ROUTES: Record<RouteEnum, Route>` — `Trainer` → `{ fullPath: '/trainer', path: 'trainer', title: 'trainer.title' }`, `Kanji` → `{ fullPath: '/kanji', path: 'kanji', title: 'kanji.title' }`.
- `LocalStorageService` — Produces: `read<T>(key: string, fallback: T): T` (returns `fallback` on missing/corrupt JSON, never throws), `write<T>(key: string, value: T): void`, `remove(key: string): void`. Used by every persisted service.
- `CustomTitleStrategy` — ported, `rideNumber` param renamed to a generic optional interpolation (or dropped); keeps the `title` + ` | ` default-title behavior.

- [ ] **Step 1:** Write `local-storage.service.spec.ts`: `read` returns stored value round-tripped; `read` returns fallback when key absent; `read` returns fallback (no throw) when stored value is invalid JSON; `write` then `read` round-trips an object; `remove` deletes.
- [ ] **Step 2:** Run the spec → FAIL.
- [ ] **Step 3:** Implement `LocalStorageService` with `try/catch` around `JSON.parse` and `localStorage` access; a `try/catch` guard so a throwing `localStorage` (private mode) degrades to fallback.
- [ ] **Step 4:** Write `routes.constant.spec.ts` asserting every `RouteEnum` member has a `ROUTES` entry with non-empty `path`/`fullPath`.
- [ ] **Step 5:** Run both specs → PASS.
- [ ] **Step 6:** Implement `RouteEnum`, `Route`, `ROUTES`, `CustomTitleStrategy`; wire `app.routes.ts` to lazy-load kana (`loadChildren: () => import('./kana/kana.routes')`) with `''` redirect to `ROUTES[RouteEnum.Trainer].fullPath`, `**` → trainer; wire `CustomTitleStrategy` into `app.config.ts`.
- [ ] **Step 7:** Run `npx jest` → PASS; `ng build` → succeeds (kana.routes stubbed empty default export for now).
- [ ] **Step 8:** Commit: `feat: add routing skeleton, generic localstorage service, title strategy`.

---

### Task 3: Kana domain model + datasets

**Files:**
- Create: `src/app/kana/enums/script.enum.ts`, `kana/enums/kana-row.enum.ts`.
- Create: `src/app/kana/models/kana-char.model.ts`, `kana/models/kana-row-group.model.ts`.
- Create: `src/app/kana/constants/kana-groups.constant.ts`.
- Create: `src/app/kana/constants/datasets/hiragana.dataset.ts`, `katakana.dataset.ts`, `kanji.dataset.stub.ts`.
- Test: `datasets.spec.ts`.

**Interfaces:**
- `enum Script { Hiragana, Katakana, Kanji }`.
- `enum KanaRow` — gojūon rows (`Vowel, K, S, T, N, H, M, Y, R, W, NN`), dakuten rows (`G, Z, D, B, P`), combo rows (`KY, SY, TY, NY, HY, MY, RY, GY, JY, BY, PY`), and extended-katakana rows (`Extended`). (Exact enum members: builder's call, but must cover every row present in the datasets.)
- `interface KanaChar { glyph: string; romaji: string[]; script: Script; row: KanaRow }` — `romaji` is the **non-empty set** of accepted spellings (Hepburn + Kunrei).
- `interface KanaRowGroup { row: KanaRow; script: Script; labelKey: string; chars: KanaChar[]; defaultOn: boolean }`.
- `HIRAGANA: KanaChar[]`, `KATAKANA: KanaChar[]`, `KANJI_STUB: KanaChar[] = []`.
- `KANA_ROW_GROUPS: KanaRowGroup[]` — built from the datasets, grouping chars by `script`+`row`; extended katakana groups `defaultOn: false`, all others `true`.

- [ ] **Step 1:** Write `datasets.spec.ts`: hiragana gojūon base count is 46; every `KanaChar.romaji` is a non-empty array of lowercase ascii; known multi-spelling entries present (し includes `shi` and `si`; つ includes `tsu` and `tu`; を includes `wo` and `o`; しゃ includes `sha` and `sya`); no duplicate `glyph` within a script; `KANJI_STUB` is empty; `KANA_ROW_GROUPS` has every char and every extended katakana group has `defaultOn === false`.
- [ ] **Step 2:** Run spec → FAIL.
- [ ] **Step 3:** Implement enums, models, the two full datasets (gojūon + dakuten/handakuten + yōon combos for each script; extended katakana rows), `kanji.dataset.stub.ts` (`export const KANJI_STUB: KanaChar[] = []; // TODO: kanji content`), and `kana-groups.constant.ts` deriving `KANA_ROW_GROUPS`.
- [ ] **Step 4:** Run spec → PASS.
- [ ] **Step 5:** Commit: `feat: add kana datasets and domain model (hiragana, katakana, kanji stub)`.

---

### Task 4: SettingsService

**Files:** Create `src/app/kana/services/settings.service.ts`, `kana/enums/kana-font.enum.ts`; Test `settings.service.spec.ts`.

**Interfaces:**
- `enum KanaFont { NotoSans, NotoSerif, Handwriting }` (keys map to CSS font-family tokens defined in styles).
- `SettingsService` (signals, localStorage-synced via `LocalStorageService`, key `kt.settings`):
  - `font: WritableSignal<KanaFont>` (default `NotoSans`), `setFont(f)`.
  - `showHint: WritableSignal<boolean>` (default `false`), `toggleHint()`.
  - An `effect` persists the whole settings object on change; constructor seeds from `LocalStorageService.read`.

- [ ] **Step 1:** Write spec: defaults when storage empty; `setFont` updates signal and persists; a new instance re-reads persisted font; corrupt stored settings → defaults.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement using signals + `effect`.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit: `feat: add settings service (font, hint) with localstorage persistence`.

---

### Task 5: KanaSelectionService

**Files:** Create `src/app/kana/services/kana-selection.service.ts`; Test `kana-selection.service.spec.ts`.

**Interfaces:**
- Consumes: `KANA_ROW_GROUPS`, `KanaChar`, `Script`, `KanaRow` (Task 3); `LocalStorageService` (Task 2).
- `KanaSelectionService` (localStorage key `kt.selection`):
  - `activeRowKeys: WritableSignal<Set<string>>` where a row key is `` `${script}:${row}` ``.
  - `toggleRow(script, row): void`, `setRow(script, row, on): void`, `isActive(script, row): boolean`.
  - `activePool: Signal<KanaChar[]>` (computed) — all chars whose row key is active. **Unified across scripts.**
  - Default active set = every group with `defaultOn === true`; persisted on change; corrupt storage → defaults.

- [ ] **Step 1:** Write spec: default pool = all `defaultOn` chars across both scripts; `toggleRow` off removes exactly that row's chars from `activePool`; checking only the hiragana vowel row yields pool `['あ','い','う','え','お']` glyphs; persistence round-trips; unified pool contains both scripts when rows from each are active.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement with signal `Set` + `computed` pool + `effect` persistence.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit: `feat: add per-row kana selection service with unified pool`.

---

### Task 6: SrsStatsService

**Files:** Create `src/app/kana/services/srs-stats.service.ts`, `kana/models/srs-stat.model.ts`; Test `srs-stats.service.spec.ts`.

**Interfaces:**
- `interface SrsStat { seen: number; correct: number }`.
- `SrsStatsService` (localStorage key `kt.stats`, map keyed by `glyph`):
  - `recordResult(char: KanaChar, correct: boolean): void`.
  - `weightFor(char: KanaChar): number` — higher for weaker/less-seen chars; a char with `seen === 0` returns a finite high default (e.g. base weight), never `NaN`/`Infinity`; formula biases toward low accuracy and low exposure. (Exact formula: builder's call within these constraints.)
  - `statFor(char): SrsStat` (zeroed default), `reset(): void` (clears map + storage).

- [ ] **Step 1:** Write spec: new char `weightFor` is finite and > a correct-heavy char's weight; `recordResult` increments `seen` always and `correct` only on true; a char answered wrong repeatedly outweighs one answered right; `reset` zeroes everything and clears storage; persistence round-trips; `weightFor` on zero-seen never returns NaN/Infinity.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement signal map + persistence + weighting.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit: `feat: add srs stats service with accuracy-weighted scoring`.

---

### Task 7: QuizService

**Files:** Create `src/app/kana/services/quiz.service.ts`, `kana/models/quiz-question.model.ts`; Test `quiz.service.spec.ts`.

**Interfaces:**
- Consumes: `KanaSelectionService.activePool`, `SrsStatsService.{weightFor,recordResult}`.
- `interface QuizQuestion { char: KanaChar }`.
- `QuizService` (session-only, no persistence):
  - `current: Signal<QuizQuestion | null>` (null when pool empty).
  - `score: Signal<number>`, `streak: Signal<number>`, `seen: Signal<number>`.
  - `next(): void` — SRS-weighted draw from `activePool`; avoid immediately repeating `current` when pool size > 1; null when pool empty.
  - `check(input: string): boolean` — case-insensitive, trimmed match of `input` against `current.char.romaji`; does **not** advance.
  - `submit(input: string): boolean` — `check`s, records to SRS (correct/incorrect), updates score/streak/seen, advances via `next()`. Returns whether correct.
  - `skip(): void` — records a miss for `current`, advances.

- [ ] **Step 1:** Write spec (mock the two injected services): `current` is null when pool empty; `check(' SHI ')` true when romaji set includes `shi`; `check` false for wrong input; `submit` correct increments score+streak+seen and calls `recordResult(char,true)`; `submit` wrong resets streak to 0 and calls `recordResult(char,false)`; `skip` records a miss and advances; `next` with a single-char pool returns that char (no infinite loop); SRS weighting influences the draw (stub `weightFor` so one char has overwhelming weight and assert it is drawn).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement; weighted pick = cumulative-weight selection over `activePool` using `weightFor`.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit: `feat: add quiz service with srs-weighted draw, auto-check, skip`.

---

### Task 8: Trainer UI (grid, flashcard, options, stats) + trainer page

**Files:**
- Create: `kana/components/kana-grid/kana-grid.component.{ts,html,scss,spec.ts}`.
- Create: `kana/components/flashcard/flashcard.component.{ts,html,scss,spec.ts}`.
- Create: `kana/components/options-panel/options-panel.component.{ts,html,scss,spec.ts}`.
- Create: `kana/components/stats-view/stats-view.component.{ts,html,scss,spec.ts}`.
- Create: `kana/pages/trainer/trainer.component.{ts,html,scss,spec.ts}`.
- Create: `kana/kana.routes.ts` (replaces Task 2 stub).
- Modify: `src/assets/i18n/en-US.json` (all keys used).

**Interfaces:**
- Consumes all four services (Tasks 4–7) + `KANA_ROW_GROUPS`.
- `KanaGridComponent` — renders `KANA_ROW_GROUPS` as per-row PrimeNG `togglebutton`/checkbox controls bound to `KanaSelectionService`; selector `kat-kana-grid`.
- `FlashcardComponent` — shows `quiz.current.char.glyph` in `settings.font`; a focused inputtext; **auto-submits on correct match** (on each input, if `quiz.check(value)` → `quiz.submit(value)`, clear); **Enter** commits a wrong answer (`quiz.submit` → flash correct romaji red, clear); a **skip** button (`quiz.skip()`); shows score/streak; when `quiz.current` is null renders a "select rows to start" empty state. Selector `kat-flashcard`.
- `OptionsPanelComponent` — font select + hint toggle bound to `SettingsService`; reset-stats button → `SrsStatsService.reset()` (confirm first). Selector `kat-options-panel`.
- `StatsViewComponent` — per-char accuracy grid from `SrsStatsService`. Selector `kat-stats-view`.
- `TrainerComponent` — composes the four; routed at `ROUTES[RouteEnum.Trainer]`. `kana.routes.ts` default-exports `[{ path: ROUTES[RouteEnum.Trainer].path, component: TrainerComponent, title: ... }, kanji route (Task 9)]`.

- [ ] **Step 1 (flashcard):** Write `flashcard.component.spec.ts`: typing a correct romaji triggers `quiz.submit` and clears the input; pressing Enter on a wrong value calls `quiz.submit` and surfaces the correct romaji; skip calls `quiz.skip`; null `current` renders the empty-state element. (Mock `QuizService`/`SettingsService`.)
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement `FlashcardComponent`.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5 (grid):** Write `kana-grid.component.spec.ts`: renders a toggle per row group; toggling a row calls `KanaSelectionService.toggleRow`; reflects active state. Implement, verify green.
- [ ] **Step 6 (options + stats):** Write specs: options-panel font change calls `setFont`, reset button calls `reset` after confirm; stats-view renders a cell per seen char. Implement, verify green.
- [ ] **Step 7 (trainer page):** Write `trainer.component.spec.ts` asserting it composes the four child components and creates. Implement `TrainerComponent`, `kana.routes.ts`, and all i18n keys in `en-US.json`.
- [ ] **Step 8:** Run `npx jest` (all) → PASS; `npm run lint` → clean; `ng build` → succeeds.
- [ ] **Step 9:** Commit: `feat: add trainer UI — kana grid, flashcard, options, stats`.

---

### Task 9: Disabled kanji scaffold

**Files:**
- Create: `src/app/kana/constants/feature-flags.constant.ts`, `kana/guards/kanji-disabled.guard.ts`, `kana/pages/kanji/kanji.component.{ts,html,scss,spec.ts}`.
- Modify: `kana/kana.routes.ts`, `en-US.json`, `KanaGridComponent` (hide kanji entry while flag off).
- Test: `kanji-disabled.guard.spec.ts`.

**Interfaces:**
- `FEATURE_FLAGS = { kanji: false } as const`.
- `kanjiDisabledGuard: CanActivateFn` — returns `true` when `FEATURE_FLAGS.kanji`, else a `RedirectCommand`/`UrlTree` to `ROUTES[RouteEnum.Trainer].fullPath`.
- `KanjiComponent` — "coming soon" placeholder (only reachable if the flag is flipped on).

- [ ] **Step 1:** Write `kanji-disabled.guard.spec.ts`: with flag off, guard returns a redirect to the trainer path; with flag on, returns true.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement flag, guard, `KanjiComponent`; add kanji route to `kana.routes.ts` guarded by `kanjiDisabledGuard` (lazy); ensure `KanaGridComponent` omits kanji groups while the flag is off; add i18n keys.
- [ ] **Step 4:** Run `npx jest` → PASS; `ng build` → succeeds.
- [ ] **Step 5:** Commit: `feat: scaffold disabled kanji route behind feature flag`.

---

### Task 10: Design polish pass (portfolio standard)

**Files:** Modify component SCSS + `styles/layout`, `styles/mixins`; add bundled Japanese font assets under `src/assets/fonts/` + `@font-face` declarations; `en-US.json` copy pass.

**Interfaces:** No API changes — visual only.

- [ ] **Step 1:** Invoke the `frontend-design` skill; define type scale, spacing, light/dark theme tokens on the Aura preset, responsive layout (mobile-first grid + flashcard).
- [ ] **Step 2:** Bundle ≥3 visually distinct, freely-licensed Japanese fonts covering kana (e.g. Noto Sans JP, Noto Serif JP, a handwriting face); wire `KanaFont` → `@font-face` families.
- [ ] **Step 3:** Apply responsive styles; verify no horizontal overflow at 360px width; verify font switch changes the glyph typeface.
- [ ] **Step 4:** Run `npx jest` → PASS (no logic regressions); `npm run lint` → clean; `ng build` → succeeds.
- [ ] **Step 5:** Commit: `style: portfolio-grade visual design, bundled kana fonts, responsive layout`.
