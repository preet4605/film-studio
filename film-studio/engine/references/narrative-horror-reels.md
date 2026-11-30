# Narrative, Character & Horror 9:16 Reels Guide

## 1. EN & Hindi/Hinglish Beat Curves

Structure 30–180s vertical storytelling and horror-science Reels around a 6-beat tension arc:
1. **Hook (`0–3s`)**: Surprising visual anomaly, question, or uncanny fact. Never start with a static title card.
2. **Uncanny Setup (`3–12s`)**: Establish setting, stakes, and character/subject inside 9:16 safe zones.
3. **Escalation (`12–35s`)**: 2–3 rising beats (gauges climbing, X-ray reveals, narrowing camera).
4. **False Relief (`35–42s`)**: Brief calm or seeming explanation before the turn.
5. **Snap / Reveal (`42–50s`)**: Stamp-slam, lighting shift, or mythic/scientific reveal.
6. **Callback (`50–60s`)**: Final twist or visual echo back to the Hook.

## 2. Audio-First Word Timing & 0–3 Frame Anticipation

- Generate `timeline.json` via `scripts/audio_timeline.mjs` with `[SCENE id=... mood=... ambient=...]`, `[NARRATOR]`, `[CHARACTER]`, `[WHISPER]`, and `[SFX name=...]`.
- **Pre-Word Anticipation**: Trigger visual reactions (eye widening, stamp slam, head turn, lightning flash) **0.03s–0.10s (1–3 frames at 30fps) BEFORE** the target word's `start_s` in `timeline.words`.
- **Word-Highlight Captions**: Pass the active word from `timeline.words` into `drawCaptionBar(..., { highlightWord })` for kinetic word-by-word emphasis.

## 3. 9:16 Safe Zones & Caption Readability

On `1080x1920` (scaled by `s = width / 1080`):
- **Keep faces, characters, badges, and captions inside**: `x: 60..900`, `y: 160..1560`.
- Right margin (`900..1080`) is reserved for Like/Comment/Share/Remix icons; bottom (`1560..1920`) is reserved for handle, caption description, and audio ticker.
- Captions must pass Gate 3 lint: `<= 18` CPS (grapheme clusters), `<= 2` lines, `<= 42` chars/line.

## 4. WCAG 2.3.1 Strobe Safety & Procedural Horror FX

- **Strobe Cap**: Never exceed **`<= 3` full-frame luminance flashes per second** (`flashes_per_sec <= 3` in `timeline.json`).
- **Procedural Horror FX (all deterministic from `t`)**:
  - **Seeded Film Grain**: Step `mulberry32(Math.floor(t * 15))` over sparse overlay dots (`alpha <= 0.08`).
  - **Vignette**: Radial gradient from transparent center to `rgba(0,0,0,0.75)` at corners.
  - **Flicker**: Deterministic multi-sine (`0.85 + 0.15 * Math.sin(t * 19) * Math.cos(t * 7)`), never exceeding 3Hz full-frame flashes.
  - **Dutch Angle & Handheld Shake**: Subtle `ctx.rotate(0.03 * Math.sin(t * 0.9))` + low-amplitude positional tremor.

## 5. Suspense-Aware Anti-Slideshow Rules

- Standard scenes require `>= 1` animated property per beat and static holds `<= 20%` of total beats.
- **Suspense Exception**: Slow-dread holds (`hold: true`) are allowed when `"mood": "suspense"` AND `"ambient_motion": true` are set on the scene, provided ambient camera creep, flicker, embers, or breathing rig motion remains active on screen.
