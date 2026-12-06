#!/usr/bin/env bash
# Environment check for Lemo renders, voice and SFX on this phone.
# Prints one PASS/FAIL/INFO line per check. WebGL is INFO: software rendering
# is expected to fail on this device. Exit 1 only if a required line fails.
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
. "$SCRIPT_DIR/lemo_env.sh"

FAILS=0
pass() { echo "PASS $*"; }
fail() { echo "FAIL $*"; FAILS=$((FAILS + 1)); }
info() { echo "INFO $*"; }

# ------------------------------------------------------------------- node ----
if command -v node >/dev/null 2>&1; then
  NODE_V="$(node -v 2>/dev/null)"
  NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
  if [ "${NODE_MAJOR:-0}" -ge 20 ] 2>/dev/null; then
    pass "node $NODE_V (>= 20)"
  else
    fail "node $NODE_V (need >= 20)"
  fi
else
  fail "node not found (need >= 20)"
fi

# ----------------------------------------------------------------- ffmpeg ----
if command -v ffmpeg >/dev/null 2>&1; then
  FF_LINE="$(ffmpeg -version 2>/dev/null | head -1)"
  FF_V="$(echo "$FF_LINE" | awk '{print $3}')"
  FF_MAJOR="$(echo "$FF_V" | cut -d. -f1 | tr -dc '0-9')"
  if [ -n "$FF_MAJOR" ] && [ "$FF_MAJOR" -ge 7 ] 2>/dev/null; then
    pass "ffmpeg $FF_V (>= 7)"
  else
    fail "ffmpeg ${FF_V:-?} (need >= 7)"
  fi
else
  fail "ffmpeg not found (need >= 7)"
fi

# ---------------------------------------------------------------- python3 ----
if command -v python3 >/dev/null 2>&1; then
  pass "python3 $(python3 -V 2>&1 | awk '{print $2}')"
else
  fail "python3 not found"
fi

# --------------------------------------------------------------- edge_tts ----
if python3 -c "import edge_tts" >/dev/null 2>&1; then
  pass "edge_tts import"
else
  fail "edge_tts import (run scripts/setup_phone.sh)"
fi

# ---------------------------------------------------------- engine canvas ----
CANVAS_CACHE="${FILM_STUDIO_CACHE:-/root/.cache/film-studio}"
if [ -d "$SKILL_DIR/engine/node_modules/@napi-rs/canvas" ]; then
  pass "engine @napi-rs/canvas (local)"
elif [ -d "$CANVAS_CACHE/node_modules/@napi-rs/canvas" ]; then
  pass "engine @napi-rs/canvas ($CANVAS_CACHE)"
elif [ -d "$HOME/.cache/film-studio/node_modules/@napi-rs/canvas" ]; then
  pass "engine @napi-rs/canvas ($HOME/.cache/film-studio)"
else
  fail "engine @napi-rs/canvas (run scripts/setup_phone.sh)"
fi

# ------------------------------------------------------------- Lemo clone ----
if [ -d "$LEMO_DIR/styles" ]; then
  N_STYLES="$(find "$LEMO_DIR/styles" -mindepth 1 -maxdepth 1 -type d 2>/dev/null | wc -l | tr -d ' ')"
  pass "Lemo clone: $N_STYLES styles ($LEMO_DIR)"
else
  fail "Lemo clone missing: $LEMO_DIR/styles (run scripts/setup_phone.sh)"
fi

# ------------------------------------------------------ Lemo playwright ----
if [ -d "$LEMO_DIR/node_modules/playwright-core" ]; then
  pass "Lemo playwright-core"
else
  fail "Lemo playwright-core (run scripts/setup_phone.sh)"
fi

# ---------------------------------------------------------- chrome.sh ----
if [ -x "$SKILL_DIR/scripts/chrome.sh" ]; then
  if CHROME_OUT="$("$SKILL_DIR/scripts/chrome.sh" --version 2>&1)"; then
    pass "chrome.sh --version: $CHROME_OUT"
  else
    fail "chrome.sh --version: $CHROME_OUT"
  fi
else
  fail "scripts/chrome.sh missing (run scripts/setup_phone.sh)"
fi

# ----------------------------------------------------------------- WebGL ----
# earshot (listening + SFX bank): optional but used by references/earshot-sound.md
if command -v earshot >/dev/null 2>&1; then
  if python3 -c "import torch, transformers" >/dev/null 2>&1; then pass "earshot $(earshot --version 2>/dev/null | awk '{print $NF}') (listen extra installed)"
  else info "earshot installed without the listen extra: sfx/kit/measure work; rank/timeline need pip install \"earshot[listen] @ git+https://github.com/Leonxlnx/earshot\""; fi
else info "earshot not installed (optional): pip install \"earshot[listen] @ git+https://github.com/Leonxlnx/earshot\""; fi

# INFO only: SwiftShader is expected to be broken on this phone.
WEBGL_OUT="$(node "$SCRIPT_DIR/webgl_probe.mjs" 2>&1)" || WEBGL_OUT="probe failed: $(echo "$WEBGL_OUT" | tail -1)"
info "WebGL: $WEBGL_OUT"

if [ "$FAILS" -gt 0 ]; then
  echo "doctor: $FAILS required check(s) failed"
  exit 1
fi
echo "doctor: all required checks passed"
