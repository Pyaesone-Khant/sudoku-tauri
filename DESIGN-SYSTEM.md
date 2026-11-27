# DESIGN-SYSTEM.md

UI and UX design contract for the Sudoku macOS desktop app. It defines visual rules, hierarchy, layout geometry, layering, and interaction behavior so every view stays consistent without duplicating code values.

> **Single source of truth.** Never copy raw hex colors or CSS measurements into documentation tables. Exact color values live in [src/theme/theme.ts](./src/theme/theme.ts), button recipes live in [src/components/ui/cta.ts](./src/components/ui/cta.ts), and dialog chrome lives in [src/components/ui/ModalShell.tsx](./src/components/ui/ModalShell.tsx).

---

## 1. Aesthetic rules and bundle constraints

- **macOS stationery layout.** Pair the canvas backdrop (`--surface-canvas`) with elevated panels (`--surface-elevated`), `1px` hairlines (`--border-hairline`), and cobalt accents (`--accent`). Avoid stacking identical bordered cards or putting drop shadows on flat inline panels. Reserve drop shadows for floating overlays (`TitleBar` popover, `HintBanner`, `ModalShell`, `VictorySummary`).
- **Zero heavy UI libraries.** Use Tailwind CSS utilities, `lucide-react` outline icons, system typography, and synthesized Web Audio (`src/audio/soundEngine.ts`) to keep the compiled macOS `.app` bundle small.
- **Canonical copy and sentence case.** Use the canonical domain terms in [CONTEXT.md](./CONTEXT.md): `Puzzle`, `Game`, `Daily Challenge`, `Difficulty`, `Given`, `Notes`, `Mistake`, `Hint`, `Solve Time`, `Final Score`, `Flawless Solve`, `Daily Streak`, and `Win Streak`. Use sentence-case headings without all-caps eyebrow labels, and separate metadata with spacing instead of middle dots.

---

## 2. Semantic color tokens ([theme.ts](./src/theme/theme.ts))

Components must never hardcode `#hex` colors or Tailwind default palette classes (`bg-blue-500`, `text-red-600`). Always reference semantic CSS custom properties applied by `PreferencesProvider`:

- **Canvas, panels, and borders.** `--surface-canvas` is the app backdrop. `--surface-elevated` fills cards, the board, and modals. `--surface-subtle` and `--surface-control` fill segmented tracks and hovered controls. `--border-hairline` draws card and cell hairlines. `--border-strong` draws 3×3 Sudoku box dividers and the outer board frame.
- **Typography ink.** `--ink-primary` colors `Given` digits and headings. `--ink-secondary` colors labels, `Notes`, and muted stats. `--ink-muted` colors locked or disabled metadata.
- **Primary action and selection.** `--accent`, `--cta-primary-*`, `--cta-tonal-*`, `--cell-selected`, `--cell-same-digit`, and `--cell-peer` handle cobalt accents and board selection highlights.
- **Semantic feedback.**
  - `--hint-pill-*`, `--cell-hint`, `--hint-focus-*`, and `--ink-success` style Smart `Hint` triggers, target cells, and pattern-driving candidates.
  - `--cell-mistake-bg`, `--ink-mistake`, and `--hint-elim-*` style `Mistake` feedback, destructive confirmation buttons, and eliminated Hint candidates.
  - `--ink-gold` is reserved for `Flawless Solve` badges and milestone rings.
- **Light and dark parity.** Every token in `ThemeTokens` must exist in both `LIGHT_THEME` and `DARK_THEME`.

---

## 3. Typography and numeric precision ([index.css](./src/index.css))

- **Font stack.** Use native macOS system typography (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, sans-serif`).
- **Grid weight contrast.** Render `Given` digits with `font-semibold` (`--ink-primary`) and player-entered or hinted digits with `font-normal` (`--accent` or `--ink-success`). Printed clues stay distinguishable from player entries even without color.
- **Tabular figures.** Apply `.tabular-nums` to all timers (`Solve Time`), scores (`Earned Score`, `Time Bonus`, `Penalty`, `Final Score`), streaks, `NumberPad` counters, calendar dates, board digits, and `Notes` so updating numbers never shifts adjacent layouts.
- **Scale hierarchy.**
  - `10px` to `11px`: Metric captions, utility strips, compact chips, and trend toggles.
  - `12px`: Primary navigation tabs (`Play`, `Daily`, `Stats`), secondary descriptions, and modal form labels.
  - `13px`: Action CTAs (`cta.ts`) and welcome body copy.
  - `14px` to `17px`: Panel headings, active `Difficulty` title, and metric readouts.
  - `20px` to `24px`: Empty-state titles, modal victory headers, and streak hero counters.
  - `clamp(...)`: Responsive 9×9 board digits and `3×3` candidate `Notes`.

---

## 4. Button and modal hierarchy

### Action CTAs ([cta.ts](./src/components/ui/cta.ts))

All primary and secondary action buttons share a `40px` (`h-10`) height, `rounded-xl` (`12px`) corners, `px-4`, and `text-[13px] font-medium`:

| Recipe | Purpose | Constraint |
| :--- | :--- | :--- |
| `CTA_PRIMARY` | Primary conversion (`Resume`, `Play Daily Challenge`, modal submit) | At most one per focal card, overlay, or dialog. |
| `CTA_TONAL` | Prominent secondary-primary (`New Game`, active `Notes` pill) | Soft cobalt fill with lower weight than `CTA_PRIMARY`. |
| `CTA_SECONDARY` | Outlined neutral (`Import`, `Cancel`, `Copy Result`) | Hairline border on an elevated panel. |
| `CTA_GHOST` | Quiet tertiary footer actions | Transparent until hovered. |
| `CTA_DANGER` | Irreversible confirmation (`Abandon & Restart`, `Restart Game`) | Used only inside confirmation dialogs. |

Compact utility toolbars (`TitleBar` icon buttons, `ControlBar` row 1 edit strip, `PlayView` copy, restart, and pause icons, `Next Unsolved` chip) sit one visual tier below `h-10` CTAs (`h-7` or ghost strip) so they do not compete with action CTAs.

### Dialogs ([ModalShell.tsx](./src/components/ui/ModalShell.tsx))

All centered dialogs (`NewGameDialog`, `ImportPuzzleDialog`, `RestartConfirmDialog`, `ShortcutsDialog`) compose `ModalShell` and `ModalHeader` for uniform `rounded-2xl` elevation, `backdrop-blur-xs`, and `z-50` layering.

---

## 5. Layout stability and grid geometry

- **Unified 3-tier responsive workspaces.** `PlayView`, `DailyCalendarView`, and `StatsView` center inside `<main>` with shared padding (`px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-7`) and consistent breakpoints:
  - **Compact (under `680px`).** Single-column vertical stack so boards, calendars, and sidebars do not clip on narrow viewports.
  - **Default desktop (`680px` to `1023px`, matching the `780×660` default and `680×580` minimum Tauri window).** `max-w-[740px]` containers. `PlayView` and `DailyCalendarView` sit side by side (`min-[680px]:`), while `StatsView` stays single-column so the 6-column Recent History table fits without horizontal scrolling.
  - **Wide desktop (`1024px` and wider, `lg:`).** `PlayView` scales its 9×9 board up to `540px` (`clamp(300px, min(540px, calc(100vh - 136px), calc(100vw - 348px)), 540px)`) with a `276px` sidebar. `DailyCalendarView` expands to `max-w-[900px]` with a `288px` aside. `StatsView` expands to `max-w-[1080px]` in a 2-column split with the elevated Performance card and a `3×2` KPI grid on the left and the unboxed 10-row paginated Recent History table on the right.
- **Floating status overlays.** Transient banners (`HintBanner`, error toast) float with `position: absolute` above the centered workspace (`max-w-[740px] lg:max-w-[900px]`) so showing or dismissing a Hint never shifts the 9×9 board vertically.
- **3×3 Sudoku grid boundaries.** Inner cell lines use `1px` `--border-hairline`. 3×3 box dividers and the outer grid frame use `2px` `--border-strong`.
- **Selection focus rules.**
  - Single-cell selection highlights the cell (`--cell-selected`), its row, column, and box peers (`--cell-peer`), and matching digits (`--cell-same-digit`), subject to user Play-Rules toggles.
  - Multi-cell selection (`⌘/⇧+Click` or drag) suppresses peer and matching-digit tints so batch targets stay clear.

---

## 6. Z-index layering and pointer safety

Because `backdrop-blur-*` (`backdrop-filter`) creates a new CSS stacking context, all overlays follow this layer stack:

| Layer | Element | Notes |
| :--- | :--- | :--- |
| `z-10` | Board cell completion shimmer, Pause veil | Scoped inside `SudokuBoard` |
| `z-20` | Floating `HintBanner`, `<main>` error alert toast | Must stay below `<TitleBar />` |
| `z-30` | `<TitleBar />` `<header>` | Elevates header stacking context above `<main>` |
| `z-40` | Settings popover inside `<TitleBar />`, `VictorySummary` overlay | Popover stops `mousedown` propagation from `data-tauri-drag-region` |
| `z-50` | `ModalShell` dialogs | Highest interactive modal layer |

---

## 7. Motion, audio, and accessibility

- **Reduced motion.** All CSS animations (`animate-cell-complete`, `animate-micro-confetti`, `animate-victory-enter`) and canvas bursts respect `@media (prefers-reduced-motion: reduce)`.
- **Keyboard and screen reader semantics.**
  - Board cells expose descriptive `aria-label` coordinates, state (`Given`, `Mistake`, `empty`, `hidden while paused`), and `aria-pressed`.
  - Play-Rules settings use `role="switch"` with `aria-checked`. Navigation tabs use `aria-current="page"`. Dialogs use `role="dialog"` with `aria-modal="true"` or an explicit `aria-label`.
- **Audio restraint.** Web Audio cues are synthesized and gated by `muted` and `showMistakeAlerts` so Mistake sounds never leak hidden Mistakes.
