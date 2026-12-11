# Lights-off night look (standing rule, Dec 2026)

The user rejected a night reel because it "doesn't look scary enough and it's bright like lights are on in room".
From then on every night or dark-interior shot is lit as if the lights are off.

## The look
- **Name the source** of every night shot in the shot notes: moon through a window, one lantern or diya, a phone screen, a pyre, a streetlight, a doorway. Nothing else lights the frame.
- **Key:** cool blue moonlight. **At most one warm motivated source** (lantern, diya, fire), with flame flicker.
- **One-side face light**: the face is lit from the source side; the other side falls into shadow.
- **Shadow pools and black corners**, heavy vignette (≥ 0.86 strength), crushed blacks (p5 luma ≈ 0–3).
- **Flicker before scares** (the source stutters 0.3–0.8 s before the hit).
- **Ghosts live in darkness**: shown by their eyes (kept bright, slight glow) or an edge light, never fully lit.
- **Targets:** interiors and close-ups ~40–50 mean luma with contrast; dark wides can sit at 20–35 when the subject still reads; daytime scenes stay brighter (45–60) so the night contrast lands.

## Tools
### Originals kit: `lib/light.mjs`
`spec.post = lightPost`; each shot gets a light entry `{ filter, ambient, pools:[{x,y,r,c,a,warm,flicker}], beam, flicker:[[a,b,depth]], gain }`.
Inside a draw, `lamp(x, px, py, r, color, a, tag)` records a light at a world position (follows the camera); `keep(x, kind, px, py, w, h, glowColor)` keeps a small area (ghost eyes, a lit doorway) at full graded brightness.
Example: `films/originals/choti/kalpa/shots_kalpa.mjs` in the project (Saas ki choti, relit night mean 36, day 47–61).

### Finished VideoClock scenes (remakes): `lib/autolight.mjs`
`AL.autoLight(ctx, W, H, L)` right after `M.renderStage(...)`/`r.post` and before the vignette, chroma, grain and captions.
It grades the frame, builds a light map from the frame's own bright areas (relative to its mean, so an evenly lit room goes dark and only lamps, fire, windows and moonlit edges stay lit), tints the light by its source colour, keeps saturated emissives (red ghost eyes, embers) lit, and adds an optional key pool for one-side face light.
Presets: `AL.NIGHT` (blue moon), `AL.WARM` (one warm lamp interior). Per-shot table overrides `ambient`, `filter`, `gain`, `rel`, `key:{x,y,r,a,c}`.
Example (Shamshan remake):
```js
const LT = { crackle: { filter: 'saturate(0.6) contrast(1.3) brightness(0.62)', rel: 0.9 } };
for (const id of ['road_wide', 'empty_road']) LT[id] = { ambient: [0.36, 0.43, 0.68], filter: 'saturate(0.6) contrast(1.2) brightness(1.3)' };
function lightFor(sh, t) { return { ...(HOME.has(sh.id) ? AL.WARM : AL.NIGHT), ...(LT[sh.id] || {}) }; }
// in draw(): if (process.env.AL !== '0') AL.autoLight(ctx, W, H, lightFor(sh, t));
```
Cost: about 0.3–0.5 s a frame at 1080x1920.

## Check (part of the strict self-review)
1. Render a still at every beat with and without the pass (`AL=0`) and print mean luma per frame.
2. Look at the sheet: is every night frame dark with a visible source, faces readable on one side, ghost eyes visible, captions readable?
3. A flat, evenly lit night frame fails. Fix the light table and check again before the full render.
