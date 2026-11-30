#!/bin/sh
# Chrome wrapper for Lemo renders on this phone: newer Chrome needs this flag
# for software WebGL (SwiftShader). Finds the newest headless shell at run time.
# Do NOT add --in-process-gpu: it crashes Chrome here.
BIN=$(ls -d "$HOME"/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux-*/chrome-headless-shell 2>/dev/null | sort -V | tail -1)
if [ -z "$BIN" ]; then
  echo "chrome.sh: no chrome-headless-shell under $HOME/.cache/ms-playwright (run scripts/setup_phone.sh)" >&2
  exit 1
fi
exec "$BIN" --enable-unsafe-swiftshader --no-sandbox --disable-dev-shm-usage "$@"
