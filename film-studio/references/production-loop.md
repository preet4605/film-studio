# Production loop: same quality, fewer tokens

Measured on Root Access EP02 v3 (103 s, 40 shots, ~2.5 M subagent tokens). Most of the waste came from three
things: builders claiming fixes that never rendered, the Lead reading one image per shot, and repeating review
rounds because the first review was incomplete. The rules below remove those.

## 1. Budget rules (read first)
- **Reuse before you build.** A project with an existing episode pipeline (e.g. `films/<series>/ep02v3/`) is
  copied and re-scripted, never re-scaffolded (the EP02 scaffold alone cost ~210 k tokens). New series: copy
  the pipeline shape in §4.
- **Kit before code.** Fight, impact, aura, close-up, camera, physics and grade effects come from
  `$FS/engine/anime/` (see its README). A builder that hand-writes speed lines or a flash is wasting tokens.
- **One sheet per review.** The Lead reviews with `bash $FS/scripts/contact_sheet.sh` (3 frames per shot, up to
  12 shots in ONE image), never per-shot keyframe files. A whole cut is reviewed with `--video … --every 2`.
- **Review once, completely.** Score every shot in the sheet against §3 in one pass and send each builder its
  whole fix list in one message. A second round only for the shots that still fail.
- **Resume, don't respawn.** Send fixes to the same builder (SendMessage); a new agent re-reads everything.
- **Right model for the job.** Shot building and fixing: Sonnet. Mechanical work (measuring, sheets, file moves,
  renames, encoding): Haiku. The Lead only directs and reviews.
- **Short reports.** Builders report per shot in one line: done / partly / stub, plus flaws. No prose recap.
- **Silence output.** Long commands go to a log; read `tail -5` of it, never the whole log.

## 2. Builder brief (copy into the run, fill the brackets)
```
You build shots [S10–S18] of [film] in [films/<name>/<ep>/shots/]. Read, in order: the project AGENTS.md,
SHOT_CONTRACT.md, the script entries for your shots, $FS/engine/anime/README.md, the approved look reference
[path]. Helpers only in shots/_helpers_[x].mjs. Never edit meta timing, lib/, kit, assets or other shots.
Loop per shot: render the draft through the REAL pipeline (render.mjs --shots SNN --draft --workers 1), then
Read the cached frames (first/middle/last) yourself, then fix. A shot is "done" only after you have seen its
final cached frames. Finish with motion_check + verify. Report one line per shot. No commit, push or full render.
```

## 3. Failure checklist (every one of these cost a review round on EP02; builders check them BEFORE reporting)
1. First frame is washed out (flash/bloom/haze over the face): the hook must be readable at f0.
2. Subjects too small in wides: the main group fills ≥ 70 % of frame height on a phone.
3. Characters hidden behind each other (draw order / x overlap): every scripted character is visible.
4. Scripted state not drawn (e.g. "G3 holds Kael off the ground"): reread the script line, then check the frame.
5. Props float or are tiny/detached: a visible hand with wrapped fingers, connected to an arm and sleeve, scaled
   to the character (a man's fist ≈ 25–30 % of frame width in a CU).
6. Duplicate limbs or props (the asset draws an arm/tablet AND the shot draws another).
7. Hero frame crops the face: the biggest moment shows the eyes.
8. Repeated angle at a repeated location: change angle, lens or height.
9. Foreground objects split the subject for more than ~6 frames.
10. Anatomy rules of the series (e.g. ports at the back of the neck only; head wider than neck).
11. Overlapping text (asset UI + shot overlay). One label.
12. Abstract top-down or macro views: the viewer must still recognise who/what it is.
13. A "blackout" or "silence" beat that stays bright or noisy.
14. Stale cache: a frame cache keyed only on the shot file misses helper/asset edits. The cache key must hash
    shots/_*.mjs, lib/, kit and character assets; after editing shared code, render with `--force` if unsure.
15. Reviewing peek/scratch frames instead of the pipeline's own cached frames. Builders must never review stub
    frames: a stub (placeholder card) is not evidence for a drawn shot.
16. Duplicate character in one shot (the asset draws the character and the shot draws another): count heads.
17. HUD/countdown that violates story continuity: list every HUD value with timestamps vs the script.
18. Concurrent agents rendering the same shot corrupt the cache: one owner per shot range; `--workers 1` per
    builder; never run two renders on one shot or one cache dir; the Lead stops only processes it started.
19. A sub-agent claims "fixed" but the frames show otherwise: the Lead opens the frames (contact sheet) for every
    claimed fix; "done" without a frame check is "unverified".
20. Motion check passes on rain/grain noise while characters stand still: motion, light and size checks measure
    the subject's own pixels (character layer/mask), see `direction-playbook.md` §7.
21. Direction failures (unclear fight, not catchy, flat, rushed, stitched music): `direction-playbook.md`; the
    pre-production gate (§5) runs BEFORE any build.
22. Characters tiny, dissolving into a dark background, outlined like stickers, standing like mannequins, or
    running like they squat: `direction-playbook.md` §9 (size, value-separation, acting and locomotion gates
    on each character's own pixels; thin lit-side rims of absolute width).
23. Characters missing, black-disk heads, helmet-like hats, kids squatting in a run, gates that never moved:
    `direction-playbook.md` §10 (per-actor layers, head follows body, register hand-drawn subjects, open the
    sheet yourself, exact-audio reel workflow).

## 4. Pipeline shape that worked (build once per series, then copy)
- `render.mjs`: `--shots S10,S12-S14 | --all`, `--draft` (540x960, every 2nd frame, re-timed to 30 fps),
  `--workers N`, `--force`, `--verify`, `--assemble` (concat `-c copy`, asserts total frames). Frame cache per shot
  with a content-hash `.key` (see §3.14). Segment encode: x264, `-bf 0 -g 30`, timescale 30000, so concat is exact.
- `shots/index.mjs` registers every shot and asserts contiguous timing; `shots/sNN.mjs` exports
  `meta` (script-locked timing, camera, aura, impacts, quiet/vacuum windows, lines) and `draw(ctx,f,W,H,env)`.
- Compositor adds satsuei → grade → smash-to-black → captions; shots draw the scene only.
- `env` gives camera, heldCloseUp state, the kit, the impact ledger, lipsync, rain, layers.
- Impact ledger: impacts are declared in meta, numbered episode-wide, ≤ 3 flash frames / 30 f, ink or white only.
- Tools: motion_check (no identical frame > 1 s outside declared holds), verify, sheets.
- Stub shots first (placeholder card with the script line) so timing, captions and assembly are proven before
  any drawing; then fan out builders by contiguous shot ranges (≈ 10 shots each, 4 in parallel on 4 cores,
  `--workers 1` each).

## 5. Pre-production gate (shot list must pass BEFORE any build)
Write the shot list as a table (id, start-end, purpose in <=8 words, H/B, shot size, lens, angle/L-R, fg element,
subject height %, facts, HUD values). Then check against `direction-playbook.md`; fix the list, not the frames:
- [ ] Facts: <=1 per 4-6 s, no two turns inside 3 s; total within density budget, else split into two episodes (§3).
- [ ] Every payoff has an earlier telegraph shot (§1); stakes/counter shown every <=10 s and consistent.
- [ ] HOLD -> BURST -> HOLD marked; no >3 s run of bursts; reaction shot >=1 per 10 s; breath shot >=1 per 20 s.
- [ ] Enemies <=3 on screen and distinct; oners within the length/size limit; 180 rule tags consistent.
- [ ] Hook: frame 0 + first second is a question/promise; episodic: recap, name cards, <=3 s title sting; attack
      name cards; muted captions planned; outro ~8 s teaser.
- [ ] Variety quota per 60 s (§5), >=3 lenses, no repeated angle at a repeated location, letterbox only on 1-3 beats.
- [ ] Depth plan: camera rig, 3 planes, ground plane, shadows, light pass, fg occluder noted per shot.
- [ ] One grade + phase tints defined; practical light sources named per location.
- [ ] Music plan: one grid, layer plan per scene intensity, one vacuum max, dips <=8 dB (`earshot-sound.md` §5).
- [ ] Dialogue passes voice-sheet + generic test (`direction-playbook.md` §8).
- [ ] Cuts land on beats/hits; continuity vs previous episode verified.
Do not start stub render or builders until every box is ticked or consciously waived in writing.

## 6. Viewer test (before calling a cut done, after your own review loop)
Show the draft (muted AND with sound if possible) to 3-5 people who did not make it, with no explanation. Ask:
"Where did you get lost? Where were you bored? What did you think happened? What do you remember?" Note
timestamps, count how many flag the same spot (>=2 = fix), and turn each into a shot-list change. Fix and retest
at least the flagged spots. If no people are available, say so and treat the cut as unverified for clarity.

## 7. Order of work for an episode
script lock → pre-production gate (§5) → continuity check vs previous episode → stub render + assemble (timing proof) → builders in
parallel → Lead sheet review → fix round(s) → music arrangement (parallel, see `earshot-sound.md`) → voices →
mix → full render (segments) → assemble → review the delivered MP4 with sheets and `earshot timeline --video` →
viewer test (§6) → fix → `score_check.py` on the final bed.
