# Saajan Saajan: railway dulhan, remaster direction (v2)

Source: Love's own reel instagram.com/reel/DgKldzYM1UA (doomsday_penguin), 57.32 s.
Audio: the source track, stream-copied bit-exact (no edit, no duck, no added SFX). Picture is all new, code-drawn 2D with fake 3D (pinhole perspective rigs, multiplane parallax, depth haze), no AI images, no stock.

## Research (2026-12-11)
- "Desi Batman" IS the Saajan Saajan trend: Sujal Jaiswar's reels put a dead-serious Batman in railway tracks, chai stalls and village lanes, cut to a remix of "Saajan Saajan Teri Dulhan" (Aarzoo, 1999). The joke and the hook come from shooting absurd desi moments with Hollywood-teaser seriousness. (The Pioneer, 26 Nov 2026; Aaj Tak, 18 Nov 2026)
- Looks named for the trend: muted, desaturated, earthy grade with ONE strong accent colour; heroic low angles, low tracking, slow push-ins, wide establishing shots, OTS, side tracking, face close-ups, orbits; slow motion on the action beat; misty light beams. (Apnotak, 26-29 Nov 2026; Oakgen, 26 Nov 2026)
- Why it spreads: contrast (dark-knight mood vs desi set), a mini-story anyone follows with no words (threat, chase, rescue), and a romantic 90s song under action. (Oakgen, 26 Nov 2026)
- Applied here: teaser seriousness, desaturated teal night with dulhan red as the only saturated colour, slow-mo hero frames on the two drops, a wordless story, the song's own words become the twist ("teri dulhan sajaungi": she takes him as her saajan).

## Measured audio map (librosa, hop 64, analysis/audio_map.json + hits.json)
- 161.5 BPM, beat 0.366 s, bar 1.464 s. Intro phrases (mid onsets): 0.058 0.479 0.824 2.273 3.680 5.065 5.941 6.301 6.667 7.210 7.741 8.127 9.038 9.593 10.115 12.225 13.941.
- Pre-drop gap: hats dip 14.25-14.50. DROP 14.817 (snare/mid), sub 14.838.
- Chase bar downbeats (snare attack): 16.277 17.737 19.200 20.666 22.126 23.589 25.054 26.523 28.006 29.449 30.914 32.377 33.837 35.300 36.766, extra hit 37.314.
- Breakdown 37.88-41.98 (about 4 dB quieter, bass sparse); 8th-note roll 40.25-42.62 (every 0.18 s). RE-DROP 41.982.
- Post re-drop downbeats: 43.363 44.080 45.543 47.009 48.472 49.940 51.394 52.860; final hit 53.899/53.969.
- Song hard cut 54.32 (digital silence from 54.33). 54.5-57.32 is the original end-card drone (sub only).

## Story (wordless, complete)
2:40 AM. A young man cycles home with a wedding card in his basket. The crossing barrier is down, the signal blinks red. A dulhan stands on the tracks. A train comes; she does not move. He flees; she follows without walking, closer every time he looks. He makes it home and bolts the door... she is inside. Cut back to the crossing as the train passes: in the wagon gaps, his bicycle lies by the rails, lamp on, wheel spinning, and beside it the dulhan holds the hand of her new groom, him, in a sehra. Last hit: the wedding card on the rail. End card: "उसे उसका साजन मिल गया".
Plant: the wedding card (shot 3) and the lamp (shot 2). Re-read: he never reached home. Argument line: did he reach home or not?
Myth by its real rules: churel's feet point backwards (shot 16).

## Look
- Night = lights off. Key = cold blue moonlight; motivated sources only: bicycle dynamo lamp (warm), crossing signal (red), train headlight (white-amber), one house window (warm, then off). Crushed blacks, vignette 0.86, haze in every beam, grain, target 30-50 mean luma (dark exteriors lower, subject always edge-lit).
- Grade: soft-light teal + multiply cool; only saturated colour = dulhan red (lehenga, signal); gold glints on jewellery.
- Depth in every shot: pinhole ground plane (rails, sleepers, poles, houses), 3+ parallax layers, foreground occluders, depth haze, focus blur on far plane.
- Film: whip blur first 0.12 s of a cut, bloom (+hit pulse), chromatic split 1.2 + 6*hit px, anamorphic streak on headlight/lamp, grain, scratches, letterbox: full frame intro, 584 px band on the two drops and the last hit, 1100 chase, 1250 breakdown.
- Camera: one dominant move per shot, moves start on the cut's onset; shake 3-6 px x hit pulse (decay 11/s) on chase hits; slow-mo only on the two drops.

## Shot list (cut = nearest frame to the measured onset)
| # | in-out (s) | event | shot | camera | light |
|---|---|---|---|---|---|
| 1 | 0.00-2.27 | intro phrase 1 (0.058/0.479/0.824) | Extreme wide: moon, clouds, qasba rooftops, rail line to horizon, tiny red signal. Title "साजन साजन" lights per onset, "एक देसी हॉरर" on 0.824 | drone crane down + tilt | moon key, red pin light |
| 2 | 2.27-3.68 | 2.273 | Heroic low angle: cyclist silhouette crosses giant moon; dynamo lamp clicks ON on the cut (light streak) | low static, slight track | moon backlight + lamp |
| 3 | 3.68-5.07 | 3.680 | OTS rear 3/4: handlebars, basket with wedding card, lamp cone on dirt road, "रेलवे फाटक" sign passes | dolly forward behind rider | lamp cone, moon |
| 4 | 5.07-6.67 | 5.065 (+5.941, 6.301 blinks) | Wide: crossing, barrier down, signal blinks red on onsets; cyclist rolls in and stops | locked, slow push | red signal + moon |
| 5 | 6.67-7.74 | 6.667 (eyes 7.210) | Face close-up, split light (red/blue); eyes dart on 7.21 | push-in | signal red side, moon |
| 6 | 7.74-9.04 | 7.741 (8.127 reveal) | POV down the rails in fog: red figure appears far on the tracks on 8.127 | creep forward | moon, fog |
| 7 | 9.04-10.12 | 9.038 | Reverse low angle behind the dulhan: dupatta flowing to camera, cyclist small at the barrier | low dolly | moon rim on red |
| 8 | 10.12-12.23 | 10.115 (flicker 10.68) | ECU eyes, sweat; signal flickers on the 10.68 hit | slow push | red flicker |
| 9 | 12.23-13.94 | 12.225 (riser) | Rail-level dolly: pebbles jump, headlight glow grows at the vanishing point | fast low dolly | growing headlight |
| 10 | 13.94-14.75 | 13.941 | Dulhan slowly turns her head; halo grows; everything dies at 14.6; black 14.75-14.82 | slow push | headlight halo |
| 11 | 14.82-16.28 | DROP 14.817 | HERO: headlight blast behind her, backlit, dupatta in slow-mo, anamorphic flare, 584 bars snap | slow-mo ramp, push, dutch -0.05 | train headlight |
| 12 | 16.28-17.74 | 16.277 | Side tracking: he flees L to R, train wagons stream behind, poles whip past in front | side track, hit shake | lamp + wagon light |
| 13 | 17.74-19.20 | 17.737 | Front chase (low, ahead of him): lamp flare; dulhan small in the fog behind | reverse dolly | lamp, moon |
| 14 | 19.20-20.67 | 19.200 | Bicycle mirror ECU: she steps closer on each beat (4 steps) | static, glint | moon in mirror |
| 15 | 20.67-22.13 | 20.666 | Top-down drone over the gali: lamp cone, red dot trailing | overhead, slow rotate | lamp |
| 16 | 22.13-23.59 | 22.126 | Ground level: wheel whips past, then her feet glide past, backwards, payal glint | locked low | moon |
| 17 | 23.59-25.05 | 23.589 | Front chase: she is mid-distance now | reverse dolly | lamp |
| 18 | 25.05-26.52 | 25.054 | OTS behind her veil: he pedals ahead in his lamp light | follow | lamp ahead |
| 19 | 26.52-28.00 | 26.523 | Gali side track, dutch: shuttered chai stall, streetlight dies as he passes | track, dutch 0.07 | dying streetlight |
| 20 | 28.00-29.45 | 28.006 | Side close: his terrified face looking back | track | lamp bounce |
| 21 | 29.45-30.91 | 29.449 | POV look back: empty lane (absence) | handheld | moon |
| 22 | 30.91-32.38 | 30.914 | Front medium: he slows, breathes; the red dupatta edge slides onto his shoulder | slow push | lamp flicker |
| 23 | 32.38-33.84 | 32.377 | Mirror: the veil fills the mirror | static, glint | moon |
| 24 | 33.84-35.30 | 33.837 | Crane up wide: lane to his house, one warm window | crane up | warm window |
| 25 | 35.30-36.77 | 35.300 | Front chase: she is right behind him, hands reaching | reverse dolly, shake | lamp |
| 26 | 36.77-37.31 | 36.766 | WHIP: veiled face huge, dutch 0.12 to 0, chroma +10 | settle | headlight rim |
| 27 | 37.31-37.88 | 37.314 | Door slams shut from inside: black | punch | moon slit |
| 28 | 37.88-40.07 | breakdown | Locked wide inside: dark room, moon shafts through barred window, he slumps against the door | locked | moon shafts |
| 29 | 40.07-41.98 | roll 40.25-41.9 | Slow push to the window; bar shadows flicker per roll onset; veil shadow crosses; swell; black 41.92 | push + swell | moon |
| 30 | 41.98-43.36 | RE-DROP 41.982 | She is inside: low angle, behind him, backlit by the window, eyes glow red; slow-mo; 584 bars | slow-mo ramp | window moon |
| 31 | 43.36-45.54 | 43.363 / 44.080 | Veil lifts slowly: only dark and two red eyes, gold nath glint | push | eye glow |
| 32 | 45.54-47.01 | 45.543 | His scream face, rattle | handheld shake | moon |
| 33 | 47.01-48.47 | 47.009 | Exterior crossing, train passing: wagon gaps on hits reveal his bicycle by the rails, lamp on, wheel spinning | locked wide | wagon strobe |
| 34 | 48.47-49.94 | 48.472 | Next gaps: the dulhan stands beside the bike | locked | strobe |
| 35 | 49.94-51.39 | 49.940 | Next gaps: beside her, him, in a sehra, holding her hand | locked | strobe |
| 36 | 51.39-52.86 | 51.394 | Push in on the couple: they turn to camera | push | train backlight |
| 37 | 52.86-53.90 | 52.860 | Both faces, eyes glow | push, 584 bars | eye glow |
| 38 | 53.90-54.32 | final hit 53.899 | ECU the wedding card on the rail in lamp light; hard cut to black on the song's last sample | lock | lamp |
| end | 54.33-57.32 | end drone | Black, two red eyes, "उसे उसका साजन मिल गया", @doomsday_penguin | static | eyes |

## Checks planned
Contact sheet every 2 s + a frame at every cut; cut times vs measured onsets (frame-quantised, <= 17 ms); audio stream compared bit-exact to source (md5 of decoded PCM); mean/p5 luma per shot; cyclist pedal/knee rig sheet; cover in centre 1:1 crop. earshot listening models can't download here (*.hf.co blocked), so sound is measured only; the audio is untouched anyway.

## Build notes (as rendered, v3)
- Shot 3 is a handlebar over-the-shoulder with the basket and the wedding card in the foreground (the card plants the last shot).
- Shot 11 opens on a 760 px letterbox and eases to 1100 by 16.25 s; shot 30 the same by 43.3 s.
- Veil close-ups (26, 31) are a dedicated ghunghat close-up: red zari-edged veil sides, sheer front veil with netting that lifts from 44.08 s, glowing eyes, nath and maang tikka.
- Global exposure lift 1.45 in the film post keeps blacks crushed while opening the mids.

## Changes in v4 (after review, Dec 11)
- No letterbox anywhere: every shot is composed for the full 9:16 frame; the room gets a rafter ceiling, a still fan, a dead bulb and a calendar instead of a black top.
- Dulhan: no smile line on the ghoonghat; face stays hidden in shadow under the veil, only two small eye points and an edge light. The veil close-ups start fully covered.
- The boy's close-ups (s05, s08, s20, s32) are now side-lit silhouette profiles and an extreme eye close-up (build/faces.mjs), matching the silhouette world.
- s15 is a steep drone shot down on the lane: rooftops, rails, him in his lamp pool, her gaining behind.
- s16: her backward feet and lehenga hem enter at 22.4 s over a low view of the lane, so the beat after the wheel whip is never empty.
- Mirror shots show the real lane behind the mirror with his handlebar and hand out of focus in front.
- Depth: out-of-focus foreground signal post (s04), pole (s06), masts whipping past in the chase (s13, s17, s25), his shoulder (s21), a neem branch (s24), the crossing signal post (s33-36).
- Crossing (s33-36) rebuilt full frame: the train fills the frame and each coupling gap, timed to the cuts, shows what waits beyond the barrier.
- Grade exposure lift 1.75 (was 1.45) so the full frame keeps the lights-off look without going muddy.

## Changes in v5 (Love: "Who is this", Dec 11)
- He wears the same dark woollen topi with a pom-pom and a mustard muffler in every shot (wides, rides, room), so he reads as one person.
- The three side-profile close-ups are replaced with different shot types: s05 over his shoulder at the crossing (head snaps toward the tracks on 7.21); s20 low and close in front of him riding, twisting back over his shoulder at her, small and red down the lane; s32 her point of view, high angle down on him pressed against the door, screaming, her shadow and hand reaching in. The eye close-up (s08) now has his topi band at the top of frame.
