# plan.json (engine/plan)

One file per reel holds every timing and creative decision. Drawing code lives in library shot packs
(`assets/shotpacks/<name>/index.mjs`), sound code in `assets/sound/sfx-core/` (sfx, sfx_horror, sfx_extra).
Build: `python3 engine/plan/build.py reels/<slug>/plan.json` then `bash tools/ship_gate.sh <build_dir>/ship.json`.

## Times
Any string that starts with `@` is a time, resolved from the voice as Whisper heard it (never from typed seconds):
`@n6.start`, `@n6.end`, `@n6.w3` (start of word 3 of line n6, from 0), `@SNAP` (a named anchor), joined with + and -:
`@n12.end+0.8`, `@SLAM-JAM+0.1` (a length). Plain numbers are seconds.

## Fields
- `slug`, `title`, `kind` (original|remake), `light` (night|day), `fps`, `build_dir`, `out_dir`
- `voice.file`: the voice take (our own TTS). Creator audio never goes in the repo or the library.
- `lines[]`: `id`, `speaker`, `scene`, `text` (Devanagari as spoken), `delivery` (script direction, e.g. "low, slow"),
  `captions[]` (`dev` words as spoken, `roman` as shown; the chunks must cover the line's words exactly)
- `anchors {NAME: expr}`: named times in dependency order (no `@` needed here)
- `duration`: an anchor (e.g. `@END`)
- `captions.hold_after_s`: how long a caption stays after its last word (default 0.6, cut at the next caption)
- `picture`:
  - `shotpack`: library pack name; `params`: passed to the pack (e.g. `cards`, `flicker`, `reds`)
  - `shots[]`: `id` (from the pack's META.ids), `start` (anchor; 0 for the first), `lead` (s before start, default 0.12),
    `light` {`gain`, `ambient`, optional `filter`} (every night shot names its light), optional `override` {capY, vig, ...}
  - `hits[]` {at, amt, len} picture shake/flash; `no_captions[[a,b]]`; `keywords {line_id: [roman words in yellow]}`; `cap_y`; `fade_in`
- `sound`: levels are dB against the voice's speech level (median RMS inside lines)
  - `voice_fx[]` {line, echo [[delay_s, gain]], echo_lp}
  - `bed` {key, seed, rel, measure, tense[[a,b]], heart[[a,b]], drops[[at, len]], drop_db, thin_from, thin_to (optional end of the thin stretch), thin_keep, dips[{from,to,amt,fi,fo}]}
  - `room` {rel, gain, dips}
  - `motifs[]` {fn, from, to, every, jitter, floor, close_db, keys[[at, rel]]}
  - `events[]` {at, fn, args, rel, optional lp/hp/bp/gain/slice/reverse/fade_in, mix[layers], bus (fx|hits), note}
  - `hit_kinds {kind: [layers with offset, rel_add, bus]}`, `hits[]` {at, rel, kind}: the big hits; the last one is the loudest
  - `whoosh` {rel, lead, len, at[]}: the swell's peak lands `lead` s before each `at` (it starts len/2 + lead earlier)
  - `music[]` {file, at, until, through: cassette_speaker, slow[[t, rate]], wobble, open[4 times], rel, gain_env[[t, dB]], stem}
- `master` {lufs, tp}; `cover` {at, y, lines with *yellow*} (a hook frame from the first 25%, never the twist)
- `ship`: everything tools/ship_gate.sh needs beyond what build.py fills in (variety, key_words, pace_band, twist_t,
  cover_no_twist, listen_log, assets_used, creator_audio, reel_gate {night, max, gates, stem[], threat[[a,b]], holds, quiet, hit-windows})

## Outputs (build_dir)
timeline.json, times.json, spec.json, script.txt, picture.mp4, sfx.wav, mix_raw.wav, mix_m.wav, stems, sound_meta.json,
sheet.png (every shot), beats.png (every line start and hit), cover_frame.png, ship.json, build_times.json.
out_dir gets `<slug>.mp4` and `<slug>-cover.jpg`.
