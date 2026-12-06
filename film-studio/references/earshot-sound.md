# Sound with earshot (listen, pick, place, verify)

earshot gives the agent ears. Use it at every sound decision instead of guessing, and before telling the user
how anything sounds. Its full guide is the `earshot` skill; this page is the film-studio recipe.

Install (once per machine; the listen extra pulls torch + ~1.1 GB of CLAP/AST models, cached in
`~/.cache/earshot`):
```bash
pip install "earshot[listen] @ git+https://github.com/Leonxlnx/earshot"   # CLI: earshot ; check: earshot doctor
```
On the phone, set `EARSHOT_THREADS=2` and always wrap long runs in `timeout`. No models? `make`, `sfx`, `kit`
and `measure` still work (model-free); `rank/timeline/describe` need the listen extra.

**Token rule:** use `--detail low` first, zoom with `--from/--to` only where a decision depends on it, and write
long output to a file (`--out x.json` or `> x.txt`) and read only what you need.

## 1. Pick the music (user-supplied tracks, e.g. Suno beds)
```bash
for d in "fast intense fight music with heavy drums" "dark ominous villain theme" \
         "triumphant power-up transcendence"; do earshot rank "$d" tracks/*.mp3 --top 4; done > rank.txt
for t in tracks/*.mp3; do earshot timeline "$t" --detail low > "tl_$(basename "$t" .mp3).txt"; done
```
- Write the user's beats (fight, villain, power-up, quiet, outro) as plain-language descriptions and rank every
  track against each. A z-score ≥ ~3 is a strong match; below ~2 is weak (say so; offer a new prompt for that beat).
- The timeline gives sections (intro/drive/breakdown/climax), beats and loudness: these become your cut points.
- Check each candidate for faults before you build on it: true peak > 0 dBTP or clipping runs, a silent
  lead-in, a fade that ends before the length you need (`earshot measure track.wav`).
- Tags such as "inspirational corporate" are the model's nearest category, not a verdict. The user's ears decide;
  report matches as evidence.

## 2. Arrange to picture
- Cut on bar lines or on the track's own hits (`python3 $FS/scripts/beats.py` or the timeline's beats).
- Every join is an equal-power crossfade: `acrossfade=d=0.6:c1=qsin:c2=qsin` (0.3–1.0 s). No butt splices.
- Land the music's strongest hits on the picture's impact frames (± 2 frames); where the grid can't, cover with an
  SFX hit (§3) rather than re-cutting the music.
- A scripted "vacuum" is a fast fade (≥ 4 frames) to near silence with room tone/rain continuing later in the mix;
  never digital zero, never a hard cut.
- Measure every join: `python3 $FS/scripts/join_check.py bed.wav <join seconds…> --scripted <vacuum/slam s>`
  (0.1 s and 0.4 s RMS steps; target ≤ ~3 dB).
- Keep the dynamics. No limiter on the bed; trim gain uniformly so the true peak is ≤ −1 dBTP.

## 3. SFX from the shipped bank (no downloads, no models)
```bash
earshot sfx list | grep -E '^(impact|cut_hit|whoosh_fast|whoosh_big|riser|downlifter)'
earshot sfx render impact/punch -o sfx/hit_S11.wav              # list shows each sound's peak time
earshot sfx render whoosh_fast/whip -o sfx/dash.wav --apex 0.20 --dur 0.5   # whooshes: --apex = s to the loudest point
earshot kit init --preset crisp -o kit.json && earshot kit render kit.json --out sfx/takes && earshot kit check kit.json  # one sound per role
```
- Action map: dash/smear → `whoosh_fast/*` with its apex on the smear frame; contact → `cut_hit/punch` or
  `impact/punch` on the impact frame; slam/title → `impact/deep` or `cut_hit/sub`; power-up → `riser/*` ending on
  the hit; aftermath → `downlifter/*`. Skip tonal ting/chime/bell SFX when the music already carries the beat.
- Each bank sound reports its peak time: offset its `adelay` so the peak lands on the frame (`frame / fps − peak`).

## 4. Mix (ffmpeg) then verify by listening
- Duck music 6–8 dB under dialogue (VO ≈ 8–11 LU above the bed), ~0.3 s down / ~1.0 s up, staying ducked across
  short gaps. Voices sit in their scene "space" (subtle room/alley reverb, never booming).
- Verify the delivered file, not the stems:
```bash
earshot timeline final.mp4 --cues cues.json --detail normal > final_tl.txt   # events vs picture cuts and cues (sync)
earshot sheet final.mp4 -o final_sound_sheet.png                             # one annotated PNG: frames, spectrogram, loudness
earshot realness sfx/*.wav                                                    # flags code-synthesised-sounding effects
```
  `cues.json` = `{ "fps": 30, "events": [{ "f": 341, "kind": "hit", "id": "S11" }, …] }` (the impact ledger and
  voice line starts). Report what earshot heard, what was only measured, and what still needs a human ear.
