# Shamshan raakh v5 (remake of reel DgaQArjNn8U, Dec 12 2026)
Creator audio is stream-copied untouched and is not stored here.
- scene.mjs: v4 scene plus per-shot gamma (GK) after captions, lifted road scare shots, slower fade into the end card, no "comment karo" line, slower push at 34.5-36.4 s, no dashes in captions.
- lines_v5.json: caption times (four starts moved to the voice onset).
- Render: reels/pair-neeche-v5/render_par.sh scene.mjs 2369 out 1080 1920 3, then mux source audio with -c copy.
- Gate: scripts/ship_gate.py ship.json -> PASS 53/53.
