# Use Tauri v2 with Rust and React/TypeScript for the macOS desktop app

We chose Tauri v2 with a Rust backend and a React and TypeScript frontend instead of SwiftUI or Electron. Tauri uses macOS's built-in WKWebView to keep the app bundle small, about 6 to 10 MB compared with Electron's 150 MB or more. This lets us build in Rust and TypeScript while keeping Windows and Linux builds possible later.

## Considered options

- **Swift and SwiftUI.** Produces the smallest bundle (about 1 to 3 MB) and uses the least RAM, but locks the codebase to Apple platforms and requires authoring outside our Rust and TypeScript stack.
- **Electron.** Uses a familiar web stack, but adds a 150 MB or larger bundle size and Chromium memory overhead.
