### Running verification in Docker

This project uses Docker for reproducible Linux CI verification across the Rust workspace (`crates/sudoku-core` and `src-tauri`) and the React and TypeScript frontend (`src/`). Persistent Cargo registry and target volumes speed up repeat runs.

Run the full check suite (`typecheck`, `vitest`, `cargo fmt --check`, `cargo clippy`, and `cargo test`):

```bash
docker compose up --build --abort-on-container-exit
```

Or run a one-off container:

```bash
docker compose run --rm verify
```

### Target platforms

- **Linux (`.deb` via Docker).**
  ```bash
  docker build --target linux-bundle -t sudoku-linux .
  ```
- **macOS (`.app` on macOS).**
  Bundling a macOS `.app` requires Apple's macOS SDK and Xcode toolchain on macOS:
  ```bash
  pnpm tauri build --bundles app -- --offline
  ```
- **Windows (`.exe` and `.msi`).**
  Build on a Windows host or CI runner (`windows-latest` with MSVC and WebView2):
  ```powershell
  pnpm tauri build
  ```
