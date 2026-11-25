### Running Verification in Docker

This project uses Docker for reproducible Linux CI verification across the Rust workspace (`crates/sudoku-core` + `src-tauri`) and the React/TypeScript frontend (`src/`).

Run the full check suite (`pnpm build`, `typecheck`, `vitest`, `cargo fmt --check`, `cargo clippy`, and `cargo test`):

```bash
docker compose up --build --abort-on-container-exit
```

Or run a one-off container:

```bash
docker compose run --rm verify
```

### Multi-Architecture / Cloud Builds

```bash
docker build --platform=linux/amd64 -t sudoku-ci .
docker run --rm sudoku-ci
```

### macOS Release Bundles

macOS `.app` bundling requires Apple's macOS SDK and Xcode toolchain natively on macOS:

```bash
pnpm tauri build --bundles app -- --offline
```
