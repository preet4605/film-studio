// scene.mjs: router on frame index, per-section post, camera hit shake.
import { post, hitPulse, clamp, lerp, ease, hash, createCanvas } from './lib.mjs';
import * as S from './shots.mjs';
export const FPS = 30, DUR = 57.324, NF = Math.round(DUR * FPS); // 1720
// [start, fn, band]
const T = [
  [0, 's01', 1920], [2.273, 's02', 1920], [3.68, 's03', 1920], [5.065, 's04', 1920], [6.667, 's05', 1920], [7.741, 's06', 1920],
  [9.038, 's07', 1920], [10.115, 's08', 1920], [12.225, 's09', 1920], [13.941, 's10', 1920], [14.75, 'black', 1920],
  [14.817, 's11', 1920], [16.277, 's12', 1920], [17.737, 's13', 1920], [19.2, 's14', 1920], [20.666, 's15', 1920], [22.126, 's16', 1920],
  [23.589, 's17', 1920], [25.054, 's18', 1920], [26.523, 's19', 1920], [28.006, 's20', 1920], [29.449, 's21', 1920], [30.914, 's22', 1920],
  [32.377, 's23', 1920], [33.837, 's24', 1920], [35.3, 's25', 1920], [36.766, 's26', 1920], [37.314, 's27', 1920], [37.88, 's28', 1920],
  [40.07, 's29', 1920], [41.92, 'black', 1920], [41.982, 's30', 1920], [43.363, 's31', 1920], [45.543, 's32', 1920], [47.009, 's33', 1920],
  [48.472, 's34', 1920], [49.94, 's35', 1920], [51.394, 's36', 1920], [52.86, 's37', 1920], [53.899, 's38', 1920], [54.32, 'black', 1920], [54.33, 'sEnd', 1920],
];
export const CUTS = T.map((r) => Math.round(r[0] * FPS));
export function shotAt(f) { let i = 0; for (let k = 0; k < T.length; k++) if (f >= CUTS[k]) i = k; return i; }
const CHASE = (t) => (t >= 14.817 && t < 37.88) || (t >= 41.982 && t < 54.32);
export function drawFrame(ctx, W, H, f) {
  const t = f / FPS; const i = shotAt(f); const [, name, band0] = T[i];
  const a = CUTS[i] / FPS, b = (i + 1 < T.length ? CUTS[i + 1] : NF) / FPS; const lt = t - a, u = clamp(lt / (b - a));
  const s = W / 1080;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (name === 'black') return;
  const pulse = CHASE(t) ? hitPulse(t) : 0;
  ctx.save(); ctx.scale(s, s);
  // camera: hit punch-in + shake around frame centre
  const z = 1 + 0.04 * pulse; const sh = 5 * pulse;
  ctx.translate(540 + (hash(f * 1.3) - 0.5) * 2 * sh, 960 + (hash(f * 2.9) - 0.5) * 2 * sh); ctx.scale(z, z);
  let o = {};
  const roll0 = 0;
  ctx.save();
  // per-shot roll handled after draw is unknown; draw once and read options
  ctx.translate(-540, -960);
  o = S[name](ctx, t, lt, u) || {};
  ctx.restore();
  ctx.restore();
  // roll / extra shake: re-draw rotated if requested (cheap path: rotate the finished canvas)
  if (o.roll || o.shake) {
    const cv = ctx.canvas; const tmp = rollBuf(W, H); const tx = tmp.getContext('2d'); tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, W, H); tx.drawImage(cv, 0, 0);
    const sh2 = (o.shake || 0) * s * (0.5 + 0.5 * Math.sin(lt * 40));
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.translate(W / 2 + (hash(f * 4.1) - 0.5) * 2 * sh2, H / 2 + (hash(f * 5.7) - 0.5) * 2 * sh2); ctx.rotate(o.roll || 0); const zz = 1 + Math.abs(o.roll || 0) * 0.9 + (o.shake ? 0.02 : 0); ctx.scale(zz, zz); ctx.drawImage(tmp, -W / 2, -H / 2);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  const band = 1920; // full 9:16 frame on every shot (no letterbox)
  post(ctx, W, H, t, { whip: lt, whipDir: o.whipDir || 0, bloom: o.bloom, pulse, chroma: o.chroma, vignette: o.vignette, flash: o.flash, dark: o.dark, band });
}
function bandFor(t, name, b0, lt) {
  return b0;
}
let rb = null; function rollBuf(W, H) { if (!rb || rb.width !== W || rb.height !== H) rb = createCanvas(W, H); return rb; }
