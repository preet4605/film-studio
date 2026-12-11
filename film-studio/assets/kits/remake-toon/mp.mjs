// mp.mjs — multiplane fake-3D camera for flat cartoon art.
// World: x right, y down, z = depth (bigger = farther). A plane at distance d from the camera is
// drawn at scale REF/d (REF = 1000), so a plane 1000 units away draws 1:1 on a 1080-wide frame.
// Moving the camera in x/y gives parallax, moving it in z (dolly) changes near and far planes at
// different rates, focus blur and depth haze sell the depth. Characters get light falloff + rim light.
import { createCanvas, clamp, rgba, mix } from './toon.mjs';
import { drawToon } from './toon.mjs';

export const REF = 1000;
const pool = {};
function buf(name, w, h) {
  let c = pool[name];
  if (!c || c.width !== w || c.height !== h) { c = createCanvas(w, h); pool[name] = c; }
  const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.filter = 'none'; x.clearRect(0, 0, w, h);
  return [c, x];
}

export function cam(x = 0, y = 0, z = 0, roll = 0, zoom = 1) { return { x, y, z, roll, zoom }; }
export function lerpCam(a, b, u) { const L = (p, q) => p + (q - p) * u; return { x: L(a.x, b.x), y: L(a.y, b.y), z: L(a.z, b.z), roll: L(a.roll ?? 0, b.roll ?? 0), zoom: L(a.zoom ?? 1, b.zoom ?? 1) }; }

// set ctx transform so that world (x,y) on a plane at depth z lands on screen
export function planeTransform(ctx, W, H, c, z) {
  const d = z - c.z; if (d <= 1) return 0;
  const k = W / 1080; const sc = (REF / d) * k * (c.zoom ?? 1);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(W / 2, H / 2);
  if (c.roll) ctx.rotate(c.roll * Math.PI / 180);
  if (c.shakeX || c.shakeY) ctx.translate(c.shakeX || 0, c.shakeY || 0);
  ctx.scale(sc, sc);
  ctx.translate(-c.x, -c.y);
  return sc;
}
// project a world point to screen
export function projectPt(W, H, c, x, y, z) {
  const d = z - c.z; if (d <= 1) return null;
  const k = W / 1080; const sc = (REF / d) * k * (c.zoom ?? 1);
  let px = (x - c.x) * sc, py = (y - c.y) * sc;
  if (c.roll) { const a = c.roll * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a); [px, py] = [px * ca - py * sa, px * sa + py * ca]; }
  return { x: W / 2 + px + (c.shakeX || 0), y: H / 2 + py + (c.shakeY || 0), s: sc };
}

/**
 * Render items far-to-near.
 * item: { z, draw?(ctx,sc), char?: {spec, st, x, y, s}, blur?, light?: {x,y,color,amt,side}, rim?: {color,width,side}, dark?: 0..1, alpha? }
 * env:  { haze: {color, dist}, focus: {z, aperture}, maxBlur }
 */
export function renderStage(ctx, W, H, c, items, env = {}) {
  const sorted = items.filter((it) => it && it.z - c.z > 1).sort((a, b) => b.z - a.z);
  let prevD = null;
  const hz = env.haze;
  for (const it of sorted) {
    const d = it.z - c.z;
    // depth haze: veil accumulated between the previous (farther) plane and this one
    if (hz && prevD != null && !it.noHaze) {
      const a = clamp(1 - Math.exp(-(prevD - d) / hz.dist)) * (hz.max ?? 0.9);
      if (a > 0.003) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = rgba(hz.color, a); ctx.fillRect(0, 0, W, H); }
    }
    prevD = d;
    let blur = it.blur;
    if (blur == null && env.focus) blur = Math.min(env.maxBlur ?? 14, Math.abs(1 / d - 1 / (env.focus.z - c.z)) * (env.focus.aperture ?? 6000));
    blur = (blur || 0) * (W / 1080);
    const off = blur > 0.8 || it.char || it.alpha != null;
    if (!off) { ctx.save(); const sc = planeTransform(ctx, W, H, c, it.z); it.draw(ctx, sc, d); ctx.restore(); continue; }
    const [B, bx] = buf('layer', W, H);
    const sc = planeTransform(bx, W, H, c, it.z);
    if (it.char) {
      const ch = it.char;
      bx.translate(ch.x, ch.y); bx.scale(ch.s, ch.s);
      drawToon(bx, ch.spec, ch.st);
      bx.setTransform(1, 0, 0, 1, 0, 0);
      shadeChar(B, bx, W, H, c, it, sc);
    } else it.draw(bx, sc, d);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (it.alpha != null) ctx.globalAlpha = clamp(it.alpha);
    if (it.rim) drawRim(ctx, B, W, H, it.rim);
    if (blur > 0.8) ctx.filter = `blur(${blur.toFixed(1)}px)`;
    ctx.drawImage(B, 0, 0);
    ctx.restore();
  }
}

// light falloff + darkening on a rendered character (in its own buffer)
function shadeChar(B, bx, W, H, c, it, sc) {
  bx.save(); bx.setTransform(1, 0, 0, 1, 0, 0); bx.globalCompositeOperation = 'source-atop';
  if (it.dark) { bx.fillStyle = rgba(it.darkColor || '#05070d', it.dark); bx.fillRect(0, 0, W, H); }
  if (it.light) {
    const L = it.light; const p = projectPt(W, H, c, L.x, L.y, it.z);
    if (p) {
      const r = (L.r ?? 900) * p.s;
      const g = bx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, rgba(L.color, L.amt ?? 0.5)); g.addColorStop(1, rgba(L.color, 0));
      bx.globalCompositeOperation = 'source-atop'; bx.fillStyle = g; bx.fillRect(0, 0, W, H);
    }
  }
  if (it.sideShade) { // darker on one side
    const ch = it.char; const p = projectPt(W, H, c, ch.x, ch.y, it.z); if (p) {
      const half = 130 * ch.s * p.s; const sd = it.sideShade.side ?? 1;
      const g = bx.createLinearGradient(p.x - sd * half, 0, p.x + sd * half, 0);
      g.addColorStop(0, rgba('#000000', 0)); g.addColorStop(0.5, rgba('#000000', 0)); g.addColorStop(1, rgba('#000000', it.sideShade.amt ?? 0.35));
      bx.fillStyle = g; bx.fillRect(0, 0, W, H);
    }
  }
  bx.restore();
}

function drawRim(ctx, B, W, H, rim) {
  const [R, rx] = buf('rim', W, H);
  const wpx = (rim.width ?? 6) * (W / 1080);
  const sd = rim.side ?? 0;
  const dirs = sd === 0 ? [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]] : [[sd, -0.3], [sd * 0.8, 0.3], [sd, 0]];
  for (const [dx, dy] of dirs) rx.drawImage(B, dx * wpx, dy * wpx);
  rx.globalCompositeOperation = 'source-in'; rx.fillStyle = rim.color; rx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha *= rim.alpha ?? 0.9; ctx.filter = `blur(${Math.max(1, wpx * 0.5).toFixed(1)}px)`; ctx.drawImage(R, 0, 0); ctx.restore();
}

// volumetric light shaft (screen space) from a world point, cone pointing downward by default
export function shaft(ctx, W, H, c, { x, y, z, angle = 90, spread = 18, length = 1400, color = '#ffd9a0', alpha = 0.22, t = 0, flicker = 0 }) {
  const p = projectPt(W, H, c, x, y, z); if (!p) return;
  const L = length * p.s; const a = angle * Math.PI / 180, sp = spread * Math.PI / 180;
  const f = 1 - flicker * (0.5 + 0.5 * Math.sin(t * 23.0) * Math.sin(t * 7.3));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, L);
  g.addColorStop(0, rgba(color, alpha * f)); g.addColorStop(0.6, rgba(color, alpha * 0.35 * f)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + Math.cos(a - sp) * L, p.y + Math.sin(a - sp) * L); ctx.lineTo(p.x + Math.cos(a + sp) * L, p.y + Math.sin(a + sp) * L); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// screen-space chromatic split for hits
let chromaBuf = null;
export function chroma(ctx, W, H, amt) {
  if (amt < 0.05) return;
  if (!chromaBuf || chromaBuf.width !== W) chromaBuf = createCanvas(W, H);
  const tc = chromaBuf.getContext('2d'); tc.setTransform(1, 0, 0, 1, 0, 0); tc.clearRect(0, 0, W, H); tc.drawImage(ctx.canvas, 0, 0);
  const off = Math.round(amt * 12 * (W / 1080));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.45 * amt;
  ctx.drawImage(chromaBuf, off, 0); ctx.drawImage(chromaBuf, -off, Math.round(off * 0.4));
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.18 * amt; ctx.fillStyle = '#ff3a3a'; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
