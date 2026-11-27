# DESIGN-SYSTEM.md

Authoritative UI/UX design contract for the Sudoku macOS desktop app. It defines visual rules, hierarchy, layout geometry, layering, and interaction ergonomics so all views and components stay consistent without duplicating code values.

> **Single Source of Truth Rule:** Never copy raw hex colors or CSS measurements into documentation tables. Exact color values live in [src/theme/theme.ts](./src/theme/theme.ts), button recipes live in [src/components/ui/cta.ts](./src/components/ui/cta.ts), and dialog chrome lives in [src/components/ui/ModalShell.tsx](./src/components/ui/ModalShell.tsx).

---

## 1. Aesthetic Philosophy & Bundle Constraints

- **macOS Stationery Minimalism:** Calm archival paper surfaces (`--surface-canvas`) paired with crisp elevated sheets (`--surface-elevated`), `1px` hairlines (`--border-hairline`), and fountain-ink cobalt accents. Avoid stacking identical bordered cards or putting drop shadows on flat inline surfaces—reserve shadows strictly for floating overlays (`TitleBar` popover, `HintBanner`, `ModalShell`, `VictorySummary`).
- **Zero Heavy UI Libraries:** Rely solely on Tailwind CSS utilities, `lucide-react` outline icons, system typography, and synthesized Web Audio (`src/audio/soundEngine.ts`) to keep the compiled macOS `.app` bundle lightweight.
- **Canonical Copy & Sentence Case:** Every UI label and status string must use the canonical domain terms in [CONTEXT.md](./CONTEXT.md) (`Puzzle`, `Game`, `Daily Challenge`, `Difficulty`, `Given`, `Notes`, `Mistake`, `Hint`, `Solve Time`, `Final Score`, `Flawless Solve`, `Daily Streak`, `Win Streak`). Prefer clean sentence-case section headings (no tracked-out ALL-CAPS eyebrows) and typographic spacing over middle-dot (`·`) joined metadata strings.

---

## 2. Semantic Color Tokens ([theme.ts](./src/theme/theme.ts))

Components must **never** hardcode `#hex` colors or Tailwind default palette classes (`bg-blue-500`, `text-red-600`, etc.). Always reference semantic CSS custom properties applied by `PreferencesProvider`:

- **Surfaces & Borders:** `--surface-canvas` (app backdrop), `--surface-elevated` (cards/board/modals), `--surface-subtle` & `--surface-control` (segmented tracks & hover controls), `--border-hairline` (card/cell hairlines), `--border-strong` (3×3 Sudoku box boundaries & board frame).
- **Typography Ink:** `--ink-primary` (`Given` digits, headings), `--ink-secondary` (labels, `Notes`, muted stats), `--ink-muted` (locked/disabled metadata).
- **Primary Action & Selection (`Cobalt`):** `--accent`, `--cta-primary-*`, `--cta-tonal-*`, `--cell-selected`, `--cell-same-digit`, `--cell-peer`.
- **Semantic Feedback:**
  - `--hint-pill-*`, `--cell-hint`, `--hint-focus-*`, `--ink-success`: Smart `Hint` triggers, target cells, and pattern-driving candidates.
  - `--cell-mistake-bg`, `--ink-mistake`, `--hint-elim-*`: `Mistake` feedback, destructive confirmation CTAs, and eliminated Hint candidates.
  - `--ink-gold`: Strictly reserved for `Flawless Solve` badges and milestone rings.
- **Light / Dark Parity:** Every token in `ThemeTokens` must exist in both `LIGHT_THEME` and `DARK_THEME`.

---

## 3. Typography & Numeric Precision ([index.css](./src/index.css))

- **Font Stack:** Native macOS system typography (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, sans-serif`).
- **Grid Weight Contrast:** `Given` digits render `font-semibold` (`--ink-primary`), while player-entered and hinted digits render `font-normal` (`--accent` / `--ink-success`) so printed clues remain distinguishable from player entries even without color.
- **Tabular Figures (Mandatory):** Apply `.tabular-nums` to all ticking timers (`Solve Time`), scores (`Earned Score`, `Time Bonus`, `Penalty`, `Final Score`), streaks, `NumberPad` counters, calendar numbers, board digits, and `Notes` so updating numbers never shifts adjacent layouts.
- **Scale Hierarchy:**
  - `10px–11px`: Metric captions, utility strips, compact chips, trend toggles.
  - `12px`: Primary navigation tabs (`Play`, `Daily`, `Stats`), secondary descriptions, modal form labels.
  - `13px`: Action CTAs (`cta.ts`), welcome body copy.
  - `14px–17px`: Panel/card headings, active `Difficulty` title, metric readouts.
  - `20px–24px`: Top-level empty-state titles, modal victory headers, streak hero counters.
  - `clamp(...)`: Responsive 9×9 board digits and `3×3` candidate `Notes`.

---

## 4. Button & Modal Hierarchy

### Action CTAs ([cta.ts](./src/components/ui/cta.ts))

All primary/secondary action buttons must share a uniform **`40px` (`h-10`) height**, `rounded-xl` (`12px`) corners, `px-4`, and `text-[13px] font-medium`:

| Recipe | Purpose | Constraint |
| :--- | :--- | :--- |
| `CTA_PRIMARY` | Primary conversion (`Resume`, `Play Daily Challenge`, modal submit) | **At most one** per focal card, overlay, or dialog. |
| `CTA_TONAL` | Prominent secondary-primary (`New Game`, active `Notes` pill) | Soft cobalt fill, non-competing weight. |
| `CTA_SECONDARY` | Outlined neutral (`Import`, `Cancel`, `Copy Result`) | Hairline border on elevated surface. |
| `CTA_GHOST` | Quiet tertiary footer actions | Transparent until hovered. |
| `CTA_DANGER` | Irreversible confirmation (`Abandon & Restart`, `Restart Game`) | Only inside confirmation dialogs. |

- Compact utility toolbars (`TitleBar` icon buttons, `ControlBar` row 1 edit strip, `PlayView` copy/restart/pause icons, `Next Unsolved` card chip) sit one visual tier below `h-10` CTAs (`h-7` or ghost strip) and must never compete visually with action CTAs.

### Dialogs ([ModalShell.tsx](./src/components/ui/ModalShell.tsx))

All centered dialogs (`NewGameDialog`, `ImportPuzzleDialog`, `RestartConfirmDialog`, `ShortcutsDialog`) must compose `ModalShell` and `ModalHeader` for uniform `rounded-2xl` elevation, `backdrop-blur-xs`, and `z-50` layering.

---

## 5. Layout Stability & Grid Geometry

- **Unified 3-Tier Responsive Workspaces:** `PlayView`, `DailyCalendarView`, and `StatsView` center inside `<main>` with shared padding (`px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-7`) and consistent breakpoints:
  - **Compact (`< 680px`):** Single-column vertical stack so boards, calendars, and sidebars never clip on narrow viewports.
  - **Default Desktop (`680px–1023px`, matching the `780×660` default / `680×580` minimum Tauri window):** `max-w-[740px]` containers — `PlayView` and `DailyCalendarView` run side-by-side (`min-[680px]:`), while `StatsView` stays single-column so the 6-column Recent History table fits without horizontal scrolling.
  - **Wide Desktop (`≥ 1024px` / `lg:`):** `PlayView` scales its 9×9 board up to `540px` (`clamp(300px, min(540px, calc(100vh - 136px), calc(100vw - 348px)), 540px)`) with a `276px` sidebar; `DailyCalendarView` expands to `max-w-[900px]` with a `288px` aside; `StatsView` expands to `max-w-[1080px]` in a balanced 2-column split (elevated Performance Card with `3×2` KPIs on the left, unboxed 10-row paginated Recent History ledger on the right).
- **Floating Status Overlays:** Transient banners (`HintBanner`, error toast) float via `position: absolute` above the centered workspace (`max-w-[740px] lg:max-w-[900px]`) so appearing/dismissing a Hint never pushes the 9×9 board vertically.
- **3×3 Sudoku Grid Boundaries:** Inner cell lines use `1px` `--border-hairline`; 3×3 box dividers and outer grid frame use `2px` `--border-strong`.
- **Selection Focus Discipline:**
  - Single-cell selection highlights the cell (`--cell-selected`), its row/column/box peers (`--cell-peer`), and matching digits (`--cell-same-digit`), subject to user Play-Rules toggles.
  - Multi-cell selection (`⌘/⇧+Click` or drag) suppresses peer/matching-digit tints so selected batch targets remain unambiguous.

---

## 6. Z-Index Layering & Pointer Safety

Because `backdrop-blur-*` (`backdrop-filter`) creates a new CSS stacking context, all overlays must adhere strictly to this layer stack:

| Layer | Element | Notes |
| :--- | :--- | :--- |
| `z-10` | Board cell completion shimmer, Pause veil | Scoped inside `SudokuBoard` |
| `z-20` | Floating `HintBanner`, `<main>` error alert toast | Must stay below `<TitleBar />` |
| `z-30` | `<TitleBar />` `<header>` | Elevates header stacking context above `<main>` |
| `z-40` | Settings popover inside `<TitleBar />`, `VictorySummary` overlay | Popover stops `mousedown` propagation from `data-tauri-drag-region` |
| `z-50` | `ModalShell` dialogs | Highest interactive modal layer |

---

## 7. Motion, Audio & Accessibility

- **Reduced Motion:** All CSS animations (`animate-cell-complete`, `animate-micro-confetti`, `animate-victory-enter`) and canvas bursts must respect `@media (prefers-reduced-motion: reduce)`.
- **Keyboard & Screen Reader Semantics:**
  - Board cells expose descriptive `aria-label` coordinates, state (`Given`, `Mistake`, `empty`, `hidden while paused`), and `aria-pressed`.
  - Play-Rules settings use `role="switch"` with `aria-checked`; navigation tabs use `aria-current="page"`; dialogs use `role="dialog"` with `aria-modal="true"` or explicit `aria-label`.
- **Audio Restraint:** Web Audio cues are subtle, synthesized, and gated by `muted` (and `showMistakeAlerts` so Mistake sound cues do not leak hidden Mistakes).
