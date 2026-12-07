# Tier A-native: rendering with Lemo's own engine

- **A-native** (12): render with **Lemo's own engine**. The film is your own Lemo page in `films/<name>/` (Lemo mounts folders outside the library under `/@film/`), never the demo edited.
1. Start from the 9:16 template, which already reads voice.py's `timeline.json` (captions with the spoken word highlighted, `TEXTS` for readcheck):
   ```bash
   cp $FS/templates/lemo-page/* films/<name>/ && mkdir -p films/<name>/fonts
   cp $FS/engine/fonts/NotoSansDevanagari-Bold.ttf $FS/engine/fonts/NotoSans-Bold.ttf films/<name>/fonts/
   ```
2. AFTER the treatment, study the style's demo for technique: `$LEMO_DIR/styles/<slug>/demo/` (run its `tools/fonts.sh` from `$LEMO_DIR` if it has one; copy the fonts and helper modules you need into `films/<name>/`). Library helpers load by absolute URL, e.g. `import … from '/core/lib.js'`.
3. Replace `drawWorld(t)` in `film.js` with the style's look. Demos are 16:9 with fixed 1920x1080 layout, so re-lay out for 9:16: the page takes its size from the viewport (`innerWidth/innerHeight`), so design in units of `s = W/1080` and keep text in the safe zone.
4. Voice: `scripts/voice.py` writes `timeline.json` + `voice/voice.wav` straight into the film folder (Lemo's own tts.py/asr_check.py need Python 3.11, which isn't on this phone). Sound: build `audio/mix.wav` as in §8.
5. Render with Lemo's tools (tested on this phone: 194 frames at 1080x1920 in 15 s):
   ```bash
   source $FS/scripts/lemo_env.sh          # phone default: chrome2d.sh (CPU compositing), LEMO_ANGLE=default
   D=$(realpath films/<name>)
   (cd $LEMO_DIR && node core/render/still.mjs $D 0.5 3 10 --size 1080x1920)    # → $D/stills/t_*.jpg
   (cd $LEMO_DIR && node core/render/readcheck.mjs $D --size 1080x1920)         # Lemo's reading-time check (stricter than ours: chars/15 + 1.5 s)
   (cd $LEMO_DIR && node core/render/video.mjs $D --fps 30 --size 1080x1920 --workers 2)   # → $D/out/video.mp4
   sh $LEMO_DIR/core/render/mux.sh $D/out/video.mp4 $D/audio/mix.wav $D/out/<name>.mp4 30   # −14 LUFS, true peak ≤ −1 dBTP
   ```
Preview a library style: `bash $FS/scripts/lemo_still.sh <slug> 5`. Never use `LEMO_GPU=1` on this phone: back-to-back screenshots fail through SwiftShader.
