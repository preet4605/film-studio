// Motivated lighting pass ("lights off"): grade the frame, then multiply it by a light map made of
// a dark ambient plus a few light pools (moon, diya, lantern). Pools can be screen-space (shot.light.pools)
// or recorded in world space from inside a draw with lamp(); keep() marks small areas (ghost eyes, a lit
// doorway) that keep their graded brightness, so the reveal is by eyes and edge light only.
import { mulberry32 } from '../../../engine/lib/widgets.mjs';
const { createCanvas } = await import('../../../engine/lib/canvas.mjs');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function hash(i, seed) { const r = mulberry32((i * 374761393) ^ (seed * 668265263)); return r() * 2 - 1; }
function noise1(x, seed = 1) { const i = Math.floor(x), f = x - i; const u = f * f * (3 - 2 * f); return lerp(hash(i, seed), hash(i + 1, seed), u); }

const W = 1080, H = 1920, Q = 4;
const buf = createCanvas(W, H), bx = buf.getContext('2d');
const mask = createCanvas(W / Q, H / Q), mx0 = mask.getContext('2d');
const pc = createCanvas(W / Q, H / Q); let mx = pc.getContext('2d');

const tp = (x, px, py) => { const m = x.getTransform(); return [m.a * px + m.c * py + m.e, m.b * px + m.d * py + m.f, Math.hypot(m.a, m.b), Math.atan2(m.b, m.a)]; };

// a light source drawn in world space (radius in world units)
export function lamp(x, px, py, r, color = '255,170,90', a = 1, tag = 'lamp') {
  const [sx, sy, s] = tp(x, px, py); (globalThis.__lamps ||= []).push({ x: sx, y: sy, r: r * s, c: color, a: a * (x.globalAlpha ?? 1), tag });
}
// an area that keeps its brightness through the light map (ellipse or rect, world space)
export function keep(x, kind, px, py, w, h, glowColor = null) {
  const [sx, sy, s, rot] = tp(x, px, py);
  (globalThis.__keeps ||= []).push({ kind, x: sx, y: sy, w: w * s, h: h * s, rot, a: x.globalAlpha ?? 1, glow: glowColor });
}

function flick(env, L) {
  let f = 1;
  for (const [a, b, depth = 0.6] of L.flicker || []) {
    const t0 = env.at(a), t1 = env.at(b);
    if (env.t >= t0 && env.t < t1) {
      const n = noise1(env.t * 9, 17), n2 = noise1(env.t * 23, 4);
      const off = n > 0.15 || n2 > 0.55 ? 1 : 0;           // stuttering drops
      f = Math.min(f, 1 - depth * (0.35 + 0.65 * off));
    }
  }
  return f;
}

function pool(p, f) {
  const a = clamp(p.a * f, 0, 1.5), x = p.x / Q, y = p.y / Q, r = p.r / Q;
  const g = mx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${p.c},${Math.min(1, a)})`);
  g.addColorStop(0.45, `rgba(${p.c},${Math.min(1, a * 0.55)})`);
  g.addColorStop(1, `rgba(${p.c},0)`);
  mx.fillStyle = g; mx.fillRect(x - r, y - r, r * 2, r * 2);
}

export function relight(ctx, canvas, env, L) {
  // 1. grade: lights-off curve, cooler and desaturated
  bx.clearRect(0, 0, W, H);
  bx.filter = L.filter || 'saturate(0.62) contrast(1.22) brightness(0.92)';
  bx.drawImage(canvas, 0, 0); bx.filter = 'none';
  ctx.save(); ctx.globalCompositeOperation = 'copy'; ctx.drawImage(buf, 0, 0); ctx.restore();
  // 2. light map
  const f = flick(env, L);
  const flame = 1 + 0.06 * noise1(env.t * 7, 3) + 0.04 * noise1(env.t * 19, 8);
  mx.globalCompositeOperation = 'source-over'; mx.clearRect(0, 0, W / Q, H / Q);
  mx.globalCompositeOperation = 'lighter';
  const pools = [...(L.pools || []).map((p) => (typeof p === 'function' ? p(env) : p)).filter(Boolean), ...(globalThis.__lamps || [])];
  for (const p of pools) {
    const warm = p.tag === 'lamp' || p.warm;
    const pf = (p.flicker === false ? 1 : f) * (warm ? flame : 1);
    pool(p, pf);
  }
  if (L.beam) { // soft wedge of moonlight from a window
    const b = L.beam; mx.save(); mx.filter = 'blur(10px)'; mx.globalAlpha = (b.a ?? 0.25) * f;
    mx.fillStyle = `rgb(${b.c || '140,165,220'})`; mx.beginPath();
    mx.moveTo(b.x0 / Q, b.y0 / Q); mx.lineTo(b.x1a / Q, b.y1 / Q); mx.lineTo(b.x1b / Q, b.y1 / Q); mx.closePath(); mx.fill(); mx.restore();
  }
  // ambient stays put (shadows stay dark); only the light pools take the exposure gain
  const gain = L.gain ?? globalThis.__lightGain ?? 1;
  mx0.globalCompositeOperation = 'source-over'; mx0.globalAlpha = 1; mx0.fillStyle = L.ambient || '#161c30'; mx0.fillRect(0, 0, W / Q, H / Q);
  mx0.globalCompositeOperation = 'lighter';
  for (let g = gain; g > 0.001; g -= 1) { mx0.globalAlpha = Math.min(1, g); mx0.drawImage(pc, 0, 0); }
  mx0.globalAlpha = 1; mx0.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.imageSmoothingEnabled = true;
  ctx.drawImage(mask, 0, 0, W, H); ctx.restore();
  // 3. keeps: eyes / lit openings come back at graded brightness
  for (const k of globalThis.__keeps || []) {
    if (k.a <= 0.02) continue;
    ctx.save(); ctx.globalAlpha = k.a; ctx.translate(k.x, k.y); ctx.rotate(k.rot); ctx.beginPath();
    if (k.kind === 'rect') ctx.rect(0, 0, k.w, k.h); else ctx.ellipse(0, 0, k.w, k.h, 0, 0, Math.PI * 2);
    ctx.clip(); ctx.rotate(-k.rot); ctx.translate(-k.x, -k.y); ctx.drawImage(buf, 0, 0); ctx.restore();
    if (k.glow) { const r = Math.max(k.w, k.h) * 3.2; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(k.x, k.y, 0, k.x, k.y, r); g.addColorStop(0, `rgba(${k.glow},${0.22 * k.a})`); g.addColorStop(1, `rgba(${k.glow},0)`); ctx.fillStyle = g; ctx.fillRect(k.x - r, k.y - r, 2 * r, 2 * r); ctx.restore(); }
  }
}

export function lightPost(ctx, env, shot, canvas) { if (shot.light && canvas) relight(ctx, canvas, env, shot.light); }
