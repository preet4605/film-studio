# Fake-3D horror Reels

## The rule

Every horror Reel is fake 3D. The film is drawn in 2D on a canvas with a
perspective camera, so it reads as three-dimensional. There is no WebGL: this
phone cannot render it, and the 2D engine is the whole renderer. Do not reach
for a 3D library or a GPU.

The look MUST vary per film, driven by the environment. Never reuse the same
environment + seed + palette as a recent film. Pick a different environment
from the account's last 3 films where possible, then change the seed, the camera
presets and the palette. A viewer should tell two Reels apart from one frame.
Memory rule: every reel = 2D-made-3D, look varies by environment. One niche per
Instagram account (horror rule-based, survival rule-based, other horror); never
cross-post copies.

## The three modules

Import these relatively from `films/<name>/scene.mjs`. Exact export names:

- `scene3d.mjs`: `createCamera`, `lookAt`, `cameraPath`, `handheld`, `worldToCamera`,
  `project(cam,p,w,h)` -> `{x,y,depth,scale}` or null, `createScene3D`, `addBox`,
  `addQuad`, `addPlane`, `addLine`, `addBillboard(scene,{x,y,z,w,h,draw})`
  (bottom-centre anchored), `addCard(scene,{points,image,back,subdiv,emissive,lit,alpha,visible})`,
  `renderScene3D(ctx,scene,cam,w,h,t)`, `mixHex`,
  `shadeHex`. Painter-sorted flat-shaded polygons and textured quads with fog, near-plane clipping,
  and point and directional lights.
- `atmos3d.mjs`: `drawLightCone`, `drawGlow`, `drawDust`, `drawRain`, `drawMist`, `bloomPass`,
  `drawLetterbox(ctx,w,h,{visible,color,progress})`,
  `drawIris(ctx,w,h,{cx,cy,r,feather,color,ring})`, `drawVignette3D`,
  `drawCounterHUD` (BENCH-style counter with alert/glitch), `drawFearMeter`.
- `envs3d.mjs`: `ENV_NAMES`, `ENV_MOODS`, `buildEnvironment(name,{seed,labels,mood})` ->
  `{name,seed,mood,scene,look,anchors,cameras,fx}`, `renderEnvironment(ctx,env,cam,w,h,t)`,
  `drawFigure(ctx,pxW,pxH,info,{pose,color,eyes,rim,phase,fogColor})`.

Build the environment once at module load, not inside `draw()`; pass `labels` to put the film's own words in the world. For now only `railway-platform` reads `labels` (the station name); the other environments ignore them.

## Paper cards (paper3d.mjs)

For pop-up book scenes, `addCard(scene, opts)` attaches a mutable 4-point world quad (`[TL, TR, BR, BL]`) with a canvas/Image texture, `back` (`'#efe6d6'` or mirrored image), `subdiv` (default 4), `lit`, `emissive`, `alpha`, and `visible`. `paper3d.mjs` provides:
- `makePaperArt(drawFn, {w,h,ink,border,edge,borderPx,grainSeed})` -> die-cut canvas with off-white border, cardboard edge, and grain.
- `makeSilhouette(canvas, color)` -> single-colour alpha silhouette for shadows (use `lit: false`, `back: sil`).
- `hingedCard({hinge,width,height,yaw,angle})` -> `[TL,TR,BR,BL]` from flat `-z` (`0`) to vertical (`pi/2`).
- `pageTurnPoints({spine,pageW,pageH,angle,curl})` -> 2 half-page quads turning right (`0`) to left (`pi`).
- `groundShadow(points, light, groundY)` -> projects points onto `groundY + 0.0005`; `popEase(t,t0,dur)` -> back-out ease.

## The six environments

- `railway-platform`: grey-teal, cold overhead tubes, yellow edge line, benches;
  waiting, counting, something arriving at the end.
- `level-crossing`: teal night, moon, striped barrier, red signal, letterbox
  built into `env.fx`; a reveal held behind the barrier.
- `haveli-corridor`: dark wood, warm amber lantern pools, golden dust; a slow
  walk toward a figure at the far end.
- `village-lane`: blue-grey moonlight, huts, a well, one warm window; a neighbour
  who should not be there.
- `hospital-ward`: sickly green, some tubes off, flicker; a count or wrong-room
  reveal.
- `forest-trail`: near-black, soft torch beam, fireflies; a short pursuit or eyes
  in the beam.

Seeds reshuffle props, offset camera position/FOV slightly per preset, and
shift hue subtly, so a new seed is a new set. Camera presets are
`establish`, `push`, `low`, `dutch`, `pov` and `reveal`, each `(u 0..1) => cam`
where `u` is shot progress; call one per shot and ease `u` yourself.
`env.anchors` includes `subject`, `near` and `far`, plus points such as `signal`.

## Moods

For a new film, pick an `env + mood` not used by that account in its last 3 films, and confirm with `look_check` before the long render. Pass `mood` to `buildEnvironment(name, { seed, labels, mood })`; `mood = null` selects the first (default) mood listed for that environment.

- `railway-platform` / `cold-tube`: grey-teal night with cold white overhead tubes and distant red signal.
- `railway-platform` / `sodium-rain`: warm orange sodium lamps, falling rain streaks, and wet floor reflections.
- `railway-platform` / `blackout-signal`: all tubes dead except one weak flicker, heavy crimson fog, dominant red signal.
- `level-crossing` / `moonlit-teal`: teal night sky with full moon, drifting mist, and red crossing signal.
- `level-crossing` / `monsoon-storm`: dark slate-blue storm without moon, heavy angled rain, and rare sheet lightning.
- `level-crossing` / `dawn-fog`: pre-dawn grey-mauve sky, dense low fog, no moon, red signal glowing through mist.
- `haveli-corridor` / `lantern-amber`: warm amber hanging lanterns casting pools of golden dust down aged timber.
- `haveli-corridor` / `moonbeam-blue`: lanterns extinguished, cold blue slanted window shafts cutting across the floor.
- `haveli-corridor` / `diya-red`: low red-orange oil-lamp glows hugging the floor with deep shadows overhead.
- `village-lane` / `blue-moon`: blue-grey moonlight over mud huts, well, and one warm lit window.
- `village-lane` / `bonfire-orange`: orange fire glow behind the huts, low warm light, drifting smoke-mist, no blue cast.
- `village-lane` / `fog-white`: dense pale overcast fog, low contrast, dark hut silhouettes, and one dim window.
- `hospital-ward` / `sick-green`: clinical sickly green overhead tubes with half the fixtures dead and flickering.
- `hospital-ward` / `emergency-red`: ceiling tubes off, slow-pulsing red emergency wall beacons only.
- `hospital-ward` / `cold-dawn`: ceiling tubes off, cold blue-white dawn window shafts entering from one side.
- `forest-trail` / `torch-green`: near-black woods lit by a handheld torch cone, green mist, and fireflies.
- `forest-trail` / `violet-moon`: no torch, violet-blue moonlight shafts filtering down through trees with dense fireflies.
- `forest-trail` / `grey-mist`: dense cold grey ground fog with one far warm lantern as the sole warm point.

## Minimal scene.mjs recipe

```js
import { buildEnvironment, renderEnvironment } from '<relative>/lib/envs3d.mjs';
import { drawIris, drawLetterbox, drawCounterHUD } from '<relative>/lib/atmos3d.mjs';
import { drawCaptions } from '<relative>/lib/captions.mjs';
const env = buildEnvironment('village-lane', { seed: 7 }); // once, at module load
export const VideoClock = {
  setTime(t) { this.t = Number(t) || 0; },
  draw(ctx, width, height, timeline) {
    const t = this.t;
    const cam = env.cameras.push(Math.min(1, t / 5)); // establish/push/low/dutch/pov/reveal
    renderEnvironment(ctx, env, cam, width, height, t);
    drawCounterHUD(ctx, width, height, { label: 'WELL', value: 3, t });
    drawIris(ctx, width, height, { cx: 0.5, cy: 0.5, r: 0.6 });
    drawLetterbox(ctx, width, height, { visible: 0.62, progress: 1 });
    drawCaptions(ctx, width / 1080, timeline, t);
  },
};
```

`films/fake3d-demo/scene.mjs` is the working example: 15 s across
railway-platform -> level-crossing -> haveli-corridor. Copy its structure, not
its environments or seeds.

## Lessons from the demo

Read `films/fake3d-demo/NOTES.md` in full before drawing geometry between the camera and a figure. A figure that must sit BEHIND geometry goes into the scene once at module load with `addBillboard`; the painter sort hides it correctly. Do not draw it afterwards with `project()`: that puts it in front of everything, whatever its world depth says.

`drawFigure`'s `rim` is only a small head arc. In dark environments add a soft
backlight halo behind the figure and a faint offset rim pass, or the silhouette
disappears black-on-black. The demo's `drawReadableFigure` shows the pattern.

`level-crossing`'s `env.fx` draws the letterbox at full progress, so the bars
snap shut from frame 0. To animate them, call `renderScene3D` plus your own
atmos passes (`drawMist`, `drawGlow`, `bloomPass`, `drawVignette3D`) and then
`drawLetterbox` with your own `progress`. Draw long rails and lines in 1-2 m
segments; one long line sorts against the wrong geometry and gets hidden.

## Look targets

Aim on 0-255: mean luminance 20-50; at least 18% of sampled pixels near-black; a few bright highlights, not an evenly lit frame; saturation <= 160. The user's best Reels sit at level crossing 19.3 and railway platform 29.7 mean luminance. Dark is good; mush is not. The `look_check` dark warning now fires only below 16.

## Variety gate

Before the long render run
`node $FS/scripts/look_check.mjs --video <draft.mp4> --slug <name> --env <env> --account <handle>`.
Verdict `too-similar` means change the environment, seed, camera presets or
palette, then check again before spending time on the long render. `warn` means
look at the frames yourself. `--account` limits the verdict to that account's
recent films: a look may match a different niche account without failing, but
`nearestAny` still reports the closest film across all accounts. After posting,
rerun with `--record` so `references/look_registry.json` remembers the film; it
compares nearest distance, not exact match, so reusing a look is caught.

There is no need to encode a draft just to check the look: pass an existing
frame cache directly with `--frames films/<name>/cache`. The checker samples
frames evenly across the whole cache (including `scene_<hash>/` subfolders), so
this is a no-encode option before the long render.

## Draft render

Run `node $FS/engine/scripts/render_and_lint.mjs --project films/<name> --draft`.
It writes PNG frames to the project's cache only, at 540x960@15, with lint and
crash-resumable caching. Encode with a script like
`films/fake3d-demo/tools/encode_draft.sh`, which builds an ffconcat list from
`cache/render_manifest.json` and runs `ffmpeg -c:v libx264 -crf 23`. Speed is
about 25-45 ms per frame at 540x960. Run the long 1080x1920@30 render in the
background with a log; Android may kill it, and rerunning resumes from cache.
