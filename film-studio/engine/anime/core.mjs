/**
 * Minimal shared helpers for the anime kit (ported verbatim from the Root Access project's
 * assets/core.mjs): PRNG, math, colour parsing, withCleanCtx, fonts, cel shading, safe text.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GlobalFonts } from '../lib/canvas.mjs';
import { PALETTE } from './palette.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENGINE_FONTS_DIR = path.resolve(__dirname, '../fonts');
const DEVANAGARI_RE = /[ऀ-ॿ]/;

let fontsLoaded = false;

/** Register bundled Noto Sans and Noto Sans Devanagari fonts once. */
export function ensureFontsLoaded() {
  if (fontsLoaded) return;
  fontsLoaded = true;
  if (!fs.existsSync(ENGINE_FONTS_DIR)) return;

  const devanagariBold = path.join(ENGINE_FONTS_DIR, 'NotoSansDevanagari-Bold.ttf');
  const notoBold = path.join(ENGINE_FONTS_DIR, 'NotoSans-Bold.ttf');
  const notoRegular = path.join(ENGINE_FONTS_DIR, 'NotoSans-Regular.ttf');
  if (fs.existsSync(devanagariBold)) {
    GlobalFonts.registerFromPath(devanagariBold, 'Noto Sans Devanagari');
  }
  if (fs.existsSync(notoBold)) {
    GlobalFonts.registerFromPath(notoBold, 'Noto Sans');
  }
  if (fs.existsSync(notoRegular)) {
    GlobalFonts.registerFromPath(notoRegular, 'Noto Sans');
  }

  for (const file of fs.readdirSync(ENGINE_FONTS_DIR).sort()) {
    if (!/\.(ttf|otf)$/i.test(file)) continue;
    if (
      file === 'NotoSansDevanagari-Bold.ttf' ||
      file === 'NotoSans-Bold.ttf' ||
      file === 'NotoSans-Regular.ttf'
    ) {
      continue;
    }
    const fullPath = path.join(ENGINE_FONTS_DIR, file);
    if (file.toLowerCase().includes('devanagari')) {
      GlobalFonts.registerFromPath(fullPath, 'Noto Sans Devanagari');
    } else {
      GlobalFonts.registerFromPath(fullPath, 'Noto Sans');
    }
  }
}

// Register bundled Latin and Devanagari fonts immediately at module load.
ensureFontsLoaded();

/**
 * Execute `fn(ctx)` while snapshotting and restoring canvas state properties
 * explicitly around ctx.save()/ctx.restore() (since @napi-rs/canvas can leak
 * attributes across save/restore boundaries).
 */
export function withCleanCtx(ctx, fn) {
  const prev = {
    fillStyle: ctx.fillStyle,
    strokeStyle: ctx.strokeStyle,
    lineWidth: ctx.lineWidth,
    globalAlpha: ctx.globalAlpha,
    globalCompositeOperation: ctx.globalCompositeOperation,
    filter: ctx.filter,
    font: ctx.font,
    textAlign: ctx.textAlign,
    textBaseline: ctx.textBaseline,
    shadowColor: ctx.shadowColor,
    shadowBlur: ctx.shadowBlur,
    shadowOffsetX: ctx.shadowOffsetX,
    shadowOffsetY: ctx.shadowOffsetY,
    lineCap: ctx.lineCap,
    lineJoin: ctx.lineJoin,
  };
  const transform = typeof ctx.getTransform === 'function' ? ctx.getTransform() : null;
  ctx.save();
  try {
    return fn(ctx);
  } finally {
    ctx.restore();
    if (transform && typeof ctx.setTransform === 'function') {
      ctx.setTransform(transform);
    }
    ctx.fillStyle = prev.fillStyle;
    ctx.strokeStyle = prev.strokeStyle;
    ctx.lineWidth = prev.lineWidth;
    ctx.globalAlpha = prev.globalAlpha;
    ctx.globalCompositeOperation = prev.globalCompositeOperation;
    ctx.filter = prev.filter;
    ctx.font = prev.font;
    ctx.textAlign = prev.textAlign;
    ctx.textBaseline = prev.textBaseline;
    ctx.shadowColor = prev.shadowColor;
    ctx.shadowBlur = prev.shadowBlur;
    ctx.shadowOffsetX = prev.shadowOffsetX;
    ctx.shadowOffsetY = prev.shadowOffsetY;
    ctx.lineCap = prev.lineCap;
    ctx.lineJoin = prev.lineJoin;
  }
}

/** Deterministic 32-bit PRNG (Mulberry32). Never use Math.random(). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Combine strings or integers into a stable 32-bit seed. */
export function hashSeed(...parts) {
  let h = 2166136261 >>> 0;
  for (const p of parts) {
    const str = String(p ?? '');
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    h ^= 0x9e3779b9;
    h = Math.imul(h, 0x85ebca6b) >>> 0;
  }
  return h >>> 0;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function clamp01(v) {
  if (!(v > 0)) return 0;
  return v >= 1 ? 1 : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function easeOutCubic(t) {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutQuad(t) {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

/** Parse #RGB or #RRGGBB hex string into [r, g, b]. */
export function parseHexRgb(hex) {
  if (typeof hex !== 'string') return [0, 0, 0];
  let s = hex.startsWith('#') ? hex.slice(1) : hex;
  if (s.length === 3) {
    s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
  }
  const n = parseInt(s.slice(0, 6), 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHexRgb(r, g, b) {
  const cr = clamp(Math.round(r), 0, 255);
  const cg = clamp(Math.round(g), 0, 255);
  const cb = clamp(Math.round(b), 0, 255);
  return '#' + ((1 << 24) | (cr << 16) | (cg << 8) | cb).toString(16).slice(1);
}

export function hexToRgba(hex, alpha = 1) {
  const [r, g, b] = parseHexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp01(alpha).toFixed(4)})`;
}

export function mixHex(a, b, t) {
  const [ar, ag, ab] = parseHexRgb(a);
  const [br, bg, bb] = parseHexRgb(b);
  const k = clamp01(t);
  return toHexRgb(ar + (br - ar) * k, ag + (bg - ag) * k, ab + (bb - ab) * k);
}

export function shadeHex(hex, factor) {
  const [r, g, b] = parseHexRgb(hex);
  return toHexRgb(r * factor, g * factor, b * factor);
}

/** Apply fog blend to any base surface color when depth fog is active. */
export function applyFogColor(hex, light) {
  const fog = clamp01(light?.fog ?? 0);
  if (fog <= 0.001) return hex;
  return mixHex(hex, light.fogColor || PALETTE.RAIN_BG, fog * 0.82);
}

/**
 * Fill(shape) minus (shape shifted by dx, dy): crisp crescent band along one side.
 */
export function fillMinusShift(ctx, addPathFn, dx, dy, style) {
  ctx.save();
  ctx.beginPath();
  addPathFn(ctx);
  ctx.clip();
  ctx.beginPath();
  ctx.rect(-1e4, -1e4, 2e4, 2e4);
  ctx.translate(dx, dy);
  addPathFn(ctx);
  ctx.fillStyle = style;
  ctx.fill('evenodd');
  ctx.restore();
}

/**
 * Directional rim light sliver inside `addPathFn` using resolved asset state `R`.
 */
export function rimSliver(ctx, R, addPathFn, w, k = 1) {
  const L = R?.light || R || {};
  const side = R?.rimSide ?? L.rimSide ?? 'left';
  const intensity = L.rimIntensity ?? 0.75;
  if (side === 'none' || intensity <= 0.01) return;
  const style = hexToRgba(L.rim || PALETTE.ROOT_CYAN_PALE, clamp01(intensity * k));
  if (side === 'left' || side === 'both') fillMinusShift(ctx, addPathFn, w, 0, style);
  if (side === 'right' || side === 'both') fillMinusShift(ctx, addPathFn, -w, 0, style);
  if (side === 'top') fillMinusShift(ctx, addPathFn, 0, w, style);
}

/**
 * Layered anime cel shape: base fill + optional key gradient + shadow crescent +
 * optional deep crevice + highlight sliver + directional rim + cel ink outline.
 */
export function cel(ctx, R, addPathFn, baseHex, shadowHex, opts = {}) {
  const L = R?.light || {
    key: PALETTE.HEAT_AMBER,
    keyDir: [-0.65, -0.75],
    keyIntensity: 1.0,
    rim: PALETTE.ROOT_CYAN_PALE,
    rimSide: 'left',
    rimIntensity: 0.75,
    fog: 0,
    fogColor: PALETTE.RAIN_BG,
  };
  let kx = R?.kx;
  let ky = R?.ky;
  if (!Number.isFinite(kx) || !Number.isFinite(ky)) {
    const kd = L.keyDir || [-0.65, -0.75];
    const kl = Math.hypot(kd[0], kd[1]) || 1;
    const facing = R?.facing === -1 ? -1 : 1;
    kx = (kd[0] / kl) * facing;
    ky = kd[1] / kl;
  }
  const lw = R?.lw ?? Math.max(2.2, 1.1 / Math.max(0.1, R?.scale ?? 1));
  const lwK = R?.lwK ?? 1;
  const off = opts.off ?? 8;

  ctx.save();
  ctx.beginPath();
  addPathFn(ctx);
  ctx.fillStyle = applyFogColor(baseHex, L);
  ctx.fill();

  if (opts.g) {
    const [gx, gy, gr] = opts.g;
    const grad = ctx.createLinearGradient(gx + kx * gr, gy + ky * gr, gx - kx * gr, gy - ky * gr);
    grad.addColorStop(0, hexToRgba(L.key, 0.14 * (L.keyIntensity ?? 1)));
    grad.addColorStop(0.55, hexToRgba(L.key, 0));
    grad.addColorStop(1, hexToRgba(PALETTE.INK_BLACK, 0.22));
    ctx.beginPath();
    addPathFn(ctx);
    ctx.fillStyle = grad;
    ctx.fill();
  }

  fillMinusShift(ctx, addPathFn, kx * off, ky * off, applyFogColor(shadowHex || shadeHex(baseHex, 0.58), L));
  if (opts.deep) {
    fillMinusShift(ctx, addPathFn, kx * off * 2.1, ky * off * 2.1, hexToRgba(PALETTE.INK_BLACK, 0.34));
  }
  if (opts.hi) {
    fillMinusShift(
      ctx,
      addPathFn,
      -kx * off * (opts.hiK ?? 0.35),
      -ky * off * (opts.hiK ?? 0.35),
      hexToRgba(applyFogColor(opts.hi, L), opts.hiA ?? 0.8),
    );
  }
  if (opts.rim !== false) {
    rimSliver(ctx, R, addPathFn, (opts.rimW ?? 2.4) * lwK, opts.rimK ?? 1);
  }
  if (opts.ink !== false) {
    ctx.beginPath();
    addPathFn(ctx);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = opts.inkColor || PALETTE.INK_BLACK;
    ctx.lineWidth = (opts.lw ?? 1) * lw;
    ctx.stroke();
  }
  ctx.restore();
}


/**
 * Render Devanagari or Latin text cleanly inside 9:16 safe margins with dark outline contrast.
 */
export function drawSafeText(ctx, text, x, y, opts = {}) {
  ensureFontsLoaded();
  const {
    s = 1,
    size = 36,
    color = PALETTE.SYSTEM_WHITE,
    strokeColor = PALETTE.INK_BLACK,
    strokeWidth = 5,
    align = 'left',
    baseline = 'alphabetic',
    devanagari = false,
    bold = true,
    maxWidth = null,
  } = opts;

  const hasDevanagari = devanagari || DEVANAGARI_RE.test(String(text ?? ''));
  const fontFam = hasDevanagari
    ? '"Noto Sans Devanagari", "Noto Sans", "DejaVu Sans", sans-serif'
    : '"Noto Sans", "Noto Sans Devanagari", "DejaVu Sans", sans-serif';
  const weight = bold ? 'bold' : 'normal';
  const px = Math.max(10, Math.round(size * s));

  ctx.save();
  ctx.font = `${weight} ${px}px ${fontFam}`;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  if (strokeWidth > 0) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth * s;
    if (maxWidth) ctx.strokeText(text, x, y, maxWidth);
    else ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  if (maxWidth) ctx.fillText(text, x, y, maxWidth);
  else ctx.fillText(text, x, y);
  ctx.restore();
}

export const drawTextSafe = drawSafeText;
