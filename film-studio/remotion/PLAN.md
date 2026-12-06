# Remotion integration plan (2026-12-06, draft for user approval)

Sources: Steps 79 (film-studio audit), 80 (Root Access audit), 83 (Remotion research). Remotion 4.0.548; free for an individual creator ("an individual, whether for personal or commercial use", remotion.dev/docs/license/pricing).

## Core idea
Our drawing code is pure Canvas 2D `(ctx, t)`: fake-3D kit (~6.2k lines), widgets, fx, Root Access characters (~15k lines), kit FX (~3.4k) and shots (~14k). Do NOT rewrite it in React.
Remotion becomes the **shell**: timeline, preview Studio with sliders, captions, transitions, title/outro cards, parallel rendering. Our code draws inside a Remotion canvas through one adapter.

Adapter trick: alias `@napi-rs/canvas` (162 refs) in Remotion's webpack config to a browser shim (`createCanvas` -> DOM/OffscreenCanvas, `GlobalFonts.registerFromPath` -> FontFace + delayRender, `loadImage`). `fs` reads (lipsync, shots/index, title_cards) -> JSON preloaded via staticFile/calculateMetadata. Zero edits to shot files.

## Replace
1. Frame loop / renderer: `render_and_lint.mjs` (single-thread PNG cache) and `render_ep0X.mjs` compositor -> Remotion compositions (<Sequence> per scene/shot), renderMedia with concurrency on GitHub Actions. Keep `lintTimeline`.
2. Captions: `lib/captions.mjs`, `drawShotCaptions` -> React/HTML captions from voice.py word timings (@remotion/captions). Chrome HarfBuzz shaping, CSS wrapping. Rule kept: captions match the spoken line exactly.
3. Cuts between shots/scenes: `@remotion/transitions` TransitionSeries (in-shot camera moves stay in kit/camera_fx).
4. Title cards, end cards, the ~8 s branded outro, HUD/UI cards: React + CSS (+ Remotion Elements).

## Upgrade (keep the code, run it inside Remotion)
- `<SceneCanvas>` wrapper for the reel `scene.mjs` VideoClock contract; `<ShotCanvas>` wrapper for Root Access `draw(ctx, f, env)` incl. satsuei + grade passes.
- Zod props per shot (durations, push-in %, camera arc, prop/hand anchor offsets) -> Studio sliders. Targets our most common fix loops (timing, prop placement, framing) without cloud round trips.
- `<Audio src=mix.wav>` for picture/sound sync preview only.

## Keep untouched
voice.py (Kalpa), lint_script.py, beats.py, sfx.sh, build_audio.mjs + master_and_qa (spaces, ducking, qsin joins, loudness: AGENTS.md audio rules), look_check, motion_check, check_cuts, review loop, docs. AGENTS.md render rule: cloud renders shot SEGMENTS, phone assembles with `ffmpeg -c copy` (Remotion segments must use identical encode settings). No @remotion/three (WebGL broken on phone; fake-3D rule).

## Phases (each ends with a go/no-go)
- **P0 Spike (2–3 Steps):** `remotion/` package; adapter; port fake3d-demo (15 s) + one EP02 shot. Tests: (a) Chrome Headless Shell + `remotion still` in PRoot, (b) Studio on phone, (c) GH Actions render time vs current (~230–400 ms/frame cloud), (d) pixel diff vs @napi-rs frames, (e) Devanagari caption shaping. GO if (a) or (b) works and cloud speed <= 1.5x current with matching pixels.
- **P1 Reels:** film-studio Remotion template (timeline.json -> composition, SceneCanvas, React captions, mix.wav, transitions); `render_remotion.yml` workflow (added via GitHub connector by the Lead); A/B re-render of Kitaab.
- **P2 Root Access:** ShotCanvas + Zod shot props + Studio for EP02/EP03; GH Actions matrix segment renders; local concat unchanged; A/B one segment.
- **P3 Polish:** React title cards/outro, Elements, SKILL.md workflow, tests, sync skill to GitHub repo + installed copy.

## Risks
Chrome in PRoot may need flags (--no-sandbox --disable-gpu --disable-dev-shm-usage) or may not run; Chrome screenshot overhead may make cloud renders slower than @napi-rs; Devanagari and Skia vs Chrome canvas pixel differences; RAM on phone.
