# Direction playbook (any scripted or storyboarded video)

Rule-shaped, with numbers. Each rule: **why** (what went wrong once) and **check** (how to verify). Use it at
three moments: write the shot list, pass the pre-production gate (`production-loop.md` §5), review the draft.
Origin: ROOT ACCESS EP02 viewer feedback ("couldn't follow the fight", "not catchy / 3D / cinematic", "rushed",
"different clips with different BGM"). Genre notes: anime fights also read `anime-action.md`; horror `horror-craft.md`.
Engine side: the kit2 modules (being ported to engine/anime) provide camera3d, set3d, grounding, lightpass,
director; until ported, use what the project has and keep the numbers below.

## 1. Clarity (the viewer must always know who wants what, and what is at stake)
- **Telegraph before action.** Before any plan, trick or hit that matters, show the intent first: a line, a
  glance at the target, a prop insert, a 1 s "plan card". Intent shot precedes execution by 1-4 s.
  Why: Val's plan was never shown, so the pay-off read as random. Check: for every payoff in the shot list,
  point to the earlier shot that set it up; none = add one.
- **One idea per shot.** A shot states one thing (who, where, or what happens), never two turns. Check: write
  each shot's purpose in <=8 words; if it needs "and", split it.
- **Exchange grammar HOLD -> BURST -> HOLD.** Stillness/pose (0.5-1.5 s) -> action burst (0.4-1.2 s, cut fast)
  -> result held (0.5-1.0 s) so the viewer reads it. Never burst-burst-burst for more than 3 s.
  Why: nonstop motion read as noise. Check: mark each shot H/B in the shot list; no run of >3 s of B.
- **Countable enemies.** Max 3 enemies on screen at once unless it is a crowd gag; each distinct in silhouette
  and colour, or numbered by a counter. Check: freeze 3 random frames; can you count and tell them apart?
- **Persistent stakes / counters.** Whatever is at risk (timer, HP, hostage, distance) is visible or re-shown
  at least every 8-10 s and changes when the story changes. It never vanishes or contradicts earlier numbers.
  Why: the clock disappeared mid-fight; a HUD countdown broke continuity. Check: list every HUD value with the
  timestamps it is shown; values must be monotone/consistent with the script.
- **Reaction shots.** After each major beat (hit, reveal, line), cut to a face/witness for 0.4-1.0 s. >= 1 per
  10 s of action. Check: count per 10 s window.
- **180 rule.** Keep screen direction: A left, B right, until a deliberate cross (neutral shot or visible
  camera move across the line). Check: tag each shot L->R / R->L / neutral; flag unexplained flips.
- **Oner length.** A long continuous shot is limited to <=4 s when subjects are < 30% of frame height, <=9 s
  when they fill >= 50%. Why: long oners with small figures lost the viewer. Check: shot length vs subject
  height measured on the real frames.

## 2. Hook and retention
- **First second is a question or a promise**, readable muted: a striking frame + a text/voice that makes the
  viewer need the answer ("Who locked the door from outside?"). Check: show frame 0 + 1 s of captions to a
  stranger; they must say what they want to know.
- **Recap + name cards for episodic content.** Cold open or 3-6 s recap of last episode's stakes; each
  character gets a name/role card (<=1 s, on first appearance, lower-third). Check: a viewer who skipped EP01
  can name hero, villain, goal after 15 s.
- **Series sting.** Every episode after the first: <=3 s title sting with a recurring leitmotif (same notes,
  same card layout). Why: EP02 had none. Check: timestamp 0-3 s contains the title card and motif.
- **Named beats / attack cards.** Each signature move gets a 0.5-1.0 s name card (big type, impact-synced) the
  first time only. <= 1 per 15 s. Check: list names; each appears once on a hit frame.
- **Muted-viewing captions.** Most reel viewers watch muted: burned-in captions that match the voice exactly,
  <=2 lines x 42 chars, <=15 chars/s, key word highlighted, inside safe zone (y 160-1440). Check: watch the cut
  with sound off; the story must still land.
- **Cut on the beat.** Every cut within +-2 frames of a beat/hit of the score or a picture accent
  (`scripts/beats.py`, `scripts/check_cuts.mjs`). Check: report cut-vs-beat offsets; >=80% within 2 frames.
- **Split long content.** If the beat sheet has more story facts than the budget in §3, make two episodes with
  a cliffhanger, never compress. Check: §3 arithmetic.
- **Outro/teaser:** ~8 s branded outro naming the next title (episodic), continuing the score (§6).

## 3. Pacing budget
- **Fact rate:** at most **1 story fact per 4-6 s**; never two turns (reveal, reversal, decision) inside 3 s.
  A "fact" = new information or a change of goal/power/position. Check: number the facts in the beat sheet with
  times; flag any pair <4 s apart (3 s for pure action facts).
- **Density per runtime:** 60 s -> 10-14 facts; 90 s -> 15-20; 120 s -> 20-26 (including intro/outro). Over
  budget by >20% -> split into two episodes.
- **Holds:** every 15-20 s one hold of 1-2 s (breath shot, wide, face, ambience) that carries no fact. Scripted
  silences are named in the script; every other hold must still move (slow push 3-6%).
- **Breath shots:** after a climax or before the next escalation: a wide, a sky/environment beat or a quiet
  face, 1-2 s, music keeps pulse. Check: shot list shows >=1 per 20 s.
- **Rhythm variety:** shot lengths follow a pattern with contrast (e.g. 2.4, 0.8, 0.8, 1.6, 0.6, 3.0) not a
  uniform 1.5 s. Check: stdev of shot length >= 35% of mean.
- Why: EP02 felt rushed because 40 shots at ~2.5 s each carried too many turns.

## 4. Depth / 2.5D (when characters are 2D, the world must be 3D)
- **Virtual camera rig:** one 3D camera (position, target, lens/FOV, roll) drives everything; shots are
  camera moves, not 2D scale. Uniform zoom is forbidden as the main move: use dolly/orbit/crane with
  parallax. Move size 10-20% of subject distance; settle with weight (§5).
- **Parallax layers:** >=3 depth planes (fg occluder, mid with the actors, bg), moving at different rates:
  bg 0.2-0.4x, mid 1x, fg 1.5-2.5x of camera shift. Check: under a 5% camera move, plane offsets must differ
  by >=2 px/layer on a 540x960 draft.
- **Ground plane:** a perspective floor (grid/tiles/puddles/lane marks) with a visible horizon line and vanishing
  point; actors stand ON it at a depth. Not side-on flat staging: put the camera 15-35 degrees off the action axis.
- **Grounding:** every actor/prop gets a contact shadow (soft ellipse, 20-40% opacity, scaled to depth) and, on
  wet/glossy floors, a mirrored reflection at 15-30% opacity with ripple. Feet never hover. Check: crop feet
  zones in 3 frames; shadow present and attached.
- **Character light pass:** each 2D character gets, per shot, a key tint (side of the scene's key light), a rim
  light and a shadow-side multiply 70-80%. Never flat single-tone. The rim is THIN (about 1.5-3 px at 540 wide,
  0.3-0.6% of frame width, an absolute size, never scaled from the sprite's bbox), in the practical's colour, on
  the LIT side only and fading along the edge. A rim all the way round is an outline and reads as a sticker
  (EP02 pilot bug: a bbox-relative rim came out about 20 px white). Check: sample the subject's own pixels:
  left/right luminance differ by >=15%; the rim band on the shadow side is under 10% of the lit side.
- **Foreground occluders:** 1-2 near objects (rail, pipe, leaf, sign, shoulder) per wide, soft/blurred, partly
  covering a frame edge but never the face for >6 frames. Check: list the fg element per shot.
- **Atmosphere:** haze/fog by depth (far = lighter, tinted), light shafts, dust, rain in 3 layers. Check: far
  plane contrast < near plane contrast.
- **Real set:** 2.5D/3D backdrop with changing angles per shot; no flat painted wall behind many shots.

## 5. Cinematic
- **Light from practicals:** every shot has a motivated key (lamp, neon, window, screen) and a rim from the
  opposite/back; shadows go to <= 25% luminance in some region (not flat even light), faces still readable
  (>= 40% luminance on the face). Check: histogram of the frame spans shadows to highlights.
- **One grade per film:** a single base grade (LUT/curves) for the whole episode; per-phase variation is a tint
  offset only (e.g. +-6 hue, +-10% saturation) on top. Never a different grade per shot (that is what looked
  "stitched from different clips"). Check: mean colour of each shot vs episode mean: hue within +-12 degrees
  except named phase changes.
- **Lens kit:** choose per shot: wide 24 mm (distort slightly, deep), normal 35-50 mm, tele 85-135 mm (flat,
  shallow). Use depth of field (blur bg 2-6 px at 1080 wide) on CU/MCU; breathing/vignette/chromatic edge 0.3-1 px;
  anamorphic flare only on the biggest light. Check: shot list names the lens; >=3 different lenses per episode.
- **Composition:** rule of thirds / diagonals, lead room in the look direction, headroom 5-10%, off-centre by
  default; centre only for deliberate symmetry or a power beat. Check: subject centre x within 25-40% or
  60-75% in >=70% of non-symmetry shots.
- **Camera weight:** moves use anticipation + overshoot + settle (spring, not pure ease-in-out), handheld
  micro-sway 0.2-0.6% on tense shots, hit-shake decays in 6-10 frames. Check: plot camera position over a move;
  it overshoots 3-8% then settles.
- **Shot-variety quota (per 60 s):** >=1 wide/establishing, >=2 low or high angles, >=2 inserts, >=2 CU/ECU,
  >=1 OTS, >=1 moving crane/orbit, and no identical angle at a repeated location. Check: tag every shot.
- **Letterbox:** only for the 1-3 biggest beats (e.g. reveal, hero pose, title); bars ease in over 0.4 s, hold,
  ease out. Never the whole film unless the style requires it.

## 6. Music continuity (details: `earshot-sound.md` §5)
- **One through-composed score per film** on ONE continuous tempo grid. Sections change by layering, filters,
  fills, risers and stop-time, never by splicing sections. Why: a bed cut from ten non-adjacent sections of one
  song sounded like "different clips with different BGM". Check: grid phase check (below).
- **A continuous pad/drone layer** runs underneath the whole film and hides section changes.
- **Re-anchor the grid only after a total drop-out,** never in the outro.
- **Dip depth <= 8 dB** below the surrounding level; quiet parts keep a moving pulse. At most one short,
  scripted vacuum (<= 1.5 s, faded). Why: "drops are too low". Check: `scripts/score_check.py --valley-db 8`.
- **Outro continues the grid** and resolves into the song's own ending (stems' last bars), no new bed attached.
- **Stems method:** demucs htdemucs stems -> grid -> layer plan (recipe in `earshot-sound.md` §5).
- **Checks over the whole timeline, not at joins only:** sliding RMS step (0.1 s and 0.4 s) with
  `scripts/score_check.py`; energy-vs-picture plot (music loudness curve overlaid on the shot-intensity list: peaks
  where the picture peaks, <=3 dB bumps elsewhere); grid phase check (every kick/downbeat onset within 30 ms of
  the grid, whole film, outro included).

## 7. Subject-pixel checks (applies to every check above)
Motion, light, depth and size tests must measure the subject's own mask/bbox, not global frame stats: rain,
grain and bloom make a frozen character pass a global motion check. Check: render the subject alone (or mask by
character layer) and diff that.

## 8. Dialogue craft (generic dialogue was a viewer complaint)
- **Voice sheet per character** (vocabulary, sentence length/rhythm, verbal habits, 3+ words/topics they never say),
  written before the script. Lines are not swappable between characters. Why: interchangeable lines read generic.
  Check: swap two speakers' lines in 5 random exchanges; if nothing feels wrong, rewrite.
- **Generic test:** if any character in any show could say the line ("We have to stop him", "It's not over"),
  rewrite it with a detail only this character in this scene would use. Check: <=1 generic line per 10.
- **Specific world references:** >=1 concrete name, number, place or callback to an earlier episode per 15 s of
  dialogue (the Rs 40 charger, gali 7, "the tablet from EP01"). Check: highlight them in the script.
- **Subtext first:** the character says the want sideways (deflects, jokes, orders something else); never
  narrate what the picture shows ("he's behind you" over a shot of him behind you). Check: delete each line that
  repeats the frame; the scene must still work.
- **Every line has a job:** plan, stakes, character, or relationship; tag each line P/S/C/R. Untagged = cut.
  Check: 100% tagged; cut any line that duplicates the previous line's job.
- **One quotable signature line** per episode or video (<=8 words, said at a hit or hold, captioned big, reused in
  the outro or next teaser). Antagonist threats are specific to them (their method, history, the hero's cost), not
  "you will pay". Check: name the line and its timestamp.
- **Banter stays in character and degrades with the villain's losses:** crew talk tightens, then breaks (radio
  protocol slips to names, then panic, then silence). Check: tag each villain line by composure 1-5; the trend
  falls across the fight.
- **Code-mixed Hinglish:** Hindi grammar and emotion, English for tech/system/street-English words, Devanagari for
  Hindi and Latin for English in the TTS text, captions in Latin script (Hinglish) matching the spoken line
  exactly; each line fits its slot at natural speed (<=1.12x; trim words, never rush). Check: `lint_script.py`
  plus measured line duration vs slot.
- **Table-read check:** read all lines aloud in order with speaker names hidden; each speaker must still be
  identifiable by rhythm and wording (>=80% correct by a second reader). Then run `ig-human` / an AI-slop check
  (no poetic filler, no em-dashes, no stock phrases). Check: log the result before the gate.

## 9. Character readability and motion (lessons from the EP02 v4 pilot; every one was a real failure)
- **Subject size (9:16 phone):** main subject bbox height >= 40% of H in a wide, >= 60% in an MS, >= 85% in a
  CU; a pure establishing "geo" frame >= 28%. Solve the camera from the wanted size and screen position
  (frame-subject helper); keep the camera low (chest height or below) for action so the ground does not eat
  the frame. Why: demo wides had subjects at 2-5% of the frame and 40% empty asphalt. Check: per-cut gate on the
  main subject's own bbox (`meta.framing`).
- **Value separation:** a dark figure needs a lighter background behind it, a light figure a darker one. Do it
  with light and set dressing, never with outlines or a per-shot grade: an in-world lit plane (shopfront and neon,
  a lamp cone with backlit rain, a lit steam plume, a wet wall with a neon stripe) that fades to dark at its
  edges, covers <= 35% of the frame and changes type from shot to shot; the character's own light source
  (a glowing weapon, a visor) as a key on their armour; a pool of light under each figure. Why: black armour on a
  black-blue alley dissolved at phone size; the first fix (flat pastel shutters everywhere) killed the night
  mood. Check: luminance contrast of the subject's body/rim vs a 3-11 px ring outside its mask >= 0.18.
- **Acting on the character's own pixels:** each on-screen character changes pose or expression at least every
  ~1 s outside a scripted freeze (breath, eye darts, head turn on the key word, flinch, weight shift).
  Camera moves, rain and grade must not count. Check: normalised silhouette diff per character layer.
- **Locomotion is a cycle, not a held pose:** a run is contact -> down -> passing -> up -> flight. Support or
  push-off leg nearly straight (knee <= 15 degrees) in >= 35% of frames, swing knee folds 100-130 degrees with
  the heel kicked high on a sprint, pelvis highest at push-off and only 3-5% below standing at the down pose,
  both feet off the ground ~2 frames per step above ~4 m/s, torso leaning 10-20 degrees from the ankles (not a
  hunch from the hips), arms pumping opposite the legs, head level. Why: a crouch key pose held through a charge,
  with a small thigh scissor on top, looked like "squatting" to the viewer. Check: mean hip height over the run
  >= 0.92 of standing; a straight-leg phase and a flight phase exist.
- **Gait must match the view:** a 2D side-plane rig only works in profile. Running toward or away from the camera,
  the stride is foreshortening (front foot lower and larger, back foot tucked, shin shortened toward the lens) and
  the feet stay about hip-width apart; drawing the profile stride in a front view splays the legs sideways into a
  straddle that reads as a squat. Stage runs in profile or 3/4-side when the rig is 2D, or project the stride by
  the actor's yaw to camera. Carry weapons at shoulder height while running; raise them only as anticipation.
  Check: in front to 3/4 views, lateral foot spread <= 1.4x hip width in >= 85% of run frames.
- **Canonical bodies in every shot:** action rigs must drive or skin the canonical character asset (its armour
  bulk, plates, limb thickness, silhouette). A generic FK skeleton read as thin blocky stick robots. Check: the
  135 px thumbnail test: the pose and the character are recognisable.
- **Ownership is obvious in OTS and two-shots:** a glowing weapon must sit clearly in its owner's hand, well
  away from the foreground character; back details (plates, packs) must not make a hero read as an enemy.
- **Held stays held in every cut, wides included:** a grabbed character is still in the grip in the geography
  wide, not standing free (continuity of action).

## 10. Lessons from "The Last Visit" (85-shot cut-paper reel on a supplied audio track; every one was a real failure)
- **One layer per character.** If all actors draw into one shared layer canvas, a nearer actor wipes an earlier one
  (a toddler vanished mid-shot; multi-actor shots lost people). Give each actor its own layer, composite in depth
  order. Check: every multi-actor shot on the sheet shows every actor in every cut.
- **The head follows the body's facing.** Front, 3/4 and profile show the face; a back view only when the shot
  says the back is to camera. A back-of-head is never a flat near-black disk: mid-dark hair with strands and a
  lighter highlight arc, ears and a nape (`drawBackHead`). A front-facing body with a back-view head, or a
  defocused foreground head with no lit rim, reads as a hole in the frame.
- **Hats and costume must read as the material.** A hard dome with ear-guards read as a steel helmet. Knit hats
  need rib lines, a soft pom, a folded band and soft flaps; the two kids need distinct silhouettes and colours.
- **Kids run differently:** the adult stance leg gave hip 0.73 (a squat). Child proportions need an upright stance
  leg and a higher cadence (hip >= 0.92, spread <= 1.4x). Decide child vs adult by the character's age, not
  only its height.
- **Gates must see every character.** Characters drawn by shot-local helpers (OTS stand-ins, dogs) were invisible
  to the motion check, so their numbers never moved. Register any hand-drawn subject with the checker
  (`markSubject`). A passing gate on an unregistered actor proves nothing.
- **Gates pass, frames can still fail.** The black-disk heads passed every gate. The Lead opens a 2 fps sheet of
  the whole reel and every fixed shot before reporting; never trust a builder's gate table or reclassify a
  shot type (wide to insert) just to pass.
- **Exact-audio reels:** transcribe (ASR) and fix by hand, map every line to a shot window, write the shot list
  and clue ledger from the audio, build to the fixed timeline (no retiming), render segments, concat `-c copy`,
  mux the original audio with `-c:a copy` and verify it is byte-identical and picture - audio < 0.05 s.
  Captions must match the spoken line exactly (check proper words, e.g. "Thank you" not "I love you").
- **A vanish is a dissolve, not a dark shape:** glowing rim fading with the subject, embers or flakes lifting on
  the light for ~1 s, then a held empty frame. Value-separate it from the sun or sky behind it.
- **Framing check for CUs:** heads in the upper third with headroom, eyes never cropped, no 50% empty ground;
  `frameSubject` or hand-set cameras both need a previewed frame.
