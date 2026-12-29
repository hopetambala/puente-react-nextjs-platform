<!-- Tracker: https://claude.ai/artifact/VkMu3RXmunRPod4gceCGb7 (private Artifact; work items, owners, PRs, handoff log) -->

> **Working on this?** Before you start, read the tracker linked above and this doc. Then claim your work item on the tracker by setting its status and session. Before your session ends, update the row (status, allowlist count, gallery link) and add a handoff entry to the `log` collection.
>
> **One branch.** All Manage work for this overhaul lands on the single branch `feat/responsive-a11y`, in the worktree `.worktrees/manage-responsive-a11y`, as one PR against `master`. The phases below are commits and checkpoints on that branch, not separate PRs. Work them in order, and don't create other branches or worktrees for this overhaul. The only other branch is the token repo's, because it's a different repo. PR 1a (test tooling and gate) is done. PR 1b (foundation) waits on dlite 0.4.0 only for its token bump.

# Manage overhaul: responsive layouts + WCAG 2.2 AA, built on style-dictionary-dlite

## Context

Manage (`puente-react-nextjs-platform`) is unusable on phones and inconsistent across breakpoints, and it fails WCAG 2.2 AA throughout. An audit of every route and every design-system component found:

- **No responsive system at all.** AppShell is `264px 1fr` with no media queries, so at 375px the content is 111px. The only width-based media query in the app is `quick-start`'s `900px`, which measures the window rather than the content. The auth pages, FormCreator, the side panels and the landing page are all fixed multi-column layouts. `html,body{overflow-x:hidden}` plus `body{width:100vw;height:100vh}` hide the overflow, which also makes the one e2e overflow check unable to fail.
- **Three breakpoint scales:** the MUI theme, the `--breakpoint-*` fallbacks, and the 900px literal. The dlite breakpoint tokens exist but are emitted only as custom properties, and those can't be used in `@media`.
- **Contrast failures come from the tokens.** Puente `action-primary` #3d80fc is 3.4–3.7:1. It is used for buttons, links, the active nav, the MUI primary and the brand mark (54 uses). `text-tertiary` #a5a5a5 is 2.3:1. The focus "ring" is a 50%-alpha glow at 1.85:1, and about 8 components set `outline:none`.
- **Manage is on dlite 0.2.7; the latest is 0.3.10.** The upgrade drops `duration-fast` and `duration-normal`, which Manage uses. Seven more tokens Manage references don't exist in any version (FormManager, FormCreator, Billing), and nor do `--radius-m`, `--radius-s` and every `--color-toast-*`.
- **Semantics:**
  - no `<main>` landmark, no skip link, and one `<title>` ("Puente") for every page
  - fake controls: table cells are `div role=button` firing on any key; RadioGroup and SegmentedControl expose no state
  - Modal is 400px wide with dangling `aria-labelledby`; Tooltip never closes on blur
  - side panels aren't dialogs; FormCreator is drag-only (2.5.7)
  - placeholder-only labels; no `autocomplete` anywhere; async errors aren't announced
- **No a11y tooling:** no axe, no jest-axe, and e2e runs only at 1440px.

The goal is one responsive and accessible foundation, owned by the token package and the design system, that every route is rebuilt on. A test gate should then make regressions fail CI instead of shipping.

Decisions made with Hope:
- The token contrast gate enforces **Puente only**. Other brands are untouched.
- **Delete** the design-system code nobody uses.
- Land all Manage work on **one branch, `feat/responsive-a11y`, as one PR**. Hope changed this from stacked PRs on 2026-11-07. The phases are ordered checkpoints on that branch.
- **One design system.** dlite tokens + Impacto components only. Material-UI v4 (`core`, `icons`, `lab`, `pickers`), `@date-io`, `react-toastify` and `react-select` are removed. So are the dead UI dependencies (`@nivo/*`, `google-maps-react`, `react-slick`, `react-countup`, `react-anchor-link-smooth-scroll`, `animate.css`). The only third-party UI code left is behavior: `@popperjs/core` for positioning and `react-beautiful-dnd` for drag. Neither brings its own styling.
- **All a11y tooling, in CI:** token contrast test, jest-axe, Playwright + axe responsive sweep, `jsx-a11y` strict, stylelint a11y rules, and Storybook `addon-a11y` + test-runner. Nothing is left as optional (see "A11y tooling stack").
- **Screenshots drive UI polish and production readiness.** Every PR gets a screenshot matrix and an outside design critique before it's called done (see "Screenshot review loop").

---

## Phase 0: style-dictionary-dlite (`~/Documents/development/hobby/style-dictionary-dlite`, branch `feat/a11y-layout-tokens`)

1. **Breakpoints usable in CSS and JS.** Add two global (not per-brand) web outputs, wired in `build/index.ts` after the brand loop:
   - `dist/web/custom-media.css`: `@custom-media --tk-dlite-bp-sm-up (min-width: 640px)`, and `-md-up`, `-lg-up`, `-xl-up`, plus `--tk-dlite-bp-*-down (max-width: …)` using `-0.02px`. Generated from `semantic.breakpoint`.
   - `dist/web/breakpoints.json`: `{ sm: 640, md: 768, lg: 1024, xl: 1280 }`, for the MUI theme and JS.

   Add new formats in `build/formats/` and export them from `build/formats/index.ts`. The `./web/*` export already covers both paths.
2. **New global semantic tokens** in `tokens/globals/semantic.tokens.json`, emitted to variables.css:
   - `color-focus-ring` (blue-700), `focus-ring-width` 2px, `focus-ring-offset` 2px
   - `sizing-target-min` 24px, `sizing-target-comfortable` 44px
   - `color-text-link` (defaults to `action-primary`)
   - `color-border-control`: the 3:1 boundary for inputs, checkboxes and radios. Decorative `border` stays.
3. **Contrast fixes upstream, in the shared semantic layer** (`tokens/globals/semantic.tokens.json`), not as a Puente override.
   - Kooky, Sneaks and Survivor already override `action-primary`, `action-primary-active`, `text-on-primary` and `text-tertiary` in their own brand files. So these edits change only Puente's output for existing tokens, and other brands just gain the new tokens.
   - Dist snapshot diffs must show exactly that.

   | Token | Light now → proposed | Dark now → proposed |
   |---|---|---|
   | `action-primary` | blue-500 #3d80fc (white 3.69:1) → **blue-600 #1b5fdb** (white 5.67:1) | blue-400, unchanged |
   | `text-on-primary` | white, unchanged | white (2.56:1 on blue-400) → **neutral-900** (7.06:1) |
   | `action-primary-hover` (new) | blue-700 | blue-300 |
   | `action-primary-active` | blue-700 → **blue-800** | blue-300, unchanged |
   | `text-tertiary` | neutral-500 (2.30:1) → **neutral-600** (4.76:1) | neutral-500 (7.35:1), unchanged |
   | `text-link` (new) | alias of `action-primary` (5.29:1 on background) | alias (7.06:1) |
   | `border-control` (new) | neutral-600 (5.10:1; today's `border` is 1.48:1) | neutral-600 (3.55:1) |
   | `focus-ring-color` (new) | alias of `action-primary` (5.29:1) | blue-300 (10.15:1) |
   | `focus-ring-width` / `-offset` (new) | 2px / 2px | same |
   | `sizing-target-min` / `-comfortable` (new) | 24px / 44px | same |

   These are the values in the before/after visual shown in chat.
3b. **A permanent comparison page in the token repo's preview app** (`preview/`, deployed by `pages.yml`). It shows every brand × mode's text, link, button, control-border and focus pairs as rendered swatches, with live contrast ratios and AA/AAA badges, computed from the built `dist/web/*/variables*.css`. The PR description links a before/after of that page, built from `main` and from the branch. It also gets published as a private Artifact so Hope can compare before approving the release.
4. **Contrast gate:** `__tests__/contrast.test.ts` (vitest) reads `dist/web/puente/default/variables{,.dark}.css`. It asserts text pairs (text-primary/secondary/tertiary/link, text-on-primary on action-primary, feedback colors) are ≥4.5:1 on `background`/`surface-*`, and `border-control`, `focus-ring` and `action-primary` are ≥3:1. Reuse the luminance math prototyped in the scratchpad `contrast.mjs`.
5. Update dist snapshots (`__tests__/dist-snapshots.test.ts`, `npm run test:update`). Document breakpoints, focus and target tokens in `README.md` and `build/platform/web/README.md`.
6. Commit as `feat!:`. That makes commit-and-tag-version cut **0.4.0**, so the website (`^0.3.10`) and Collect (`^0.2.7`) don't pick up the color change silently.

**Pause for Hope's approval before merging to `main`.** The `publish.yml` workflow publishes to npm on every push to main.

## Cross-session tracking (so the work doesn't depend on this session)

1. **Tracker Artifact, created first.**
   - A private claude.ai Artifact, "Manage a11y overhaul", backed by the artifact `db` capability. Load the `artifact-capabilities` skill before writing it.
   - One row per work item: Phase 0, PRs 1–7, and the token-repo release. Each row records:
     - status: not started / in progress / in review / merged
     - dependencies
     - which session owns it (title and id)
     - branch and worktree path
     - PR URL
     - known-failures allowlist count
     - before/after screenshot gallery link
     - critique status
     - a dated handoff log (what's done, what's next, open questions)
   - The page shows the dependency order and flags what can be started now.
   - Updates go through `ArtifactData`, not republishing.
2. **The plan travels with the code.** The first commit in the Manage worktree adds this plan as `docs/responsive-a11y-overhaul.md`, and the token-repo branch gets the Phase 0 section as `docs/a11y-tokens.md`. Every session reads the same source, and both link the tracker URL.
3. **Session protocol.** Each work item runs in its own session, started from here or from the tracker. Each session:
   - reads the tracker and the plan doc first
   - marks its row in progress with its session id
   - works in `.worktrees/manage-responsive-a11y` on `feat/responsive-a11y`, and never in parallel with another session on that branch
   - before ending, writes a handoff entry and updates status, PR URL and allowlist count

   Any later session can pick up from the tracker alone.
4. **Order.** Phase 0 (token repo) ran alongside PR 1a. Everything on the Manage branch is sequential: 1b → 2 → 3 → 4 → 5 → 6 → 7. Only 1b's token bump waits for dlite 0.4.0 to publish.
   - PR 7 runs last.

## A11y tooling stack (all of it, all in CI; set up in PR 1, extended by each later PR)

| Layer | Tool | What it enforces | Where |
|---|---|---|---|
| Tokens | vitest `contrast.test.ts` (Phase 0) | Puente text ≥4.5:1, UI/focus/control boundary ≥3:1, light and dark | token repo CI (`ci.yml` runs `npm test`) |
| Lint, JSX | `eslint-plugin-jsx-a11y` raised from the partial config in `.eslintrc.json` to `plugin:jsx-a11y/strict`. Existing violations are fixed, not suppressed. | labels, roles, interactive-element rules, no `onClick` on non-interactive elements | `yarn lint` (already in CI) |
| Lint, CSS | new `stylelint` + `stylelint-config-standard-scss`. Custom rules: no `outline: none`/`0` outside the global focus file; no `px` `font-size`; no `!important`; no raw hex/rgba colors outside `_css/variables.css`; no `z-index` literals; no `100vh` (use `dvh`); no `:focus` without `-visible` | the systemic CSS failures, prevented at write time | new `yarn lint:css` CI step |
| Tokens used | `__tests__/tokens/undefined-tokens.test.js` | every `var(--…)` resolves to a real token | `yarn test` |
| Unit | `jest-axe` (`toHaveNoViolations` in `jest.setup`) | each design-system primitive and each epic's main component renders with zero axe violations in every state (open, error, loading, disabled) | `yarn test` |
| Component | `@storybook/addon-a11y` + `@storybook/test-runner` with `axe-playwright`. **A story for every primitive and state**: only Card and Button have stories today. Viewport addon presets at sm, md, lg and xl from `breakpoints.json`. | axe on every story at every breakpoint | new `yarn test-storybook` CI job |
| Page | `@axe-core/playwright` in `e2e/suites/responsive-a11y.mjs` (detailed in PR 1) | every route × 320/375/768/1024/1440 × eng/spa: axe, overflow, target size, text spacing, focus visibility, keyboard reachability | added to the e2e job in `ci.yml` |
| Behavior | RTL + `userEvent` tests | focus trap and return, Esc, `aria-expanded`/`pressed`/`current`, live-region announcements | `yarn test` |

## Screenshot review loop (UI polish and production readiness, every PR)

1. **Capture.**
   - Extend `e2e/screenshot.mjs`/`capture-lib.mjs` into a `capture-matrix` that shoots every route the PR touches at 375, 768 and 1440 × eng/spa, plus key states: drawer open, dialog/sheet open, empty, error, loading, 200% text.
   - It also shoots the **before** state from `master`.
   - Output goes to `.e2e-artifacts/<pr>/`.
2. **Review against outside design skills.**
   - Run the Anthropic **Design** plugin's `design:design-critique` and `design:accessibility-review` on the screenshots, along with `frontend-design` for implementation polish. I've offered the install card. If they aren't installed, an independent reviewer subagent critiques the screenshots without seeing my reasoning.
   - The review covers visual hierarchy, spacing rhythm on the token scale, alignment, density at each breakpoint, truncation, touch ergonomics, Spanish/Creole text length, and consistency with other screens.
3. **Fix and re-shoot** until the critique has no major issues.
4. **Publish** a private before/after gallery as an Artifact per PR, with the critique's findings and their resolutions. Link it from the PR description.
5. **Production-readiness checklist** in each PR:
   - all gates green (unit, lint, stylelint, Storybook a11y, responsive sweep)
   - no allowlist growth
   - screenshots reviewed at all three widths in both languages
   - slow-network check (Playwright throttling) for loading and empty states
   - no console errors
   - `yarn build` passes

## Manage work: one branch, `feat/responsive-a11y`, off `master`

Work happens in a new worktree, `.worktrees/manage-responsive-a11y`. The main checkout has uncommitted, unrelated changes, which stay untouched. Add a `manage-responsive-a11y-worktree` entry to the workspace-root `.claude/launch.json` (port 3000), as the existing worktree entries do.

### PR 1: Foundation and test gate
- **Tokens:**
  - Bump `style-dictionary-dlite-tokens` to `^0.4.0`.
  - Replace `duration-fast`/`duration-normal` with `motion-duration-quick`/`-base`.
  - Fix every undefined token: the 7 listed above, `--radius-m`, `--radius-s` and the toast colors. Map them to real dlite tokens.
  - Add `__tests__/tokens/undefined-tokens.test.js`. It scans `app/**` and `pages/**` CSS/SCSS/JS for `var(--tk-dlite-…)` and legacy `var(--…)` and fails on any name not defined in the installed dist or `_css/variables.css`.
- **Breakpoints:**
  - Add `postcss.config.js`. It restates Next 12's defaults (`postcss-flexbugs-fixes`, `postcss-preset-env` with autoprefixer, stage 3, `custom-properties: false`) and adds `@csstools/postcss-global-data` (loading `style-dictionary-dlite-tokens/web/custom-media.css`) and `postcss-custom-media`.
  - Feed `breakpoints.json` into `createMuiTheme({ breakpoints: { values } })` in `app/modules/theme/index.js`. That leaves one scale.
  - `_css/variables.css` `--breakpoint-*` becomes plain aliases or is deleted.
- **Global CSS** (`app/impacto-design-system/_css/root.css`, `input.css`, `controls.css`):
  - Remove `body{width:100vw;height:100vh}` and `overflow-x:hidden`.
  - Add a global `:focus-visible` ring from the new tokens, and delete per-component `outline:none`/`--focus-glow`.
  - Add a global `prefers-reduced-motion` rule and an `.sr-only` utility.
  - Underline links in body text.
  - Make input font-size ≥16px on touch.
  - Fix the invalid `format('ttf')`.
- **Remove MUI from the app root:**
  - Delete `CssBaseline`/`ThemeProvider` from `pages/_app.js`. dlite `reset.css` is already imported and replaces the baseline.
  - Delete `ServerStyleSheets` from `pages/_document.js`.
  - Delete `app/modules/theme/*`; the JS breakpoint consumer becomes `breakpoints.json` directly.
  - Delete the unused form-controls `checkbox`, `radio`, `select`, `datepicker` and `_styles` (zero consumers).
  - Remove the dead UI dependencies listed under Decisions.

  MUI stays installed until PR 3/6 remove its last imports, then it is dropped from `package.json`.
- **Test tooling:**
  - Add `jest-axe` with a `toHaveNoViolations` setup.
  - Add `@axe-core/playwright` and a new e2e suite, `e2e/suites/responsive-a11y.mjs`. It covers every route × widths `[320, 375, 768, 1024, 1440]` × `[eng, spa]`, using the existing localStorage-user stubs from `e2e/capture-lib.mjs`/`capture-org-docs.mjs`. For each combination it asserts:
    - (a) axe `wcag2a, wcag2aa, wcag21aa, wcag22aa`: zero violations
    - (b) no element's bounding box extends past `innerWidth`
    - (c) visible interactive targets ≥24×24 CSS px or spaced per 2.5.8
    - (d) WCAG 1.4.12 text-spacing CSS injected, with no clipped text containers (`scrollHeight > clientHeight` with `overflow:hidden`)
    - (e) Tab reaches the skip link and nav, and each focused element has a non-zero outline
  - The gate starts with a checked-in **known-failures allowlist** keyed by route. Each later PR must shrink it, and PR 7 empties it.
  - Replace the vacuous 860px check in `e2e/suites/dashboard.mjs`.
  - Add `e2e/lib/harness.mjs` support for viewport and locale parameters.

### PR 2: AppShell, page structure, titles (`app/impacto-design-system/AppShell/*`)
- This PR introduces the shared native-`<dialog>` base (focus return, labelled-by wiring, scrim, reduced-motion transitions), which PR 3 builds Dialog and Sheet on.
- Below `--tk-dlite-bp-lg-down` the shell is a single column. The sidebar becomes an off-canvas drawer on that base, opened by a menu button (`aria-expanded`, `aria-controls`) in `TopBar`. The drawer:
  - is modal on small screens: focus moves into it, Esc closes it, and focus returns to the menu button
  - animates with `translate` and respects reduced motion
  - has a backdrop using the `surface-scrim` token
- `height:100dvh`. The page area becomes `<main id="main">` with `container-type: inline-size` and a skip link. Padding is tokenized and smaller below sm.
- Nav semantics:
  - Sidebar: `<nav aria-label>`, `aria-current="page"`, glyph icons `aria-hidden`, group titles through `t()`
  - TopBar breadcrumb: `<nav aria-label><ol>`, with `aria-current` on the last crumb
- Breadcrumb, actions and PageHeader wrap. Title sizes use `clamp()` over the type tokens.
- New `title` prop on AppShell (and the auth layout) renders `<Head><title>{title} · Puente</title>`. That gives every route a unique 2.4.2 title.
- Tests: extend `__tests__/app/impacto-design-system/AppShell` with drawer open/close, focus return, Esc, `aria-current` and jest-axe.

### PR 3: Design-system primitives (`app/impacto-design-system/**`)
Fix each primitive once, to the systemic patterns, so routes inherit the fixes:
- **Button:**
  - `min-height` = target token; labels wrap; `aria-disabled` blocks activation for `href` buttons; `aria-busy` while loading
  - `gap` replaces `.button + .button`
  - the icon button gets a real focus ring
- **Card / CardAlt:** no `<button>` wrapping headings and no buttons nested in `<a>`. Use the stretched-link pattern instead. Add a `headingLevel` prop. Fix the `to` → `href` bug.
- **Modal → Dialog on native `<dialog>` + `showModal()`, replacing MUI Modal.**
  - The native element gives top-layer rendering, inert background, Esc and the `dialog` role.
  - We add: focus return to the trigger, `aria-labelledby`/`describedby` on real ids, a visible close button, and a deterministic centred layout at `width: min(var(--tk-dlite-semantic-sizing-modal-width-normal), 100vw - 2*spacing)`.
  - Below sm it is full-screen. `::backdrop` uses the `surface-scrim` token.
  - Replace the MUI mock in `__tests__/app/impacto-design-system/modal`. jsdom lacks `showModal`, so add a small polyfill in the jest setup.
- **New `Sheet` primitive on the same `<dialog>` base.** It is a side panel on lg and up, and a bottom or full sheet below that. FormCreator Inspector, `NativeApplcationDrawer`, `RecordInspector` and the AppShell nav drawer (PR 2) will use it.
- **Icon:** replace the 170-import MUI icon registry (`icon/icon-components.js`) with a small in-house SVG set covering only the names in use (for example `arrowDropDown`, `arrowDropUp`, `info`, `close`, `menu`, `dragIndicator`). The SVGs are `aria-hidden` by default, sized by the `sizing-icon-*` tokens and colored with `currentColor`.
- **Combobox:** an in-house APG combobox (input + listbox, `aria-activedescendant`, typeahead, visible focused option) replaces `react-select` in `select-autocomplete`. It is used by `/account/register` and `SourceSelector`. Where the option list is short, use a native `<select>` instead.
- **Toast:** drop `react-toastify` for the Impacto Toast + live-region primitive. It is rendered by a small `ToastProvider` in `_app.js`, and `toast()` calls in `CSVButton`, login, register and reset-login move to it.
- **Tooltip motion:** drop `react-spring` for CSS transitions on the `motion-duration-*` tokens. `@popperjs/core` stays for positioning.
- **Tooltip:** closes on blur and Esc; hovering onto the tooltip doesn't close it; `role="tooltip"` + `aria-describedby`; portalled; no 1s delay on focus; reduced motion.
- **Table:**
  - drop `role="cell"` on `<th>`; plain cells; a real `<button>` only when `onClick` is set
  - add a caption, and give the scroll region `tabIndex=0 role="region" aria-label`
  - **stacked-card mode below md** via container query
  - empty state through `EmptyState`
- **Form controls:**
  - Input sets `aria-invalid`/`aria-describedby` when it has an error, and accepts an `autocomplete` prop; fix the required-label class
  - select-autocomplete shows the focused option and links its error text
  - RadioGroup uses native radios in a `fieldset`/`legend`
  - SegmentedControl uses `aria-pressed`, or a radiogroup when it is single-select
- **Toast → live-region primitive:**
  - `role="status"` for info/success, `role="alert"` for errors
  - in `_app.js`, errors don't auto-close and the rest have a pause-on-focus/hover policy (2.2.1)
  - a shared `announce()` helper for async results
- **Spinner, Panel, Badge, EmptyState, LanguageSwitcher:**
  - Spinner: translated accessible name
  - Panel: a heading-level prop
  - all: tokenized font sizes
  - LanguageSwitcher: label contrast
- **Delete:** CardGroup, the visualizations BarChart, Portal, the template-page drawer `Header`, and the unused MUI form wrappers. Confirm each has zero imports with grep before deleting.
- Tests: a jest-axe test and an RTL behavior test per primitive, using `userEvent.tab()` for focus. This adds tests for Table, Tooltip, Card, Sheet and Dialog, which have none today.

### PR 4: Auth and onboarding routes
- One shared `AuthLayout`: brand column above `--tk-dlite-bp-md-up`, hidden or condensed below. It has `<main>`, an h1 and a `title`.
- Routes: `/account/login`, `register`, `reset`, `login/reset-login`, `verify`, `verify/redirect`, and `/account/management`.
- Real `<form onSubmit>` so Enter submits.
- `autocomplete` (username, current-password, new-password, email, tel, given-name, family-name).
- Reuse the `fieldId()` label wiring from `pages/account/management/index.js` on `reset`, where every label currently points at nothing. Password inputs get `type="password"`.
- Translated Yup messages, `role="alert"` on errors, `role="status"` on verify and redirect, and `aria-pressed` or a radiogroup on the reset-login toggle.

### PR 5: Daily coordinator routes
- **`/quick-start`:**
  - add an h1 via PageHeader or `.sr-only`
  - the 900px media query becomes `@container`
  - NeedsAttention tags wrap under the label in narrow containers
  - explicit focus outline on rows
  - polite live summary when data lands
  - fixed-px skeleton widths become relative
  - remove the unexplained `eslint-disable`
- **`/data/data-curation`:**
  - RecordsTable: overflow → stacked cards, a real button or link to open a record, completeness as `role="meter"` with visible %
  - FilterBar: labels, wrapping, a focus ring
  - SourceSelector: a real `<label>`
  - RecordInspector on `Sheet`
  - DuplicateResolver: stacks, and marks differences with text/icon as well as color
  - summary counts live
  - delete and save errors announced
- **`/forms/form-manager`:**
  - labelled search with a focus ring that wraps
  - forms Table → cards below sm
  - `aria-expanded` on expand rows
  - RecordsTable becomes a real `<table>` with the narrow layout
  - Prev/Next keep their visible names (2.5.3)
  - remove the dead "⋯" and the dead SCSS files

### PR 6: Authoring and admin routes
- **`/forms/form-creator`:**
  - the canvas is full width below lg; palette and Inspector move into `Sheet`
  - an **"Add" button on every palette block** (tap and keyboard) alongside drag-and-drop (2.5.7)
  - "Move up/down" buttons as the non-drag reorder path
  - visible labels and unique ids on question and option inputs
  - corrected heading levels
  - Inspector switch focus ring
  - publish errors as persistent alerts
  - **remove the last MUI imports**:
    - `FormBlocks` (IconButton, Tooltip, InfoOutlined) → Impacto icon Button + Tooltip
    - `ActiveInput` → Impacto Checkbox/Switch
    - the NativeApp preview (`NativeApp/index.js`, `PaperInputPicker/**` using Box, TextField, Button, FormControl and so on) → Impacto + tokens, keeping its job of previewing the Collect form, `maxWidth:100%`, with the extra h1 removed
  - then drop all `@material-ui/*` and `@date-io/moment` from `package.json`, and add a CI check that fails if `@material-ui` reappears
- **`/forms/form-marketplace`:** error and retry state, a status spinner, translated strings.
- **`/billing`, `/organization-admin`, `/data/data-analysis`:**
  - an h1 on each
  - labelled inputs, live errors and statuses
  - specific button names ("Deactivate {member}")
  - a translated first column header

  `/organization-admin`'s CSS is the in-repo reference for wrapping rows and focus outlines.

### PR 7: Landing page `/` and closing the gate
- Landing page:
  - `pages/index.module.scss` (955 lines, no media queries): its 6 grids stack at md, and the nav collapses into a menu below sm
  - `<main>`, footer heading levels
  - mock UIs `aria-hidden`
  - real URLs or no `href="#"` links
  - `yellow-700` text → a passing token
- Empty the known-failures allowlist. From here the responsive-a11y suite must pass with zero exceptions at every width and locale.

## Execution notes
- First steps, in this session:
  - create the tracker Artifact
  - create the worktree and commit the plan doc
  - then start Phase 0 and PR 1's tooling half as separate sessions, each pointed at the tracker
- TDD per PR: the failing jest-axe, behavior or e2e assertion comes first, then the fix.
- Each PR is verified in the in-app browser at 375, 768 and 1440, with screenshots in the PR.
- PRs 4, 5 and 6 touch disjoint files, but they still run one after another on the one branch, so that only one session commits to it at a time.
- Lint each changed file with `yarn eslint`, which includes `jsx-a11y`. No new suppressions.
- Memory: `yarn build` breaks a running dev server, so restart the server before Playwright runs.

## Verification
0. **Every PR:** the screenshot review loop is done, its before/after gallery and critique are linked, and the production-readiness checklist is ticked.
1. **Token repo:**
   - `npm run build && npm test`: the contrast gate passes for Puente light and dark, and the snapshots show only the intended diffs.
   - `dist/web/custom-media.css` and `breakpoints.json` exist.
   - Check that the kooky, sneaks and survivor variables.css are byte-identical apart from the new global tokens.
2. **Manage checks:**
   - `yarn test` (undefined-token, jest-axe, drawer, dialog, sheet, combobox and toast behavior), `yarn lint` (jsx-a11y strict), `yarn lint:css` (stylelint) and `yarn test-storybook` (axe on every story at every breakpoint) all pass.
   - `grep -r "@material-ui\|react-toastify\|react-select" app pages package.json` returns nothing.
3. **Build:** `yarn build` succeeds, and the built CSS contains the expanded `@media` from custom media and the `@container` rules. Check that the minifier preserves them.
4. **e2e:**
   - `node e2e/run-e2e.mjs responsive-a11y` passes at 320, 375, 768, 1024 and 1440 in eng and spa: zero axe violations, no horizontal overflow, targets ≥24px, text spacing passes, visible focus.
   - The existing suites (dashboard, dashboard-features, craft, form-create, form-edit, data-export, sign-in, sign-up) still pass.
5. **Manual, in the in-app browser:**
   - Every route at 375 and 768: open and close the nav drawer and Sheets with keyboard only.
   - Add and reorder a FormCreator question without dragging.
   - Check 400% zoom (1280 → 320).
   - A VoiceOver pass on the shell, Dialog and Sheet is for Hope. I can't drive a screen reader.

## Earmarked: integration and e2e tests (finish at the end, on this branch)

Everything below was built test-first with unit tests (jsdom, mocked services). These are the seams that unit tests can't reach and that need real services or a real browser. Each line says what to prove. Add to this list while working; tick items off in the PR description.

### Integration (real modules together; Parse/cloud code against a stub or the test harness)
- [x] **`authErrorKey` against real Parse errors** (`__tests__/app/modules/user/authErrors.integration.test.js`; 205 needs an email adapter the harness doesn't have): drive `Parse.User.logIn` (wrong password → 101), `signUp` (duplicate → 202/203), `requestPasswordReset` (unknown email → 205) and a dropped connection through the real SDK against a stub server, and check the mapped catalog keys (`app/modules/user/authErrors.js`).
- [x] **`signup` cloud function contract** (`__tests__/app/modules/organization/registration.integration.test.js`; the harness mirror now takes the real function's parameters): the register payload (organization as the name string from the native `FormSelect`) against `puente-node-cloudcode`'s test harness.
- [x] **`updateUser` cloud function contract** (same file; account settings no longer signs in again with the server's echo when the password didn't change): field names from reset, account settings (no organization edit; password only when typed; `active: false` on deactivate) and verify/redirect (`adminVerified: true`).
- [x] **`queryUser` → `sendMessage`, and SMS reset**: settled by Hope on 2026-12-10, so text-message reset is removed and resets go by email only. Reset-login offers no channel choice; `e2e/suites/auth-flows.mjs` checks that Enter sends by email. Sending the email itself is cloudcode's (the platform-fixes release replaces it with a single-use link).
- [x] **Toasts end to end** (`__tests__/integration-ui/toasts.test.js`): a page's `toast()` reaching the `ToastRegion` mounted in `pages/_app.js` (the right live region, Dismiss, auto-dismiss), not just each piece alone.
- [x] **Organization picker** (`registration.integration.test.js`): `loadOrganizations` → `FormSelect` options → submitted name, with a real Parse query response shape.
- [x] **Data curation source picker** (`sourcePicker.integration.test.js`, through the page's `buildRecordsQuery`): the native `SourceSelector` select driving the real records query (form-results vs fixed classes).
- [x] **dlite 0.4.0 on the real package**: #13 merged and 0.4.0 published 2026-11-12; Manage is on `^0.4.0` with every gate rerun without the overlay.

- [x] **Community audit rename against real Parse** (`communityRename.integration.test.js`; the loop now lives in `app/modules/data-quality/communityRename.js`): a save that fails partway leaves the group listed with the "not every record" alert, and running it again finishes the job (renamed records drop out of the variant query).
- [x] **Form Manager delete** (`formManagerDelete.integration.test.js`; the announcement stays with the unit tests): `updateObject` (cloud code) then `retrieveCustomData` no longer lists the form, and the status line is announced.
- [x] **Curation summary total** (`summaryTotals.integration.test.js`): `count()` on a real class matches the dashboard's figure for the same organization and filters (design review C13 was "50" vs "357").
- [ ] **Curation record search on staging Parse** (never production). The matching itself is proven on the local server (`recordSearch.integration.test.js`); what's left needs staging: a name, a cédula, a household id and a record id each find their record in SurveyData and, through `client`, in Vitals/EvaluationMedical/HistoryEnvironmentalHealth/FormResults; "Ana Ejemplo" needs both words; count() agrees with the rows. Check the cost too: the matches are case-insensitive regexes, so time a search on the largest organization before release.
- [x] **Form Creator round trip** (`formCreator.integration.test.js`; opening in Collect is Collect's to test): a form built only with Add and Move up/down (no drag) publishes, reloads for edit with the same order and keys, and opens in Collect with "Hide this question" honoured (`active: false`).
- [x] **Organization admin deactivation** (`deactivation.integration.test.js`; Manage's sign-in now refuses a deactivated account with its own message): confirm → `setUserActive` → the member shows Deactivated and can't sign in; Reactivate restores sign-in.
- [x] **Billing rate card** (`__tests__/integration-ui/billingPage.test.js`): a failed `getRateCard` shows "could not be read", a slow one shows "loading"; labelled add-service fields save in cents.
- [x] **Dates and money in the interface language** (`datesInInterfaceLanguage.test.js`, `billingPage.test.js`) (design review X18): each table that now calls `formatDate`/`formatDateTime`/`formatMoney` renders day-first dates in `spa`/`hat` on an English browser (`app/modules/i18n/format.js` is unit-tested; the wiring in curation, duplicates, Form Manager and Billing isn't).

### E2E (Playwright, the synthetic world, 320/375/768/1024/1440 × eng/spa)

Three suites, `node e2e/run-e2e.mjs auth-flows shell-overlays curation-forms`, run in eng and spa at the widths each item names, and in CI's blocking synthetic-world job. Writing them found seven app bugs, each fixed red-green: tooltips never showed (the hide rule matched popper's `"false"`), the Modal sat top left on wide screens, a quick close-and-reopen shut the new dialog, the record inspector dropped focus to `<body>` on close, Form Manager's Next didn't say it was unavailable while loading, an empty optional phone blocked registration, and deactivating your own account didn't sign you out. Register's field errors are announced through focus (the first invalid field takes it and reads its error), not a live region per field.

- [x] **Sign-in** (`e2e/suites/auth-flows.mjs`): Enter submits; a wrong password and an offline failure each show the translated alert (announced in the alert region); the skip link is the first stop.
- [x] **Register** (`e2e/suites/auth-flows.mjs`): native organization picker on a phone; errors announced and linked; success redirects.
- [x] **Reset-login** (`e2e/suites/auth-flows.mjs`): channel radios by keyboard (arrow keys switch); the success toast is announced.
- [x] **Account details (reset)** (`e2e/suites/auth-flows.mjs`): prefilled from the link's account; the new password is masked; submit signs in.
- [x] **Verify / verify-redirect** (`e2e/suites/auth-flows.mjs`): the verified status and the incomplete-link alert; a failed admin verification shows the alert instead of hanging.
- [x] **Account settings deactivation** (`e2e/suites/auth-flows.mjs`): Delete opens the confirmation; Esc and Cancel change nothing and return focus to Delete; confirm deactivates.
- [x] **AppShell drawer at 375 and 768** (`e2e/suites/shell-overlays.mjs`): open from the menu button by keyboard, Esc closes, focus returns, navigating closes it, the background is inert while open, and widening to 1024 closes it.
- [x] **Modal and Sheet in a real browser** (`e2e/suites/shell-overlays.mjs`): Tab stays inside (native inert background), the backdrop click closes, `@starting-style` motion is off under `prefers-reduced-motion`.
- [x] **Tooltip (WCAG 1.4.13)** (`e2e/suites/shell-overlays.mjs`): hover-then-move onto the tooltip keeps it open; Esc dismisses; keyboard focus shows it.
- [x] **Toast timing** (`e2e/suites/shell-overlays.mjs`): pauses while hovered and focused; errors never time out.
- [x] **Table stacked mode** (`e2e/suites/shell-overlays.mjs`): data analysis at 375 shows per-cell column labels; the scroll region is focusable at wide widths.
- [x] **Curation at 375 and 768** (`e2e/suites/curation-forms.mjs`): filters wrap with visible labels; Clear filters empties the fields and the query; the summary's polite status reads the new counts; a never-answering load (throttled to offline) ends in the alert with Try again.
- [x] **Record inspector sheet** (`e2e/suites/curation-forms.mjs`): opens from the name button; Esc with edits asks to discard and stays open; Chrome's forced close on a second Esc doesn't lose the edits silently; focus returns to the name button.
- [x] **Duplicate resolver** (`e2e/suites/curation-forms.mjs`): "Keep A, delete B" → confirmation names B → B is gone; a failed delete shows the alert.
- [x] **Form Creator by keyboard and touch** (`e2e/suites/curation-forms.mjs`) (375/768/1440): Add puts a block at the end and announces it; Move up/down keeps focus on the pressed button; below xl, a question's Settings opens the Inspector sheet and focus returns to Settings; drag still works where it did.
- [x] **Form preview sheet** (`e2e/suites/curation-forms.mjs`): opens from Preview, every question shows as a labelled disabled control, Esc closes it and focus returns to Preview.
- [x] **Form Manager at 375** (`e2e/suites/curation-forms.mjs`): forms and records stack as cards; the details disclosure announces expanded/collapsed; Next keeps focus while the page loads in a real browser (disabled-button focus fixup is why it isn't disabled).
- [ ] **Screenshot matrix + design critique** (handed to the brand rebuild, with X17 and T5: `e2e/capture-matrix.mjs` is ready for it) for each route group (the review loop), compared against the baseline in `.e2e-artifacts/design-baseline/`.


## Design review: the baseline every phase answers to

The design review ("Manage design review", https://claude.ai/artifact/Sd4XgFGg9bQyUa4qasPM8Y; screenshots in `.worktrees/design-review-baseline/.e2e-artifacts/design-baseline/`) is required input, not background. Before a phase is called done, its rows below are closed or explicitly handed to a later phase, and its screenshots are compared against the baseline.

| Phase | Closed | Still open (owner) |
|---|---|---|
| Tokens | T1 (secondary → neutral-700), T2 (hover token), T6 (dark focus on tokens) | **T3** lighter control border (needs a new dlite primitive; Hope), **T5** brand mark blue (Hope), R7/R9 (research) |
| PR 1 foundation | C2 (overflow), X16 (plurals) | R4 slow connections (e2e throttling earmark) |
| PR 2 AppShell | C1, C10 (structure), C11 + X6 (nav labels = page titles, exact current item, duplicate Account link removed), X7 (nav glyphs) | **R6** validate the nav vocabulary with coordinators; h1s on dashboard/billing/org admin (PR 5/6) |
| PR 3 primitives | X9 (dialog/spinner names), C20 (24px minimum everywhere, 44px buttons on touch), T4 (label/ring gap), X18 (dates and money in the interface language) | C15 search/filter inputs (PR 5), C21 remaining axe rules (PR 5/6), X8 (PR 5/6) |
| PR 4 auth | C3, C4, C9 (verify and reset dead ends), C14 (one brand mark), X1, X2, X3, X4, X11, X12 (account deactivation confirmed), X20 (placeholder testimonial → translated tagline, no attribution), C7 (account settings load failure → alert + Try again) | **R3/R8/X19** native review of Spanish/Creole and the tú/usted register (Hope); SMS reset (removed 2026-12-10) |
| PR 5 | Record search (found in PR 5: the box never reached the query; Hope chose names, IDs and household: `app/modules/data-quality/recordSearch.js`), C6 (curation filters and Form Manager wrap; tables stack below 40rem of container), C7 (dashboard and curation loads settle within 25s → alert + Try again; no session → sign in), C12 (labels on the T1 tokens, uppercase and tracked), C13 (summary = data set total; averages labelled "On this page"), C18 + X13 (curation, Form Manager and community audit empty, loading and failed states), C21 (curation axe: meter, select-name, label), X7 (search and toggle glyphs hidden), X8 (curation and Form Manager search, filters, segmented groups, audit radios), X10 (Prev/Next and Back named by their words), X12 (duplicate "delete", not "dismiss"; Form Manager delete names the form and keeps its records), X14 (translated Puente form names; constant "Active" column removed), X15 ("records collected"; no "0%" average for zero records) | C21 on data visualization (redirects to curation, so it shares curation's fixes) |
| PR 6 | C8 (Form Creator padding, quiet Reset last, Publish primary; actions wrap), C16 (billing labels, plan badge with the organization), C17 + X12 (quiet, named, confirmed Deactivate; Reset form confirmed), C18 + X13 (marketplace, data analysis and billing loading/failed/empty states; one card no longer stretches), C21 (Form Creator nested-interactive and targets), X5 (translated loop/geolocation alerts, the right one-per-form warning, "Hide this question" instead of a false "Answer is required", publish failures are alerts), X15 ("Duplicate" translated, "Refresh answers"), X21 (no developer instruction in billing). Material-UI, react-native-web and styled-components removed; a test keeps them out. | Native review of the new Spanish/Creole strings |
| PR 7 | C5 (the landing page stacks at every width; nothing off-canvas), skip link and `<main>`, labelled nav, footer h2s, no `#` links, decorative mocks hidden from assistive tech, contrast. **The known-failures allowlist is empty**: every route passes at 320–1440 in eng and spa. | **X17** (landing copy in three languages) and **T5** (brand blue) go to the brand rebuild: `brand/` (#142) rewrites the landing copy and retires the `saas-landing` namespace, so translating today's copy would be thrown away |
