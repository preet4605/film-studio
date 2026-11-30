---
name: film-studio
description: Make short films and 9:16 Reels entirely in code on this phone. It combines the code-video-studio 2D engine (canvas + ffmpeg, Hindi/any-language TTS with word timing, captions, mastering) with the Lemo-Opuscar library of 99 film styles (real STYLE.md rules read from a local clone; 12 styles render with Lemo's own engine). Use when the user wants a reel, short film, horror/explainer/story video, "make a video about X", a film "in <style>" (Found Footage, Whiteboard, Shadow Puppetry, Thermal Camera…), asks which styles exist, or wants a demo of a style.
---

# film-studio

One workflow for every film: **brief → style → tier → treatment → voice → look check → picture → sound → render → master → QA → posting kit.**

`$FS` = this skill's folder. `$LEMO_DIR` = the Lemo-Opuscar clone (default `~/lemo-opuscar`). The film's project folder is `films/<name>/` in the user's project (never inside `$FS` or `$LEMO_DIR`).

## 0. First run on a phone (once)
```bash
bash $FS/scripts/setup_phone.sh   # engine deps, edge-tts, Lemo clone, ARM64 headless Chrome + libs, chrome.sh
bash $FS/scripts/doctor.sh        # PASS/FAIL per tool; "WEBGL BROKEN" is expected on this phone (INFO)
```
If `doctor.sh` prints **WEBGL OK** (a PC/Mac with a GPU), every Lemo style can render with Lemo's own engine. Follow `$LEMO_DIR/AGENTS.md` directly, and use this skill only for voice, Reel defaults and posting.

## 1. Brief (one message, then don't come back with more questions)
Ask only what you can't decide: the topic facts, the language (default: the user's own), the length (Reels: 15–60 s), any material of their own (voice recording, logo, photos), and the style, if they haven't named one. Fill the rest with sensible defaults, then summarise the brief in 3 lines.

## 2. Style
- The user's own styles first: if `~/lemo-my-styles/README.md` exists, read it.
- Otherwise use `$LEMO_DIR/styles/README.md` (the full list) and `$FS/references/style-tiers.json` (tier per slug). Show the list in the user's language, suggest 2–3 that fit the topic, and link the gallery https://lemomo-ai.github.io/lemo-opuscar/.
- No library style fits, or the user wants "your own look": design one and write its rules in `films/<name>/LOOK.md` (palette, light, type, motion, sound) before drawing.
- ✦ styles (`needs: image-generation`) need an image generator: run `python3 $LEMO_DIR/core/image/gen_image.py --check`. Without one, say so and offer other styles.
- **Read `$LEMO_DIR/styles/<slug>/STYLE.md` in full.** It is fixed: keep every invariant. Never copy STYLE.md text into this skill or anywhere shared. The Lemo docs are CC BY-NC 4.0; using them to make the user's own films (commercial included) is allowed, redistributing them is not.

## 3. Tier: how this style is drawn here (see references/phone-notes.md)
- **A-native** (12): render with **Lemo's own engine**. The film is your own Lemo page in `films/<name>/` (Lemo mounts folders outside the library under `/@film/`), never the demo edited.
  1. Start from the 9:16 template, which already reads voice.py's `timeline.json` (captions with the spoken word highlighted, `TEXTS` for readcheck):
     ```bash
     cp $FS/templates/lemo-page/* films/<name>/ && mkdir -p films/<name>/fonts
     cp $FS/engine/fonts/NotoSansDevanagari-Bold.ttf $FS/engine/fonts/NotoSans-Bold.ttf films/<name>/fonts/
     ```
  2. AFTER the treatment, study the style's demo for technique: `$LEMO_DIR/styles/<slug>/demo/` (run its `tools/fonts.sh` from `$LEMO_DIR` if it has one; copy the fonts and helper modules you need into `films/<name>/`). Library helpers load by absolute URL, e.g. `import … from '/core/lib.js'`.
  3. Replace `drawWorld(t)` in `film.js` with the style's look. Demos are 16:9 with fixed 1920x1080 layout, so re-lay out for 9:16: the page takes its size from the viewport (`innerWidth/innerHeight`), so design in units of `s = W/1080` and keep text in the safe zone.
  4. Voice: `scripts/voice.py` writes `timeline.json` + `voice/voice.wav` straight into the film folder (Lemo's own tts.py/asr_check.py need Python 3.11, which isn't on this phone). Sound: build `audio/mix.wav` as in §8.
  5. Render with Lemo's tools (tested on this phone: 194 frames at 1080x1920 in 15 s):
     ```bash
     source $FS/scripts/lemo_env.sh          # phone default: chrome2d.sh (CPU compositing), LEMO_ANGLE=default
     D=$(realpath films/<name>)
     (cd $LEMO_DIR && node core/render/still.mjs $D 0.5 3 10 --size 1080x1920)    # → $D/stills/t_*.jpg
     (cd $LEMO_DIR && node core/render/readcheck.mjs $D --size 1080x1920)         # Lemo's reading-time check (stricter than ours: chars/15 + 1.5 s)
     (cd $LEMO_DIR && node core/render/video.mjs $D --fps 30 --size 1080x1920 --workers 2)   # → $D/out/video.mp4
     sh $LEMO_DIR/core/render/mux.sh $D/out/video.mp4 $D/audio/mix.wav $D/out/<name>.mp4 30   # −14 LUFS, true peak ≤ −1 dBTP
     ```
  Preview a library style: `bash $FS/scripts/lemo_still.sh <slug> 5`. Never use `LEMO_GPU=1` on this phone: back-to-back screenshots fail through SwiftShader.
- **B-port** (62) and **C-3d** (26): Lemo's demo needs WebGL, which is broken here. Build a **2D port** with this skill's engine: `films/<name>/scene.mjs` + `timeline.json` → `$FS/engine/scripts/render_and_lint.mjs`. Keep every STYLE.md invariant; translate the GPU techniques into 2D (references/phone-notes.md §Porting).
  - C-3d styles that are about the **camera or the medium** port well: backrooms (proven: `$FS/examples/found-footage-5s`), thermal-camera, dark-documentary, security-xray, one-bit-dither, tilt-shift.
  - Styles that are about **3D objects** (brick-toy, glass-product, lowpoly-island, lidar-survey, teardown, memphis-diorama, paper-popup) lose their point in 2D. Tell the user before starting, and offer a PC render or a close B/A style.

## 4. Treatment (before opening any demo code)
Write `films/<name>/TREATMENT.md`: 3 candidate structures, your choice and why, a beat sheet with times, the look in the style's terms, and the sound (follow the style's sound palette; many forbid a score). Follow `$LEMO_DIR/DIRECTOR.md` for story, rhythm and checks. Only then read `$LEMO_DIR/styles/<slug>/DEMO.md` and the demo, and only for technique, never its story or shots.

For short-form (Reels):
- A readable hook on screen in the first 0.3–1 s; the first spoken word by ~1.5 s.
- One engagement mechanic built into the film itself, e.g. a count-the-knocks game, a question at the end, a loop where the last frame matches the first.
- Safe zone: x 60–900, y 160–1560 of 1080x1920. The right edge and bottom are covered by Instagram's UI.

## 5. Voice (if spoken)
Write `films/<name>/script.txt`:
```
[SCENE hook suspense]
[KNOCK 3 visible]                 # = [CUE knock 3 visible]; kinds: visible | hidden | final
h1 | N | 0.30 | अगर रात तीन बजे कोई तीन बार दस्तक दे...
a1 | A | 0.30 | बेटा, वहाँ दो साल से कोई नहीं रहता।
w1 | W | 0.40 | आ रहा हूँ।
```
```bash
python3 $FS/scripts/voice.py --project films/<name> --min 52 --max 62 \
  [--voice N=hi-IN-MadhurNeural:+9%:-4Hz --voice A=hi-IN-SwaraNeural:+6%:-2Hz --voice W=hi-IN-MadhurNeural:-15%:-12Hz:whisper]
node $FS/scripts/check_timeline.mjs --project films/<name> --need-audio [--knocks 11]
```
- Too long? **Shorten the script.** Never push the narrator past about +10% or squeeze pauses: a rushed horror read was rejected in testing.
- Voices come from Microsoft Edge TTS (online, unofficial client). Tell the user: for monetised work, recording the script themselves or using a licensed TTS is safer. With their own recording, place lines by ear and keep script.txt for captions.
- Captions come out ≤ 2 lines × 42 chars and ≤ 15 chars/s, with word timings for highlighting.

## 6. Look check (before the long render)
Draw the scenes, then render key frames and look at them yourself:
```bash
node $FS/scripts/frames_at.mjs --project films/<name> --size 1080x1920 --sheet 0.5 3 10 25 45
```
Check against STYLE.md: palette, type, readable text (in the safe zone, never covered by pops or titles), and that every presence or detail the story needs is actually visible. In testing, a silhouette drawn black-on-black was invisible until it got a light behind it.

## 7. Picture (2D engine)
`scene.mjs` exports `VideoClock = { setTime(t), draw(ctx, width, height, timeline) }`; scale by `s = width/1080`. It must be deterministic: no Math.random/Date.now; use `mulberry32` from `$FS/engine/lib/widgets.mjs`. Reusable pieces (import relatively):
- `$FS/lib/fx2d.mjs`: film grain, vignette (with pulse), flicker, handheld (breath/tremor/fear/freeze), knock/cue jolt state
- `$FS/lib/captions.mjs`: word-highlight captions (Devanagari-ready), hook title, CEA-608 boxed captions
- `$FS/lib/vhs2d.mjs`: CPU VHS camcorder pass (jitter, chroma smear, AGC noise, dropouts, head-switch band, barrel, tear) on a low-res offscreen canvas
- `$FS/lib/osd_bitmap.mjs`: 5x7 bitmap font, camcorder REC/battery/clock/STOP OSD, title generator
- Engine widgets (`$FS/engine/lib/widgets.mjs`) and rules: `$FS/engine/ENGINE.md`, `engine/rules/*.md`, `engine/references/*.md`

```bash
node $FS/engine/scripts/render_and_lint.mjs --project films/<name> --draft   # 540x960@15, lint + crash-resumable cache
node $FS/engine/scripts/render_and_lint.mjs --project films/<name>           # 1080x1920@30
```
Run long renders in the background with a log. Android may kill them; rerunning resumes from the cache.

## 8. Sound
No downloaded music by default. Build `films/<name>/audio/mix.wav` with ffmpeg:
- One-shots and beds: `bash $FS/scripts/sfx.sh list` (knock_a/b/c, distant_knock, drone, heartbeat, hiss, stinger, roomtone, fluorescent, af_tick, tape_clack, tape_stop, tape_tear).
- Mix with `adelay` + `amix normalize=0`. Duck the beds under the voice (sidechaincompress). Silence before a scare must be **digital zero** (gate the final mix, after reverb tails).
- Set `"audio_file": "audio/mix.wav"` in timeline.json. Example: `$FS/examples/found-footage-5s/audio/build_audio.sh`.

## 9. Master + QA
```bash
node $FS/engine/scripts/master_and_qa.mjs --project films/<name> --lufs -14 --tp -1.5 --json
```
Then verify the delivered MP4 itself, not the intermediates:
- Extract frames at the key moments (hook, every cue, the reveal, the last frame vs the first).
- `volumedetect` the silence windows and the cue peaks.
- Captions inside the safe zone.
- ≤ 3 flashes/s.

For anything long, hand a read-only review to a reviewer if one is available. Report what was verified and what wasn't (nobody can listen to audio here, so say so).

## 10. Deliver
- Link the MP4 and a key-frame image.
- Write `films/<name>/POSTING.md`: caption, single ask, 3 hashtags, a pinned comment (e.g. the answer to the film's game) and quick replies. Use the `ig-caption` and `ig-human` skills when installed.
- Say which tier was used. For a 2D port, say plainly that it follows the style's rules but is not Lemo's own renderer.

## References
- `references/phone-notes.md`: what works on this phone, the tiers and porting recipes
- `references/lessons.md`: the mistakes already made once, don't repeat them
- `references/style-tiers.json`: slug → tier (from Lemo's MIT style.json metadata; regenerate with `node $FS/scripts/style_tier.mjs`)
- `$LEMO_DIR/AGENTS.md`, `DIRECTOR.md`, `TECHNIQUE.md`, `MY-STYLES.md`, `core/README.md`: Lemo's own guides (read in place)

Credits: the engine is code-video-studio (MIT, clean-room). Lemo-Opuscar by Lemomo (LemoLab), https://github.com/lemomo-ai/lemo-opuscar: code MIT, docs CC BY-NC 4.0, read from the user's clone and never bundled. Films made are the user's own.
