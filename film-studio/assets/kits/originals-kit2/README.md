# originals-kit (from the originals thread, Dec 11 2026)

Reusable code assets from the originals: Nanaji ka voice note, Naai ki dukaan, Kunde ka kuan, Saas ki choti, Kal ka akhbaar (DAY), Bed number 6 (NIGHT). All drawn in code (Kispe house look), so nothing here was generated or paid for. No remake creator audio is in this folder.

| Asset | Type | Tags | Preview |
|---|---|---|---|
| cast.mjs: nanaji, nani, mama, pinky, sonu, dada, bunty, dadi, maa, saas, meera, rahul | characters (drawCharacter presets; pass overrides for eyes, brows, mouth, life) | old man, old woman, uncle, girl, boy, young man, mother, bride, mother-in-law, husband | previews/cast-preview.png |
| props.mjs: phone + heldPhone (WhatsApp-style family group, voice notes), almirah (lockable), armchair, blister pack, photoNanaji / photoBride (garlanded portrait), barber chair, wellSide / wellRing, deadTree, braid, comb, thali, trunk, stairs (locked door at top) | props | phone horror, death in family, barber shop, village well, haunted house | previews/props-preview.png |
| kit/core.mjs | engine helpers: layers with parallax (composeLayers), fog, light shafts, glow, vignette, grain, chroma, Devanagari captions | fake 3D, cinematic | |
| kit/sets.mjs | sets: nightSky, rooftops, road, pole, amberWall, tileFloor, hangingBulb, lantern, wallClock, framedPicture, marigoldGarland, diya | Indian home, lane at night | |
| kit/night.mjs | autoNight lights-off grade: blue moon key, warm sources kept, side light (o.side), extra lights, flicker before scares, crushed blacks | night, lights off, scary | examples/*-shots.mjs end block |
| kit/film.mjs + kit/chars.mjs | film runner (shots on script lines, hits, captions) and character drawing | | |
| tools/cover.mjs | thumbnail maker: frame at time t without captions, contrast lift, big Devanagari hook with yellow keyword, inside centre square crop | thumbnail, cover | previews/cover-example-nanaji.jpg |
| sound/*-sound.py | own BGM beds and SFX made in code (drones, knocks, phone ding and voice-note phone EQ, smash, clock tick, drop-then-hit) | bgm, sfx | |
| examples/*-shots.mjs | full shot lists of the four reels, for reusing rooms and camera moves | | |
| examples/akhbaar-shots.mjs (inside spec): newspaper (masthead date with circled "कल", printed family photo, red strike + "नहीं", fold), caneChair, chai with steam, redPen, diary (shaky handwriting); sets verandah, jaali (occluder), lane with cycle paperwala, drawingRoom with TV ticker, hospital (day, drip), doorstep with doormat, almirahInside (stacked papers) | DAY props and sets; cast reuse nanaji (no shawl), maa, bunty | newspaper, time slip, family home, daylight, hospital day | previews/akhbaar-sheet.png, previews/cover-example-akhbaar.jpg |
| examples/bed6-shots.mjs (inside spec): monitor (ECG trace driven by a fear curve bpm6(t), flat option), hospital bed, idCard (patient band "मरीज़ / बेड ६"), nurse cap; characters nurse (sonu preset in white), patient (same face, yellow skin, tube), Sister Mercy (open_long hair, bindi, cap), Dr Verma (mama + glasses); sets ward, corridor (tube light, sleeping attendants), desk (warm lamp), darkRow (rows of beds) | NIGHT props, sets and cast; reveal prop blurred until its line (blur ramp) | ICU, hospital night, nurse, doctor, you-were-the-patient | previews/bed6-sheet.png, previews/cover-example-bed6.jpg |
| sound/akhbaar-sound.py | santoor() detuned music-box bed (vectorized), thwack (paper on doormat), pen scratch, page flip, bird, horn, cycle bell, TV ticker beep, far pressure-cooker whistle | day bgm, sfx | |
| sound/bed6-sound.py | ICU room tone + ventilator vent(), monitor beep() on a continuous-phase beats(bpm) track, switch_click, flatline, heart(), tube buzz, string cluster + 55 Hz drone, drop() helper | night bgm, hospital sfx | |
| tools/fish_lines.py | builds voice.wav from Fish per-line MP3s: trims silence, per-line gain (--gain n15:18 for whispers) with soft limiter, script pauses as gaps, remaps the Edge timeline onto Fish timing using punctuation pauses as anchors | voice, Fish, caption sync | |

Use: put this folder next to node_modules with @napi-rs/canvas; fonts load from film-studio/engine/fonts. braid and wellRing need their own arguments (see examples).
