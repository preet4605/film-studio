# Phone notes (ARM64 Android, Ubuntu 20.04 under PRoot)

Tested 2026-11-29 on the user's phone.

## Works
- Node 24, ffmpeg/ffprobe 7.0.2 (static), Python 3.8 (stdlib; no numpy).
- `@napi-rs/canvas` (the 2D engine): about 70–230 ms per 1080x1920 frame for 2D scenes with a 720x540 VHS pass.
- edge-tts online synthesis (e.g. hi-IN-MadhurNeural, hi-IN-SwaraNeural) with WordBoundary timing. `--list-voices` sometimes fails (IPv6); synthesis doesn't.
- The ARM64 chrome-headless-shell (Chrome for Testing 153):
  - Playwright refuses "ubuntu20.04-arm64", so install with `PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu22.04-arm64`.
  - It needs apt libs (setup_phone.sh installs them; run `dpkg --configure -a` first if dpkg was interrupted).
- Lemo's full 2D pipeline (still → readcheck → video.mjs → mux.sh) at 1080x1920 through `scripts/chrome2d.sh` (`--disable-gpu`, CPU compositing) with `LEMO_ANGLE=default`, which is lemo_env.sh's default. A 6.5 s test film took 194 frames in 15 s (2 workers), then mux gave -13.2 LUFS. Through SwiftShader (`chrome.sh`), single stills work but back-to-back screenshots fail ("Unable to capture screenshot"), so use it only for WebGL probing.
- Older note: Lemo's `core/render/still.mjs` on 2D-canvas demos, via `scripts/chrome.sh` (`--enable-unsafe-swiftshader --no-sandbox --disable-dev-shm-usage`) and `LEMO_ANGLE=swiftshader`: Whiteboard at 1920x1080 takes about 450 ms per frame.

## Broken
- **WebGL.** SwiftShader starts and reports a WebGL2 renderer, but shaders draw nothing (pixels read back 0,0,0,0) and Lemo's 3D demos lose their context. The likely cause is PRoot blocking SwiftShader's shader JIT. `--in-process-gpu` crashes Chrome. Treat every demo using three.js or `core/post/crt.js` as non-renderable here.
- Python 3.11 is not available by default, so Lemo's `.venv` tools (sfx.py, sampler, tts.py/Kokoro, asr_check) are untested. Use `$FS/scripts/sfx.sh`, ffmpeg and `voice.py` instead.

## Tiers (references/style-tiers.json)
- **A-native (12):** briefing-board, city-symphony, firefly-pointillism, halftone-dossier, ipad-sketch, living-screencast, microscope, newsreel, one-line, oscilloscope-math, spreadsheet, whiteboard. firefly and oscilloscope are Python-rendered (film.py), so check their requirements.txt before promising them.
- **B-port (62):** the demo uses WebGL post or shaders but the look is essentially 2D (paper, ink, print, type, flat graphics). A 2D port can be very close.
- **C-3d (26):** the demo uses three.js. Port only when the style is about the camera or the medium, not about 3D objects (see SKILL.md §3).

## Porting a GPU technique to 2D (2D engine, @napi-rs/canvas)
- **Post passes (VHS, CRT, grain, bloom):** render the world at low resolution on an offscreen canvas, then do a per-pixel pass with getImageData/putImageData. At 720x540 that's fine on this CPU. See `lib/vhs2d.mjs`.
- **Bloom on one emissive colour:** draw the source twice: once solid, once enlarged with a radial gradient using `globalCompositeOperation='lighter'`.
- **Fog / dead zones:** draw far slices darker, tinted toward a fog colour × local light. A silhouette must stand against SOME light (a sign's spill), or it disappears.
- **Perspective spaces (corridors, rooms):** one-point projection of wall/floor/ceiling slices back to front (`sc = focal / z`), lit per slice by the sum of nearby panels.
- **Depth of field / autofocus:** draw blurred by rendering smaller and scaling up, or box-blur the low-res buffer. Animate focus with overshoot.
- **Text on surfaces:** render the text on its own high-res canvas first, then place it, so it survives the VHS pass. Keep the lens parallel to the page.
- **Bitmap OSD/UI over the post pass:** draw it on the main canvas after the pass so it stays crisp.

## Performance and safety
- The full render is 30 fps × duration frames. Check with `--draft` (540x960@15) first.
- Run renders in the background with a log; rerunning resumes from `cache/<scene>_<hash>/`.
- Astromni's step checks forbid absolute paths outside the workspace (e.g. `/tmp/x.json`); write check outputs inside the project.
