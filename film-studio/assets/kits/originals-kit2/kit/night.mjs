// Lights-off night grade (Love, Dec 11: "doesn't look scary enough... bright like lights are on in room").
// autoNight: keeps the frame's own motivated light pools (lamps, phones, windows, glows), crushes the rest to black,
// cools the image, and stutters the light in the 0.6 s before each scare.
import { off, W, H, noise1, rrect } from './core.mjs';

const SW = 68, SH = 120;
const [sC, sX] = off(SW, SH);
const [mC, mX] = off(SW, SH);
export const LUT = (gam = 0.92, floor = 6) => new Uint8ClampedArray(256).map((_, x) => x < floor ? 0 : Math.round(255 * Math.pow((x - floor) / (255 - floor), gam)));
const DEF_LUT = LUT();

export function flick(t, scares = []) {
  for (const s of scares) { const d = s - t; if (d > 0 && d < 0.6) { const n = noise1(t * 22, 11); return n > 0.15 ? 1 : 0.25 + 0.3 * (n + 1); } }
  return 1;
}

// opts: amb (floor light, 0..1), gain, pow (higher = only the brightest pools survive), tint [r,g,b] multipliers,
// warm (keep warm sources warm: 0..1), scares [], extra: [{x,y,r,i,c:'r,g,b'}] screen-space extra lights, skip: true
export function autoNight(ctx, env, o = {}) {
  if (o.skip) return;
  const amb = o.amb ?? 0.10, gain = o.gain ?? 1.9, pw = o.pow ?? 1.6, tint = o.tint || [0.78, 0.86, 1.0], warm = o.warm ?? 0.6;
  const f = flick(env.t, o.scares || []);
  sX.imageSmoothingEnabled = true; sX.drawImage(ctx.canvas, 0, 0, SW, SH);
  const sd = sX.getImageData(0, 0, SW, SH); const d = sd.data;
  const out = mX.createImageData(SW, SH); const m = out.data;
  for (let k = 0; k < d.length; k += 4) {
    const r = d[k], g = d[k + 1], b = d[k + 2];
    const L = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
    const v = Math.min(1.25, amb + gain * f * Math.pow(L, pw));
    const wr = r > b + 25 ? warm : 0; // warm pixels keep their red/green
    m[k] = Math.min(255, 255 * v * (tint[0] + (1 - tint[0]) * wr));
    m[k + 1] = Math.min(255, 255 * v * (tint[1] + (1 - tint[1]) * wr * 0.7));
    m[k + 2] = Math.min(255, 255 * v * tint[2] * (1 - 0.25 * wr));
    m[k + 3] = 255;
  }
  mX.putImageData(out, 0, 0);
  // vignette on the mask: black corners
  const g = mX.createRadialGradient(SW / 2, SH * 0.46, SH * 0.18, SW / 2, SH * 0.46, SH * 0.66);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${o.vig ?? 0.85})`);
  mX.fillStyle = g; mX.fillRect(0, 0, SW, SH);
  // side light: o.side = {dir:'left'|'right'|'top'|'bottom', k:0.7, reach:0.65} darkens the far side so faces are side-lit, not flat
  if (o.side) { const d = o.side.dir || 'left', k = o.side.k ?? 0.7, r = o.side.reach ?? 0.65;
    const [x0, y0, x1, y1] = d === 'left' ? [0, 0, SW * r, 0] : d === 'right' ? [SW, 0, SW * (1 - r), 0] : d === 'top' ? [0, 0, 0, SH * r] : [0, SH, 0, SH * (1 - r)];
    const lg = mX.createLinearGradient(x0, y0, x1, y1); lg.addColorStop(0, `rgba(0,0,0,${k})`); lg.addColorStop(1, 'rgba(0,0,0,0)'); mX.fillStyle = lg; mX.fillRect(0, 0, SW, SH); }
  if (o.extra) { mX.save(); mX.globalCompositeOperation = 'lighter'; for (const l of o.extra) { const gg = mX.createRadialGradient(l.x * SW / W, l.y * SH / H, 0, l.x * SW / W, l.y * SH / H, l.r * SW / W); gg.addColorStop(0, `rgba(${l.c || '150,175,255'},${l.i ?? 0.5})`); gg.addColorStop(1, `rgba(${l.c || '150,175,255'},0)`); mX.fillStyle = gg; mX.fillRect(0, 0, SW, SH); } mX.restore(); }
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.imageSmoothingEnabled = true; ctx.drawImage(mC, 0, 0, W, H); ctx.restore();
  const lut = o.lut || DEF_LUT;
  const id = ctx.getImageData(0, 0, W, H); const p = id.data;
  for (let k = 0; k < p.length; k += 4) { p[k] = lut[p[k]]; p[k + 1] = lut[p[k + 1]]; p[k + 2] = lut[p[k + 2]]; }
  ctx.putImageData(id, 0, 0);
}
