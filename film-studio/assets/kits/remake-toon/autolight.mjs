// autolight: lights-off relight for finished VideoClock frames.
// Builds a light map from the frame's own bright areas (fire, lamps, moon, windows),
// adds an optional one-side key pool, then multiplies the graded frame by it.
// Call after the stage is drawn and before vignette/captions: autoLight(ctx, W, H, L)
// L = { filter, ambient:[r,g,b] 0..1, gamma, gain, cap, key:{x,y,r,a,c:[r,g,b]}|null, flick:0..1, cool:0..1 }
const { createCanvas } = await import('/root/film-studio/film-studio/engine/lib/canvas.mjs');

const SW = 135, SH = 240;
let tmp = null, sm = null, mk = null;
function bufs(W, H) {
  if (!tmp || tmp.width !== W || tmp.height !== H) tmp = createCanvas(W, H);
  if (!sm) { sm = createCanvas(SW, SH); mk = createCanvas(SW, SH); }
}

export const NIGHT = { filter: 'saturate(0.6) contrast(1.22) brightness(1.0)', ambient: [0.24, 0.29, 0.46], gamma: 1.5, gain: 2.6, cap: 1, cool: 0.35 };
export const WARM = { filter: 'saturate(0.7) contrast(1.2) brightness(0.98)', ambient: [0.26, 0.21, 0.2], gamma: 1.4, gain: 2.5, cap: 1, cool: 0 };

export function autoLight(ctx, W, H, L) {
  if (!L) return;
  bufs(W, H);
  const img = ctx.getImageData(0, 0, W, H);
  const tc = tmp.getContext('2d');
  tc.putImageData(img, 0, 0);
  // low-res luminance -> light map
  const sc = sm.getContext('2d');
  sc.filter = 'blur(3px)';
  sc.clearRect(0, 0, SW, SH);
  sc.drawImage(tmp, 0, 0, SW, SH);
  sc.filter = 'none';
  const s = sc.getImageData(0, 0, SW, SH).data;
  const mc = mk.getContext('2d');
  const out = mc.createImageData(SW, SH);
  const o = out.data;
  const [ar, ag, ab] = L.ambient || NIGHT.ambient;
  const gam = L.gamma ?? 1.6, gain = (L.gain ?? 2.2) * (1 - (L.flick || 0)), cap = L.cap ?? 1, cool = L.cool ?? 0;
  let mean = 0; for (let i = 0; i < s.length; i += 4) mean += 0.2126 * s[i] + 0.7152 * s[i + 1] + 0.0722 * s[i + 2];
  mean /= (s.length / 4) * 255;
  const thr = Math.min(0.6, Math.max(0.02, mean * (L.rel ?? 0.7)));
  for (let i = 0; i < o.length; i += 4) {
    const r = s[i] / 255, g = s[i + 1] / 255, b = s[i + 2] / 255;
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    let k = Math.pow(Math.max(0, lum - thr) / (1 - thr), gam) * gain;
    // emissive saturated pixels (ghost eyes, embers) stay lit
    const em = r - (g + b) / 2; if (em > 0.62) k = Math.max(k, 1.2);
    // tint the light by the source colour (warm fire stays warm, moon stays blue)
    const mx = Math.max(r, g, b, 0.001);
    const tr = 0.55 + 0.45 * r / mx, tg = 0.55 + 0.45 * g / mx, tb = 0.55 + 0.45 * b / mx;
    let R = ar + k * tr, Gc = ag + k * tg, B = ab + k * tb;
    if (cool) { const d = (1 - Math.min(1, k)) * cool * 0.12; R -= d; B += d * 0.6; }
    o[i] = Math.min(255, Math.max(0, R / cap * 255));
    o[i + 1] = Math.min(255, Math.max(0, Gc / cap * 255));
    o[i + 2] = Math.min(255, Math.max(0, B / cap * 255));
    o[i + 3] = 255;
  }
  mc.putImageData(out, 0, 0);
  if (L.key) {
    const { x, y, r, a, c = [255, 225, 190] } = L.key;
    const gx = x / W * SW, gy = y / H * SH, gr = r / W * SW;
    mc.globalCompositeOperation = 'lighter';
    const g = mc.createRadialGradient(gx, gy, 0, gx, gy, gr);
    g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${a})`);
    g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
    mc.fillStyle = g; mc.fillRect(0, 0, SW, SH);
    mc.globalCompositeOperation = 'source-over';
  }
  // graded frame
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.filter = L.filter || NIGHT.filter;
  ctx.drawImage(tmp, 0, 0);
  ctx.filter = 'none';
  // multiply by light map, then lift by cap so lit areas keep their level
  ctx.globalCompositeOperation = 'multiply';
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(mk, 0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}
