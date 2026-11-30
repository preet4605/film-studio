#!/bin/sh
# Chrome wrapper for 2D-canvas Lemo pages (A-native styles) on this phone: CPU compositing, no GPU process.
# Back-to-back screenshots fail through SwiftShader here; 2D pages don't need the GPU at all.
BIN=$(ls -d "$HOME"/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-linux-*/chrome-headless-shell 2>/dev/null | sort -V | tail -1)
[ -x "$BIN" ] || { echo "chrome-headless-shell not found: run scripts/setup_phone.sh" >&2; exit 127; }
exec "$BIN" --disable-gpu --no-sandbox --disable-dev-shm-usage "$@"
