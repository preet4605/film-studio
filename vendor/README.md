# Vendored tools

## earshot (MIT, Leon Lin) — `vendor/earshot/`
Snapshot of https://github.com/Leonxlnx/earshot at commit 7a7f7c5 (2026-11-20).
Listening (CLAP/AST), SFX bank, kits and sheets; used by `film-studio/references/earshot-sound.md`.

Install from this copy (CPU torch; listening models ~1.1 GB download on first use):
```bash
python3 -m pip install --break-system-packages --extra-index-url https://download.pytorch.org/whl/cpu "./vendor/earshot[listen,images]"
mkdir -p ~/.agents/skills ~/.claude/skills
for s in earshot real-sound; do cp -r vendor/earshot/skills/$s ~/.agents/skills/ && ln -sfn ~/.agents/skills/$s ~/.claude/skills/$s; done
```
Update: replace the folder with a newer checkout of the upstream repo (without `.git`) and update the commit above.
