# film-studio rewrite plan (draft for Love's yes, Dec 11 2026)

Nothing here is built yet. No code changes until Love says yes. The library, ship gate and old reels keep working through the change; each step below is shippable on its own.

## 0. Why rewrite
- Every reel so far is a one-off: 1,000 to 3,000 lines of drawing code per reel (shots.mjs, scene.mjs, sound.py), written fresh, then copied into the library afterwards. That is why assets went missing and why each fix (sync, luma, cover, "bor" vs "bog") had to be found again per reel.
- Checks lived in several scripts plus memory. tools/ship_gate.sh (built tonight) now holds them in one place; the rewrite makes the build itself follow the same structure.
- The engine, gates and library should not know what genre they are making. Horror is one pack; comedy, facts, news and day stories are other packs on the same machine.

## 1. Target shape: a reel is a plan file, not code
```
reels/<slug>/plan.json      # the only per-reel file a builder writes
  { style: "ginti-toon", genre: "horror-night", account, length_s,
    lines:   [{id, speaker, voice, text, cue}],            # what is said (and how)
    scenes:  [{id, line_ids, set, cast:[{asset, look, at}], props, camera, light, fx}],   # library names only
    hits:    [{at: "line:n6.word:2", kind: "slam", db: +6}], drops, beds,
    captions:{style, roman|dev, keywords}, cover:{at_s, text, keyword}, posting:{caption, hashtags} }
```
- Fixed renderer `engine/render.mjs plan.json`: reads the plan, pulls every set, character, prop, fx, camera move and caption style from `assets/INDEX.json`, renders. No per-reel drawing code.
- Something new (a creature, a set) is written first as a library module (`META`, `draw`, `preview`, thumb), registered, then named in the plan. The ship gate already fails a reel whose sources aren't in the library; in the new shape there are no reel sources to miss.
- Times come from the voice: plan positions are `line:word` anchors, resolved after the voice exists (Whisper word times, refined to the energy onset). Captions, cuts and hits can't drift from the voice because they are never typed as seconds.
- Sound is the same: `engine/sound.py plan.json` builds the bed, hits, drops and mix from `assets/sfx` + `sfx-core`, to the pack's loudness targets.

## 2. Build loop (gate after every step, not only at the end)
1. Script -> `ship_gate --stage script` (slop, hook rule, variety vs last 3, voice cues, pack rules).
2. Voice -> `--stage voice` (Whisper per line, key words, pace band, pronunciation dictionary). Bad lines are re-voiced alone.
3. Plan -> `--stage plan` (every asset name exists with a thumb; light named per night shot; cover from the first 20% and before the twist).
4. Render -> per-shot: a shot that fails (luma, black %, frozen frame, speed, parallax) re-renders alone; the reel is assembled from shot files, so one fix costs one shot, not 90 s.
5. Sound -> `--stage sound` (LUFS, true peak, bed under voice, hits, dead air) + the earshot listen log.
6. Full `ship_gate` -> pass output pasted in the reply; only then hosting and POSTING.md.

## 3. Kalpa pronunciation dictionary
- `references/pronounce.json`: word -> safe spelling + reason, applied before TTS, checked by Whisper after. Seed entries from tonight: word-final र before र turns into a stop ("बोर" heard "bog"; use "बोरिंग"); Speechify aditya drops a line-initial प/फ (पेट्रोल heard एट्रोल); numbers written as words.
- Every Whisper near-miss the gate prints becomes a candidate entry; a human ear (Love) confirms before it is added.

## 4. SKILL.md: one page
- One page: the loop above, the hard rules (no posting without Love's yes, no keys, no creator audio in the library, covers never spoil), and where to look. Packs, style guides, lessons and tool docs load only when the plan names them (references on demand).
- Today's SKILL.md is 201 lines plus 13 reference files read up front. The horror path stops reading Lemo styles; Lemo stays as an on-demand style pack.

## 5. Weekly numbers feed the templates
- Each Monday: read every posted reel's skip %, avg watch, shares/1k, saves/1k (Windsor), compare with its plan (hook length, reveal %, length, hits, cover type), and write the result into the pack's template defaults (e.g. night hook must finish by 5 s; reveal at 60-75 %). The rubric changes when the numbers disagree with it, never the numbers.

## 6. Genre-neutral core, genre packs on top
| Layer | Genre-neutral (one copy) | Swappable per pack |
|---|---|---|
| Plan + renderer | plan schema, anchors, camera, parallax, captions engine, cover tool | default shot grammar, caption look |
| Sound | sfx-core, beds, mix, LUFS/true-peak | bed palette, hit density, loudness target |
| Gates | ship_gate (voice, sync, picture stats, cover position, caption length, library, rights) | pack rules: horror = BIBLE (slop list, night hook rule, luma 40-50, lights-off); comedy = beat timing; facts = source citation; news = date + source on screen |
| Library | INDEX.json, modules, thumbs, sheets | the pack's own assets, tagged by style |
| Writing | script schema, voice cues, variety check | the pack's bible: hooks, structure, ending types |

## 7. Styles: 5+ distinct looks for horror
All have to render in our 2D canvas engine (headless Chrome is blocked here, so Lemo's WebGL/three.js demos have to be ported to Canvas 2D). Feasibility below is my reading of each Lemo STYLE.md engine section; the 5 s test decides.

| # | Style | Lemo invariants we keep | 2D port | 5 s test | Fits |
|---|---|---|---|---|---|
| 1 | **Ginti cinematic toon** (house look, current) | n/a (ours): big-face toon cast, fake-3D multiplane, lights-off night, yellow keyword captions | running now | none needed | every night rule story; DAY reels in day grade |
| 2 | **Found footage / CCTV / phone screen** (`backrooms`, plus `security-xray`, `thermal-camera` as variants) | camcorder tape grammar: VHS shader (chroma bleed, tracking lines, head-switch noise), bitmap OSD (REC, timecode), rules instead of monsters; x-ray: objects only as dual-energy colour by material; thermal: iron palette, brightness = temperature | Easy for VHS/CCTV: `lib/vhs2d.mjs` and `lib/osd_bitmap.mjs` already exist. X-ray and thermal: medium (their demos build 3D geometry; port as 2D shapes with a density/temperature buffer mapped through the palette) | CCTV corner cam in a PG corridor, timestamp 02:13, a figure that is only there on frames 40-44; thermal variant: a bed where one body is cold | tech/app horror, "rules" reels, hostel/PG/office/hospital night shifts, "is it in the footage" twists |
| 3 | **Shadow-puppet** | lamp light through dyed hide (multiply transmission), carved lace holes brightest, jointed puppets on rods with tremor, press-on/lift-off, night = fewer lamps (never blue), placard subtitles | Medium: their compositor is WebGL2, but it is per-pixel multiply + lamp lobes + tonemap, which Canvas 2D does with `multiply` and an offscreen buffer; slower, fine at 1080x1920 | one carved chudail puppet pressed onto the cloth, lamp gutters, her feet turn backward on a gong hit | folk myths told as a legend (max 1 in 3 per bible), "dadi ki kahani" framing |
| 4 | **Manga panels** | black-and-white G-pen ink, screentone, one spot colour (red), panels opening on the beat, slammed SFX lettering, speed lines | Easy: kit.js is panel/tone/balloon drawing, all 2D | 3 panels open on 3 knocks; panel 3 = eyes in the door gap, red spot colour, SFX "ठक" slammed | fast scare chains, creature reveals, school/hostel stories, younger viewers |
| 5 | **Scratch film / silent film** (`scratch-film`, `silent-film`) | needle-scratched images on black emulsion, hand-redrawn boil (15 redraws/s), dye tint; silent: engraved ink + silver wash, 4:3 print flicker, intertitles | Easy for scratch (base.js is 2D); silent-film: medium (its footage redraw is WebGL2; our own drawings skip that part) | a 1930s haveli "photo that moves": a woman scratched in white turns her head, intertitle card "वो कभी नहीं मुड़ती थी" | old village legends, "this happened in 1947" confessions, cursed-object proof stories |
| D1 | **Watercolor** (DAY alternate) | translucent brush strokes with dry-brush white on cotton paper that paints itself, handwritten notes | Easy: Canvas 2D stroke engine | a courtyard painting itself in, Nani's umbrella the only red | DAY emotional stories (Nani ka chhata, Parchhai) |
| D2 | **Isometric picture book** (DAY alternate) | one real place in true isometric, flat colour, small faceless people from behind doing the rule | Easy: engine.js/kit.js copy as is | a society building where one flat's clocks run 20 min slow | DAY "इस <place> में" rule stories |

Lemo (all 90 styles) stays as an on-demand style pack: loaded only when a plan names a non-house style, never in the horror path.

## 8. Style packs for non-horror reels
Same plan, renderer, gates and library; a pack = template plan + style module + pack rules + a 5 s test.

| Reel type | Styles (Lemo) | 2D port | 5 s test | Pack rules |
|---|---|---|---|---|
| Day emotional story | watercolor, isometric-picture-book, papercut-red | all easy (2D engines; papercut uses multiply transmission, 2D) | papercut: a red window-flower bride whose cut-out tears on the beat | DAY luma 130+, one sendable character, quiet re-read ending (bible E5) |
| Comedy | rubber-hose, stick-explainer, midcentury-toon | all easy (2D toon/ink engines) | rubber-hose: a dancing pressure cooker whistles on the joke's beat | beat timing: setup <= 6 s, punch on a hit, 1-2 callbacks; no slop words |
| Facts / explainer | whiteboard, sketchnote, map-explainer, dataviz | whiteboard, sketchnote, dataviz easy; map-explainer hard (3D terrain from real elevation data, which may be blocked here; a flat 2D map version is feasible) | dataviz: one bar chart drawn in pencil with a handwritten note pinned to the tallest bar | every number on screen carries its source and date; gate checks a sources block in the plan |
| News / updates | news-package, caption-news | likely 2D (caption-news is 2D over photos; news-package to confirm) | caption-news: three slammed captions over our own frames, date stamp on screen | date and source on screen; no footage we have no rights to; no claims without a source |
| Fast trend / meme edits | text-flash-cuts, pop-art | likely 2D (text-flash-cuts engine not described; pop-art printer is 2D) | text-flash-cuts: 2-9 frame Devanagari title cards cutting on a beat | a meme only with a dated source from the last 14 days showing it trending in India (bible rule 11) |

## 9. Order of work (each step needs Love's yes first)
1. Plan schema + renderer for the house look, rebuilt from tonight's library modules; rebuild Boring v2c from a plan and diff it against the posted reel frame by frame (proof the renderer matches).
2. `--stage` mode in ship_gate; per-shot render and re-render.
3. Pronunciation dictionary + one-page SKILL.md.
4. The four new horror looks (2-5) as style modules, a 5 s test each, Love picks.
5. Non-horror packs, one 5 s test per style, Love picks which go further.
6. Weekly numbers job.

## 10. Renderer choice: canvas + ffmpeg, Remotion only as a later option
- No, the rewrite does not use Remotion. Every reel so far renders with our own Canvas 2D engine (@napi-rs/canvas) piped into ffmpeg, and that stays the renderer: it runs in this container, is deterministic frame by frame, and needs no browser.
- `remotion/` in the repo is an unproven spike from Dec 6 (Remotion 4.0.548). It bundles our existing canvas scenes unchanged and its Studio gives a live preview, but `remotion render` needs headless Chrome, which crashes on the phone and is blocked in this cloud container. The cloud speed and picture-match test in `remotion/PLAN.md` never ran.
- Later option, for live preview only: renders would run on GitHub Actions (`remotion/cloud/remotion.yml` exists). Cost: about 3-8 extra minutes per render for the job to start, install Chrome and upload; Actions minutes (free on public repos, 2,000/month on the free private plan, and film-studio is private); one more dependency to keep working. It would add a scrub-and-tweak preview, not a better picture. Worth testing only after step 1 of section 9, and only if Love wants a live preview.

## 11. How we'll know it worked
- First reel built from a plan: record wall time, tool calls, lines written for the reel and gate fails per stage, against Boring v2c (built by hand across v1 to v2c). I can't read token counts directly, so these are the stand-ins; if a token counter becomes available we log it too.
- Targets: per-reel code written = 0 lines (plan only); ship gate passes on the first full run after stage gates; a fix to one shot re-renders one shot.
