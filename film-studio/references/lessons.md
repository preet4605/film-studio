# Lessons from the films made with this skill (don't repeat them)

1. **Don't speed the voice to hit a length.** A 60 s Hindi horror read at +25% with pauses cut to 30% passed every check but was rushed. Cutting the script from 147 to 116 words at +9% with full pauses fixed it. Horror needs its pauses.
2. **The voice cache must key on the text.** Line audio keyed only by line id silently reused old audio after the script changed. voice.py now hashes text, voice, rate and pitch.
3. **Readable hook in the first second.** A reviewer flagged 2 s of dark door with no text before the first caption. Put on-screen text up by about 0.3 s.
4. **Pops and titles must not cover other text.** "ठक" knock pops landed on the phone clock, the recorder title and the CTA question. A camcorder title covered the rule the shot existed to show. Give every pop/title a fixed safe anchor per scene, and end titles before the shot's key text is in focus.
5. **The last beat needs screen time.** The final knock's pop was visible for 4 frames before the loop cut. Hold at least 0.25 s.
6. **Clear captions before the final sting** so the sting lands on a clean frame.
7. **A presence must be visible.** A silhouette drawn black-on-black in a dead zone was invisible. Put a faint light source behind it (here, the exit sign's red spill) so its dark shape stands out.
8. **Engagement is built into the film:** a count-the-knocks game (11 knocks, 1 hidden at -17 dB, 1 after the question), a loop where the last frame matches the first, and the answer as a pinned comment after 12–24 h.
9. **Verify the delivered MP4**, not only the intermediates: frames at each cue, `volumedetect` on tension-hush windows and cue peaks, flash rate, and frame-to-frame motion continuity.
10. **Say what wasn't checked.** Nobody can listen to audio on this phone, so ask the user to listen once for pronunciation and sound character.
11. **Name the tier honestly.** A 2D port follows the style's rules; it's not Lemo's renderer. Say so in the delivery.
12. **Never gate the master bus to digital zero (`volume=0`) or freeze camera motion dead still mid-film.** A hard cut to `-91 dB` silence followed by full ambience snapping back sounds and looks like two separate clips stitched together. Use natural stinger reverb decay, a smooth `-10` to `-12 dB` bed dip over unbroken roomtone/hiss, continuous subtle camera drift, and a smooth final tail fade right up to the loop boundary.
13. **Never run English-only `ig-human` `humanize.py` on Devanagari text.** It deletes `U+200C`/`U+200D` (ZWNJ/ZWJ) and corrupts Hindi conjuncts. Use `scripts/lint_script.py` (which preserves Indic joiners and catches raw digits in Hindi TTS lines before spending TTS credits).
14. **Night must look lights-off.** A night reel lit like a room with the lights on was rejected as not scary. Every night shot names its source and goes through the lights-off check (`references/lights-off.md`).
15. **Emotion goes in the spoken text.** Kalpa and Speechify ignore emotion tags; write the cue into the narration so it sounds natural ("धीमी आवाज़ में दादी ने बोला").
16. **Don't slow a voice to sound scary.** Speechify takes slowed with SSML were rejected as too slow; use normal speed and let pauses and the drop-then-hit carry the dread.
17. **napi-rs canvas can defer drawImage of a live canvas.** For stills, snapshot with getImageData/putImageData before drawing one canvas into another.
18. **Reuse before you build.** Search the asset library first and add new pieces back (`references/asset-library.md`).
