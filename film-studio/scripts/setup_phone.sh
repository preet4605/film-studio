#!/usr/bin/env bash
# One-time (idempotent) setup for rendering Lemo stills and making voice/SFX
# on this phone. Every part checks first and skips if already done.
# Safe to run from any working directory.
set -euo pipefail

SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
LEMO_DIR="${LEMO_DIR:-$HOME/lemo-opuscar}"
LEMO_REPO="https://github.com/lemomo-ai/lemo-opuscar.git"
CHROME_GLOB="$HOME/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux*/chrome-headless-shell"

find_chrome() {
  # newest installed headless shell (glob, version-sorted), empty if none
  ls -d $CHROME_GLOB 2>/dev/null | sort -V | tail -1 || true
}

# ---------------------------------------------------------------- a. engine --
CANVAS_CACHE="${FILM_STUDIO_CACHE:-/root/.cache/film-studio}"
if [ -d "$SKILL_DIR/engine/node_modules/@napi-rs/canvas" ] || [ -d "$CANVAS_CACHE/node_modules/@napi-rs/canvas" ] || [ -d "$HOME/.cache/film-studio/node_modules/@napi-rs/canvas" ]; then
  echo "ok engine @napi-rs/canvas"
else
  mkdir -p "$CANVAS_CACHE"
  cp "$SKILL_DIR/engine/package.json" "$SKILL_DIR/engine/package-lock.json" "$CANVAS_CACHE/"
  ( cd "$CANVAS_CACHE" && npm install --no-audit --no-fund )
  echo "installed engine @napi-rs/canvas ($CANVAS_CACHE)"
fi

# --------------------------------------------------------------- b. edge-tts --
if python3 -c "import edge_tts" >/dev/null 2>&1; then
  echo "ok edge-tts"
else
  python3 -m pip install edge-tts || python3 -m pip install --break-system-packages edge-tts
  echo "installed edge-tts"
fi

# ------------------------------------------------------------ c. Lemo clone --
if [ -d "$LEMO_DIR/styles" ]; then
  echo "ok Lemo clone ($LEMO_DIR)"
else
  git clone --depth 1 "$LEMO_REPO" "$LEMO_DIR"
  echo "installed Lemo clone ($LEMO_DIR)"
fi

if [ -d "$LEMO_DIR/node_modules/playwright-core" ]; then
  echo "ok Lemo playwright-core"
else
  ( cd "$LEMO_DIR" && npm install --no-audit --no-fund )
  echo "installed Lemo playwright-core"
fi

# ------------------------------------------------------- d. headless Chrome --
CHROME_BIN="$(find_chrome)"
if [ -n "$CHROME_BIN" ]; then
  echo "ok headless Chrome ($CHROME_BIN)"
else
  if [ "$(uname -m)" = aarch64 ]; then
    ( cd "$LEMO_DIR" && PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu22.04-arm64 \
        npx playwright-core install chromium-headless-shell )
  else
    ( cd "$LEMO_DIR" && PLAYWRIGHT_BROWSERS_PATH="$HOME/.cache/ms-playwright" \
        npx playwright-core install chromium-headless-shell )
  fi
  CHROME_BIN="$(find_chrome)"
  [ -n "$CHROME_BIN" ] || { echo "FAIL headless Chrome: still not found after install" >&2; exit 1; }
  echo "installed headless Chrome ($CHROME_BIN)"
fi

MISSING="$(ldd "$CHROME_BIN" 2>/dev/null | grep "not found" || true)"
if [ -n "$MISSING" ]; then
  echo "installing Chrome shared libraries"
  DEBIAN_FRONTEND=noninteractive dpkg --configure -a || true
  DEBIAN_FRONTEND=noninteractive apt-get install -y \
    libnspr4 libnss3 libatk1.0-0 libatk-bridge2.0-0 libatspi2.0-0 libcups2 \
    libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 \
    libgbm1 libasound2 libpango-1.0-0 libcairo2
  echo "installed Chrome shared libraries"
else
  echo "ok Chrome shared libraries"
fi

# ------------------------------------------------------- e. Chrome wrapper --
CHROME_SH="$SKILL_DIR/scripts/chrome.sh"
if [ -x "$CHROME_SH" ] && grep -q -- "--enable-unsafe-swiftshader" "$CHROME_SH" 2>/dev/null; then
  echo "ok scripts/chrome.sh"
else
  cat > "$CHROME_SH" <<'CHROME_EOF'
#!/bin/sh
# Chrome wrapper for Lemo renders on this phone: newer Chrome needs this flag
# for software WebGL (SwiftShader). Finds the newest headless shell at run time.
# Do NOT add --in-process-gpu: it crashes Chrome here.
BIN=$(ls -d "$HOME"/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux*/chrome-headless-shell 2>/dev/null | sort -V | tail -1)
if [ -z "$BIN" ]; then
  echo "chrome.sh: no chrome-headless-shell under $HOME/.cache/ms-playwright (run scripts/setup_phone.sh)" >&2
  exit 1
fi
exec "$BIN" --enable-unsafe-swiftshader --no-sandbox --disable-dev-shm-usage "$@"
CHROME_EOF
  chmod +x "$CHROME_SH"
  echo "installed scripts/chrome.sh"
fi
