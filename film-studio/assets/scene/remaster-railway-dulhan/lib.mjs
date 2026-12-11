// lib.mjs: math, pinhole camera, environment pieces, light and film post for the Saajan remaster.
// Logical frame 1080x1920 (callers scale). World: X right, Y up, Z forward, metres.
import { readFileSync } from 'node:fs';
const FS = new URL('../../..', import.meta.url).pathname.replace(/\/$/, '');
const { createCanvas } = await import(FS + '/engine/lib/canvas.mjs');
export { createCanvas };

export const W0 = 1080, H0 = 1920;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, u) => a + (b - a) * u;
export const sm = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
export const ease = (u) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const eo = (u) => 1 - Math.pow(1 - clamp(u), 3);
export const ei = (u) => Math.pow(clamp(u), 2.2);
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const noise = (x) => { const i = Math.floor(x), f = x - i; const u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u); };
export function rgba(c, a) { return `rgba(${c[0]},${c[1]},${c[2]},${clamp(a)})`; }

// ---------------- audio events (measured) ----------------
const HITS = (() => { try { return JSON.parse(readFileSync(new URL('../analysis/hits.json', import.meta.url))); } catch { return { snare: [], sub_hits: [] }; } })();
const drumHits = [...HITS.snare.map(([t, s]) => [t, s]), ...HITS.sub_hits.filter(([t]) => t > 14.7).map(([t, s]) => [t, s * 0.8])]
  .sort((a, b) => a[0] - b[0]);
export function hitPulse(t) {
  let p = 0;
  for (const [h, s] of drumHits) { if (h > t) break; const d = t - h; if (d < 0.6) p = Math.max(p, Math.min(1, s * 1.4) * Math.exp(-11 * d)); }
  return p;
}
export const lastHitBefore = (t, list) => { let r = null; for (const h of list) { if (h <= t) r = h; else break; } return r; };

// ---------------- pinhole camera ----------------
export function makeCam({ x = 0, y = 1.6, z = 0, yaw = 0, pitch = 0, f = 1000, cx = 540, cy = 960 }) {
  const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const P = (X, Y, Z) => {
    const dx = X - x, dy = Y - y, dz = Z - z;
    const x1 = dx * cyw - dz * syw, z1 = dx * syw + dz * cyw;
    const y2 = dy * cp - z1 * sp, z2 = dy * sp + z1 * cp;
    if (z2 < 0.05) return null;
    return { x: cx + f * x1 / z2, y: cy - f * y2 / z2, k: f / z2, z: z2 };
  };
  P.horizon = cy + f * Math.tan(pitch);
  P.f = f; P.cam = { x, y, z, yaw, pitch };
  return P;
}
export function poly(ctx, P, pts, fill, stroke, lw = 1) {
  const q = pts.map((p) => P(...p)); if (q.some((v) => !v)) return false;
  ctx.beginPath(); q.forEach((v, i) => (i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y))); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  return true;
}
export function seg3(ctx, P, a, b, color, lw, steps = 1) {
  // clip at near plane by sampling
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath(); let pen = false;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps; const p = P(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u));
    if (!p) { pen = false; continue; }
    if (!pen) { ctx.moveTo(p.x, p.y); pen = true; } else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
}

// ---------------- sky, moon, land ----------------
export function sky(ctx, horizon, { top = [4, 9, 16], mid = [14, 30, 42], low = [30, 52, 62], t = 0, stars = 70, glow = null } = {}) {
  const g = ctx.createLinearGradient(0, horizon - 1500, 0, horizon);
  g.addColorStop(0, rgba(top, 1)); g.addColorStop(0.65, rgba(mid, 1)); g.addColorStop(1, rgba(low, 1));
  ctx.fillStyle = g; ctx.fillRect(-200, -400, W0 + 400, horizon + 400);
  for (let i = 0; i < stars; i++) {
    const x = hash(i * 7.1) * W0, y = horizon - 200 - hash(i * 3.3) * 1700; if (y < -300) continue;
    const tw = 0.4 + 0.6 * noise(t * 2 + i);
    ctx.fillStyle = `rgba(200,225,235,${0.35 * tw})`; ctx.fillRect(x, y, 2.2, 2.2);
  }
  if (glow) { const gg = ctx.createRadialGradient(glow.x, horizon, 0, glow.x, horizon, glow.r); gg.addColorStop(0, rgba(glow.c, glow.a)); gg.addColorStop(1, rgba(glow.c, 0)); ctx.fillStyle = gg; ctx.fillRect(-200, horizon - glow.r, W0 + 400, glow.r * 1.2); }
}
export function moon(ctx, x, y, r, a = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  let g = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 6); g.addColorStop(0, `rgba(150,200,215,${0.35 * a})`); g.addColorStop(1, 'rgba(150,200,215,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 6, 0, 7); ctx.fill(); ctx.restore();
  ctx.save(); ctx.globalAlpha = a;
  g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); g.addColorStop(0, '#f4f7ef'); g.addColorStop(1, '#c9d6d2');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(120,140,140,0.22)';
  [[-0.3, -0.2, 0.22], [0.25, 0.1, 0.15], [-0.05, 0.38, 0.12], [0.35, -0.35, 0.09]].forEach(([dx, dy, rr]) => { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, rr * r, 0, 7); ctx.fill(); });
  ctx.restore();
}
export function clouds(ctx, horizon, t, { a = 0.5, seed = 1, y0 = 500 } = {}) {
  for (let i = 0; i < 7; i++) {
    const w = 500 + hash(seed + i) * 700, y = horizon - y0 - hash(seed * 3 + i) * 900;
    const x = ((hash(seed * 7 + i) * 1600 + t * (6 + i * 2)) % 2000) - 500;
    const g = ctx.createRadialGradient(x, y, 0, x, y, w * 0.5);
    g.addColorStop(0, `rgba(40,62,72,${a})`); g.addColorStop(1, 'rgba(40,62,72,0)');
    ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.18); ctx.translate(-x, -y); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, w * 0.5, 0, 7); ctx.fill(); ctx.restore();
  }
}
// skyline silhouette on a far plane: shift by parallax px
export function skyline(ctx, base, shift, { seed = 1, color = '#070c12', hMin = 40, hMax = 170, wMin = 60, wMax = 150, lit = 0.25, scale = 1, warm = [255, 170, 80], winA = 0.8 } = {}) {
  let x = -400 + (shift % 400);
  let i = 0;
  ctx.fillStyle = color;
  const wins = [];
  while (x < W0 + 400) {
    const w = (wMin + hash(seed + i) * (wMax - wMin)) * scale, h = (hMin + hash(seed * 2 + i * 1.7) * (hMax - hMin)) * scale;
    const k = Math.floor((x - shift) / 9999) + i; // stable id
    ctx.fillRect(x, base - h, w + 1, h + 2);
    if (hash(seed * 5 + i) > 0.55) { ctx.fillRect(x + w * 0.2, base - h - 18 * scale, w * 0.15, 18 * scale); } // water tank / stair room
    if (hash(seed * 9 + i) < lit) wins.push([x + w * (0.25 + hash(i) * 0.4), base - h * (0.4 + hash(i * 3) * 0.3), 9 * scale, 12 * scale]);
    x += w + (hash(seed * 4 + i) < 0.2 ? 30 * scale : 0); i++;
  }
  for (const [wx, wy, ww, wh] of wins) { ctx.fillStyle = rgba(warm, winA); ctx.fillRect(wx, wy, ww, wh); glowAt(ctx, wx + ww / 2, wy + wh / 2, 30 * scale, warm, 0.25 * winA); ctx.fillStyle = color; }
}
export function glowAt(ctx, x, y, r, c, a) {
  if (a <= 0.002 || r <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(0.35, rgba(c, a * 0.4)); g.addColorStop(1, rgba(c, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
}
export function ground(ctx, horizon, { near = [10, 16, 20], far = [22, 34, 40] } = {}) {
  const g = ctx.createLinearGradient(0, horizon, 0, H0 + 200);
  g.addColorStop(0, rgba(far, 1)); g.addColorStop(1, rgba(near, 1));
  ctx.fillStyle = g; ctx.fillRect(-200, horizon, W0 + 400, H0 - horizon + 400);
}
export function treeline(ctx, base, shift, { seed = 3, color = '#060a0e', h = 120, scale = 1 } = {}) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-300, base + 5);
  for (let x = -300; x <= W0 + 300; x += 14) {
    const xx = x - shift; const n = noise(xx * 0.012 + seed) * 0.6 + noise(xx * 0.05 + seed * 3) * 0.4;
    ctx.lineTo(x, base - n * h * scale);
  }
  ctx.lineTo(W0 + 300, base + 5); ctx.closePath(); ctx.fill();
}

// ---------------- railway ----------------
export const GAUGE = 1.68;
export function tracks(ctx, P, { x0 = 0, z0 = 0.4, z1 = 400, spacing = 0.62, lit = null, t = 0, jump = 0, railLight = [150, 190, 200] } = {}) {
  const hg = GAUGE / 2;
  // ballast bed
  poly(ctx, P, [[x0 - 2.2, 0, Math.max(z0, 0.4)], [x0 + 2.2, 0, Math.max(z0, 0.4)], [x0 + 2.2, 0, z1], [x0 - 2.2, 0, z1]], '#141b20');
  // sleepers far to near
  const first = Math.ceil(z0 / spacing) * spacing;
  for (let z = Math.floor(z1 / spacing) * spacing; z >= first; z -= spacing) {
    const pz = P(x0, 0, z); if (!pz) continue;
    if (pz.k < 0.5) continue;
    const j = jump ? (hash(z * 13.3 + Math.floor(t * 30)) - 0.5) * jump * 0.02 : 0;
    const shade = clamp(0.1 + (lit ? lit(z) : 0), 0, 1);
    const c = [Math.round(lerp(26, 120, shade)), Math.round(lerp(28, 100, shade)), Math.round(lerp(30, 80, shade))];
    poly(ctx, P, [[x0 - 1.3, j, z - 0.11], [x0 + 1.3, j, z - 0.11], [x0 + 1.3, j, z + 0.11], [x0 - 1.3, j, z + 0.11]], rgba(c, 1));
  }
  // rails
  for (const sd of [-1, 1]) {
    const xr = x0 + sd * hg;
    seg3(ctx, P, [xr, 0.16, z0], [xr, 0.16, z1], '#0d1114', 9, 40);
    // moon/light glint on rail top
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    seg3(ctx, P, [xr, 0.17, z0], [xr, 0.17, z1], rgba(railLight, 0.55), 2.5, 60);
    ctx.restore();
  }
}
export function signalPost(ctx, P, X, Z, { on = 1, t = 0 } = {}) {
  const b = P(X, 0, Z), top = P(X, 3.6, Z); if (!b || !top) return;
  ctx.strokeStyle = '#0b0f13'; ctx.lineWidth = Math.max(2, 0.12 * b.k); ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(top.x, top.y); ctx.stroke();
  const L = P(X, 3.3, Z), L2 = P(X, 2.8, Z);
  const r = Math.max(2, 0.16 * b.k);
  ctx.fillStyle = '#080b0e'; ctx.fillRect(top.x - r * 1.6, top.y, r * 3.2, (L2.y - top.y) + r * 2);
  ctx.fillStyle = on > 0.05 ? `rgb(${Math.round(80 + 175 * on)},${Math.round(10 + 20 * on)},${Math.round(10 + 10 * on)})` : '#2a0606';
  ctx.beginPath(); ctx.arc(L.x, L.y, r, 0, 7); ctx.fill();
  ctx.fillStyle = '#1a1e14'; ctx.beginPath(); ctx.arc(L2.x, L2.y, r, 0, 7); ctx.fill();
  glowAt(ctx, L.x, L.y, r * 14, [255, 30, 25], 0.55 * on);
  glowAt(ctx, L.x, L.y, r * 4, [255, 120, 90], 0.6 * on);
  return L;
}
export function barrier(ctx, P, X, Z, { len = 6, angle = 0, side = -1 } = {}) {
  // pivot post at X, arm toward +x (side=1) or -x, angle 0 = closed (horizontal)
  const post = [P(X, 0, Z), P(X, 1.2, Z)]; if (!post[0] || !post[1]) return;
  ctx.strokeStyle = '#0b0f13'; ctx.lineWidth = Math.max(2, 0.18 * post[0].k); ctx.beginPath(); ctx.moveTo(post[0].x, post[0].y); ctx.lineTo(post[1].x, post[1].y); ctx.stroke();
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * len, b = ((i + 1) / n) * len;
    const p = P(X + side * a * Math.cos(angle), 1.1 + a * Math.sin(angle), Z), q = P(X + side * b * Math.cos(angle), 1.1 + b * Math.sin(angle), Z);
    if (!p || !q) continue;
    ctx.strokeStyle = i % 2 ? '#c9cfc8' : '#8e1a1a'; ctx.lineWidth = Math.max(2, 0.1 * p.k); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
  }
}
export function pole(ctx, P, X, Z, h = 7, { lamp = 0, warm = [255, 190, 110], wire = null } = {}) {
  const b = P(X, 0, Z), t = P(X, h, Z); if (!b || !t) return null;
  ctx.strokeStyle = '#06090c'; ctx.lineWidth = Math.max(1.5, 0.16 * b.k); ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(t.x, t.y); ctx.stroke();
  const arm = P(X + (X > 0 ? -1 : 1) * 1.0, h - 0.2, Z);
  if (arm) { ctx.lineWidth = Math.max(1, 0.08 * b.k); ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.lineTo(arm.x, arm.y); ctx.stroke(); }
  if (lamp > 0 && arm) { glowAt(ctx, arm.x, arm.y, 2.2 * b.k, warm, 0.5 * lamp); ctx.fillStyle = rgba(warm, lamp); ctx.beginPath(); ctx.arc(arm.x, arm.y, Math.max(1.5, 0.12 * b.k), 0, 7); ctx.fill(); }
  return arm;
}
// box house with visible faces (lane along Z, house occupying x in [xa,xb], z in [za,zb])
export function house(ctx, P, xa, xb, za, zb, h, { win = null, seed = 1, wall = '#0c1318', side = '#091015', roof = '#070b0f', moonSide = 0.0 } = {}) {
  const camx = P.cam.x;
  // lane-facing side
  const fx = camx < xa ? xa : camx > xb ? xb : null;
  if (fx !== null) poly(ctx, P, [[fx, 0, za], [fx, 0, zb], [fx, h, zb], [fx, h, za]], side);
  poly(ctx, P, [[xa, 0, za], [xb, 0, za], [xb, h, za], [xa, h, za]], wall);
  if (P.cam.y > h) poly(ctx, P, [[xa, h, za], [xb, h, za], [xb, h, zb], [xa, h, zb]], roof);
  // parapet line catching moon
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; seg3(ctx, P, [xa, h, za], [xb, h, za], `rgba(110,150,165,${0.25 + moonSide})`, 1.5, 4); ctx.restore();
  if (win && fx !== null) {
    const zc = lerp(za, zb, 0.5);
    const q = [[fx, 1.4, zc - 0.5], [fx, 1.4, zc + 0.5], [fx, 2.4, zc + 0.5], [fx, 2.4, zc - 0.5]];
    poly(ctx, P, q, rgba(win.c, win.a));
    const cpt = P(fx, 1.9, zc); if (cpt) glowAt(ctx, cpt.x, cpt.y, 2.5 * cpt.k, win.c, 0.35 * win.a);
  }
}

// ---------------- light ----------------
export function cone(ctx, x, y, ang, spread, len, c, a, { soft = 0.5 } = {}) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, len); g.addColorStop(0, rgba(c, a)); g.addColorStop(soft, rgba(c, a * 0.35)); g.addColorStop(1, rgba(c, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(ang - spread) * len, y + Math.sin(ang - spread) * len);
  ctx.lineTo(x + Math.cos(ang + spread) * len, y + Math.sin(ang + spread) * len); ctx.closePath(); ctx.fill(); ctx.restore();
}
// ground cone of a lamp on the floor plane (perspective), from (X,Z) toward heading
export function groundPool(ctx, P, X, Z, heading, len, spread, c, a) {
  const pts = [[X, 0.01, Z]];
  for (let i = 0; i <= 10; i++) { const an = heading - spread + (2 * spread * i) / 10; pts.push([X + Math.sin(an) * len, 0.01, Z + Math.cos(an) * len]); }
  const q = pts.map((p) => P(...p)); if (q.some((v) => !v)) return;
  const far = P(X + Math.sin(heading) * len * 0.5, 0, Z + Math.cos(heading) * len * 0.5);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(q[0].x, q[0].y, 0, q[0].x, q[0].y, Math.hypot(far.x - q[0].x, far.y - q[0].y) * 2.2 + 1);
  g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0));
  ctx.fillStyle = g; ctx.beginPath(); q.forEach((v, i) => (i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y))); ctx.closePath(); ctx.fill(); ctx.restore();
}
export function fog(ctx, y, h, t, { a = 0.25, c = [60, 90, 100], speed = 10, seed = 1 } = {}) {
  for (let L = 0; L < 3; L++) {
    const off = (t * (speed + L * 4) + seed * 300 + L * 500) % 1400;
    for (let i = -1; i < 3; i++) {
      const x = i * 700 - off + 350, yy = y + (L - 1) * h * 0.25;
      const g = ctx.createRadialGradient(x, yy, 0, x, yy, 600);
      g.addColorStop(0, rgba(c, a * (0.6 + 0.4 * noise(i + L * 7 + seed)))); g.addColorStop(1, rgba(c, 0));
      ctx.save(); ctx.translate(x, yy); ctx.scale(1.3, h / 1200); ctx.translate(-x, -yy); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, yy, 600, 0, 7); ctx.fill(); ctx.restore();
    }
  }
}
export function flare(ctx, x, y, k, { c = [255, 205, 140], a = 1, streak = [170, 210, 255] } = {}) {
  if (a <= 0.01) return;
  glowAt(ctx, x, y, 420 * k, c, 0.85 * a);
  glowAt(ctx, x, y, 120 * k, [255, 255, 245], 1 * a);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(x - 900 * k * 1.2, 0, x + 900 * k * 1.2, 0);
  g.addColorStop(0, rgba(streak, 0)); g.addColorStop(0.5, rgba(streak, 0.75 * a)); g.addColorStop(1, rgba(streak, 0));
  ctx.fillStyle = g; ctx.fillRect(x - 1100 * k, y - 5 * k, 2200 * k, 10 * k);
  ctx.fillStyle = rgba(streak, 0.25 * a); ctx.fillRect(x - 1100 * k, y - 16 * k, 2200 * k, 32 * k);
  // ghosts mirrored through centre
  const mx = 540 - x, my = 960 - y;
  [0.4, 0.8, 1.3, 1.7].forEach((m, i) => { const gx = 540 + mx * m, gy = 960 + my * m; const r = (40 + i * 30) * k; const gg = ctx.createRadialGradient(gx, gy, 0, gx, gy, r); gg.addColorStop(0, `rgba(120,200,255,${0.14 * a})`); gg.addColorStop(1, 'rgba(120,200,255,0)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(gx, gy, r, 0, 7); ctx.fill(); });
  ctx.restore();
}
export function shafts(ctx, x, y, angs, len, c, alphas, t) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  angs.forEach((an, i) => {
    const sp = 0.05 + 0.02 * i; const a = alphas[i % alphas.length] * (0.8 + 0.2 * noise(t * 0.7 + i));
    const g = ctx.createLinearGradient(x, y, x + Math.cos(an) * len, y + Math.sin(an) * len);
    g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an - sp) * len, y + Math.sin(an - sp) * len); ctx.lineTo(x + Math.cos(an + sp) * len, y + Math.sin(an + sp) * len); ctx.closePath(); ctx.fill();
  });
  ctx.restore();
}
export function motes(ctx, t, { n = 90, c = [200, 220, 230], a = 0.5, box = [0, 0, W0, H0], seed = 1 } = {}) {
  for (let i = 0; i < n; i++) {
    const x = box[0] + ((hash(i * 1.3 + seed) * box[2] + Math.sin(t * 0.5 + i) * 30 + t * 8) % box[2]);
    const y = box[1] + ((hash(i * 2.7 + seed) * box[3] + t * (6 + hash(i) * 10)) % box[3]);
    ctx.fillStyle = rgba(c, a * (0.3 + 0.7 * hash(i * 9.1))); ctx.fillRect(x, y, 2.4, 2.4);
  }
}

// ---------------- text ----------------
export function text(ctx, s, x, y, size, { color = '#fff', glow = null, alpha = 1, align = 'center', weight = 'bold', font = 'Noto Sans Devanagari', spacing = 0, stroke = null } = {}) {
  if (alpha <= 0.01) return;
  ctx.save(); ctx.globalAlpha = clamp(alpha); ctx.font = `${weight} ${size}px "${font}"`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = size * 0.5; }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = size * 0.12; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = color; ctx.fillText(s, x, y);
  if (glow) { ctx.shadowBlur = size * 0.15; ctx.fillText(s, x, y); }
  ctx.restore();
}

// ---------------- film post ----------------
const pool = {};
export function buf(name, w, h) {
  let c = pool[name]; if (!c || c.width !== w || c.height !== h) { c = createCanvas(w, h); pool[name] = c; }
  const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none'; x.clearRect(0, 0, w, h);
  return [c, x];
}
export function post(ctx, W, H, t, o) {
  const cv = ctx.canvas; const s = W / W0;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  // whip blur (first 0.12 s of a shot)
  if (o.whip != null && o.whip < 0.12 && o.whipDir) {
    const k = 1 - o.whip / 0.12; const [b, bx] = buf('whip', W, H); bx.drawImage(cv, 0, 0);
    for (let i = 1; i <= 6; i++) { ctx.globalAlpha = 0.5 * k / i * 1.6; ctx.drawImage(b, o.whipDir * i * 30 * k * s, 0); }
    ctx.globalAlpha = 1;
  }
  // bloom
  {
    const qw = Math.round(W / 4), qh = Math.round(H / 4); const [b, bx] = buf('bloom', qw, qh);
    bx.filter = `brightness(0.9) contrast(2.4) blur(${Math.max(2, 7 * s)}px)`; bx.drawImage(cv, 0, 0, qw, qh); bx.filter = 'none';
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp((o.bloom ?? 0.45) + 0.3 * (o.pulse || 0), 0, 1); ctx.drawImage(b, 0, 0, W, H);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  // grade: teal soft light + cool multiply, red preserved by low amounts
  ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(25,95,105,0.26)'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(214,226,232)'; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  // chromatic aberration
  const ca = (o.chroma ?? 1.2) + 6 * (o.pulse || 0) + (o.whip != null && o.whip < 0.12 ? 10 * (1 - o.whip / 0.12) : 0);
  if (ca > 1.5) {
    const [b, bx] = buf('ca', W, H); bx.drawImage(cv, 0, 0);
    const off = ca * s;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.16;
    bx.globalCompositeOperation = 'multiply'; bx.fillStyle = '#ff0000'; bx.fillRect(0, 0, W, H);
    ctx.drawImage(b, off, 0);
    const [b2, bx2] = buf('ca2', W, H); bx2.drawImage(cv, 0, 0); bx2.globalCompositeOperation = 'multiply'; bx2.fillStyle = '#0040ff'; bx2.fillRect(0, 0, W, H);
    ctx.drawImage(b2, -off, off * 0.3);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  // exposure: multiply-style lift keeps blacks crushed, opens the mids
  { const ex = o.exposure ?? 1.75; if (ex !== 1) { const [b, bx] = buf('ex', W, H); bx.drawImage(cv, 0, 0); ctx.filter = `brightness(${ex})`; ctx.drawImage(b, 0, 0); ctx.filter = 'none'; } }
  // vignette
  const vk = o.vignette ?? 0.86;
  const g = ctx.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.22, W / 2, H * 0.5, Math.max(W, H) * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${vk})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // grain
  const fr = Math.floor(t * 24);
  for (let i = 0; i < 1100; i++) {
    const x = hash(i * 3.1 + fr * 7.7) * W, y = hash(i * 5.3 + fr * 3.3) * H;
    ctx.fillStyle = hash(i + fr) > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.08)'; ctx.fillRect(x, y, 2 * s, 2 * s);
  }
  // scratch
  const f12 = Math.floor(t * 12); if (hash(f12 * 1.7) < 0.12) { ctx.fillStyle = 'rgba(220,230,225,0.08)'; ctx.fillRect(hash(f12) * W, 0, 1.5 * s, H); }
  // flash (headlight) and fade
  if (o.flash) { ctx.fillStyle = `rgba(255,248,235,${clamp(o.flash)})`; ctx.fillRect(0, 0, W, H); }
  if (o.dark) { ctx.fillStyle = `rgba(0,0,0,${clamp(o.dark)})`; ctx.fillRect(0, 0, W, H); }
  // letterbox
  const band = o.band ?? 1920;
  if (band < 1920) { const bh = ((1920 - band) / 2) * s; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh); }
  ctx.restore();
}
