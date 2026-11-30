---
name: code-video-studio
description: Create deterministic 2D programmatic videos, 9:16 Reels/Shorts, Hindi/Hinglish horror-science documentaries, orbital physics simulations, animated character explainers, and FFmpeg-mastered edits on Node v24 + HTML5/Canvas/SVG/GSAP/KaTeX.
---

# code-video-studio

Lean router for deterministic 2D video production on **Node v24 + `@napi-rs/canvas` + static `bin/ffmpeg`** (ARM64 PRoot native; headless Chromium `--no-sandbox --disable-dev-shm-usage` optional). Load **only** the rule or reference file needed for the active task.

## Fast Path (Post-Processing Only)

For trimming, 9:16 reframing, LUFS loudness normalization, or ASS/SRT caption burn-in on existing footage, skip Gates 1–3 and run Gate 4 directly:

```bash
node scripts/master_and_qa.mjs --project <dir> --json
```

See [ffmpeg-mastering.md](references/ffmpeg-mastering.md) for ordered filter chains and platform presets.

## 4-Gate Production Contract

### Gate 1 — Preflight & Timed Audio
1. Run `node scripts/doctor.mjs --json` to verify `node >= 24`, `ffmpeg`, `ffprobe`, `@napi-rs/canvas` (or Chromium), fonts, and TTS.
2. Build `timeline.json` ([timeline.schema.json](templates/timeline.schema.json)) with `node scripts/audio_timeline.mjs --script <file> --out <dir> [--preset reel-720] [--audio <file>]`: uses TTS or `--audio` `ffprobe` sync, or deterministic WPM fallback (`audio_file: null`).
3. Fetch CC Tier 3 media with `node scripts/fetch_wikimedia.mjs --query <q> --out <dir>` and log all Tier 2/3 assets in `assets.json` ([assets.schema.json](templates/assets.schema.json)).

### Gate 2 — Deterministic Scene Code & 3-Tier Assets
1. Implement `scene.mjs` exporting `VideoClock.setTime(seconds)` and `draw(ctx, width, height, timeline)` per [html-canvas-video.md](rules/html-canvas-video.md).
2. Follow the determinism ban-list (no `Math.random()`, `Date.now()`, `requestAnimationFrame`, or CSS transitions).
3. Build characters and media using the 3-Tier system in [character-assets.md](rules/character-assets.md).

### Gate 3 — Draft Render, Crash-Resume & Timeline Lint
1. Run draft render + static lint first (`540x960 @ 15fps`):
   ```bash
   node scripts/render_and_lint.mjs --project <dir> --draft --json
   ```
2. `render_and_lint.mjs` enforces: `>= 1` animated property per active beat, static holds `<= 20%` (excluding `"mood": "suspense"` with `ambient_motion: true`), WCAG 2.3.1 strobe cap (`<= 3` flashes/s), captions `<= 18` CPS / `<= 2` lines / `<= 42` chars per line, and 9:16 safe-zone bounds.
3. Per-scene hashes (`cache/<id>_<hash>/`) verify all `frame_XXXXXX.png` files for crash-resume on Android OOM.
4. Once draft motion passes, render full resolution (`1080x1920 @ 30fps`) by omitting `--draft`.

### Gate 4 — FFmpeg Mastering & Contact-Sheet QA
1. Master and verify (add `--bgm auto --sfx-auto --preset reel-vocal` for Reels):
   ```bash
   node scripts/master_and_qa.mjs --project <dir> --bgm auto --sfx-auto --preset reel-vocal --json
   ```
2. Outputs H.264 `yuv420p` + 48 kHz AAC `+faststart` normalized to `-16 LUFS` (mobile) / `-14 LUFS` (web) with `-1.5 dBTP` true-peak ceiling, generates `out/qa_contact_sheet.png` (`3x2` tiles), and validates streams via `ffprobe`.
3. Inspect `out/qa_contact_sheet.png` in a clean review pass (readability, A/V sync, 9:16 safe zones, and Tier 2 mythic iconography/anatomy QA) before delivery.

## Progressive Disclosure Map

- **Engine & Determinism**: [rules/html-canvas-video.md](rules/html-canvas-video.md)
- **3-Tier Characters & Provenance**: [rules/character-assets.md](rules/character-assets.md)
- **Explainer / Physics / Horror Widgets**: [references/widgets-and-motion.md](references/widgets-and-motion.md)
- **EN/HI Storytelling & Horror Reels**: [references/narrative-horror-reels.md](references/narrative-horror-reels.md)
- **FFmpeg Mastering & Captions**: [references/ffmpeg-mastering.md](references/ffmpeg-mastering.md)
- **Schemas & Example**: [templates/timeline.schema.json](templates/timeline.schema.json), [templates/assets.schema.json](templates/assets.schema.json), [examples/hello-15s/](examples/hello-15s/timeline.json)

## Clean-Room & Licensing Note

All scripts, rules, and widgets are authored clean-room under MIT. Never copy code from AGPL-3.0 (`OpenMontage`), PolyForm Noncommercial (`onetake`), or CC BY-NC 4.0 (`lemo-animi`) repositories.
