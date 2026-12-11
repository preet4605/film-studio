# Asset library (standing rule, Dec 2026)

User's words: "Always use their assets and make them assets in library for skill. Like each time skill gets new assets for using them in next reel if they feel can be used otherwise generate new assets but if some can be used them use them."

## Where
- `$FS/assets/INDEX.json`: one entry per asset. `$FS/assets/<type>/<name>/`: the asset's files (code module, PNG, WAV) and a `thumb.png`.
- Types: `character` (with expression/pose variants), `room` and `background` (day and lights-off night versions), `prop`, `fx` (light, fog, rain, dust, glare layers), `camera` (named moves), `sfx`, `bed` (our own BGM beds and drones), `caption` (caption styles), `light` (light tables/presets).

## Entry format
```json
{ "name": "dadi-saas", "type": "character", "tags": ["old woman", "saree", "glasses", "ghost-variant"],
  "from": "saas-ki-choti", "path": "assets/character/dadi-saas/dadi.mjs", "thumb": "assets/character/dadi-saas/thumb.png",
  "variants": ["neutral", "smile", "scared", "ghost"], "notes": "toon.mjs CAST spec; scale S=0.42" }
```

## Workflow (every reel)
1. **Search first**: `python3 $FS/scripts/assets.py search "old woman night room"` (matches name, tags, type, notes).
2. **Reuse** every hit that fits, recolour or re-pose rather than redraw; note in TREATMENT.md which assets were reused.
3. **Make only what is missing.**
4. **Add back** every new asset: `python3 $FS/scripts/assets.py add --type room --name kitchen-night --tags "kitchen,lights-off,moon window" --from <reel> --path <file> [--thumb <png>] [--variants a,b] [--notes "..."]`. Make a thumb (a still of the asset alone or a crop of a frame).
5. `python3 $FS/scripts/assets.py sheet` rebuilds `assets/CONTACT.png` (all thumbs) for a quick look.

## Never
- A remake creator's audio, or any frame or footage of theirs. The user's permission covers only using that audio in that one reel.
- Downloaded music or SFX whose licence isn't ours.
- Keys, tokens or personal data.
