/**
 * closeup.mjs — heldCloseUp(): the "never a dead hold" rule for CU / MCU / ECU shots.
 *
 * Director fix (EP02 v3 lab review): any close-up held longer than ~0.8 s gets
 *   - a slow push of 5-8 %,
 *   - hair / aura motion (continuous wind phase + aura flicker),
 *   - an eye glint that travels across the iris,
 *   - at least one blink (two when the shot is > 2 s),
 * so no frame is identical to the previous second.
 *
 * Pure + deterministic: state depends only on (f, frames, opts.seed). Safe for parallel workers.
 */

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const smooth = (u) => u * u * (3 - 2 * u);

function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Minimum length (frames @ 30 fps) at which a CU must be "held" (> 0.8 s). */
export const HELD_MIN_FRAMES = 24;

/**
 * Blink schedule: frames at which a 5-frame blink starts. Deterministic from seed.
 * Always >= 1 blink for shots >= HELD_MIN_FRAMES, +1 per extra ~2 s.
 */
export function blinkSchedule(frames, seed = 1) {
  const r = rng(seed * 7919 + frames);
  const n = Math.max(1, Math.round(frames / 66));
  const out = [];
  for (let i = 0; i < n; i++) {
    const lo = frames * (i + 0.25) / n;
    const hi = frames * (i + 0.85) / n;
    out.push(Math.round(clamp(lo + r() * (hi - lo), 4, frames - 8)));
  }
  return out;
}

/**
 * @param {number} f local frame
 * @param {number} frames shot length
 * @param {{seed?:number, push?:number, handheld?:number, eyes?:{x:number,y:number,r:number}[]}} [opts]
 *   push = total push fraction (0.05-0.08 enforced when held), handheld = px @1080 amplitude
 * @returns {{held:boolean, zoom:number, dx:number, dy:number, rot:number, blink:number,
 *   hairPhase:number, hairSway:number, auraFlicker:number, glint:{x:number,y:number,a:number},
 *   blinkFrames:number[]}}
 *   zoom multiplies the camera scale about the frame centre (1 -> 1+push);
 *   blink 0 (open) .. 1 (closed) for the eyelid; glint.x/y in -1..1 across the iris, a = alpha 0..1.
 */
export function heldCloseUp(f, frames, opts = {}) {
  const seed = opts.seed ?? 1;
  const held = frames >= HELD_MIN_FRAMES;
  const u = frames > 1 ? clamp(f / (frames - 1), 0, 1) : 0;
  const push = held ? clamp(opts.push ?? 0.065, 0.05, 0.08) : (opts.push ?? 0.03);
  const zoom = 1 + push * smooth(u) * 0.35 + push * u * 0.65; // linear creep with soft start
  const amp = opts.handheld ?? 2.2;
  const t = f / 30;
  const dx = amp * (Math.sin(t * 5.1 + seed) * 0.6 + Math.sin(t * 11.3 + seed * 2) * 0.4);
  const dy = amp * (Math.sin(t * 4.3 + seed * 3) * 0.6 + Math.sin(t * 9.7 + seed) * 0.4);
  const rot = 0.0012 * Math.sin(t * 2.2 + seed);

  const blinkFrames = held ? blinkSchedule(frames, seed) : [];
  let blink = 0;
  for (const b of blinkFrames) {
    const k = f - b; // 0..4: close 2f, open 3f
    if (k >= 0 && k < 5) blink = Math.max(blink, [0.55, 1, 1, 0.6, 0.25][k]);
  }

  const hairPhase = t * 2.6 + seed * 0.37;
  const hairSway = Math.sin(hairPhase) * 0.6 + Math.sin(hairPhase * 2.3 + 1) * 0.4;
  const auraFlicker = 0.5 + 0.5 * Math.sin(f * 0.83 + seed) * Math.sin(f * 0.37 + seed * 1.7);

  // glint drifts across the iris and breathes, never constant
  const gx = Math.sin(t * 1.3 + seed) * 0.55 + 0.25 * Math.sin(t * 3.1);
  const gy = -0.35 + 0.2 * Math.sin(t * 1.9 + seed * 2);
  const ga = (0.65 + 0.35 * Math.sin(t * 6.3 + seed)) * (1 - blink);

  return { held, zoom, dx, dy, rot, blink, hairPhase, hairSway, auraFlicker, glint: { x: gx, y: gy, a: ga }, blinkFrames };
}

/**
 * Apply a heldCloseUp state as a camera transform about the frame centre and run `fn`.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w canvas width px
 * @param {number} h canvas height px
 * @param {ReturnType<typeof heldCloseUp>} st
 * @param {Function} fn drawing callback
 */
export function withHeldCloseUp(ctx, w, h, st, fn) {
  const s = w / 1080;
  ctx.save();
  ctx.translate(w / 2 + st.dx * s, h / 2 + st.dy * s);
  ctx.rotate(st.rot);
  ctx.scale(st.zoom, st.zoom);
  ctx.translate(-w / 2, -h / 2);
  fn(ctx);
  ctx.restore();
}

/**
 * Draw the eye glint dot(s) for an eye centred at (cx,cy) with iris radius r (px).
 */
export function drawEyeGlint(ctx, cx, cy, r, st, color = '#FFFFFF') {
  const a = st.glint.a;
  if (a <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, a);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx + st.glint.x * r * 0.5, cy + st.glint.y * r * 0.5, Math.max(1, r * 0.17), 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = Math.min(1, a) * 0.55;
  ctx.beginPath();
  ctx.arc(cx - st.glint.x * r * 0.3 + r * 0.2, cy + r * 0.3, Math.max(0.8, r * 0.08), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
