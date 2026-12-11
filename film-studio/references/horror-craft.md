# Horror Craft Reference

Read this before writing the story/treatment and again before the shot breakdown.

## 1. Story structures that work

**Short / Instagram Reel (30-110 s; the story sets the length)** - "Hook -> Escalate -> Twist"
1. **Hook (0-2 s, frame-1 visual + first spoken clause):** draft 3 distinct hook candidates first; open mid-scene with a wrong image, sound, or concrete stake — zero greeting or slow buildup.
2. **Setup & Stake (2-10 s):** who, where, and what rule or danger locks the protagonist in.
3. **First scare (10-25 s):** an eerie reveal or wrongness that makes the viewer lean in.
4. **Escalation (25-42 s):** the threat moves closer using a different scare type.
5. **Twist & Ask (42-55 s):** recontextualises the setup with a planted rewatch clue or A/B question.
6. **Sting (last 1.5-2 s):** one final jolt tapering smoothly into Frame 1 (no dead-air cutoff).

**Medium (3-5 min)** - one protagonist, one location chain, one rule, one reveal.

**Feature (8-15 min)** - three acts:
- Act 1: the wound. Who is the protagonist, what did they lose, what is the rule of the place.
- Act 2: pressure. The threat escalates in three steps; a false victory; a betrayal or double reveal.
- Act 3: confrontation. The protagonist confronts the thing deliberately, and pays or wins at a cost.
- Tag scene: 5-15 s after the apparent ending, low roomtone, one image, one sound, smooth fade to black.

## 2. Scare design - vary the type
Rotate these so the film never repeats a jump-scare beat:
- **Approach** - something moves closer across cuts, unnoticed.
- **Sound** - a diegetic sound that should not exist (child's laugh, breathing that isn't yours).
- **Reveal** - a body, a mirror, a doorway, a shape only partly lit.
- **Wrongness** - one detail is subtly off (extra person in a photo, wrong number of feet).
- **Absence** - a character we just followed is simply not there.
- **Reversal** - the victim becomes the threat; the rescuer was the monster.
- **Psychological** - the audience realises they were complicit.

Escalation rule: each scare must cost more than the last. Never reuse a scare type twice in one act.

## 3. Horror sub-genres and their look
- **Supernatural:** cold blue/indigo, high contrast, one practical source, 35-50mm, sub-bass drone + subsonic hits.
- **Folk / rural:** desaturated earth or nocturnal plaster/amber, flat or single-lamp light, 25-35mm wide, wind, insects, distant sounds.
- **Slasher:** sickly green + crimson, harsh on-camera flash, 28mm handheld, breathing, metallic scrapes.
- **Psychological:** muted grey-green, soft window light, deep shadows, 50-85mm, roomtone, ticking, heartbeat.
- **Cosmic dread:** violet-black, minimal silhouette-only framing, wide with long lenses, long sustained tones.

## 4. Camera grammar
- **Setup:** wide establishing hold with subtle continuous breathing/drift (never a dead-frozen still frame).
- **Coverage:** 2-3 cuts per scene max; horror is pressure, not busy coverage.
- **Reveal:** hold longer than is comfortable. Cut after the audience realises, not before.
- **Shock:** sharp impact + camera jolt, never more than twice per scene.
- **Point of view:** use the protagonist's eyeline for the discovery shot.
- Slow push-in > pan > handheld shake. Use shake only for violence or heavy impacts.

## 5. Sound design recipes (write these as cues in the breakdown)
- **Dread bed:** continuous low drone + filtered roomtone, sidechain-ducked under dialogue.
- **Approach cue:** repeated low thump (heartbeat) with a rising harmonic swell.
- **Tension hush (NEVER a hard digital-zero mute):** let the pre-scare stinger reverb decay naturally (`0.6-0.9 s` echo/fade) while dipping the drone bed smoothly (`-10` to `-12 dB`) over unbroken roomtone/hiss. Never chop the master bus to `-inf dB` (`volume=0`) — it sounds like two stitched clips.
- **Stinger:** sharp non-melodic hit aligned to the cut, with a natural corridor decay tail.
- **Roomtone:** continuous ambience per location; subtly shift tone when the room changes, never drop to digital vacuum.
- **Sub layer:** keep a sub-bass sine under major scare hits.

## 6. Dialogue, on-screen text & anti-slop rules
- **Spoken script (Friend Test):** short, natural spoken lines — never cryptic 2-3 word AI trailer fragments (`"The result?"`) or stiff literal textbook Hindi (`"यह केवल X नहीं, बल्कि Y है"`).
- **Hindi TTS hygiene:** spell all numbers in Devanagari spoken lines as words (`दो`, `पाँच`, never `2`, `5`). Run `scripts/lint_script.py` before TTS.
- **On-screen text is separate:** `<= 6 words/card`, frame-1 hook card up immediately, inside safe zone (`x 60-900, y 160-1440`).
- **No exposition dumps:** deliver rules through objects, scars, and visual clues. Foreshadow the twist in Act 1 with one innocent detail.

## 7. Look bible (write it once, apply to every shot)
Fix these and never vary them inside a film:
- Aspect ratio, frame rate feel, film grain, and halation.
- Colour palette and contrast ratio.
- Key light direction and hardness per location.
- Lens/framing progression across shots.
- Reusable character shape functions (`lib/world.mjs`) readable in silhouette.
- Entity design rules: what it always shows, what it never shows.

## 8. Delivery checklist
- [ ] 3 hook options drafted; winning hook lands visually at frame 1 and spoken within 0-2 s.
- [ ] `scripts/lint_script.py` passed before TTS (zero raw digits in Hindi lines, zero invisible junk, Devanagari ZWJ/ZWNJ intact).
- [ ] At least one escalation that is not a jump scare; twist is foreshadowed visually or verbally.
- [ ] Every scene has a continuous ambience bed; tension hush dips smoothly without a `-inf dB` digital mute cliff or frozen video frame.
- [ ] Ending resolves or spikes the dread and tapers smoothly to the loop boundary.
