# Asset library

Every reel starts here: `python3 scripts/assets.py search "<words>"`, reuse what fits, build only what is missing, add new pieces back (`scripts/assets.py add ...`). Rules: `references/asset-library.md`.

- `INDEX.json`: all assets (name, type, tags, source reel, path, thumb, variants, notes)
- `CONTACT.png`: every thumb on one sheet (`scripts/assets.py sheet` rebuilds it)
- `kits/remake-toon/`: toon characters (CAST), multiplane camera, 2D environments, parallel renderer
- `kits/originals/`: originals kit (characters with face options, sets, layers, film builder, lights-off pass, renderer)
- `scenes/`: shot code of every finished reel
- `sfx/`: our own sound effects
- `thumbs/`: previews

Never add a remake creator's audio, their frames, or data derived from their audio.
