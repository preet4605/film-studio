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
(For a multi-scene film or episode, use the continuous score of §5 instead of splicing sections; this section's
join rules then apply only to short single-scene beds.)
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

## 5. Continuous score (one through-composed bed per film or episode)
**Never build a bed from non-adjacent sections of one song** (EP02: ten spliced sections sounded like "different
clips with different BGM", and the outro like "a different cut attached"). Build one score on ONE tempo grid and
change sections by layering. Rules:
- One continuous tempo grid for the whole film. Re-anchor it only after a TOTAL drop-out (true silence/vacuum),
  never at a section change and never in the outro. Outro continues the grid and resolves into the song's own
  ending (its last bars), not a new bed.
- Sections change by: adding/removing stem layers, filters (LP/HP sweeps), drum fills, risers, stop-time
  (kick/bass out for 1 beat, pad stays), never by cutting to another part of the song.
- A pad/drone layer plays under the entire film (from 0.0 s to the last bar).
- Dips stay within ~8 dB of the surrounding level; quiet parts keep a moving pulse (hat/shaker/soft kick/arp).
  At most one short scripted vacuum (<= 1.5 s, faded). Dialogue ducking per §4 still applies on top.
- No raw butt-splices; any unavoidable edit sits on a bar line with `qsin` crossfade >= 0.3 s and is listed.

Recipe (user's own track; phone: `timeout`, `EARSHOT_THREADS=2`, long jobs to a log, demucs ~10 min per song):
```bash
# 1 stems (once per track)
python3 -m demucs -n htdemucs -o stems --mp3 -j 1 track.mp3 > demucs.log 2>&1   # drums bass other vocals
# 2 grid: bpm, beats, downbeats, hits (stdlib + ffmpeg); tempo must be constant, else fix the grid by hand
python3 $FS/scripts/beats.py --project films/<name>            # beats.json (use drums stem as input for clean beats)
# 3 bar/chord cycle map: earshot timeline on the full track + 'other'/'bass' stems -> table bar -> chord/section
earshot timeline track.mp3 --detail low > tl.txt               # sections, loudness per bar
```
4. **Layer plan per scene intensity.** A table, one row per bar (or scene): intensity 0-5 -> layers on
   (0 pad; 1 pad+bass; 2 +hats/shaker; 3 +full drums; 4 +other/lead; 5 +fills, riser, all). Loop or extend bars
   of ONE cycle on the grid (the song's verse/chorus cycles repeat on whole bars, so looping a bar range of a
   stem is on-grid and seamless when cut at bar lines with a short `qsin` fade). Intensity steps between adjacent
   scenes <= 1-2 levels except named hits.
5. **Hit layers for off-grid picture events.** Picture impacts rarely sit on the grid: do not shift the music;
   add a hit layer at the exact frame (`earshot sfx` impact/cut_hit, `frame/fps - peak`), with a pre-hit
   0.1-0.3 s duck of the pad (-3 to -5 dB) so it speaks. Optionally quantise a fill to land on the next beat.
6. **Motif layers rebuilt from the song's own material** (title sting, hero/villain leitmotif): cut 1-4 bar
   phrases of the song's own stem (lead/other) at bar lines, re-pitch/filter, and reuse the same phrase at each
   recurrence. Do not synthesise a foreign melody. Run `earshot realness motif.wav` (flag = synth-sounding:
   rebuild from a real stem or add real texture) and `earshot rank` the finished bed against the intended mood.
7. **Render** the bed as one stereo WAV on the grid (ffmpeg `amix normalize=0`, `adelay` in whole samples from
   bar times), true peak <= -1 dBTP, no limiter.

Checks (all must pass before mixing dialogue; run on the music-only bed AND again on the final mix's music stem):
```bash
python3 $FS/scripts/score_check.py bed.wav --scripted 41.2 --valley-db 8      # steps + valley depth over the whole file
python3 $FS/scripts/join_check.py bed.wav <any unavoidable edit times>          # edits only
earshot timeline bed.wav --detail low                                           # sections follow the layer plan
```
- Sliding RMS step: 0.1 s and 0.4 s windows over the whole timeline, step <= 3 dB outside `--scripted` times.
- Valley depth: local level vs 4 s moving median <= 8 dB below, except the one scripted vacuum.
- Energy vs picture: plot bed loudness (0.5 s RMS) with shot intensity; peaks align within 1 bar of picture
  peaks, quiet sections stay >= -8 dB of neighbours.
- Grid phase: detect kick/downbeat onsets in the bed's drums; each within 30 ms of `grid_t0 + n * 60/bpm`
  across the entire film including the outro (drift or a jump marks a splice).
- Outro: the last 8 s keep the same grid and the final chord is the song's own ending.

## 6. No mid-sound cuts (every sound plays out; nothing is chopped at a shot cut)
A cut in the picture is not a cut in the sound. The cheap-sounding edits are: a footstep, whoosh or ring-out that stops dead at the next shot,
a loop that ends on a click, an ambience that restarts or dips at every cut, a voice that is clipped at the end of its window.
Build the soundtrack as continuous layers laid over the picture, never as per-shot clips.

Method:
1. **Full tails across cuts.** Place each sound at its event frame and let it run to its natural end, even into the next shot. Never trim a sound to
   the shot length. If it is too long for what follows, shorten it with a 0.15-0.5 s fade (cos/qsin), never a cut.
2. **Sound bridges and J/L cuts.** Start the next shot's ambience, music or key SFX 0.2-0.5 s before the picture cut (J) or let the previous shot's sound
   carry 0.2-0.5 s past it (L). A voice line may cross a cut (it never restarts at it).
3. **Loops are sustained layers, not repeated clips.** Baton hum/crackle, capacitor whine, neon buzz: render each as one layer for its whole on-time
   (start event to stop event) with a fade-in AND fade-out of >= 80 ms (qsin). A loop that has to repeat is crossfaded onto itself (>= 0.5 s, equal power);
   never a hard loop point.
4. **One continuous ambience bed** for the whole episode, rendered once (not per shot). Camera distance, phase colour and scene changes are automation curves on the
   bed (smooth: no 0.1 s level step > 3 dB); a new bed layer enters and leaves by a >= 0.5 s `qsin` crossfade (>= 1 s for phase colour changes).
5. **Designed hard stops** (a vacuum, a slam-to-black) are the exception: list their times (`--scripted`), keep them to one or two per episode, and still fade >= 4 frames
   unless the picture hard-cuts to black on the same frame.
6. **VO tails.** Never clip a line at its window end: trim words instead, let the line's own breath/room tail finish (last 30 ms >= 25 dB under the line body), and
   ride the music/bed (not the voice) to make room.

Check (stem or final mix; run on the SFX stem, the bed, the VO stem and the final mix):
```bash
python3 $FS/scripts/tail_check.py sfx_stem.wav --scripted 41.2 --loops 3.1:9.8 --json tail_sfx.json
python3 $FS/scripts/tail_check.py bed.wav --bed                      # (d) bed continuity as well
python3 $FS/scripts/tail_check.py vo_stem.wav --vo                    # (e) VO tail truncation as well
python3 $FS/scripts/tail_check.py --selftest                          # good + bad synthetic cases must pass
```
| check | flags | default threshold |
|---|---|---|
| (a) cut-off | 5 ms RMS envelope falls > 30 dB within 10 ms from a level > -45 dBFS, within 25 dB of the previous 150 ms peak, not already falling > 6 dB in the 10 ms before (so the end of a proper fade is fine); not within 0.07 s of a `--scripted` time | `--cut-db 30 --cut-ms 10 --floor-db -45 --cut-rel 25 --cut-prior 6` |
| (b) click | one-sample spike in the 2nd difference > 20x its local (+-10 ms) RMS and > 0.03 FS; at each `--edits` time a sample step > 0.08 FS or a level step > 6 dB across 5 ms | `--click-k 20 --click-abs 0.03 --edit-step 0.08 --edit-db 6` |
| (c) loop end | a steady sound (+-3 dB for >= 0.3 s) ends with an estimated fade < 80 ms (fall time -3 -> -24 dB divided by 0.5); `--loops s:e` windows must also start and end >= 12 dB under their body | `--loop-fade-ms 80 --loop-steady-db 3 --loop-min-s 0.3` |
| (d) bed (`--bed`) | 0.1 s RMS step > 3 dB between neighbouring windows, or a gap > 20 dB under the bed median (or < -75 dBFS) | `--bed-db 3 --gap-db 20 --gap-abs -75` |
| (e) VO tail (`--vo`) | a line (gate -60 dBFS, words merged over < 0.25 s) whose last 30 ms before its end is within 25 dB of its body level | `--vo-db 25 --vo-gate -60 --vo-min 0.12 --vo-merge 0.25` |
One event is reported once (a hard cut also looks like a click and a short fade: only (a) is shown). Exit code 1 on any non-scripted finding; JSON has every finding with time and levels.
