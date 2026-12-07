#!/bin/bash
# Restore the film-studio skill + Lemo-Opuscar from this bundle. Safe to re-run.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
SKILLS="${SKILLS_DIR:-/root/.agents/skills}"
mkdir -p "$SKILLS"
if [ -e "$SKILLS/film-studio" ]; then echo "ok   skill already at $SKILLS/film-studio (remove it to reinstall)"; else cp -a "$HERE/film-studio" "$SKILLS/film-studio"; echo "installed skill → $SKILLS/film-studio"; fi
if [ -e "$HOME/lemo-opuscar" ]; then echo "ok   $HOME/lemo-opuscar exists"; else ln -s "$HERE/lemo-opuscar" "$HOME/lemo-opuscar"; echo "linked $HOME/lemo-opuscar → $HERE/lemo-opuscar"; fi
# Instagram modules keep their data in ~/.claude/instagram (voice template kept if already filled)
mkdir -p "$HOME/.claude/instagram" && { [ -f "$HOME/.claude/instagram/voice.md" ] || cp "$SKILLS/film-studio/modules/instagram/templates/voice.md" "$HOME/.claude/instagram/voice.md"; }
export LEMO_DIR="$HOME/lemo-opuscar"
bash "$SKILLS/film-studio/scripts/setup_phone.sh"
bash "$SKILLS/film-studio/scripts/doctor.sh"
