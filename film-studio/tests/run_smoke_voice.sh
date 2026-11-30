#!/usr/bin/env bash
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_DIR="$(cd "$HERE/.." && pwd)"
PROJECT_DIR="$HERE/smoke-voice"

python3 "$SKILL_DIR/scripts/voice.py" --project "$PROJECT_DIR"
node "$SKILL_DIR/scripts/check_timeline.mjs" --project "$PROJECT_DIR" --knocks 3 --need-audio
