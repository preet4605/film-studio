---
name: film-studio
description: The all-in-one studio for code-made video on this phone or in a cloud session. Short films, 9:16 Reels, horror/explainer/story/anime films, fights and action (impact frames, aura, oners), 99 Lemo film styles, Hindi/Hinglish TTS with captions, Remotion (React) videos, sound (listen with earshot, SFX bank, music picking and edit, real soundtracks, mixing, mastering) and Instagram (reel scripts and hooks, captions, hashtags, viral research, posting plan, stories, carousels, comments, DMs). Use whenever the user wants to make, edit, score, review or post a video or reel, asks for a style, a sound or music decision, a Remotion composition, or anything for Instagram.
---

# film-studio

One workflow for every film: **brief → style → tier → treatment → voice → look check → picture → sound → render → master → QA → posting kit.**

**Token budget (read `references/production-loop.md` before any film over ~30 s or with more than one builder):**
reuse an existing pipeline/kit before writing code; review with one contact sheet per batch
(`bash $FS/scripts/contact_sheet.sh`), never one image per shot; send each builder its full fix list once;
resume builders instead of respawning; long logs go to a file and you read `tail`.

**Non-negotiables for any scripted video (details and checks: `references/direction-playbook.md`):**
1. Pass the pre-production gate (`production-loop.md` §5) on the shot list before building anything.
2. Telegraph intent before action; one idea per shot; HOLD → BURST → HOLD; at most 1 story fact per 4–6 s, else split into two episodes.
3. Hook at 0–1 s is a question; episodic: recap, name cards, ≤3 s title sting; muted-readable captions; cut on the beat.
4. Keep stakes/counters visible and consistent; ≤3 distinct, countable enemies; no long oners with small figures.
5. Depth: virtual camera with parallax, ground plane, contact shadows, character light pass, foreground occluders.
6. One grade per film (phase tints only), motivated key+rim light, lens kit, camera with weight, shot-variety quota.
7. One through-composed score on one grid, layered not spliced; dips ≤8 dB; outro continues the grid (`earshot-sound.md` §5, `scripts/score_check.py`).
8. Review real pipeline frames yourself (never stubs or "fixed" claims); motion/light checks measure the subject's pixels.
9. One owner per shot cache; cache keys hash helpers and assets.
10. Viewer test with 3–5 people before calling a cut done.

**Router (read only what the task needs; `$FS/modules/README.md` lists every module):**
| Task | Read |
|---|---|
| Film or Reel, any style (default workflow below) | this file §1–10 |
| Horror | §2 fake 3D + `references/horror-craft.md` |
| **Any scripted/storyboarded video** (anime, story reel, explainer, horror, music video, Remotion): shot list, hook, pacing, depth, look | `references/direction-playbook.md` (run its gate before any build) |
| Characters, fights, aura, power-ups | `references/anime-action.md` + `engine/anime/README.md` |
| Multi-shot film / several builders / token budget | `references/production-loop.md` |
| Music or SFX decision, listening, mix check | `references/earshot-sound.md` (tool: `modules/earshot/SKILL.md`) |
| Realistic soundtrack from licensed recordings | `modules/real-sound/SKILL.md` |
| Remotion (React) video | `modules/remotion/remotion-best-practices/SKILL.md` |
| Reel idea → hooks/script, caption, viral research, posting, comments, DMs | `modules/instagram/ig-*/SKILL.md` (see `modules/README.md`) |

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
- **Horror Reels: fake 3D is the default.** Read `references/fake3d.md`: pick an environment from `$FS/lib/envs3d.mjs` that this account hasn't used in its last 3 films, and vary the seed, camera presets and palette. Every film must look different.
- The user's own styles first: if `~/lemo-my-styles/README.md` exists, read it.
- Otherwise use `$LEMO_DIR/styles/README.md` (the full list) and `$FS/references/style-tiers.json` (tier per slug). Show the list in the user's language, suggest 2–3 that fit the topic, and link the gallery https://lemomo-ai.github.io/lemo-opuscar/.
- No library style fits, or the user wants "your own look": design one and write its rules in `films/<name>/LOOK.md` (palette, light, type, motion, sound) before drawing.
- ✦ styles (`needs: image-generation`) need an image generator: run `python3 $LEMO_DIR/core/image/gen_image.py --check`. Without one, say so and offer other styles.
- **Read `$LEMO_DIR/styles/<slug>/STYLE.md` in full.** It is fixed: keep every invariant. Never copy STYLE.md text into this skill or anywhere shared. The Lemo docs are CC BY-NC 4.0; using them to make the user's own films (commercial included) is allowed, redistributing them is not.

## 3. Tier: how this style is drawn here (see references/phone-notes.md)
- **A-native** (12): render with **Lemo's own engine**: own Lemo page in `films/<name>/` from `$FS/templates/lemo-page/`, then Lemo's still/readcheck/video/mux tools. Steps and commands: `references/lemo-native.md`.
- **B-port** (62) and **C-3d** (26): Lemo's demo needs WebGL, which is broken here. Build a **2D port** with this skill's engine: `films/<name>/scene.mjs` + `timeline.json` → `$FS/engine/scripts/render_and_lint.mjs`. Keep every STYLE.md invariant; translate the GPU techniques into 2D (references/phone-notes.md §Porting).
  - C-3d styles that are about the **camera or the medium** port well: backrooms (proven: `$FS/examples/found-footage-5s`), thermal-camera, dark-documentary, security-xray, one-bit-dither, tilt-shift.
  - Styles that are about **3D objects** (brick-toy, glass-product, lowpoly-island, lidar-survey, teardown, memphis-diorama, paper-popup) lose their point in 2D. Tell the user before starting, and offer a PC render or a close B/A style.

## 4. Treatment (before opening any demo code)
Write `films/<name>/TREATMENT.md`: 3 candidate structures, your choice and why, a beat sheet with times, the look in the style's terms, and the sound (follow the style's sound palette; many forbid a score). Follow `$LEMO_DIR/DIRECTOR.md` for story, rhythm and checks. Only then read `$LEMO_DIR/styles/<slug>/DEMO.md` and the demo, and only for technique, never its story or shots.

For short-form (Reels):
- Draft **3 distinct hook options** (different angles, not rewrites of one) before locking `script.txt`. Put a readable visual hook on screen at frame 1 (`0.0–0.3 s`) and land the first spoken hook clause within **`0–2 s`**.
- Write **on-screen text as a separate script**: `<= 6 words/card`, never duplicating long narration verbatim. Keep all cards/captions inside the safe zone (`x 60–900, y 160–1440` for primary text, `y <= 1560` max on `1080x1920`).
- One engagement mechanic built into the film itself (a planted rewatch clue, a count-the-cues game, an A/B question, or a seamless loop ending).
- For horror projects, read `references/horror-craft.md` before locking the beat sheet.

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
python3 $FS/scripts/lint_script.py films/<name>/script.txt --target 50
python3 $FS/scripts/voice.py --project films/<name> --min 52 --max 62 \
  [--voice N=hi-IN-MadhurNeural:+9%:-4Hz --voice A=hi-IN-SwaraNeural:+6%:-2Hz --voice W=hi-IN-MadhurNeural:-15%:-12Hz:whisper]
node $FS/scripts/check_timeline.mjs --project films/<name> --need-audio [--knocks 11]
```
- **Pre-TTS script hygiene (`lint_script.py`):** Run before `voice.py` (especially before spending Kalpa credits). Spell all numbers in Devanagari Hindi lines as spoken Hindi words (no raw `0-9`/`०-९` digits). Apply the Friend Test out loud: plain spoken phrasing, natural connectors (`क्योंकि`, `तो`), no cryptic 2–3 word AI trailer fragments or stiff textbook translations.
- Too long? **Shorten the script.** Never push the narrator past about +10% or squeeze pauses: a rushed horror read was rejected in testing.
- Voices come from Microsoft Edge TTS (online, unofficial client). Tell the user: for monetised work, recording the script themselves or using a licensed TTS is safer. With their own recording, place lines by ear and keep script.txt for captions.
- Captions come out ≤ 2 lines × 42 chars and ≤ 15 chars/s, with word timings for highlighting.

## 6. Look check (before the long render)
Draw the scenes, then render key frames and look at them yourself:
```bash
node $FS/scripts/frames_at.mjs --project films/<name> --size 1080x1920 --sheet 0.5 3 10 25 45
```
Check against STYLE.md: palette, type, readable text (in the safe zone, never covered by pops or titles), and that every presence or detail the story needs is actually visible. In testing, a silhouette drawn black-on-black was invisible until it got a light behind it.
For fake-3D films, also run `node $FS/scripts/look_check.mjs --video <draft.mp4> --slug <name> --env <env> --account <handle>`. 'too similar' means change the look before the long render. Record with `--record` after posting.

## 7. Picture (2D engine)
`scene.mjs` exports `VideoClock = { setTime(t), draw(ctx, width, height, timeline) }`; scale by `s = width/1080`. It must be deterministic: no Math.random/Date.now; use `mulberry32` from `$FS/engine/lib/widgets.mjs`. Reusable pieces (import relatively):
- `$FS/lib/scene3d.mjs`: fake-3D projector, scene primitives, painter-sorted flat shading; see `references/fake3d.md`
- `$FS/lib/atmos3d.mjs`: 3D light, fog, letterbox, iris, HUD and fear-meter passes; see `references/fake3d.md`
- `$FS/lib/envs3d.mjs`: the 6 horror environments, cameras and figure drawing; see `references/fake3d.md`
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
Listen with **earshot** before any sound decision or claim (pick tracks with `earshot rank`, find sections and beats with `earshot timeline --detail low`, SFX from its bank with `earshot sfx render`, verify the mix with `earshot timeline final.mp4 --cues cues.json` and `earshot sheet`). Recipe: `references/earshot-sound.md`. Multi-scene films: one continuous score, not spliced sections (`earshot-sound.md` §5, check with `python3 $FS/scripts/score_check.py`). Short beds: equal-power `qsin` crossfades, checked with `python3 $FS/scripts/join_check.py`.

No downloaded music by default (user-supplied tracks, e.g. Suno beds, are fine). Build `films/<name>/audio/mix.wav` with ffmpeg:
- One-shots and beds: `bash $FS/scripts/sfx.sh list` (knock_a/b/c, distant_knock, drone, heartbeat, hiss, stinger, roomtone, fluorescent, af_tick, tape_clack, tape_stop, tape_tear).
- Mix with `adelay` + `amix normalize=0`. Duck the beds under the voice (`sidechaincompress`).
- **Pre-scare tension hush (no digital-zero splice):** Never chop the master bus to `-inf dB` (`volume=0`) or freeze video drift dead still — a `0 ms` mute gap followed by full ambience snapping back sounds and looks like two separate clips stitched together. Instead, let stinger reverb decay naturally (`0.6–0.9 s` echo/fade), keep roomtone/hiss unbroken, dip the drone bed smoothly (`-10` to `-12 dB` super-Gaussian envelope), and taper the final `0.3–0.5 s` tail cleanly to the loop boundary.
- Set `"audio_file": "audio/mix.wav"` in timeline.json. Example: `$FS/examples/found-footage-5s/audio/build_audio.sh`.
- Cutting to a song: put it at `films/<name>/audio/song.mp3`, run `python3 $FS/scripts/beats.py --project films/<name>` (writes `beats.json`: bpm, beats_s, downbeats_s, hits_s; stdlib + ffmpeg only), place every `timeline.json` cut on a beat or hit, and verify with `node $FS/scripts/check_cuts.mjs --project films/<name>`.

## 9. Master + QA
```bash
node $FS/engine/scripts/master_and_qa.mjs --project films/<name> --lufs -14 --tp -1.5 --json
```
Then verify the delivered MP4 itself, not the intermediates (`bash $FS/scripts/contact_sheet.sh -o review.png --video out.mp4 --every 2` gives the whole film in one image):
- Extract frames at the key moments (hook, every cue, the reveal, the last frame vs the first).
- `volumedetect` the tension-hush windows (verifying a quiet dip with living roomtone, not `-inf dB` dead mute) and the cue peaks.
- Captions inside the safe zone.
- ≤ 3 flashes/s.

For anything long, hand a read-only review to a reviewer if one is available. Report what was verified and what wasn't. Audio: say what earshot heard and measured, and that a human ear still decides.

## 10. Deliver
- Link the MP4 and a key-frame image.
- Write `films/<name>/POSTING.md`: caption, single ask, 3 hashtags, a pinned comment (e.g. the answer to the film's game) and quick replies. Lint it with `python3 $FS/scripts/lint_script.py --caption films/<name>/POSTING.md` (use `--fix` to strip invisible junk/em-dashes safely; never run English-only `ig-human` `humanize.py` on Devanagari text because it strips `U+200C`/`U+200D` conjunct joiners). If `POSTING_WORKFLOW.md` exists in the project root, follow it for multi-account posting: one original film per account, never the same video or a lightly edited copy (Instagram detects those and gives the copies 0 reach); to share one film across profiles use a Collab post made in the IG app.
- Say which tier was used. For a 2D port, say plainly that it follows the style's rules but is not Lemo's own renderer.

## References
- `references/fake3d.md`: the fake-3D horror workflow, 6 environments, look targets, variety gate and draft render
- `references/look_registry.json`: the record of recent films' looks, used by the variety check
- `references/horror-craft.md`: rotating scare types, horror camera grammar, look bible, and Hindi/Reel pacing rules
- `references/phone-notes.md`: what works on this phone, the tiers and porting recipes
- `references/lessons.md`: the mistakes already made once, don't repeat them
- `references/direction-playbook.md`: clarity, hook, pacing, depth/2.5D, cinematic and music-continuity rules, each with a check
- `references/production-loop.md`: token budget, builder brief, failure checklist, pre-production gate, viewer test, pipeline shape
- `references/anime-action.md`: fight/aura/impact direction for character films (engine: `$FS/engine/anime/README.md`)
- `references/earshot-sound.md`: pick, arrange, SFX, continuous-score recipe and verify sound with earshot
- `references/lemo-native.md`: tier A-native steps (Lemo's own renderer)
- `modules/README.md`: earshot, real-sound, Remotion (14) and Instagram (13) modules, with sources and licences
- `references/style-tiers.json`: slug → tier (from Lemo's MIT style.json metadata; regenerate with `node $FS/scripts/style_tier.mjs`)
- `$LEMO_DIR/AGENTS.md`, `DIRECTOR.md`, `TECHNIQUE.md`, `MY-STYLES.md`, `core/README.md`: Lemo's own guides (read in place)

Credits: the engine is code-video-studio (MIT, clean-room). Lemo-Opuscar by Lemomo (LemoLab), https://github.com/lemomo-ai/lemo-opuscar: code MIT, docs CC BY-NC 4.0, read from the user's clone and never bundled. Films made are the user's own.
