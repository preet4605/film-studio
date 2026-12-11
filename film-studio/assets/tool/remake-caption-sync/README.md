# Remake caption + shot sync (Dec 11, Kamra 13 / Pair neeche / Shamshan raakh v4)
Remake captions must be timed from what is actually spoken, never by hand.
1. `python3 capsync.py <creator audio> lines.json heard.json --words words.json`
   Whisper large-v3-turbo word timestamps (HF_HUB_OFFLINE=1 once the model is cached), 8 s windows with 1 s overlap
   (25 s windows ran out of memory). Aligns caption words to heard words (difflib), prints drift per line.
2. `python3 refine.py <creator audio> lines.json heard.json` -> heard_ref.json
   Whisper puts a word's start at the previous word's end (it swallows pauses). Refines each start to the speech-band
   (300-3000 Hz) energy rise. Drift after refine: Kamra median 1.24 s, Pair 0.11 s, Shamshan 0.04 s.
3. `python3 patch_scene.py scene.mjs scene_v4.mjs lines.json heard_ref.json lines_v4.json [i=start ...]`
   Moves only lines off by > 0.25 s; builds a piecewise-linear map so the picture follows the voice
   (render time TT -> old scene time RINV(TT)); captions, voice envelope and grain run on real time; adds NOCAP=1.
   Use i=start overrides where the caption leaves out words the creator says.
4. Check: a frame 0.35 s after every line start in one sheet; each frame must show its own caption and shot.
Mux: `-map 0:v -map 1:a -c:a copy`, never `-shortest` (it trimmed Pair neeche's audio once); md5 of `-vn -c copy -f adts -` must equal the source.
The creator's audio itself never goes in this library.
