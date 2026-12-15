# START HERE (any new agent working on Love's reels)

This repo is the whole studio: the engine, the asset library, the writing rules and the ship gate. Read this page first, then the files it points to, in order. Don't skip steps: an agent that starts from the engine alone makes worse reels than one that loads the rules below.

Accounts: doomsday_penguin and horrorbypreet (Instagram). Horror reels in Hindi, made entirely in code (no AI image or video generation: Love's rule "Stay with code").

## 1. Set up the container (once per container)
```bash
bash setup-here.sh          # copies film-studio + lemo-opuscar to /root/film-studio, npm installs, earshot, doctor checks
export PATH=/opt/node24/bin:$PATH FS=/root/film-studio/film-studio LEMO_DIR=/root/film-studio/lemo-opuscar
```
If a doctor check fails, fix it before making anything. earshot (listening) and Whisper (speech-to-text) are required by the gate; if earshot's listening models can't load, say the audio was only measured, not heard.

## 2. Read, in this order
1. `film-studio/SKILL.md`: the workflow and Love's standing rules (top of the file). These override older defaults anywhere else.
2. `film-studio/writing/README.md`, then `writing/BIBLE.md`: craft rules, hook bank, the evidence score (section 5), premises already used. Then `writing/LESSONS.md` and `writing/REFERENCES.md`. `writing/PICKS.md` and `writing/RESEARCH.md` when writing scripts.
3. `film-studio/references/ship-gate.md`: what "finished" means.
4. `film-studio/references/asset-library.md`: reuse before you draw.
5. `film-studio/VOICE_DIRECTION.md`: voice engines and the emotion-in-text rule.
6. `film-studio/references/lights-off.md`, `horror-craft.md`, `earshot-sound.md`, `fake3d.md`: picture and sound craft.
7. `film-studio/references/production-loop.md`: before any reel over ~30 s or with more than one builder.
8. `film-studio/engine/plan/SCHEMA.md`: the plan file every new reel is built from.

`film-studio/references/love-reference-reels.md` is study notes on two reels Love sent. It is reference only, not writer rules, until Love approves them.

If your account also has the skills horror-reel-house-rules, horror-reel-ginti-look or code-video-studio installed, read them too. Two parts of house-rules are out of date: its posting line (4 reels at 6:40 PM) and its script gate (average 8). Follow this repo's posting rule (section 9 below) and BIBLE section 5.

## 3. Script
- Follow `writing/BIBLE.md` and check every gate in it: variety against the last scripts (subgenre, format, hook, ending, twist mechanism), anti-slop list, 3+ desi details, named night light sources, 2-4 voice cues written into the spoken text.
- DAY reels may open "इस <place> में"; NIGHT reels never do (use a night hook from BIBLE section 4).
- Love's pick is the real score. Scripts are never built until Love picks them.

## 4. Assets: reuse first
```bash
python3 $FS/scripts/assets.py search "old woman night room"
```
Index: `film-studio/assets/INDEX.json` (sheet: `assets/CONTACT.png`). Shot packs live in `assets/shotpacks/<name>/`, scene kits in `assets/scene/`, sound code in `assets/sound/sfx-core/`. Reuse what fits, make only what's missing, add every new piece back (the ship gate auto-registers new drawing and sound code). Never put a remake creator's audio or frames in the library or the repo.

## 5. Voice
- Keys live only in GitHub repo secrets, read by `.github/workflows/voice.yml`: `KALPA_API_KEY`, `SPEECHIFY_API_KEY`, `FISH_AUDIO_API_KEY`. Never ask for, print, log or commit a key.
- Run a voice job: write `voice-jobs/<job>/lines.json`, then `bash $FS/scripts/voice-remote.sh <jobdir> <dest> --timeout 900` (Kalpa mode `directed`, Speechify mode `speechify`). Edge `hi-IN-MadhurNeural` is the fallback.
- Same-line test every reel: voice the same 1-2 lines in Kalpa, Speechify and Fish, score them (Whisper accuracy, words/s, depth by ear with earshot) and pick the best for that reel. Fish "Deep Horror" runs only through the Fish connector in the coordinator session.
- Kalpa and Speechify have no emotion control: write the delivery into the spoken line ("धीमी आवाज़ में दादी ने बोला, ..."). Keep "r" between vowels for Kalpa (it turned "बोर" into "bog").

## 6. Build
New reels are plan files, not new drawing code:
```bash
python3 $FS/engine/plan/build.py $FS/reels/<slug>/plan.json
```
Examples: `film-studio/reels/*/make_plan.py` and `plan.json`. Remake examples with their own scene code: `reels/pair-neeche-v5/`, `reels/shamshan-raakh-v5/` (each has a README and `ship.json`).

## 7. Rules the picture, pace, caption and cover must meet
- **Night:** lights off. Cold blue moonlight key, at most one motivated warm source, black corners, heavy vignette, ~40-50 average luma with contrast, threat lit at the edges. Every night shot names its light. A room-lit night frame fails.
- **Day:** bright warm daylight (~130+ luma), unsettling not scary.
- **Always fake 3D and cinematic:** parallax, foreground occluders, camera moves, fog, light shafts, grain, shake only on hits. Never a flat reel. Keep the account's house look (2D cartoon characters, Devanagari captions white with a yellow keyword).
- **Pace:** originals at 1.3x, built natively in the voice (plan ~3.25 words/s overall). Remakes keep the creator's audio at 1.0x, byte-identical.
- **Sound:** creepy BGM bed very low under the voice; drop, then hit before key lines; master -17 LUFS, true peak -1.5 dBTP or lower.
- **Caption:** one human line, 1-8 words, casual Hinglish in Roman script, usually one emoji ("jwab matt dena 💀"), then exactly 3 hashtags. No sentences or recap.
- **Cover:** a frame from the first ~20% of the reel with the hook text, inside y 420-1500. It must never show or hint at the twist, the reveal object, the ending line or the climax (Love: "Thumbnails should not spoil the twsit").

## 8. Self-review, then the ship gate (required)
1. Contact sheet every 2 s plus a frame at every beat (`bash $FS/scripts/contact_sheet.sh`). Fix floating heads, black frames, unreadable captions, room-lit night shots.
2. earshot on the final file: `earshot measure` and `earshot critique --fast`, plus a listen log. Fix speed, levels, distortion, sync.
3. Re-render and repeat until everything is clean and in sync.
   Surgical fixes (Love, Dec 15 2026: "Why not use surgical edit and surgical render ?"): re-render only the shots a fix touches (`node engine/plan/render.mjs <build> --only S9,S12` re-renders those shots and re-joins the rest), and for a sound-only fix rebuild with `--skip timeline,picture` so the new mix is muxed onto the existing picture. Re-render the whole reel only when a change touches every shot (a global grade), and say so in the status.
   No blur or pixelation (Love, Dec 15 2026: "Make sure the videos you generating doesn't feel blurr, pixelated"): film-studio/SKILL.md standing rule 15. The ship gate's "sharp, not blocky, not banded" row must pass; fix a failing shot and re-render only it.
   Love's standing rule (Dec 15 2026): "Always fix the reel so the things you encounter while checking issues each time". Every issue any check finds (frames, earshot including its minor items and tips, Whisper sync, luma, LUFS, ship gate, captions, cover) is fixed in the reel and re-checked until it passes, not only reported. Only a deliberate stop-down inside a designed drop may stay, and the listen log says which.
4. Run the gate: `bash $FS/tools/ship_gate.sh <reel>/ship.json --push`. Any FAIL means it is not finished. Hand a reel over only with the gate's full table and its `SHIP GATE: PASS` line.

## 9. Posting
Never post on your own. Each reel is posted only after Love says yes to that reel. Posting is done by the main chat through the Windsor Instagram connector (is_ai_generated true) from a public video URL and cover URL.

## Never
- Print, ask for or commit any key.
- Put remake creator audio in the repo or the library.
- Repost a reel that is already posted, or rebuild one Love said to leave.
- Push to any branch but the one you were given, or open a PR unless asked.
