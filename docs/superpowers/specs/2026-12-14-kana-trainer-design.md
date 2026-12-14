# Kana Trainer — Design Document

**Date:** 2026-12-14
**Status:** Draft for approval

## Intent & Why

Build a web app that drills Japanese kana (hiragana, katakana) recognition.
The user studies Japanese; this is a
**personal study tool** they will actually use, but built to a
**portfolio standard** (clean architecture, considered design). Both goals
hold at once: it must drill effectively *and* read as a well-built showcase.

It reuses the **conventions and skeleton** of the compliance-front project
(Angular 21 standalone, PrimeNG, ngx-translate, folder layout, routing
pattern, tooling) — but **not** its backend-coupled layers. Everything runs
client-side; no server, no accounts, no HTTP data layer.

## Goals

- Toggle-grid selection at **per-row granularity**: each kana *row* is an
  independent toggle (gojūon has 11 rows: −, k, s, t, n, h, m, y, r, w, ん;
  dakuten/handakuten 5 rows: g, z, d, b, p; combos/yōon its rows), per script.
  The quiz pool is the **union of exactly the checked rows** — check only the
  vowel row and the quiz is あいうえお only. (A "group" below means one such
  row, not a coarse bucket.)
- Flashcard quiz: show one kana glyph → user types romaji → auto-submit on
  match → instant right/wrong feedback → auto-advance.
- Multiple display fonts per glyph (train recognition across typefaces).
- **SRS-weighted** question selection: track per-character accuracy over time
  in localStorage, bias the draw toward weaker characters.
- Persist selections, settings, and stats in localStorage across sessions.
- Hiragana + Katakana fully working in v1.
- **Kanji scaffolded but disabled**: route, feature folder, dataset stub, and
  a feature flag all present so the kanji feature is impossible to forget —
  but hidden/inert in the UI.
- Robust, idiomatic architecture mirroring compliance-front conventions.

## Non-Goals

- No backend, database, authentication, or user accounts.
- No kanji *content* in v1 (only the disabled scaffold).
- No audio / pronunciation playback (possible later; out of scope now).
- No stroke-order practice or handwriting input.
- Not porting compliance-front's Hydra base services, Cryptr SSO,
  interceptors, HERE Maps, or the generic table system.

## Anti-Goals (would make this a failure even if it "works")

- Dead code or cruft copied from compliance-front "just in case" — every file
  must be justified by this app.
- A quiz that always asks in the same fixed order (SRS weighting must actually
  influence the draw).
- Settings/stats that silently reset — persistence must survive reload.

## Constraints

- Angular 21, **standalone components only** (`strictStandalone` on, no
  NgModules), strict TypeScript, strict templates — same as compliance-front.
- PrimeNG 21 + `@primeuix/themes` for UI; ngx-translate for all user-facing
  strings.
- Import alias `*` → `./src/*` (write `app/@core/...`, `app/kana/...`).
- Selector prefix `kat`, kebab-case elements; type-suffixed filenames
  (`*.component.ts`, `*.service.ts`, `*.dataset.ts`, `*.enum.ts`, etc.).
- ESLint + Prettier config ported from compliance-front; Jest for tests
  (`jest-preset-angular`), following the compliance-front spec precedent
  (`TestBed`, `fakeAsync`, Arrange/Act/Assert).

## Approaches Considered

Two scaffolding paths were weighed (Fork 1 in the conversation):

- **A. Fresh `ng new` + port conventions** *(CHOSEN)* — start a clean
  Angular 21 standalone project, hand-port only the convention-defining
  pieces (folder layout, `ROUTES`/`RouteEnum` pattern, ngx-translate wiring,
  PrimeNG theme + presets, `styles/` structure, eslint/prettier/tsconfig
  aliases). No backend code ever enters the tree. Trades more setup typing
  for zero dead code — fits the "robust/clean/portfolio" intent.
- **B. Clone compliance-front repo + strip** — copy the repo and delete
  auth/rides/documents, base services, interceptors, Cryptr, HERE Maps,
  table system. Rejected: easy to miss tendrils (interceptor registrations,
  env keys, guards), carries unrelated git history and cruft, and fights the
  clean-build goal.

For the **internal architecture** (Fork 2), there is one sensible shape given
no backend: static typed datasets + Angular **signal**-based services replace
the Hydra/HTTP data layer. Signals replace RxJS streams; `const` datasets
replace API calls. No competing alternative was worth drilling.

## Architecture

### Stack decisions (builder calls, stated)

- **Default locale: `en-US`**, with the ngx-translate structure in place so
  other locales (incl. `fr-FR`) can be added. Rationale: kana-learning
  audience is broadly English-reading, and romaji is language-neutral; this
  diverges from compliance-front's `fr-FR` default on purpose. *(My call — flag
  if you want `fr-FR` default instead.)*
- **State: Angular signals** (Angular 21) over RxJS for app state. Services
  expose `signal`/`computed`; persistence via `effect` → localStorage.
- **No service worker / PWA in v1** (compliance-front ships one; dropped as
  non-essential cruft — can add later for offline study). *(My call.)*
- **Project name / location:** `kanatrainer`, as a sibling repo at
  `C:\Users\kim.nicolas\Documents\GitHub\kanatrainer`. *(My call.)*

### Folder layout (mirrors compliance-front)

```
src/app
├── @core                         # app-wide singletons, loaded once
│   ├── constants                 # primeng-preset, presets/
│   ├── strategies                # custom-title.strategy.ts
│   └── services                  # local-storage.service.ts (generic persistence)
├── @shared                       # reusable building blocks
│   ├── components                # shared UI (e.g. app-shell/header)
│   ├── constants                 # routes.constant.ts
│   ├── enums                     # route.enum.ts
│   ├── models                    # route.model.ts
│   └── pipes
├── kana                          # THE feature
│   ├── components
│   │   ├── kana-grid             # toggle grid of groups
│   │   ├── flashcard             # glyph + romaji input + feedback
│   │   ├── options-panel         # fonts, input options
│   │   └── stats-view            # per-character accuracy grid
│   ├── constants
│   │   ├── datasets              # hiragana.dataset.ts, katakana.dataset.ts, kanji.dataset.stub.ts
│   │   └── kana-groups.constant.ts
│   ├── enums                     # script.enum.ts, kana-group.enum.ts
│   ├── models                    # kana-char.model.ts, srs-stat.model.ts
│   ├── pages
│   │   └── trainer               # main trainer page (grid + flashcard + options)
│   ├── services
│   │   ├── kana-selection.service.ts
│   │   ├── quiz.service.ts
│   │   ├── srs-stats.service.ts
│   │   └── settings.service.ts
│   └── kana.routes.ts
├── app.component.{ts,html}
├── app.config.ts
└── app.routes.ts
src/assets/i18n/en-US.json
src/styles/{layout,mixins}/…       # ported structure
```

### Routing (compliance-front `ROUTES` pattern)

Centralized `ROUTES: Record<RouteEnum, Route>` keyed by `RouteEnum`; reference
via `ROUTES[RouteEnum.X]`, never hardcode strings. Routes lazy-loaded via
`loadChildren` → feature `*.routes.ts`. i18n title keys applied by
`CustomTitleStrategy`.

- `/` → trainer (hiragana+katakana).
- `/kanji` → **registered but guarded by a disabled feature flag** (redirects
  away / renders a "coming soon" placeholder). Route + enum + lazy module stub
  exist so the wiring is already there.

### Data layer — static datasets + signal services

Replaces the Hydra base-service layer. No HTTP.

- **Datasets** (`kana/constants/datasets`): each kana character as a typed
  `KanaChar { glyph, romaji: string[], script, group }`. **`romaji` is a set**
  of all accepted spellings (Hepburn + Kunrei), e.g. し → `['shi','si']`,
  つ → `['tsu','tu']`, しゃ → `['sha','sya']`. Any member matching counts as
  correct. `hiragana.dataset.ts` and `katakana.dataset.ts` complete;
  `kanji.dataset.stub.ts` an empty/typed placeholder exporting `[]` with a
  `// TODO: kanji content` marker.
- **Extended katakana rows** (ヴ, ファ, ティ, …) are included as their own
  optional groups, **off by default**. *(My call.)*
- **`KanaSelectionService`** — signal set of active **rows** (keyed by
  script+row, e.g. `hiragana:k`, `katakana:combo-sha`); synced to localStorage.
  A row is on/off independently. The active character pool = all `KanaChar`
  whose `group` (row) is in the active set.
- **`SettingsService`** — signals for active font, input options
  (auto-submit behaviour, case), hint toggle; localStorage-synced.
- **`SrsStatsService`** — per-character `{ seen, correct, lastAccuracy,
  weight }` map in localStorage. Exposes `recordResult(char, correct)` and a
  `weightFor(char)` used by the quiz draw.
- **`QuizService`** — session state (current question, streak, score).
  **Pool is unified**: draws from every selected group across *both* scripts
  at once (no per-session script switch). `next()` picks from the active pool
  using SRS weighting (weaker chars drawn more often, with randomness so it
  isn't deterministic). `submit(answer)` / `skip()` checks against the char's
  `romaji` set, records to `SrsStatsService`, advances.

### Quiz interaction (the core loop)

- Glyph shown large in the selected font. Input field focused.
- **Auto-submit on correct match**: as the user types, when the input equals
  any accepted romaji in the char's `romaji` set, the answer submits
  automatically (no Enter needed) → mark correct, advance.
- **Wrong answers never auto-fail mid-type.** If the input doesn't match, the
  user commits with **Enter** (→ show the correct romaji in red briefly,
  record miss, advance) or uses **skip** (→ reveal, record miss, advance). A
  mid-word typo the user then corrects into a valid spelling still counts
  correct.
- Running session score + streak displayed. Per-character stats accumulate
  into the SRS store and surface in `stats-view`. A manual **reset-stats**
  control is provided (no silent resets). *(reset control = my call.)*

### Fonts

Bundle a small set of distinct Japanese typefaces (e.g. a Noto Sans JP, a
Noto Serif JP, a handwriting-style face) as local assets so recognition
training works offline and renders identically everywhere. User switches the
active font in the options panel. Exact font list = builder's pick within
"≥3 visually distinct, freely-licensed, covers kana." *(Left to builder.)*

### i18n & theming

All strings are ngx-translate keys (`en-US.json`). PrimeNG theme preset in
`app.config.ts` (`PRIMENG_PRESET`), component presets under
`@core/constants/presets/`. Styles structured as compliance-front
(`styles/layout`, `styles/mixins`, `styles.scss`).

### Tooling

Port `eslint.config.js`, `prettier.config.js`, `tsconfig*.json` (with the
`*`→`src/*` path alias), Jest setup (`setup-jest.ts`, jest preset config in
`package.json`). Prefix `kat`. Conventional Commits, Gitflow.

## Left to the Builder

- Exact font file choices and licensing.
- Precise SRS weighting formula (e.g. inverse-accuracy + recency decay);
  design requires only that weak chars are drawn more and the draw stays
  non-deterministic.
- Visual design specifics (layout, spacing, theme colors) — to portfolio
  standard; may warrant a `frontend-design` pass during implementation.
- Whether combos/yōon and dakuten are separate toggle rows vs. grouped.
- PrimeNG component choices per piece (e.g. ToggleButton vs Checkbox grid).

## Open for You (decide before build)

1. Default locale `en-US` vs `fr-FR` (I chose `en-US`).
2. Project name/location `kanatrainer` sibling repo (I chose this).
3. Drop PWA/service worker in v1 (I chose to drop).
