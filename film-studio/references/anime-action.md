# Anime action direction (fights, aura, power-ups)

For character films with action: the code engine is `$FS/engine/anime/` (API in its README). This page is the
direction: what makes a code-drawn fight read as professional anime instead of puppets sliding.

## Script level
- Phase the fight (3 phases is enough for ~60 s): each phase has one new idea (environment trick, power level,
  cost to the hero) and ends on a reversal. Escalation is visible: aura level, speed, frame size.
- Plan 1–2 **oners** (one continuous camera, 6–9 s, 3–6 moves) per episode: they sell "continuous animation".
  Between them, cut fast: 0.6–1.5 s shots, inserts (eyes, hands, feet, prop, HUD), reaction shots.
- Keep an **impact ledger** in the script: every impact frame named with shot + frame. ~1 per 10 s of fight,
  never more than 1/s, ≤ 3 flash frames per 30 f (photosensitivity).
- Give the hero a cost (heat, nosebleed, a meter) and one scripted silence: a dip (music −16 dB, rain continues)
  or at most 1–2 true vacuums per episode with fades.
- Dialogue in fights is short: commands, names, one-liners. The scene must work with the sound off.

## Motion grammar per strike (use the kit's choreo keys and easing)
anticipation (3–6 f, wind-up opposite to the strike) → strike (2–4 f, smear or afterimages, speed lines only on
fast moves) → **contact** (`contact()` = impact frame + 2–6 f hit-stop + shake + sparks/burst) → follow-through
with overshoot → settle (spring). The victim reacts on the contact frame (head snap, body bends) and keeps physics
(falls, slides, bounces). Never linear tweens for bodies.

## Impact frames
Ink (black silhouette on white, line art) or white flash only. **Never a colour invert.** 1–3 frames. The
compositor skips bloom/grade on impact frames so nothing tints them.

## Aura levels (0–3)
- L0: nothing, or eye glow only. L1: thin flicker outline, arcs to the environment, hair/hem barely lift.
- L2: full-body outline with crackle, glow trails on head turns, afterimages on dashes, hair/coat lifted by aura
  wind, rain pushed away. L3: column of light, ground shockwave, rain flung upward inside the ring, lens flare;
  the frame is built around it (low angle, hero fills ~75 % height, **face readable**).
- Ramp levels inside shots (meta `aura: [from, mid, to]`), never pop.

## Camera
- Every shot moves: push/pull 10–20 %, orbit, handheld on panic. Snap zooms with overshoot on reveals.
- Whip pans hide cuts between fight beats; Dutch tilt that settles on the hit.
- Close-ups ≥ 24 f use `heldCloseUp` (5–8 % push, blink, hair sway, travelling eye glint): never a frozen face.
- CU framing like a lens: body runs off the frame bottom, shoulders cropped, soft background with depth, a
  foreground element, light motivated by the scene.

## Satsuei (compositing) and grade
Bloom on light sources, rim light from the aura colour, chromatic split only on hits, rain/steam/debris layers
in front of the subject, grade per location. Bright enough for a phone; first second always striking and readable.

## Review targets (score each shot)
motion (no identical frame > 1 s outside declared holds) · acting (anticipation, reaction, breathing) · scale
(subjects read at phone size) · clarity (who hits whom, readable in 1 s) · continuity (positions, held props,
who is holding whom, aura level, wetness) · ledger (impacts only where declared) · the checklist in
`production-loop.md` §3.
