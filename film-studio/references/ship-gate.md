# Ship gate (tools/ship_gate.sh)
Run: `bash $FS/tools/ship_gate.sh <reel>/ship.json [--push] [--skip-whisper]`. Exit 1 on any FAIL. Writes `<video>.ship.json`.

ship.json fields (paths relative to the file):
- slug, kind (original|remake), light (night|day), video, script, timeline, posting (POSTING.md)
- pace_band [lo, hi] words/s inside lines (originals 1.3x ≈ 3.25); key_words: words Whisper must hear every time
- variety {subgenre, format, ending} (checked against the last 3 in references/variety.json)
- reel_gate: args for scripts/reel_gate.py (--night/--day, --max, --voice, --sfx, --stem, --threat, --holds, --quiet, --cover, --cover-t, --gates)
- cover_t, twist_t, cover_no_twist (one line: what the cover shows and that it is not the twist)
- listen_log (earshot notes, newer than the video); review [contact sheet, frames] newer than the video
- src_dir (reel code folder; new .mjs/.py auto-registered into assets/scene/<slug>-kit), assets_used [library names]
- creator_audio [files that must never be in the library]; remakes add source_audio (must be byte-identical)

Groups: 1 script, 2 voice, 3 sync, 4 picture, 5 sound, 6 cover, 7 caption, 8 review, 9 library, 10 rights.
