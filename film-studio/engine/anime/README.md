# engine/anime — anime-action kit (project-independent)

Deterministic canvas FX for TV-anime action at 1080x1920 logical, 30 fps. Pure functions of (frame, opts, seed);
no Math.random. Works at any canvas size (draft 540x960 ok). Ported from the Root Access kit.
Run tests: `cd engine && for t in anime/tests/test_*.mjs; do node $t; done` (sheets go to os.tmpdir()).
Smoke/usage: `node anime/example_fight_beat.mjs [outDir]` (30 frames 540x960 to tmp).

## Modules (all `import ... from './anime/<name>.mjs'`)
- `core.mjs`   clamp/lerp/ease, mulberry32/hashSeed, hex helpers, withCleanCtx, ensureFontsLoaded, cel, drawSafeText
- `palette.mjs` mutable `PALETTE` + `setPalette(overrides)` / `resetPalette()` (retint kit per film)
- `camera_util.mjs` `ease(t,name)`, `EASINGS`, `PARALLAX_FACTORS`, `withCameraTransform`
- `impact.mjs` impact frames, hit-stop, shake, speed lines, afterimages, smear, burst
- `fight.mjs`  joint-angle skeleton + FK, choreo timelines/easing, dash, fightFX contact ledger, tracking camera
- `aura.mjs`   power aura levels 0-3 (back halo, front arcs/eye ring, ignite)
- `closeup.mjs` heldCloseUp: living close-ups (push, handheld, blink, glint)
- `camera_fx.mjs` orbit/snapZoom/whipPan/dollyZoom/speedRamp, cadence (2s/3s), transitions
- `satsuei.mjs` compositing: haze, bloom, flare, light leak, chromatic aberration, presets
- `physics.mjs` wind, hair/cloth chains, splash, ripples, dustFall, debris, rain on body

## Retint for a new film
```js
import { setPalette } from './anime/palette.mjs';
setPalette({ ROOT_CYAN: '#FF4DA6', ROOT_CYAN_PALE: '#FFB3D9', HEAT_ORANGE: '#FFD60A' }); // call once, before render
```
Kit reads `PALETTE.KEY` at call time. Keys used most: INK_BLACK, PURE_WHITE, ROOT_CYAN(+_PALE), HEAT_*,
RAIN_*, SHOP_*, NEON_MAGENTA, ALERT_RED, BATON_ARC, SYSTEM_WHITE.

## Cheat-sheet (opts are objects; `ctx` = 2D context; `frame` = shot-local frame)
### impact.mjs
- `impactAllowed(prevFrames[], frame, fps=30) -> bool`  gate: <=3 flashes in any 1 s (`IMPACT_MAX_PER_SEC`)
- `impactFrame(ctx,w,h,{style:'ink'|'white'|'red', subject, focus:{x,y}, frame, seed, threshold})`
  rewrites current pixels to black/white + cracks. `subject` = character-only canvas -> clean silhouette.
  `'invert'` is kept only as an alias of `'ink'` (never colour invert).
- `hitStop(localFrame,{at,hold=4}) -> animFrame`  freeze at contact then resume (hold 3-6)
- `impactShake(frame,{at,ampPx=24,decayFrames=10,seed}) -> {x,y,rot}`  damped camera kick
- `impactBurst(ctx,{x,y,radius,color,frame,at,seed})`  ring + shards, 8 f life
- `speedLines(ctx,w,h,{mode:'focus'|'parallel',focus,angle,count,innerRadius,color,alpha,frame,seed})`
- `afterimages(ctx,(ctx,tOffset)=>draw,{trail:[{dx,dy,t}],count,spacingFrames,tint,alphaFalloff})`
- `smear(ctx,srcCanvas,{from:{x,y},to:{x,y},strength,frame})`  multi-tap stretch for a 1-frame swing

### fight.mjs  (actor-local: feet at 0,0; +x = facing; joint angle 0=down, +PI/2=forward)
- `choreo(keys,{skel:'val'|'grunt',overlap:[{to,from,gain,freq,zeta}]})` -> `{sample(f),joints(f),cadence(f),speed(f),end}`
  key = `{f,pose,ease,hold,smear,tag}`; sparse poses inherit. Joints (see `NEUTRAL`): x,lean,twist,head,aR/eR (lead arm,
  elbow), aL/eL, tF/kF, tB/kB, liftF/liftB, air, spin, hx/hy.
- Easing names (ease on the key you ARRIVE at): `linear in out inOut snap whip`, `anticip:0.25`, `overshoot:0.3`,
  `spring:1.2` (damped settle). `easeFn(name)`.
- `onTwosUnlessFast(f,tl)` / `tl.cadence(f)`: 3s holds, 2s normal, 1s fast/key frames. `makeLag(fn,{freq,zeta})`, `secondary(tl)`.
- `placeActor(skel,J,{x,y,scale,facing}) -> A` (A.rig = FK points: pelvis,neck,head,sh[],el[],ha[],hip[],kn[],ft[]);
  `actorPoint(A,p)` local->world; `fk(skel,J)`; `SKELS`.
- `fightFX()` -> `contact({id,at,hold,x,y,dir,color,shake,burst,sparks,debris,impact:'ink'|'white'|false,impactFrames})`
  register chronologically (anim frames). Per frame: `toAnim(realF)` (hit-stop), `camKick(realF)`,
  `burstPass(ctx,realF)` (world space), `impactPass(ctx,realF,{w,h,subject})` (screen space), `jitter`.
- `dash({from,to,f0,f1})` `.afterimages .backdrop`; `smearGhosts`, `tipTrail`+`swoosh`, `sparkShower`, `crackle`, `glowOutline`.
- `camera([{f,at:{x,y},zoom,dutch,ease,follow}],{follow,lead})(f)` -> `{x,y,zoom,dutchDeg}`; `withCam(ctx,cam,fn,w,h)`,
  `composeCam(base,kick)`, `cameraProject`.
- Rig adapter contract: `drawActor(ctx, mod, A, opts)` calls `mod.draw(ctx,{x,y,scale,facing,view:'3/4',rig,headTilt,...opts})`.
  Your character module must accept `rig` (points above + `tilt,coatOpen,chin,hemLift,flare,pockets,flow`) and draw from
  it. No character assets ship here (Root Access's val.mjs/grunts.mjs are project files); the example uses capsule figures.
  `spikeTipLocal/batonTipLocal` assume prop geometry of those rigs: adapt or ignore.

### aura.mjs  (level 0..3, fractional ok; needs the hero alone on a transparent `subject` canvas)
- `auraParams(level)`, `auraWind(level,frame,{seed,facing})`
- `drawAuraBack(ctx,{level,subject,frame,seed,scale,facing})` before the hero; `drawAuraFront(ctx,{level,anchors,frame,seed,scale,facing})`
  after. `anchors` = screen-space points (`spikeTip|handR`, eye ring, neck etc. as read in aura.mjs; the Root Access rig
  produces them; supply your own). `drawIgnite(ctx,{x,y,frame,at,scale,level,seed})` on the flare frame.

### closeup.mjs
- `heldCloseUp(f,frames,{seed,push=0.065,handheld=2.2}) -> {held,zoom,dx,dy,rot,blink,hairSway,auraFlicker,glint,blinkFrames}`
- `withHeldCloseUp(ctx,w,h,st,fn)` applies zoom/handheld; `drawEyeGlint(ctx,cx,cy,r,st)`; `HELD_MIN_FRAMES=24`.

### satsuei.mjs  (run on the finished frame, before your colour grade)
- `satsueiPass(ctx,w,h,preset,{frame,seed,overrides:{haze,bloom,flare,leak,aberration}})`
  presets: `shop_night alley_rain iden_reveal root_ignition title` (`SATSUEI_PRESETS`; copy+edit for your own).
- single stages: `bloom, depthHaze, lensFlare, lightLeak, chromaticAberration (2-4 f on heavy hits), shadeLayer`.

### physics.mjs
- Rain/water: `ripples(ctx,{x,y,frame,at,count,size})`, `splash(ctx,{x,y,frame,at,size})` (puddles),
  `rainDeflect(dropX,dropY,body)`, `drawRainOnBody(ctx,body,{frame,rate})`
- Debris: `debris(ctx,{x,y,frame,at,count,speed,colors,floorY})`, `dustFall(ctx,w,h,{frame,at,intensity,sourceY})`
- Cloth/hair: `wind(t,{dir,strength,gustSeed})`, `chainPose(t,opts)`+`drawStrand`, `cloth(t,opts)`+`drawCloth`
- Steam: no particle sim; use `steamWipe` (camera_fx transition) or `satsuei.depthHaze`.

### camera_fx.mjs
- Camera: `orbit(t01,{degrees,radiusPx,layers})`, `snapZoom(frame,{at,from,to,frames=4,overshoot})`,
  `whipPan(frame,{at,dir:'L|R|U|D',frames,distancePx})`, `dollyZoom(t01,{strength})`, `speedRamp(localFrame,segments)`
- Cadence: `onTwos(f)`, `onThrees(f)`, `cadenceTime(t,step,fps)`, `holdPose(frame,keys)`
- Transitions `(ctx,w,h,opts)`: `hardCut jCut lCut smashToBlack flashCut steamWipe rainWipe matchCut irisToBlack`;
  `TRANSITIONS`, `parseTransition(spec,defaultFrames)` for shot metadata strings.

## Rules (hard)
1. Impact frames are ink (black/white) or white only. NEVER colour-invert (turns coloured aura into blotches).
2. <= 3 impact frames per 30 f and <= 1 impact event per second; always gate with `impactAllowed` (fightFX does it).
3. Deterministic: pass explicit `seed`; no Math.random/Date.now; any frame renderable in any order.
4. Any close-up held >= 24 f goes through `heldCloseUp` (no frame identical for > 1 s).
5. Use FX only where the script calls for it; call order per shot: scene -> physics -> characters -> impact/speed lines
   -> satsueiPass -> your grade. Impact pass is last, in screen space.
6. Strike anatomy: anticipation 3-6 f (`anticip`) -> hold 1-2 f -> strike 2-3 f `snap`+`smear:1` -> contact
   `hold 4-5` -> follow-through 6-8 f `overshoot` -> settle ~12 f `spring`. Dash 6-9 f `ease:'in'` + afterimages + backdrop.
7. Contact frame: ink impact 2 f + sparks + burst + shake 26-36 px + zoom punch; a 2nd hit within 1 s uses `impact:'white', impactFrames:1`.
8. Staging: actors 480-560 px apart, camera zoom 1.3-1.5; keep action inside camera pan limits. Judge key poses on a silhouette
   sheet before rendering.

## Minimal example: one fight beat (full runnable file: `example_fight_beat.mjs`)
```js
import { choreo, fightFX, placeActor, camera, withCam, composeCam } from './fight.mjs';
import { smear } from './impact.mjs';
const atk = choreo([{ f: 0, pose: {} },
  { f: 8,  pose: { lean: -0.2, aR: -0.9, eR: 0.8, x: -30 }, ease: 'anticip:0.3', hold: 1 },  // anticipation
  { f: 11, pose: { lean: 0.35, aR: 1.5, eR: 0.1, x: 90 }, ease: 'snap', smear: 1 },          // strike
  { f: 17, pose: { lean: 0.2, aR: 1.7, x: 110 }, ease: 'overshoot' },                        // follow-through
  { f: 29, pose: { lean: 0.05, aR: 0.4, x: 60 }, ease: 'spring' }]);                         // settle
const fx = fightFX();
fx.contact({ at: 11, hold: 4, x: 640, y: 1180, shake: 30, impact: 'ink' });                  // contact + hit-stop
const cam = camera([{ f: 0, at: { x: 540, y: 1100 }, zoom: 1 }, { f: 29, at: { x: 560, y: 1100 }, zoom: 1.12 }]);
for (let f = 0; f < 30; f++) {
  const a = fx.toAnim(f);                                         // hit-stop remap
  const A = placeActor('val', atk.joints(atk.cadence(a)), { x: 300, y: 1500, scale: 1.5, facing: 1 });
  const cm = composeCam(cam(f), fx.camKick(f));                   // camera + shake/zoom punch
  // draw your actor from A.rig into `layer`; then, under withCam(ctx, cm, c => ...):
  //   atk.sample(a).smear ? smear(c, layer, { from, to, strength: 1, frame: f }) : c.drawImage(layer, 0, 0);
  //   fx.burstPass(c, f);   and afterwards in screen space: fx.impactPass(ctx, f, { w, h, subject: layer });
}
```
