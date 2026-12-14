# film-studio (Private Bundle)

**New agent? Read [START_HERE.md](START_HERE.md) first.**

Combined `film-studio` skill (2D video engine from `code-video-studio` + Kalpa Labs / Edge TTS Hindi voiceover, word-timed captions, mastering, and phone toolkit) alongside the full `lemo-opuscar` library required by the skill.

## Contents
- `film-studio/`: Astromni skill (`SKILL.md`, `engine/`, `lib/`, `scripts/`, `templates/`, `references/`, `examples/`, `tests/`). Code is MIT.
- `lemo-opuscar/`: Full Lemo-Opuscar library (https://github.com/lemomo-ai/lemo-opuscar). Its `LICENSE` and `REUSE.toml` are inside and unchanged. Code: MIT; docs (`*.md`, including `STYLE.md` files): CC BY-NC 4.0.
- `install.sh`: Restores `film-studio` into `/root/.agents/skills/film-studio`, links `~/lemo-opuscar`, runs `setup_phone.sh`, and runs `doctor.sh`.

> **Licence note:** Keep this repository private; Lemo docs are CC BY-NC 4.0 and must not be redistributed publicly.

## Setup
```bash
git clone https://github.com/preet4605/film-studio.git
cd film-studio
bash install.sh
```
