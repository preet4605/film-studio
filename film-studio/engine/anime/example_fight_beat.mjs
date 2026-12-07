// Runnable smoke/usage example: one fight beat, 30 frames @ 540x960 (logical 1080x1920).
// anticipation -> smear -> contact (hit-stop + ink impact + shake) -> overshoot -> settle.
// usage: node example_fight_beat.mjs [outDir]   (default: <os.tmpdir>/film-studio-anime-fightbeat)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCanvas } from '../lib/canvas.mjs';
import { choreo, fightFX, placeActor, actorPoint, camera, withCam, composeCam, makeLayerCanvas } from './fight.mjs';
import { smear, speedLines } from './impact.mjs';
import { satsueiPass } from './satsuei.mjs';

const OUT = process.argv[2] || path.join(os.tmpdir(), 'film-studio-anime-fightbeat');
const W = 540, H = 960, K = W / 1080, FRAMES = 30;
fs.mkdirSync(OUT, { recursive: true });

const atk = choreo([                                   // sparse keys; missing joints inherit
  { f: 0, pose: {} },
  { f: 8, pose: { lean: -0.2, aR: -0.9, eR: 0.8, x: -30 }, ease: 'anticip:0.3', hold: 1 },   // wind-up
  { f: 11, pose: { lean: 0.35, aR: 1.5, eR: 0.1, x: 90 }, ease: 'snap', smear: 1, tag: 'contact' },
  { f: 17, pose: { lean: 0.2, aR: 1.7, x: 110 }, ease: 'overshoot' },                          // follow-through
  { f: 29, pose: { lean: 0.05, aR: 0.4, eR: 0.4, x: 60 }, ease: 'spring' },                    // settle
], { overlap: [{ to: 'eR', from: 'aR', gain: 0.8 }] });
const vic = choreo([{ f: 0, pose: {} }, { f: 11, pose: {} }, { f: 18, pose: { lean: -0.35, x: -60, head: -0.4 }, ease: 'overshoot' }, { f: 29, pose: { x: -20 }, ease: 'spring' }]);
const fx = fightFX();
const hand = placeActor('val', atk.joints(11), { x: 300, y: 1500, scale: 1.5, facing: 1 });
fx.contact({ at: 11, hold: 4, x: actorPoint(hand, hand.rig.ha[1])[0], y: 1180, shake: 30, impact: 'ink' });
const cam = camera([{ f: 0, at: { x: 540, y: 1100 }, zoom: 1.0 }, { f: 29, at: { x: 560, y: 1100 }, zoom: 1.12 }]);

function figure(c, A, color) {                         // stand-in character: capsules from rig points
  const P = (p) => actorPoint(A, p), r = A.rig;
  c.lineCap = 'round'; c.strokeStyle = color; c.lineWidth = 34;
  for (const [a, b, d] of [[r.hip[0], r.kn[0]], [r.kn[0], r.ft[0]], [r.hip[1], r.kn[1]], [r.kn[1], r.ft[1]], [r.sh[0], r.el[0]], [r.el[0], r.ha[0]], [r.sh[1], r.el[1]], [r.el[1], r.ha[1]], [r.pelvis, r.neck]]) {
    c.beginPath(); c.moveTo(...P(a)); c.lineTo(...P(b)); c.stroke();
  }
  c.beginPath(); c.arc(...P(r.head), 38, 0, 7); c.fillStyle = color; c.fill();
}

for (let f = 0; f < FRAMES; f++) {
  const a = fx.toAnim(f);                              // hit-stop remap: everything animates on `a`
  const kick = fx.camKick(f), c0 = composeCam(cam(f), kick), cm = { ...c0, x: c0.x * K, y: c0.y * K };  // px -> 540 space
  const A = placeActor('val', atk.joints(atk.cadence(a)), { x: 300, y: 1500, scale: 1.5, facing: 1 });
  const V = placeActor('grunt', vic.joints(vic.cadence(a)), { x: 800, y: 1500, scale: 1.5, facing: -1 });
  const { canvas: layer, ctx: lc } = makeLayerCanvas(W, H);   // subject layer (for smear/ink impact)
  lc.scale(K, K); figure(lc, V, '#B4C2D0'); figure(lc, A, '#00E5FF');
  const cv = createCanvas(W, H), ctx = cv.getContext('2d');
  ctx.fillStyle = '#1C2A42'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#0E1626'; ctx.fillRect(0, 1500 * K, W, H);
  withCam(ctx, cm, (c) => {                            // world space: layer + burst under the camera
    if (atk.sample(a).smear) smear(c, layer, { from: { x: -40 * K, y: 0 }, to: { x: 40 * K, y: 0 }, strength: 1, frame: f });
    else c.drawImage(layer, 0, 0);                     // (smear segment stretches the subject along the swing)
    c.scale(K, K); fx.burstPass(c, f);
  }, W, H);
  if (f >= 11 && f < 15) speedLines(ctx, W, H, { focus: { x: W * 0.6, y: H * 0.6 }, frame: f, count: 40 });
  satsueiPass(ctx, W, H, 'alley_rain', { frame: f });
  fx.impactPass(ctx, f, { w: W, h: H, subject: layer });   // ink/white flash frames, gated <=3/s
  fs.writeFileSync(path.join(OUT, `f${String(f).padStart(3, '0')}.png`), cv.toBuffer('image/png'));
}
console.log(`wrote ${FRAMES} frames to ${OUT}`);
