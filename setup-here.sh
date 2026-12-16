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
# Dec 16: shotpacks import @napi-rs/canvas from film-studio/assets, so node_modules must sit in an ancestor dir.
ln -sfn "$RT/film-studio/engine/node_modules" "$RT/film-studio/node_modules"
# Dec 16: ship_gate's Whisper sync check runs offline; without this prefetch it dies with an HF "offline" OSError.
python3 -c "from huggingface_hub import snapshot_download as d; d('openai/whisper-large-v3-turbo')" || echo "WARN: Whisper prefetch failed; the voice gate will fail until it works"
# doctor.mjs flags ffmpeg<7 and headless Chrome; the canvas renderer needs neither, so a red line there is not a stop.
( cd "$RT/film-studio/engine" && node scripts/doctor.mjs ) || true
echo "Use: export PATH=/opt/node24/bin:\$PATH FS=$RT/film-studio LEMO_DIR=$RT/lemo-opuscar"
