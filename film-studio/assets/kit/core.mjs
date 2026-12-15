// Kispe-look fake-3D kit: core helpers (deterministic).
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';

const FONT_DIR = '/mnt/project-files/film-studio/film-studio/engine/fonts';
for (const f of ['NotoSansDevanagari-Bold.ttf', 'NotoSans-Bold.ttf']) {
  const p = `${FONT_DIR}/${f}`;
  if (fs.existsSync(p)) GlobalFonts.registerFromPath(p);
}
export const FONT = '"Noto Sans Devanagari", "Noto Sans", sans-serif';
export const W = 1080, H = 1920;

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// smooth value noise
function hash(i, seed) { const r = mulberry32((i * 374761393) ^ (seed * 668265263)); return r() * 2 - 1; }
export function noise1(x, seed = 1) {
  const i = Math.floor(x), f = x - i; const u = f * f * (3 - 2 * f);
  return lerp(hash(i, seed), hash(i + 1, seed), u);
}

export function off(w = W, h = H) { const c = createCanvas(w, h); return [c, c.getContext('2d')]; }

// ---------- shape helpers ----------
export function ellipse(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2); }
export function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
export function fillStroke(ctx, fill, stroke = '#2a1a10', lw = 5) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke && lw > 0) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
}
export function poly(ctx, pts, close = true) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (close) ctx.closePath();
}
export function radial(ctx, x, y, r, stops) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
export function linear(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

// ---------- layered fake-3D camera ----------
// layer: { z (1 = subject plane, <1 nearer, >1 farther), draw(ctx, t) | canvas, blur px, alpha, comp }
// cam: { x, y (px at subject plane), zoom, rot }
const scratch = off();
export function composeLayers(ctx, layers, cam, t) {
  if (globalThis.__qa) globalThis.__qa.push({ zs: layers.map((l) => l.z), blur: layers.map((l) => l.blur || 0), cam: { ...cam } });
  const cx = W / 2, cy = H / 2;
  // far to near
  const sorted = [...layers].sort((a, b) => b.z - a.z);
  for (const L of sorted) {
    if (L.alpha === 0) continue;
    const par = 1 / L.z;                    // nearer layers move more
    const zoom = 1 + (cam.zoom - 1) * par;  // and zoom more
    const target = L.blur > 0.3 ? scratch[1] : ctx;
    if (L.blur > 0.3) target.clearRect(0, 0, W, H);
    target.save();
    target.translate(cx + (cam.shakeX || 0) * par, cy + (cam.shakeY || 0) * par);
    target.rotate((cam.rot || 0) * par);
    target.scale(zoom * (L.scale || 1), zoom * (L.scale || 1));
    target.translate(-cx - cam.x * par, -cy - cam.y * par);
    if (L.canvas) target.drawImage(L.canvas, L.ox || 0, L.oy || 0);
    else L.draw(target, t);
    target.restore();
    if (L.blur > 0.3) {
      ctx.save();
      ctx.globalAlpha = L.alpha ?? 1;
      if (L.comp) ctx.globalCompositeOperation = L.comp;
      ctx.filter = `blur(${L.blur.toFixed(1)}px)`;
      ctx.drawImage(scratch[0], 0, 0);
      ctx.restore();
    }
  }
}

// ---------- atmosphere ----------
export function dust(ctx, t, { n = 60, seed = 7, color = '255,214,150', alpha = 0.5, size = 3, drift = 18, bokeh = false } = {}) {
  const r = mulberry32(seed);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const x0 = r() * W, y0 = r() * H, sp = 0.3 + r(), ph = r() * 10, sz = size * (0.4 + r() * (bokeh ? 4 : 1.2));
    const x = (x0 + noise1(t * 0.2 * sp + ph, i + seed) * 60 + t * 6 * sp) % (W + 40);
    const y = (y0 - t * drift * sp + H * 4) % (H + 40);
    const a = alpha * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.3 * sp + ph)));
    ctx.fillStyle = radial(ctx, x, y, sz * 2.2, [[0, `rgba(${color},${a})`], [0.5, `rgba(${color},${a * 0.45})`], [1, `rgba(${color},0)`]]);
    ctx.fillRect(x - sz * 2.2, y - sz * 2.2, sz * 4.4, sz * 4.4);
  }
  ctx.restore();
}

export function fog(ctx, t, { color = '150,180,230', alpha = 0.22, y = 1300, h = 700, seed = 3, n = 7, speed = 12 } = {}) {
  const r = mulberry32(seed);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const rx = 380 + r() * 420, ry = 90 + r() * 120;
    const x = ((r() * W + t * speed * (0.5 + r())) % (W + rx * 2)) - rx;
    const yy = y + (r() - 0.5) * h;
    ctx.fillStyle = radial(ctx, 0, 0, 1, [[0, `rgba(${color},${alpha})`], [1, `rgba(${color},0)`]]);
    ctx.save(); ctx.translate(x, yy); ctx.scale(rx, ry);
    ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

export function lightShaft(ctx, { x0, y0, x1a, x1b, y1, color = '255,200,120', alpha = 0.18, t = 0, flicker = 0 }) {
  const a = alpha * (1 - flicker * (0.5 + 0.5 * noise1(t * 3, 11)));
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const g = linear(ctx, x0, y0, (x1a + x1b) / 2, y1, [[0, `rgba(${color},${a})`], [1, `rgba(${color},0)`]]);
  ctx.fillStyle = g;
  poly(ctx, [[x0 - 20, y0], [x0 + 20, y0], [x1b, y1], [x1a, y1]]);
  ctx.fill();
  ctx.restore();
}

export function glow(ctx, x, y, r, color = '255,190,110', a = 0.5) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = radial(ctx, x, y, r, [[0, `rgba(${color},${a})`], [0.35, `rgba(${color},${a * 0.35})`], [1, `rgba(${color},0)`]]);
  ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}

export function vignette(ctx, amt = 0.75, color = '0,0,0') {
  ctx.save();
  ctx.fillStyle = radial(ctx, W / 2, H * 0.46, H * 0.72, [[0.35, `rgba(${color},0)`], [1, `rgba(${color},${amt})`]]);
  ctx.fillRect(0, 0, W, H); ctx.restore();
}

// film grain: pre-baked tiles
const grainTiles = [];
for (let k = 0; k < 6; k++) {
  const [c, x] = off(360, 640); const img = x.createImageData(360, 640); const r = mulberry32(900 + k);
  for (let i = 0; i < img.data.length; i += 4) { const v = 128 + (r() - 0.5) * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  x.putImageData(img, 0, 0); grainTiles.push(c);
}
// fine = full-resolution tiles (1 px grain) instead of the 360x640 tiles stretched 3x, which read as soft mush
const fineTiles = [];
function makeFine() {
  for (let k = 0; k < 4; k++) {
    const [c, x] = off(W, H); const img = x.createImageData(W, H); const r = mulberry32(1900 + k);
    for (let i = 0; i < img.data.length; i += 4) { const v = 128 + (r() - 0.5) * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    x.putImageData(img, 0, 0); fineTiles.push(c);
  }
}
// Dec 16 (Love: "doesn't feel blurr, pixelated"): fine 1-px grain at a light amount by default; the 3x-stretched coarse
// tiles read as soft mush, and heavy grain turns into blocks after Instagram's encode
export function grain(ctx, t, amt = 0.045, fine = true) {
  if (amt <= 0) return;
  if (fine && !fineTiles.length) makeFine();
  const tiles = fine ? fineTiles : grainTiles;
  ctx.save(); ctx.globalAlpha = amt; ctx.globalCompositeOperation = 'overlay';
  ctx.drawImage(tiles[Math.floor(t * 24) % tiles.length], 0, 0, W, H); ctx.restore();
}

// colour grade wash
export function wash(ctx, color, alpha, comp = 'soft-light') {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = comp; ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); ctx.restore();
}

// chromatic split on scare hits: needs a copy of the frame
const caBuf = off();
export function chroma(ctx, canvas, amt) {
  if (amt < 0.5) return;
  caBuf[1].clearRect(0, 0, W, H); caBuf[1].drawImage(canvas, 0, 0);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.28;
  // red ghost right, blue ghost left (tinted with multiply via fills on buffer copies)
  const [r, rx] = scratchTint('r'); rx.clearRect(0, 0, W, H); rx.drawImage(caBuf[0], 0, 0); rx.globalCompositeOperation = 'multiply'; rx.fillStyle = '#ff2020'; rx.fillRect(0, 0, W, H); rx.globalCompositeOperation = 'destination-in'; rx.drawImage(caBuf[0], 0, 0); rx.globalCompositeOperation = 'source-over';
  ctx.drawImage(r, amt, 0);
  const [b, bx] = scratchTint('b'); bx.clearRect(0, 0, W, H); bx.drawImage(caBuf[0], 0, 0); bx.globalCompositeOperation = 'multiply'; bx.fillStyle = '#2040ff'; bx.fillRect(0, 0, W, H); bx.globalCompositeOperation = 'destination-in'; bx.drawImage(caBuf[0], 0, 0); bx.globalCompositeOperation = 'source-over';
  ctx.drawImage(b, -amt, 0);
  ctx.restore();
}
const tints = {};
function scratchTint(k) { if (!tints[k]) tints[k] = off(); return tints[k]; }

// rim light on a rendered character canvas: light from side (dir -1 left, 1 right)
export function rimLight(srcCanvas, { dir = -1, width = 7, color = 'rgba(140,190,255,0.9)', w = srcCanvas.width, h = srcCanvas.height } = {}) {
  const [band, bx] = off(w, h);
  bx.drawImage(srcCanvas, 0, 0);
  bx.globalCompositeOperation = 'source-in'; bx.fillStyle = color; bx.fillRect(0, 0, w, h);
  bx.globalCompositeOperation = 'destination-out';
  bx.drawImage(srcCanvas, -dir * width, -width * 0.3);
  bx.globalCompositeOperation = 'source-over';
  return band;
}

// ---------- captions (Kispe style) ----------
export function drawCaption(ctx, text, keywords = [], { y = 1240, size = 60, alpha = 1, maxW = 880 } = {}) {
  if (!text || alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `bold ${size}px ${FONT}`;
  ctx.textBaseline = 'middle';
  // wrap into <=2 lines
  const words = text.split(/\s+/).filter(Boolean);
  let lines = [words.join(' ')];
  if (ctx.measureText(lines[0]).width > maxW) {
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
      const m = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
      if (!best || m < best.m) best = { m, l: [a, b] };
    }
    lines = best.l;
  }
  const lh = size * 1.32;
  const y0 = y - ((lines.length - 1) * lh) / 2;
  const kw = new Set(keywords.map((k) => k.replace(/[।,?!."']/g, '')));
  lines.forEach((ln, li) => {
    const ws = ln.split(' ');
    const space = ctx.measureText(' ').width;
    const total = ctx.measureText(ln).width;
    let x = W / 2 - total / 2;
    for (const wd of ws) {
      const wdW = ctx.measureText(wd).width;
      const clean = wd.replace(/[।,?!."'…]/g, '');
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
      ctx.lineWidth = size * 0.2; ctx.strokeStyle = 'rgba(10,6,4,0.95)';
      ctx.strokeText(wd, x, y0 + li * lh);
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      ctx.fillStyle = kw.has(clean) ? '#ffcf33' : '#ffffff';
      ctx.fillText(wd, x, y0 + li * lh);
      x += wdW + space;
    }
  });
  ctx.restore();
}

// cache a static layer (with margins so parallax never shows edges)
const _cache = new Map();
export const MARGIN = 260;
export function cached(key, fn) {
  if (_cache.has(key)) return _cache.get(key);
  const [c, x] = off(W + MARGIN * 2, H + MARGIN * 2);
  x.translate(MARGIN, MARGIN); fn(x);
  const L = { canvas: c, ox: -MARGIN, oy: -MARGIN };
  _cache.set(key, L); return L;
}
// talk / blink helpers driven by timeline words
export function talkAmt(timeline, lineId, t) {
  for (const w of timeline.words) {
    if (w.line_id !== lineId) continue;
    if (t >= w.start_s && t <= w.end_s) return 0.35 + 0.65 * Math.abs(Math.sin((t - w.start_s) * 17));
  }
  return 0;
}
export function blink(t, seed = 1, every = 3.4) {
  const ph = (t + seed * 1.37) % every;
  return ph < 0.12 ? Math.abs(ph - 0.06) / 0.06 : 1;
}
