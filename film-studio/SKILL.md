---
name: film-studio
description: Make short films and 9:16 Reels entirely in code on this phone. It combines the code-video-studio 2D engine (canvas + ffmpeg, Hindi/any-language TTS with word timing, captions, mastering) with the Lemo-Opuscar library of 99 film styles (real STYLE.md rules read from a local clone; 12 styles render with Lemo's own engine). Use when the user wants a reel, short film, horror/explainer/story video, "make a video about X", a film "in <style>" (Found Footage, Whiteboard, Shadow Puppetry, Thermal Camera…), asks which styles exist, or wants a demo of a style.
---

# film-studio

One workflow for every film: **brief → asset search → style → tier → treatment → voice → look check → picture → sound → render → master → strict self-review → posting kit.**

**Standing rules (from the user, Dec 2026). They apply to every film and override older defaults in this skill:**
1. **Reuse assets first.** Before drawing anything, search `$FS/assets/INDEX.json` and reuse what fits; build only what is missing; add every new asset back with tags (§1b, `references/asset-library.md`).
2. **Night = lights off.** Every night/indoor-dark shot has a named light source, blue moonlight key, at most one motivated warm source, shadow pools, black corners, heavy vignette, crushed blacks, ~40–50 mean luma with contrast. A room-lit night frame fails review (§6b, `references/lights-off.md`).
3. **Emotion lives in the spoken text.** Kalpa has no emotion control: write the delivery cue into the narration so it sounds natural read aloud ("धीमी आवाज़ में दादी ने बोला…"). Same for Speechify (style tags are ignored).
4. **Sound: drop, then hit.** Before each key line or scare, the bed falls near silence for 0.5–0.8 s, then the line lands on a low hit. Contrast, not loudness (§8).
5. **Strict self-review before anything is shown:** contact sheet every 2 s + frames at every beat, earshot measure/critique on the final file, fixes, then delivery. Say what was heard vs only measured (§9b).
6. **Scripts:** every script different from the last ones, an engagement twist with a new mechanism each time, trending memes only with a dated source (§4b and the horror bible).
7. **Fake 3D and cinematic in every shot** (parallax, occluders, camera moves, fog, light shafts, grain, shake on scares). Never a flat reel.
8. **Remakes:** the creator's audio stays bit-exact and untouched, every visual is new, no creator frames. That audio never goes into the asset library.
9. **Instagram caption = one human line + 3 hashtags.** 1–8 words, casual Hinglish in Roman script, usually one emoji, like "jwab matt dena 💀" or "voh mummy na huyi toh 💀". Then exactly 3 hashtags. No sentences, no story recap, no slop words (§10).
10. **Every reel ships with its best thumbnail, and it never spoils the twist** (user rule, Dec 11: "Thumbnails should not spoil the twsit"; §10).
12. **Scripts follow the writing bible in `writing/`** (`writing/BIBLE.md` + LESSONS, REFERENCES, PICKS, RESEARCH; copies of the channel memory files as of Dec 14 2026, the script routine reads the memory versions). `references/love-reference-reels.md` is study notes only, not writer rules.
11. **Ship gate, no exceptions.** Before hosting a reel or writing POSTING.md, write `<reel>/ship.json` (copy the fields from `/root/work/bore2/ship.json` or `references/ship-gate.md`) and run `bash $FS/tools/ship_gate.sh <reel>/ship.json --push`. It checks script, voice (Whisper per line, key words, pace), caption sync to heard words, picture, sound, cover, Instagram caption, review files, library (auto-registers new drawing/sound code, syncs the durable copy, pushes) and rights/keys. Any FAIL = not shippable: fix and rerun. Paste the gate's full table and its `SHIP GATE:` line in the reply that hands the reel over. A reel without a pasted PASS is not finished.
13. **Fix every issue a check finds** (user, Dec 16: "Always fix the reel so the things you encounter while checking issues each time"). Frames, earshot (minor items too), Whisper sync, luma, LUFS, ship gate, captions, cover: each finding is fixed in the reel and re-checked until it passes, never only reported. The only exception is a deliberate stop-down inside a designed drop, and the listen log names it.
14. **Surgical edits and surgical renders** (user, Dec 16: "Why not use surgical edit and surgical render ?"). A fix re-renders only the shots it touches: `node $FS/engine/plan/render.mjs <build> --only S12,S18` re-renders those shots and re-joins `picture.mp4`. A sound-only fix re-mixes and re-muxes onto the existing picture: `python3 $FS/engine/plan/build.py <plan.json> --skip timeline,picture`. A picture-only fix skips the voice re-hear: `--skip timeline,sound,master`. Render the whole reel only for a change that touches every shot (a global grade, grain or dither), and say so in the status.
15. **Never blurry, never pixelated** (user, Dec 16: "Make sure the videos you generating doesn't feel blurr, pixelated"). Full 1080x1920 canvas; depth blur only on background and foreground layers, never on the whole frame or the subject; light fine grain (engine default: 1-px tiles at 0.045, the old 3x-stretched tiles read as mush); the night LUT lift is dithered so stretched shadows don't band; per-shot x264 High crf 20, slow, aq-mode 3, capped at 3.5 Mbps (about 35 MB for a 90 s reel; user, Dec 16: "Why video size is near 80MB ? Make it smaller without sacrificing quality"), delivery copied, or re-encoded once at the same settings when the shots came from an older render. Measured: a 2.6 Mbps cap (26 MB) blocks dark night shots, so never go under 3.5; crf 17 filled the 95 MB budget (73-91 MB) for no visible gain. The ship gate's "sharp, not blocky, not banded" row (`scripts/sharp_check.py`, per shot against the posted Shamshan v5) must pass; a failing shot is fixed and re-rendered alone.
16. **Horror is dark, whatever the slot** (user, Dec 16: "it's day night when it needs to be night and feel scary. So now add the fixes in skill if video is horror then use dark not light"). Every reel of this skill is horror unless its plan says `genre: 'not-horror'`. A horror reel is lit like rule 2 in every shot: the DAY slot (10 AM / 4 PM) changes the story type (calm, ordinary family, a strange rule), never the light. A daytime scene in a horror reel is shot dark anyway: curtains drawn, a storm, a power cut, dusk, a dim bathroom tube, one window as the only key. Enforced: `build.py` forces plan light to night and stops before rendering on any shot with no grade (`{'skip': True}`, the old DAY preset); after the picture it stops if any shot's median luma is over **60** or the shots' median is outside **40-55** (Neend ka jhatka's shots that read right sat at 26-58; the Dec 16 DAY-slot reels went out at 104-218, night scenes inside them at 150-197). The ship gate runs `reel_gate.py --night` for horror and fails "horror is dark (every shot <= 60)". A deliberate flash (lightning, a phone screen filling the frame) goes in plan `luma_exempt: {S7: 'lightning'}`. Horror plans therefore need `--threat` windows like any night reel.
17. **Every character is drawn whole** (user, Dec 16: "many places characters body is Missing"). Cause: packs drew people from loose parts (a lone `drawHead` on a pillow or a white slab, a lone `drawHand` mitten with no arm, `drawCharacter` whose torso stopped at y 720 mid-frame because `drawBody` had no legs, legs or a torso drawn by hand with nothing joining them). Now: `drawBody` draws legs and feet (saree: a skirt to the ankles; `legs: false` only when a desk or bed covers them), `drawArm(ctx, x0, y0, x1, y1, w, {sleeve, skin, pose, item})` draws a sleeve from a shoulder or a point off the frame edge to the hand (use it for every hand), `drawSleeper(ctx, c, x, y, scale, {blanket, len, rot, armOut})` draws a person asleep under a blanket. Draw people only with these kit functions, never with hand-made limbs, because the audit sees only the kit. `render.mjs <build> --chars` (run by `build.py` before the picture render, ~10 s, and by the ship gate) draws 3 frames per shot and fails on any lone head, lone hand, body ending mid-frame or person who is drawn early in a shot and not later (vanished). A crop that is on purpose (a face in a mirror shard, a photo frame, a close-up of the eyes) goes in plan `crops: {S4: 'faces inside the glass shards'}`. Then look at `build/chars_sheet.png` (red rings = undeclared, yellow = declared) and write `build/characters.md`, one line per shot with people saying who is seen whole; the gate wants it newer than the sheet and naming every such shot.
18. **Pass the gate on the first render** (user, Dec 16: "keep skill up-to-date so builder don't get stuck in loop fixing"). Order and defaults that came out of the Neend/Jinn loops:
    - Voice first: after assembling, `python3 $FS/engine/plan/build.py <plan.json> --skip picture,sound,master,cover,review` (writes timeline.json and ship.json in about a second when the voice is unchanged), then `bash $FS/tools/ship_gate.sh <build>/ship.json --stage voice` (Whisper on the stem only), all before any picture. A key word Whisper mishears (Speechify said पायल as पाइल/पाहल) is re-voiced then, not after a 9-minute rebuild; try 3-4 spellings or comma/ellipsis variants in one voice job and keep the take Whisper hears right. If a clean reference voice (Edge Madhur) is heard the same wrong way, it is Whisper's spelling: list it in ship `key_heard_as`, never a real mispronunciation.
    - Anchor every timed sound or shot to a line (`@l38.start-0.2`), never a bare second: a re-voiced line moves everything after it.
    - Night grade: the right lutGam depends on the art (0.92 left medians near 7-22; 0.6 left the moonlit bedroom kit at 64-68 in नींद का झटका, 0.78 put it at 43-48; छिपकली's pale plaster wall needed 1.3-1.5, and warm memories/morning shots stay near 0.9-1.0). Tune it BEFORE the full render: after the timeline stage run `python3 scripts/night_stills.py <plan.json>` (stills at 25/50/75% of each shot, the gate's per-shot median and black %, ~20 s) and change lutGam per shot until every threat shot reads median 40-59, black <= 25%. `build.py` still prints the night luma check after the picture.
    - Light stutter sound: the night grade flickers the light in the 0.6 s before each `params.scares` time; `build.py` now adds a quiet tube buzz and four stutter ticks there for night plans (`sound.flicker_sfx: false` turns it off). Without them earshot hears each stutter as a cut with no sound (11 NO HIT in नींद का झटका).
    - Still frames (Dec 16): `build.py` prints a still check right after the picture (reel_gate's measure: more than 1 s with no change outside the plan's holds fails the gate). A clock card, a face under a sheet or a VS card held still each cost a 15-minute gate run; every held shot gets a breath, a drift or a ticking hand, and only that shot is re-rendered (`render.mjs --only Sx`).
    - A sound-only re-mix (`--skip timeline,picture`) keeps the review stage, so sheet.png/beats.png stay newer than the video for the gate; then re-run earshot and update listen.md for real (never touch file times).
    - Scan / thermal / UI screens at night: a near-black background (#06041a) reads as 50-70% black and fails the threat-shot rule however you grade it. Paint the cold background a dark violet-grey (#221c48, panels #302868) and grade it at lutGam ~0.55: it still reads as a dark thermal screen.
    - Sound defaults now: stereo on (bed 3.6, room 2.5; `'stereo': False` for mono), morning/relief thinning keeps 0.85 of the bed (music must stay in >= 62% of earshot windows), whooshes at -12 to -14 into every cut, master ends in a 4x-oversampled true-peak limiter and `build.py` re-masters if the mp4 is over -1.0 dBTP after AAC. The gate's loudness target follows the plan's `master.lufs`.
    - Gate fields: `threat` windows only where the threat is on screen at night (a daylight proof shot is not one); `variety.format` says honestly what the telling is; delivery marks `(low)`, `(Dadi, low)`, `(…, whisper)` count as voice cues (spoken <= 4, LOW <= 8, WHISPER <= 2).
    - Camera: no full-frame motion blur for speed (it fails the sharp check); sell a whip or fall with the camera move and a whoosh. Keep push-ins under about 1.2x over a shot; a 1.5x push on a 1.2 s shot read as a soft scroll.
    - Where the time goes (Jinn, 88 s, 4 cores, Dec 16): timeline 268 s when the voice changed (full Whisper; about 1 s when it didn't), picture 234 s (21 shots, 4 workers, x264 slow per shot), sound 14 s, master 4 s, mux 2.5 s (copy; the old second re-encode took 100-136 s and blocked the grain), gate 6.5 min first run and under 2 min with its transcript cached. So: re-voice before the picture, re-render only changed shots, never re-encode the delivery.
    - One Whisper job at a time in a 15 GB container (gate, timeline re-hear, voice picks): two at once get killed.
    - Draw the shots while the voice is still being voiced (Dec 16): `python3 $FS/engine/plan/build.py <plan.json> --draft --skip picture,sound,master,cover,review` writes a timeline from each line's `plan_t`/`pause` (else 2.65 w/s), so `render.mjs <build> --check` and `--stills t1,t2 --sheet s.png` work before any audio exists. Rebuild without `--draft` once `voice.wav` is assembled; `--skip timeline` reuses an existing timeline.json.
    - Voice jobs: `voice-remote.sh` keeps one blob-less, single-branch cache per branch (fixed Dec 16; the old shared cache cloned every branch and stalled). The job pushes `voice job:`/`voice-out:` commits to your branch, so `git fetch` and merge before you push skill fixes. `pick_takes.py` reads `lNN_t*.wav` when any exist and then ignores the plain `lNN.wav`: link the first take as `_t1` beside the retakes.
    - Speechify drops or clips a short first word (ताकि, पापा, होंठ) and the word after a long vowel (सिकुड़े); 2-word lines like "पहला नियम।" come back mumbled even with `...` variants (Whisper 0.38). Voice a 2-word line joined to the next line (`पहला नियम। कमीज़ भारी लगे...`) and cut the take at its longest inner silence into `lNN_tK.wav` + `lMM_tK.wav`; Speechify says short words clearly only inside a longer sentence. A dropped first word (`ताकि`, `पापा`) comes back with a lead-in variant (`बस ताकि...`). Spelling-only misses (नीम्बू, प्रिज, सुभा) are Whisper's: list them in `key_heard_as`.
    - Whoosh timing (Dec 16, Raat ke kapde): a whoosh is a swell that peaks at half its length; `sound.py` now lands that peak `lead` s before each `at`. Earshot's "NO HIT" on an in-shot change (a card swap, a frame that changes inside a shot) is fixed with a small event at that moment (`tick`/`thud` at -16), not by moving the cut.
    - Numbers (Dec 16, Nimbu l51): Whisper writes "पाँच सौ" as "500". `ship_gate.py` and the timeline now spell heard digits out in Hindi before matching, so write numbers in words in the script and never re-voice a line for this.
    - A line timed below 0 s (an unheard first word placed before the next heard one) once made `sound.py` slice an empty span, VREF went NaN and the whole mix came out silent while the build said "built". The timeline now clamps word times to >= 0, `seg_rms` never returns NaN, and `sound.py` refuses to write a mix with NaN/inf samples. If a build's `sound:` line shows NaN, stop there.
    - Avoid a 35-minute re-hear: the timeline re-hears the voice when `voice/voice.wav` is newer than `build/voice16.wav`. After copying or touching the voice without changing it, set its time back (`touch -d "<earlier time>" voice/voice.wav`).
    - Run the full gate in the background with `python3 -u scripts/ship_gate.py <ship.json> > gate.log` (HEARD_DEBUG=1 prints each Whisper window), never through `| tail`: a pipe shows nothing until the end, and a `timeout` kill loses everything.
    - Sound pass speed (Dec 16, Nimbu): `sound.py` measured every event's loudest 400 ms with `np.convolve` against a 19,200-sample box, O(n*w): one re-mix took 20 min. It now uses an FFT box mean (same numbers): 9 s. A sound stage over a minute means something in it is O(n*w) again: fix it, don't wait it out.
    - Key words at speed (Dec 16, Nimbu l34/l37/l41): at tempo 1.35 a short line's key or rare word gets mushed and Whisper hears another word ("नींबू" as "निल्बू"/"पूम्बू", "छत से" as "चाट से") though the raw take is clear. Put `"key_words": [...]` (the plan's key words) in the voice cfg: `assemble_multi.py` then speeds those lines only to `key_tempo` (default 1.15) and takes the extra length out of the pauses around them (`keep_time`), so later lines and shots don't move. For one rushed line set `"tempo": 1.1, "keep_time": true` on it. Hear the line's own span alone before rebuilding. The gate also splits hyphenated key words ("नींबू-मिर्ची" is checked as "नींबू" + "मिर्ची", since Whisper writes two words); list near spellings under `key_heard_as` by part.
    - One Whisper at a time, and nothing heavy beside it: `pick_takes`, the timeline re-hear and the full gate each load an 8 GB model; a Whisper job beside a 2-worker render or another Whisper job was killed for memory twice on Dec 16 (exit 137). Queue them.
    - Music presence (earshot "major" under 62%): a calm bed 16 dB under the voice can drop out of earshot's music detector for 5-10 s spans. Set `bed.rel` -14.5 (still 14-15 dB under the voice) when the critique says music presence is low; the drops before hits stay.
    - Gate paths (Dec 16): `listen.md` and `GATES.md` sit next to the mp4 in `out_dir`; `build.py` now writes them into ship.json as absolute paths (they used to resolve in the build dir, so the gate said "no listen log" with the log written). A DAY plan's `reel_gate: {'night': False}` is skipped, not passed as `--night False`.
    - POSTING.md is part of the gate (Reel URL, Cover URL with the raw.githubusercontent hosting path, `Caption:`, `Hashtags:` with exactly 3, `is_ai_generated`): write it before the full gate, with the URLs the files will have once pushed. A new shot pack needs an `assets/INDEX.json` entry with a 360x640 `thumb.jpg` (a scare frame from the reel) before the gate.
    - Character kit names (Dec 16, wrong names crash `--check`): mouths `frown grin neutral open scream smile talk` (assets/kit/chars.mjs mouth(); `round`, `worried`, `angry` are brows-only words and draw no mouth) (no `flat`, `grit`, `o`); hair `bald_white braid bun_white curly open_long shaved short` (no `long`); `sweat` is an array of `[x,y,s]`; set `mustacheColor` (default white); the font has no `→` glyph, write "से".

**Token budget (read `references/production-loop.md` before any film over ~30 s or with more than one builder):**
reuse an existing pipeline/kit before writing code; review with one contact sheet per batch
(`bash $FS/scripts/contact_sheet.sh`), never one image per shot; send each builder its full fix list once;
resume builders instead of respawning; long logs go to a file and you read `tail`.

**Modes:** horror → §2 fake 3D + `references/horror-craft.md`. **Character / anime action films (fights, aura,
power-ups)** → `references/anime-action.md` + the engine `$FS/engine/anime/` (impact frames, fight rigs, aura,
held close-ups, camera FX, physics, satsuei). **Any music or SFX decision** → `references/earshot-sound.md`.

`$FS` = this skill's folder. `$LEMO_DIR` = the Lemo-Opuscar clone (default `~/lemo-opuscar`). The film's project folder is `films/<name>/` in the user's project (never inside `$FS` or `$LEMO_DIR`).

## 0. First run on a phone (once)
```bash
bash $FS/scripts/setup_phone.sh   # engine deps, edge-tts, Lemo clone, ARM64 headless Chrome + libs, chrome.sh
bash $FS/scripts/doctor.sh        # PASS/FAIL per tool; "WEBGL BROKEN" is expected on this phone (INFO)
```
If `doctor.sh` prints **WEBGL OK** (a PC/Mac with a GPU), every Lemo style can render with Lemo's own engine. Follow `$LEMO_DIR/AGENTS.md` directly, and use this skill only for voice, Reel defaults and posting.

## 1. Brief (one message, then don't come back with more questions)
Ask only what you can't decide: the topic facts, the language (default: the user's own), the length (Reels: let the story set it; this account's horror reels run 60–110 s, and a longer one is fine when every beat earns its time), any material of their own (voice recording, logo, photos), and the style, if they haven't named one. Fill the rest with sensible defaults, then summarise the brief in 3 lines.

## 1b. Asset search (before treatment)
```bash
python3 $FS/scripts/assets.py search "<words: character, room, prop, mood, night/day>"   # reads $FS/assets/INDEX.json
```
Reuse every hit that fits (characters with their expression variants, rooms in day and lights-off versions, props, light/fog/FX layers, camera moves, SFX, our own BGM beds, caption styles). Build only what is missing, then add it back: `python3 $FS/scripts/assets.py add --type character --name <n> --tags "..." --from <reel> --path <file> [--thumb <png>]`. Rules and layout: `references/asset-library.md`. Never add a remake creator's audio or frames.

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

### 4b. Script rules (horror)
Read the writing bible first (`research/horror-writing-bible.md` in the project; channel copy `scripts/BIBLE.md`). In short:
- No two scripts alike: rotate subgenre, format and ending; a folk myth at most 1 script in 3; not only local myths; take risky, crazy ideas when they score well. No generic or AI-slop stories.
- Every original has an engagement twist like the "Teesra step" part 2: list the last 5 twist mechanisms in the notes and pick a new one (the scary one is the protector, narrator is the thing, the viewer's own screen, time already passed, rule was a trap, proof object, helper is the entity, the count was the summoning, the safe place is the source…). Correction, Dec 14: the old "wrong protector / the ally takes you" reading of Love's Stree vs Valak reference was a muted-viewing mistake; with sound, the scary protector SAVES you (see `references/love-reference-reels.md`, reference only).
- End on a line people want to argue about, not a "comment below" ask. No "Part 2" on end cards.
- Trending memes only if one truly fits and a dated web source from the last 14 days shows it trending in India; write the source and date in the notes.
- After every studied or finished reel, add its lessons (hook, structure, twist, pacing, what to steal or avoid) to the bible.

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
- **Pace for originals is 1.3x (Love, Dec 11 2026: "This are too slow make the speed of video 1.5x", then "1.3x would be good ig").** Build at that pace natively, never by speeding up a finished video: measured on the approved 1.3x Dhund FM and Parchhai: about 3.5 words/s inside lines and 3.25 words/s overall (was 2.7). Check the built timeline against those numbers and adjust tempo until it matches, line gaps × 0.65, and the picture and captions timed from the 1.3x voice timeline. Per engine:
  - Speechify: wrap each line in `<speak><prosody rate="+30%">…</prosody></speak>` (combine with any existing rate: −12% becomes +14%).
  - Fish (coordinator): `prosody.speed` 1.3 in the call.
  - Kalpa: no speed control; give each line `"tempo": 1.3` (Kiara needed about 1.4 to reach 3.5 words/s) in the assembler config (`scripts/assemble_multi.py`, atempo keeps pitch) or `rate: 1.3` in a directed job.
  - Edge fallback: rate +10% (the old −15% × 1.3).
  - Assembler config for originals: `"tempo": 1.3, "pause_scale": 0.65`, then a whisper or slow ending line may keep its own lower tempo (about 1.1) so it still lands.
  - Script length: plan with 3.25 words/s overall, so a 300-word script runs about 92 s with gaps, plus drops and the end hold.
  - Remakes and remasters keep the creator's audio at 1.0x, untouched.
- Too long even at 1.3x? **Shorten the script** rather than speeding past 1.3x.
- **Voice engines, in order** (details `VOICE_DIRECTION.md`):
  - **Narrator voice: a paragraph per call, Kalpa first (Love, Dec 16 2026: "why not use kalpa for faster voice or edge tts").** Never voice line by line with open-ended retakes again; that loop cost most of a morning.
    1. `python3 scripts/para_voice.py make <script.txt> <jobdir> --id <id> --voice Aman --para 6` (about 6 lines per call, a break before a long pause), then `bash scripts/voice-remote.sh <jobdir> <outdir> --branch <your branch>`. Dec 16: 42 lines in 10 calls took 1 min 37 s (नींद का झटका) and 9 calls 2 min 35 s (छिपकली), against a 2-minute Speechify job plus a Whisper pick per line and retakes.
    2. `para_voice.py split <script.txt> <outdir> <takes> --jobdir <jobdir> --key-words a,b,c` hears each paragraph once with Whisper and cuts every line at the quietest point between lines into `<lid>_t1.wav`, scored like the gate (word match, key words). About 5-7 min a reel. Lines under 0.8 or missing a key word go to `retake.txt`. A line Whisper hears with more than one extra word (Kalpa sometimes reads a short line twice: Dec 16 "मम्मी तोड़ती थीं" came back doubled at 3.3 s and still matched every word) is scored down and goes to retake too; also glance at a short line's take length. "रील" at a line end came back clipped ("री", "डील") from Kalpa in both day reels; one retake fixed it.
    3. Before retaking a key-word miss, hear that word from a second engine: if Speechify comes back with the same spelling, it is Whisper's spelling of a clear word, not a bad take (Dec 16: "झटका" is written "जटका", "पूँछ" is written "पूँच", from Kalpa and Speechify alike). Pass `--heard-as 'झटका=जटका'` and put the same list in the plan's `key_heard_as`; re-voice only a real mispronunciation.
    4. Real misses: `para_voice.py retake ... --lines l03,l17 --takes 2` (one Kalpa job, at most 2 retakes per line, the cap), then `para_voice.py score`. A line still failing after 2 retakes goes to Edge TTS (Madhur, `edge-tts-proxy-test.py` for the proxy CA), never a third Kalpa retake.
    5. `para_voice.py cfg <script.txt> <takes> <cfg.json> --tempo 1.35 --pause 0.7 --low ... --whisper ... --key-words ...`, then `assemble_multi.py`. The key words in the cfg keep those lines at 1.15 (see Key words at speed).
    Kalpa emotion rule still holds: the delivery cue is written into the spoken text. Whisper and earshot gates are unchanged. Kalpa voices: Aman (deep male, doomsday), Arjun; whispers are LOW/WHISPER gain in the cfg, not a separate voice.
  - **Narrator: same-line test every reel** (user: "dont always use the one voice provider since we have three", "Use best according the video"). Voice the same 1–2 lines in Kalpa, Speechify and Fish, score each (Whisper word accuracy, words/s at the 1.3x pace, f0/depth by ear with earshot), pick the best fit for that reel. Fish Audio "Deep Horror" (`faa5fe03240642f28593f994a022712c`, s3-pro) is good for horror narration but runs only through the Fish connector in the coordinator session (threads don't have it); free plan ≈ 8,000 credits a cycle, 500 bytes a call.
  - **Characters:** Kalpa (`kalpa-tts-1`) through GitHub Actions: write `voice-jobs/<job>/lines.json`, run `bash scripts/voice-remote.sh <jobdir> <dest> --timeout 900` (repo secret `KALPA_API_KEY`; mode `directed`).
  - **Deep male alternative:** Speechify `simba-3.5`, `hi-IN` (voices shlok, kathan; abhay/aditya/alok older) through the same workflow, mode `speechify` (repo secret `SPEECHIFY_API_KEY`). Never slowed (slowed SSML takes were rejected); originals run at 1.3x (see Pace). SSML `prosody` and `break` work; style/emotion tags are ignored, so emotion goes in the text.
  - **Fallback:** Edge `hi-IN-MadhurNeural` (rate +10% for the 1.3x pace, pitch −8 Hz) when credits run out.
  - Never print, log or commit an API key; the workflow reads keys from repo secrets only.
- **Emotion cue in the text (Kalpa and Speechify):** put the delivery into the spoken line itself so it reads naturally, e.g. "धीमी आवाज़ में दादी ने बोला, …", "उसने काँपती आवाज़ में कहा…". Never English bracket tags on Hindi lines.
- With the user's own recording, place lines by ear and keep script.txt for captions.
- Captions come out ≤ 2 lines × 42 chars and ≤ 15 chars/s, with word timings for highlighting.

## 6. Look check (before the long render)
Draw the scenes, then render key frames and look at them yourself:
```bash
node $FS/scripts/frames_at.mjs --project films/<name> --size 1080x1920 --sheet 0.5 3 10 25 45
```
Check against STYLE.md: palette, type, readable text (in the safe zone, never covered by pops or titles), and that every presence or detail the story needs is actually visible. In testing, a silhouette drawn black-on-black was invisible until it got a light behind it.
For fake-3D films, also run `node $FS/scripts/look_check.mjs --video <draft.mp4> --slug <name> --env <env> --account <handle>`. 'too similar' means change the look before the long render. Record with `--record` after posting.

**Measure before the full render (Dec 16 lessons, plan engine):** `node engine/plan/render.mjs <build> --stills <mid of each shot> --sheet out.png --cols 12` takes about 30 s; read each still's median luma and the duration-weighted median. Fix these on stills, not after a 4-minute render and a gate run:
- (Replaced Dec 16, user: "if video is horror then use dark not light".) Horror reels have no bright DAY look any more, so the old day rule (whole-reel median >= 110, a dark place as a warm shade at 95-130) is gone; see rules 16 and 17. Still true: a near-black cavity with no edge light hides the threat, so keep the creature readable with a rim, eyes or one motivated light.
- Camera speed (gate: mean frame change <= 14 held 0.5 s, 10 fps): no per-frame sine shake (`Math.sin(t*50)*6` flips a tiled wall every frame); use slow `noise1` tremble, and run a push-in over the lines that describe it, not in 1.6 s (kaanch S8: 15.1 -> 12.1).
- Sound bed: keep the drone key at >= 46 Hz; at 43 Hz Earshot heard music in only 59% of windows (needs 62%), at 46 Hz 85%.

## 6b. Lights-off check (every night shot)
Night means the lights are off. Each night shot names its light source in the shot notes (moon through a window, one lantern, a phone screen, a pyre, a streetlight) and is lit only by it: blue moonlight key, at most one warm motivated source, one-side face light, shadow pools, black corners, vignette ≥ 0.86, crushed blacks (p5 luma ≈ 0–3), mean luma ~40–50 for interiors with contrast (dark wides may sit lower if the subject reads), a flicker just before scares, the ghost in darkness shown by its eyes or an edge light.
- Originals kit: `lib/light.mjs` (`spec.post = lightPost`, per-shot light table, `lamp()` for sources, `keep()` for ghost eyes and doorways).
- Finished VideoClock scenes (remakes): `lib/autolight.mjs` (`autoLight(ctx, W, H, L)` after the stage and before vignette/captions; it lights the frame from its own bright areas plus an optional key pool; per-shot table for ambient, filter and key).
- Measure: render each beat and check mean luma per shot; a flat, evenly lit night frame fails review and is fixed before delivery. Recipe: `references/lights-off.md`.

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
Listen with **earshot** before any sound decision or claim (pick tracks with `earshot rank`, find sections and beats with `earshot timeline --detail low`, SFX from its bank with `earshot sfx render`, verify the mix with `earshot timeline final.mp4 --cues cues.json` and `earshot sheet`). Recipe: `references/earshot-sound.md`. Music joins: equal-power `qsin` crossfades, checked with `python3 $FS/scripts/join_check.py`.

**Drop, then hit (measured on the best-performing remake):** the bed falls to near silence for 0.5–0.8 s right before each key line, about 30 dB under the voice, and the line lands on a low hit. Knocks and impacts peak only 0–2 dB above a spoken word: contrast makes the jump, not loudness. Repeated knocks speed up and get heavier. Originals: creepy BGM at very low level that never fights the voice (voice 8–11 LU above the bed), SFX under the voice.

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

### 9b. Strict self-review (every film, every time, before it goes to the user)
1. Contact sheet of the delivered MP4 every 2 s, plus frames at every beat: whole figures (no cut-off heads or feet unless meant), depth in every shot, captions readable and inside the safe zone, nothing black or empty unless it is a designed black, the last beat held.
2. Lights-off check on every night shot (§6b): named source, mean luma, no room-lit frames.
3. earshot on the final file: `earshot measure` (−17 LUFS integrated, the ship-gate default and Love's own reels at −17.1/−17.2; true peak ≤ −1.5 dBTP) and `earshot critique --fast`; voice 8–11 LU above the bed, SFX under the voice, no distortion, pace at the 1.3x standard for originals, with no line slurred or clipped. If earshot's listening models can't load here, say the audio was measured only, not heard.
4. Sync: captions and key hits on their beats.
5. Cover: `cover.jpg` exists, reads at grid size, key area inside the centre 1:1 (look at `cover_check.png`).
6. Fix every failure and re-run the checks; only then deliver, with a short list of what was checked.

## 10. Deliver
- Link the MP4 and a key-frame image.
- **Caption rule (user):** the post caption is ONE line of 1–8 words in casual Roman Hinglish, the way a person texts, usually one emoji (💀 by default), then a new line with exactly 3 hashtags. Examples: "jwab matt dena 💀", "voh mummy na huyi toh 💀", "peeche mat dekhna bhai 💀". Never a 1–3 line caption, a story recap, a question list, or slop words (unleash, journey, spine-chilling, delve, tale, eerie, "you won't believe"). Lint: count words ≤ 8 before the hashtags.
- Write `films/<name>/POSTING.md`: reel URL, cover URL and `thumb_offset_ms`, the one-line caption with its 3 hashtags, a pinned comment (e.g. the answer to the film's game) and quick replies. Lint it with `python3 $FS/scripts/lint_script.py --caption films/<name>/POSTING.md` (use `--fix` to strip invisible junk/em-dashes safely; never run English-only `ig-human` `humanize.py` on Devanagari text because it strips `U+200C`/`U+200D` conjunct joiners). If `POSTING_WORKFLOW.md` exists in the project root, follow it for multi-account posting: one original film per account, never the same video or a lightly edited copy (Instagram detects those and gives the copies 0 reach); to share one film across profiles use a Collab post made in the IG app.
- **Cover (thumbnail), every reel (user rule):** ship the best engaging thumbnail with every reel, and it must not spoil the twist: use a frame from the first ~20% of the reel (the rule, the place, the threat as the hook shows it) with the hook text, never the twist, the reveal object, the ending line, the climax frame or a detail that points at them (render the frame without captions with `NOCAP=1`): `node $FS/scripts/cover.mjs --video out.mp4 --t <s> --hook "<2–6 word Devanagari hook>" --key "<word>" [--y 0.68] --out films/<name>/cover.jpg`. It adds contrast, a dark edge, big white hook text with the keyword in yellow, keeps text and face inside the centre 1:1 (y 420–1500, the profile-grid crop), and writes `cover_check.png` (the cover at grid size + the 1:1 crop). Look at the check: face and hook readable at that size, nothing important cut by the square. JPEG under 8 MB. Record `thumb_offset_ms` (the frame's time) and the cover URL in POSTING.md.
- **Hosting for Instagram:** commit the MP4 and its cover JPEG to the public `code-video-upload` repo under `reels/` and use the `raw.githubusercontent.com/<owner>/code-video-upload/<branch>/reels/<file>` URL (serves the bytes directly, 200, application/octet-stream; check with `curl -I`). Release creation is refused from cloud sessions. Posting itself always waits for the user's yes.
- Say which tier was used. For a 2D port, say plainly that it follows the style's rules but is not Lemo's own renderer.

## References
- `references/fake3d.md`: the fake-3D horror workflow, 6 environments, look targets, variety gate and draft render
- `references/look_registry.json`: the record of recent films' looks, used by the variety check
- `references/horror-craft.md`: rotating scare types, horror camera grammar, look bible, and Hindi/Reel pacing rules
- `references/phone-notes.md`: what works on this phone, the tiers and porting recipes
- `references/lessons.md`: the mistakes already made once, don't repeat them
- `references/lights-off.md`: the lights-off night look, both light tools, luma targets
- `references/asset-library.md`: the reusable asset library, index format, search/add workflow
- `references/production-loop.md`: token budget, builder brief, the 15-point failure checklist, the episode pipeline shape
- `references/anime-action.md`: fight/aura/impact direction for character films (engine: `$FS/engine/anime/README.md`)
- `references/earshot-sound.md`: pick, arrange, SFX and verify sound with earshot
- `references/lemo-native.md`: tier A-native steps (Lemo's own renderer)
- `references/style-tiers.json`: slug → tier (from Lemo's MIT style.json metadata; regenerate with `node $FS/scripts/style_tier.mjs`)
- `$LEMO_DIR/AGENTS.md`, `DIRECTOR.md`, `TECHNIQUE.md`, `MY-STYLES.md`, `core/README.md`: Lemo's own guides (read in place)

Credits: the engine is code-video-studio (MIT, clean-room). Lemo-Opuscar by Lemomo (LemoLab), https://github.com/lemomo-ai/lemo-opuscar: code MIT, docs CC BY-NC 4.0, read from the user's clone and never bundled. Films made are the user's own.
