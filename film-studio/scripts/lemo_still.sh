#!/usr/bin/env bash
# Render one Lemo style at one or more times to JPG stills.
#   lemo_still.sh <slug> <t> [t ...]
# Output dir: ${OUT:-/tmp/lemo-stills/<slug>}
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
. "$SCRIPT_DIR/lemo_env.sh"

if [ "$#" -lt 2 ]; then
  echo "usage: lemo_still.sh <slug> <t> [t ...]" >&2
  exit 2
fi
SLUG="$1"; shift
DEMO="$LEMO_DIR/styles/$SLUG/demo"
[ -d "$DEMO" ] || { echo "lemo_still: no demo at $DEMO" >&2; exit 1; }

# Lemo's demo fonts are not in git; fonts.sh fetches them. Run only when the
# fonts dir has no .woff2 (some styles ship .ttf only, which still renders).
FONTS_DIR="$DEMO/fonts"
if [ -f "$DEMO/tools/fonts.sh" ] && ! ls "$FONTS_DIR"/*.woff2 >/dev/null 2>&1; then
  ( cd "$LEMO_DIR" && sh "styles/$SLUG/demo/tools/fonts.sh" )
fi

OUT="${OUT:-/tmp/lemo-stills/$SLUG}"
mkdir -p "$OUT"
( cd "$LEMO_DIR" && node core/render/still.mjs "styles/$SLUG/demo" "$@" --out "$OUT" )

# still.mjs already prints each path; echo them again so callers can parse.
for t in "$@"; do
  f="$OUT/t_$t.jpg"
  if [ -s "$f" ]; then echo "$f"; fi
done
