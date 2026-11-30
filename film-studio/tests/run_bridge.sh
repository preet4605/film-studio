#!/usr/bin/env bash
# End-to-end bridge check: phone setup, doctor, style tiers, one Lemo still,
# one SFX. Exits non-zero on any failure.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
SKILL_DIR="$(cd "$HERE/.." && pwd)"
export LEMO_DIR=/workspace/lemo-opuscelar/lemo-opuscar

bash "$SKILL_DIR/scripts/setup_phone.sh"
bash "$SKILL_DIR/scripts/doctor.sh"
node "$SKILL_DIR/scripts/style_tier.mjs"

OUT=/tmp/fs-check bash "$SKILL_DIR/scripts/lemo_still.sh" whiteboard 5
test -s /tmp/fs-check/t_5.jpg

bash "$SKILL_DIR/scripts/sfx.sh" knock_a /tmp/fs-knock.wav
test -s /tmp/fs-knock.wav

echo "run_bridge: PASS"
