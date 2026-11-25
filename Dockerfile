# syntax=docker/dockerfile:1

# Reproducible CI, test verification, and Linux bundle builder for Sudoku
# (Tauri v2 + Rust workspace + React/TypeScript/pnpm).
# Note: macOS `.app` bundling requires macOS natively; Windows `.exe`/`.msi` builds are
# best built on a native Windows MSVC + WebView2 runner (or via cargo-xwin + NSIS).

ARG RUST_VERSION=1.92.0
ARG NODE_VERSION=22
ARG PNPM_VERSION=12.3.4

################################################################################
# Stage 1: Provide Node.js + pinned pnpm matching pnpm-lock.yaml
FROM node:${NODE_VERSION}-bookworm-slim AS node
ARG PNPM_VERSION
ENV NODE_OPTIONS="--dns-result-order=ipv4first"
RUN npm install -g "pnpm@${PNPM_VERSION}" \
    --fetch-retries=5 \
    --fetch-retry-mintimeout=2000 \
    --fetch-retry-maxtimeout=15000

################################################################################
# Stage 2: Rust toolchain + Tauri v2 Linux system build dependencies
FROM rust:${RUST_VERSION}-bookworm AS base
ENV NODE_OPTIONS="--dns-result-order=ipv4first"

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    ca-certificates \
    curl \
    file \
    libayatana-appindicator3-dev \
    libgtk-3-dev \
    librsvg2-dev \
    libssl-dev \
    libwebkit2gtk-4.1-dev \
    libxdo-dev \
    patchelf \
    pkg-config \
    && rm -rf /var/lib/apt/lists/*

RUN rustup component add rustfmt clippy

COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/bin/npm /usr/local/bin/npm
COPY --from=node /usr/local/bin/npx /usr/local/bin/npx
COPY --from=node /usr/local/bin/pnpm /usr/local/bin/pnpm
COPY --from=node /usr/local/bin/pnpx /usr/local/bin/pnpx
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules

################################################################################
# Stage 3: Install JS dependencies, build dist/ for tauri-build, and verify
FROM base AS ci
WORKDIR /app
ENV CARGO_TARGET_DIR="/cache/target"

# Copy JS lockfiles first to cache node_modules independently of source edits.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# Copy workspace sources (Rust crates, Tauri shell, and React frontend).
COPY . .

# Build dist/ once here so src-tauri's tauri-build macro can embed ../dist during Cargo checks.
RUN pnpm build

CMD ["sh", "-c", "pnpm typecheck && pnpm test && cargo fmt --all -- --check && cargo clippy --workspace --all-targets -- -D warnings && cargo test --workspace"]

################################################################################
# Stage 4 (Optional): Build Linux .deb bundle inside Docker
FROM ci AS linux-bundle
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/usr/local/cargo/git \
    pnpm tauri build --bundles deb
