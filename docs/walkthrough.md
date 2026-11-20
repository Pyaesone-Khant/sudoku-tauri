# Offline macOS Sudoku App — Walkthrough (v1.3.0)

Built and verified the offline macOS Sudoku desktop app in **Tauri v2**, structured around a pure Rust domain engine (`sudoku-core`), a thin macOS Tauri host (`src-tauri`), and a minimal React 19 + TypeScript + Tailwind CSS v4 frontend.

> **Bundle Size Result:** The compiled **v1.3.0** release macOS bundle (`target/release/bundle/macos/Sudoku.app`) weighs **`3.45 MiB`** — well under our 6–10 MB target, thanks to macOS's built-in WebView, zero bundled fonts/audio, LTO + symbol stripping, and a ~92 KB gzipped React UI.

---

## What Was Built

### 1. Pure Rust Domain Engine (`crates/sudoku-core`)
Completely Tauri-agnostic, zero `.unwrap()` in production paths (`#![cfg_attr(not(test), deny(clippy::unwrap_used))]`), and strictly aligned with [CONTEXT.md](../CONTEXT.md):
- **Domain Primitives & Calendar Date Math** (`model/mod.rs`, `model/date.rs`, `error.rs`): Validated `CellIndex`, `Digit`, `NotesMask`, `Difficulty`, `GameKind` (`Standard`, `Daily`, `Imported`), `GameStatus`, `Puzzle::to_81_string()`, `DomainError`, and pure Gregorian `DailyDate` arithmetic with deterministic weekly Difficulty scheduling (Mon `Easy`, Tue–Wed `Medium`, Thu–Fri `Hard`, Sat–Sun `Expert`).
- **Scoring Engine** (`scoring/mod.rs`): Exact **Earned Score**, completion-only **Time Bonus**, **Mistake** / **Hint** **Penalty**, and **Final Score** floored at zero.
- **Exact Solver, Human-Technique Grader, Import Parser & Smart Hint** (`solver/exact.rs`, `solver/human.rs`, `generator/mod.rs`):
  - Bitmask MRV uniqueness verifier guaranteeing every Puzzle has **exactly 1 valid solution**.
  - Ordered human technique ladder (`NakedSingle`, `HiddenSingle` → `LockedCandidates`, `NakedPair`, `HiddenPair` → `NakedTriple`, `HiddenTriple`, `XWing` → `XYWing`, `Swordfish`, `ForcingChain`).
  - **Smart Hint** inspects the board for any existing **Mistake** first before deducing the next logical placement with explanation, supporting cell highlights, and candidate-level `focus_candidates` / `eliminate_candidates` (`CandidateHighlight`).
  - Deterministic offline **Daily Challenge** generator seeded via version-stable FNV-1a + `SplitMix64` into `ChaCha8Rng`.
  - `parse_imported_puzzle` validates any 81-char string (`1–9` + `0`/`.`/`_`), verifies uniqueness, and assigns **Difficulty**.
- **Game State Machine, Stats & Clean Architecture Ports** (`game/mod.rs`, `stats/mod.rs`, `ports/mod.rs`, `service/mod.rs`):
  - Enforces permanent **Mistakes** across Erase/Overwrite/Undo, single-award **Earned Score** cells (never on Hint fills), **Notes** peer auto-clear with Undo restoration, atomic **Auto-Fill Notes** (`auto_fill_notes`) and multi-cell **Batch Notes** (`toggle_notes_batch`), and max **1 active Standard/Imported Game + 1 active Daily Challenge** simultaneously.
  - `PuzzleSource` port (`OnDemandPuzzleSource` default) for zero-latency background puzzle pre-generation.
  - `import_puzzle` and `restart_current_game` (Standard restarts record abandonment + reset **Win Streak**; Daily/Imported restarts reset cleanly; Imported completions appear in **Recent History** without affecting **Win Streak** or per-Difficulty personal bests).
  - `stats::DifficultyTrendPoint` on `DifficultyStats::recent_trend` exposes chronological **Final Score** and **Solve Time** progression over the last 20 completed non-Imported Games per Difficulty (`#[serde(default)]`).

### 2. Thin Tauri v2 macOS Shell (`src-tauri`)
- `src-tauri/src/adapters/mod.rs`: Crash-safe `AtomicJsonRepository` (write → `sync_all` → atomic rename in macOS Application Support) + `SystemClock`.
- `src-tauri/src/adapters/pregen.rs`: `BackgroundPuzzleCache` keeping 1 pre-generated Puzzle per Difficulty warmed in a background thread.
- `src-tauri/src/adapters/window_state.rs`: Dependency-free atomic `WindowBounds` persistence with `available_monitors()` overlap validation so disconnected displays never trap the window off-screen.
- `src-tauri/src/menu.rs`: Native macOS menu bar (`Sudoku`, `Game`, `Edit` for native clipboard paste, `Move` including `Auto-Fill Notes`, `View`, `Window`) with accelerators (`⌘N`, `⌘I`, `⌘D`, `⌘1–3`, `⌘/`).
- `src-tauri/src/commands/mod.rs` & `src-tauri/src/lib.rs`: 21 thin `#[tauri::command]` handlers + macOS `WindowEvent::Focused(false)` auto-pause listener emitting `game-auto-paused`.

### 3. Refined macOS-Native Frontend (`src/`)
- **Design System, Play-Rules & Zero-Asset Audio** (`src/theme/theme.ts`, `src/index.css`, `src/context/PreferencesProvider.tsx`, `src/components/layout/TitleBar.tsx`, `src/audio/soundEngine.ts`): Centralized Light/Dark/System semantic CSS tokens (including candidate Hint focus/elimination tokens), Play-Rules preferences (`Show Mistake alerts`, `Highlight matching digits`, `Highlight row, col & box`) in the Settings popover, shared `ModalShell` + uniform `h-10` CTAs, SF Pro `tabular-nums`, and synthesized Web Audio cues (entry, note, mistake, hint, digit-complete chime, victory chord).
- **Play View & Solving Ergonomics** (`src/components/board/*`, `src/components/layout/ShortcutsDialog.tsx`, `src/hooks/useKeyboardControls.ts`): Full keyboard (`Arrows`/`WASD`, `1–9`, `N`, `⇧N` Auto-Notes, `Shift+1–9`, `⌫`, `⌘Z`/`⌘⇧Z`, `H`, `P`, `⌘/`) + mouse play + `⌘/⇧+Click` or click-drag multi-cell selection for batch Notes, Auto-Notes action, candidate-level Hint focus & strikethrough elimination pills, frosted Pause veil hiding digits, dual-slot switcher, micro-confetti + diagonal shimmer on 9-of-9 digit completion, staggered shimmer wave across completed rows/columns/3×3 boxes, dual-arc canvas confetti on Puzzle completion, 81-char Puzzle import & copy, Restart confirmation, and **Copy Result**.
- **Daily Challenge Calendar & Stats** (`src/components/daily/DailyCalendarView.tsx`, `src/components/stats/StatsView.tsx`, `src/components/stats/DifficultyTrendChart.tsx`): Monthly calendar with catch-up play, **Daily Streak**, **Monthly Progress** meter + **Next Unsolved** jump action; per-Difficulty tabs with **Win Streak**, **Daily Streak**, personal bests, interactive zero-dependency SVG **Final Score / Solve Time** trend chart, and **Recent History**.

---

## Verification Results

| Check | Command | Result |
| :--- | :--- | :--- |
| Rust formatting | `cargo fmt --all -- --check` | Passed |
| Rust lints (pedantic, zero warnings) | `cargo clippy --workspace --all-targets --offline -- -D warnings` | Passed |
| Rust unit + property + integration tests | `cargo test --workspace --offline` | **62 / 62 passed** |
| TypeScript strict typecheck | `pnpm typecheck` | Passed |
| Frontend component tests | `pnpm test` | **19 / 19 passed** |
| Production frontend build | `pnpm build` | Passed (`91.98 kB` gzip JS, `6.11 kB` gzip CSS) |
| Release macOS `.app` bundle | `pnpm tauri build --bundles app -- --offline` | Passed — **`3.45 MiB`** (`Sudoku.app` v1.3.0) |

---

## Launch Locally on macOS

```bash
open target/release/bundle/macos/Sudoku.app
```
Or run in live hot-reload dev mode:
```bash
pnpm tauri dev
```
