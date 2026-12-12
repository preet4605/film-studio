#!/usr/bin/env bash
# Rebuild the film-studio runtime in a fresh cloud container. Safe to re-run.
# Source of truth: this repo checkout (the folder holding this script). Runtime copy: /root/film-studio
# (node_modules can't live on the shared folder: it has no symlinks and is slow).
set -euo pipefail
SRC="$(cd "$(dirname "$0")" && pwd)"
RT=/root/film-studio
mkdir -p "$RT"
( cd "$SRC" && tar --exclude=node_modules --exclude=out -cf - film-studio lemo-opuscar ) | tar -xf - -C "$RT"
export PATH=/opt/node24/bin:$PATH          # engine wants Node 24
( cd "$RT/film-studio/engine" && npm install --no-audit --no-fund )
( cd "$RT/lemo-opuscar" && npm install --no-audit --no-fund )
( cd "$RT/film-studio/remotion" && npm install --no-audit --no-fund )
python3 -m pip install -q --break-system-packages edge-tts -r "$RT/lemo-opuscar/requirements.txt" -U yt-dlp
python3 -c "import earshot" 2>/dev/null || python3 -m pip install -q --break-system-packages "earshot[listen] @ git+https://github.com/Leonxlnx/earshot"
LEMO_DIR="$RT/lemo-opuscar" bash "$RT/film-studio/scripts/doctor.sh" || true
( cd "$RT/film-studio/engine" && node scripts/doctor.mjs )
echo "Use: export PATH=/opt/node24/bin:\$PATH FS=$RT/film-studio LEMO_DIR=$RT/lemo-opuscar"
