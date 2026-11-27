# Keep all domain logic in a pure Rust crate (`sudoku-core`)

All Sudoku domain rules live in a Tauri-agnostic Rust library crate (`sudoku-core`). This crate owns puzzle generation, deterministic Daily Challenge seeding, human-technique grading, Smart Hints, Mistake detection, Notes auto-clear, Undo and Redo, scoring, stats aggregation, and persistence contracts. The React and TypeScript frontend renders snapshots and forwards input over thin Tauri IPC commands. Keeping the engine in one crate enforces invariants from a single source of truth (such as Undo never erasing Mistakes or Penalties), runs fast offline `cargo test` suites without a WebView, and keeps the frontend bundle small.

## Considered options

- **Split logic between Rust and TypeScript.** Running generation and I/O in Rust while keeping live board state and scoring in TypeScript avoids IPC round-trips on cell edits. It also duplicates Sudoku rules and Smart Hint logic across two languages and risks state drift.

## Consequences

- Every user move crosses local Tauri IPC in under 0.5 ms on macOS and returns an authoritative snapshot for React to render.
- `sudoku-core` depends on traits for persistence and clock lookup, so tests run offline and future UIs (CLI, mobile, or other desktop shells) can reuse the crate.
