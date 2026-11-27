# AGENTS.md

Project instructions for coding agents working in this repository.

## Documentation first

- **Domain language.** Read [CONTEXT.md](./CONTEXT.md) before designing, naming types, or writing UI copy. Use the canonical terms (`Puzzle`, `Game`, `Daily Challenge`, `Difficulty`, `Given`, `Notes`, `Mistake`, `Hint`, `Solve Time`, `Earned Score`, `Time Bonus`, `Penalty`, `Final Score`, `Flawless Solve`, `Daily Streak`, `Win Streak`) and avoid the listed `_Avoid_` synonyms. Keep `CONTEXT.md` as a domain glossary only. Never put implementation details or workflow rules in it.
- **Design system.** Check [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md) before creating or modifying UI components. Use semantic tokens from [src/theme/theme.ts](./src/theme/theme.ts), CTA recipes from [src/components/ui/cta.ts](./src/components/ui/cta.ts), and [src/components/ui/ModalShell.tsx](./src/components/ui/ModalShell.tsx) instead of raw hex colors or ad-hoc button styles.
- **Architectural decisions.** Check [docs/adr/](./docs/adr/) before proposing structural changes. Record a new ADR only when a decision is hard to reverse, surprising without context, and the result of a real trade-off.

## Architecture and maintainability

- **Stack.** This is a macOS-first Tauri v2 desktop app with a Rust backend and a React, TypeScript, and Tailwind CSS frontend ([ADR-0001](./docs/adr/0001-tauri-v2-stack.md)).
- **Clean Architecture boundary.** All domain rules, puzzle generation, deterministic Daily Challenge seeding, human-technique solver and Smart Hints, scoring, stats, and persistence contracts live in a pure, Tauri-agnostic Rust crate (`sudoku-core`). Disk storage and system clock access cross boundaries through Rust traits ([ADR-0002](./docs/adr/0002-rust-owned-domain-engine.md)).
- **Thin UI layer.** The React and TypeScript frontend renders authoritative snapshots from Tauri IPC commands and handles input, focus, animations, and sound cues. Never duplicate Sudoku validation, scoring, or Undo invariants in TypeScript.
- **Bundle size discipline.** Keep the macOS `.app` bundle small, around 6 to 10 MB. Avoid heavy UI component libraries, unneeded Rust crates, and bundled audio or media assets. Use synthesized Web Audio and system typography instead.

## Coding standards and skills

Apply these installed skills and standards whenever writing or reviewing code:

- **Rust.** Follow `rust-best-practices`, `rust-patterns`, and `rust-testing`. Enforce `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `thiserror` domain error enums, and type-safe states. Never use `.unwrap()` in production paths.
- **Tauri v2.** Follow `tauri-development` for IPC command boundaries, capabilities and permissions, and native macOS window integration.
- **React and TypeScript.** Follow `vercel-composition-patterns` and `vercel-react-best-practices`. Maintain strict TypeScript (`no any`), 2-space indentation, and JSDoc on public functions and interfaces.

## Development workflow

1. **Test-driven development.**
   - Reproduce bugs with a failing test before fixing them.
   - Write unit or property tests alongside every new feature. Cover `sudoku-core` invariants, including unique solutions, technique-based Difficulty grading, deterministic Daily Challenge seeding, permanent Mistakes across Undo and Erase, and single-award cell scoring.
2. **Verify before committing.**
   - For Rust changes, `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, and `cargo test` must pass.
   - For frontend changes, TypeScript typecheck, lint, and tests must pass.
3. **Commit every completed, tested increment.**
   - Commit to git right after an implementation is tested and passing, even for a small feature, fix, or refactor.
   - Keep commits small, atomic, and scoped to one logical change with Conventional Commit messages, for example `feat(core): ...`, `fix(ui): ...`, `test(core): ...`, or `docs: ...`.
   - Never commit broken or untested code, and never push to a remote unless the user asks for it.
