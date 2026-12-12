# Pair neeche v5 (remake of reel DgnCJXHp-zw; creator audio stream-copied, never stored here)
scene.mjs is the v4 scene plus: a moonlight pool on the under-cot shots (threat luma 45-50), the gamma 1.5 lift the v4 video had after render (now inside the scene), the 2.46 s caption split as spoken, three captions moved to the voice onset, a steady push on the hook and hand shots.
Render: `render_par.sh scene.mjs 1800 out 1080 1920 3` (a fresh node process every 8 frames: render_seg.mjs leaks memory and long runs got killed), then mux source/audio.m4a with `-c copy`.
Gate: ship.json (paths on /mnt/project-files) PASS 46/46 on Dec 12.
