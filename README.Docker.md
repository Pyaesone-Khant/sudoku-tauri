### Running Verification in Docker

This project uses Docker for reproducible Linux CI verification across the Rust workspace (`crates/sudoku-core` + `src-tauri`) and the React/TypeScript frontend (`src/`), with persistent Cargo registry and target volumes for fast repeat runs.

Run the full check suite (`typecheck`, `vitest`, `cargo fmt --check`, `cargo clippy`, and `cargo test`):

```bash
docker compose up --build --abort-on-container-exit
```

Or run a one-off container:

```bash
docker compose run --rm verify
```

### Target Platforms

- **Linux (`.deb` via Docker):**
  ```bash
  docker build --target linux-bundle -t sudoku-linux .
  ```
- **macOS (`.app` natively on macOS):**
  macOS `.app` bundling requires Apple's macOS SDK and Xcode toolchain natively:
  ```bash
  pnpm tauri build --bundles app -- --offline
  ```
- **Windows (`.exe` / `.msi`):**
  Recommended natively on a Windows host/CI runner (`windows-latest` with MSVC + WebView2):
  ```powershell
  pnpm tauri build
  ```
