/**
 * aura.mjs — Val's root aura+ (levels 0..3). Layered cyan electric aura that hugs his silhouette,
 * crackling arcs that jump to the copper spike, eye-ring glow trail, root veins on the BACK/SIDE of the
 * neck only (never the throat; BIBLE.md) and wind that lifts the duster and hair.
 *
 * Deterministic: only mulberry32/hashSeed seeded by (seed, frame>>1, index). No Math.random/Date.now.
 * All coordinates are SCREEN px (the caller projects anchors through its camera).
 *
 * Usage (per frame, after Val has been drawn alone onto a transparent `subject` canvas):
 *   const o = { level, frame, seed, subject, scale, facing, anchors, eyeTrail };
 *   drawAuraBack(ctx, o);            // halo + outline + rear wisps (BEHIND Val)
 *   ctx.drawImage(subject, 0, 0);    // Val
 *   drawAuraFront(ctx, o);           // arcs, eye rings + trail, back-of-neck veins, front wisps
 *   const w = auraWind(level, frame) // feed val.draw({hairSwing, clothSway, hairLift, rig.hemLift/flare})
 *
 * anchors: { head:[x,y], eyeL, eyeR, neckPort (back of neck), handR, spikeTip, chest, hips, feet, shoulders:[[x,y],[x,y]] }
 */

import { clamp, clamp01, hashSeed, hexToRgba, lerp, mulberry32, withCleanCtx } from './core.mjs';
import { PALETTE } from './palette.mjs';
import { createCanvas } from '../lib/canvas.mjs';

const TAU = Math.PI * 2;

/** Parameter table, linearly interpolated for fractional levels. */
const TABLE = [
  /* L0 */ { ring: 0, glow: 0, wisps: 0, arcs: 0, arcLen: 0, veins: 0, eye: 0.0, white: 0, wind: 0 },
  /* L1 */ { ring: 7, glow: 0.38, wisps: 7, arcs: 0.7, arcLen: 0.8, veins: 0.5, eye: 0.35, white: 0.1, wind: 0.22 },
  /* L2 */ { ring: 13, glow: 0.62, wisps: 15, arcs: 3.0, arcLen: 1.15, veins: 0.85, eye: 0.75, white: 0.3, wind: 0.62 },
  /* L3 */ { ring: 21, glow: 0.85, wisps: 26, arcs: 6.0, arcLen: 1.5, veins: 1.0, eye: 1.0, white: 0.55, wind: 1.0 },
];

export function auraParams(level) {
  const l = clamp(level, 0, 3);
  const i = Math.min(2, Math.floor(l));
  const u = l - i;
  const a = TABLE[i];
  const b = TABLE[i + 1];
  const o = {};
  for (const k of Object.keys(a)) o[k] = lerp(a[k], b[k], u);
  return o;
}

// scratch canvases (pure buffers, fully overwritten each use)
const scratch = new Map();
function buf(name, w, h) {
  const key = `${name}:${w}x${h}`;
  let e = scratch.get(key);
  if (!e) {
    const canvas = createCanvas(w, h);
    e = { canvas, ctx: canvas.getContext('2d') };
    scratch.set(key, e);
  }
  e.ctx.setTransform(1, 0, 0, 1, 0, 0);
  e.ctx.globalCompositeOperation = 'source-over';
  e.ctx.globalAlpha = 1;
  e.ctx.clearRect(0, 0, w, h);
  return e;
}

const tick = (frame) => Math.floor(frame / 2); // flicker on 2s like hand-drawn electricity

/** Tint every opaque pixel of `src` with `color` (returns scratch canvas). */
function tinted(src, name, color, w, h) {
  const e = buf(name, w, h);
  e.ctx.drawImage(src, 0, 0);
  e.ctx.globalCompositeOperation = 'source-in';
  e.ctx.fillStyle = color;
  e.ctx.fillRect(0, 0, w, h);
  e.ctx.globalCompositeOperation = 'source-over';
  return e;
}

/** noise-ish flicker in 0..1, smooth in frame (no stepping) */
const flick = (frame, k) => 0.5 + 0.5 * Math.sin(frame * 0.83 + k * 2.31) * Math.sin(frame * 0.37 + k * 1.17 + 1.3);

/**
 * HALO + crisp inner rim + flame tongues. Draw BEFORE Val.
 * Silhouette mask -> 3 blurred additive glow layers (different radii) + thin bright rim ring
 * (silhouette dilated by a small radius, minus itself) + edge-sampled, noise-driven flame tongues.
 */
export function drawAuraBack(ctx, o) {
  const P = auraParams(o.level);
  if (P.ring <= 0) return;
  const { subject, frame, seed = 1, scale = 1, facing = 1 } = o;
  const w = subject.width;
  const h = subject.height;
  const hw = Math.round(w / 2);
  const hh = Math.round(h / 2);
  const fl = 0.8 + 0.2 * flick(frame, 1);

  const cy = tinted(subject, 'auraCy', hexToRgba(PALETTE.ROOT_CYAN, 1), w, h);
  const half = buf('auraHalf', hw, hh);
  half.ctx.drawImage(cy.canvas, 0, 0, hw, hh);

  withCleanCtx(ctx, (c) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'lighter';
    const k = clamp(scale / 1.6, 0.5, 4);
    // wide / mid / tight glow: radii in half-res px
    const layers = [
      [(26 + P.ring * 1.1) * k * 0.6, 0.55 * P.glow * fl, 1],
      [(11 + P.ring * 0.55) * k * 0.6, 0.8 * P.glow * fl, 1],
      [(4 + P.ring * 0.22) * k * 0.6, 0.9 * P.glow * fl, 2],
    ];
    for (const [r, a, n] of layers) {
      c.filter = `blur(${r.toFixed(1)}px)`;
      c.globalAlpha = clamp01(a);
      for (let i = 0; i < n; i++) c.drawImage(half.canvas, 0, 0, hw, hh, 0, 0, w, h);
    }
    c.filter = 'none';
    c.globalAlpha = 1;
  });

  // crisp thin rim: dilated silhouette minus silhouette
  const pale = tinted(subject, 'auraPale', hexToRgba(PALETTE.ROOT_CYAN_PALE, 1), w, h);
  const rim = buf('auraRim', w, h);
  const rr = clamp(1.3 * scale, 2.2, 7) * (0.8 + 0.4 * fl);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    rim.ctx.drawImage(pale.canvas, Math.cos(a) * rr, Math.sin(a) * rr);
  }
  rim.ctx.globalCompositeOperation = 'destination-out';
  rim.ctx.drawImage(subject, 0, 0);
  rim.ctx.globalCompositeOperation = 'source-over';
  withCleanCtx(ctx, (c) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = clamp01(0.55 + 0.4 * P.glow) * fl;
    c.drawImage(rim.canvas, 0, 0);
  });

  drawTongues(ctx, o, P, { subject, w, h, scale, facing, frame, seed });
}

/** Flame tongues rising from the silhouette edge (edge cells sampled from a 1/6 alpha mask). */
function drawTongues(ctx, o, P, { subject, w, h, scale, facing, frame, seed }) {
  const cell = 6;
  const sw = Math.floor(w / cell);
  const sh = Math.floor(h / cell);
  const small = buf('auraSmall', sw, sh);
  small.ctx.drawImage(subject, 0, 0, sw, sh);
  const px = small.ctx.getImageData(0, 0, sw, sh).data;
  const al = (x, y) => (x < 0 || y < 0 || x >= sw || y >= sh ? 0 : px[(y * sw + x) * 4 + 3]);
  const tops = [];
  const sides = [];
  for (let y = 1; y < sh - 1; y++) {
    for (let x = 1; x < sw - 1; x++) {
      if (al(x, y) < 70) continue;
      if (al(x, y - 1) < 30) tops.push([x, y]);
      else if (al(x - 1, y) < 30 || al(x + 1, y) < 30) sides.push([x, y, al(x - 1, y) < 30 ? -1 : 1]);
    }
  }
  if (!tops.length && !sides.length) return;
  const n = Math.round(10 + P.wisps * 1.6);
  const k = clamp(scale / 1.5, 0.5, 4);
  withCleanCtx(ctx, (c) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const rng = mulberry32(hashSeed(seed, 'tongue', i));
      const useSide = sides.length && (!tops.length || rng() < 0.35);
      const pick = useSide ? sides[Math.floor(rng() * sides.length)] : tops[Math.floor(rng() * tops.length)];
      const bx = pick[0] * cell + cell / 2;
      const by = pick[1] * cell + cell / 2;
      const f1 = flick(frame, i * 1.7);
      const life = (frame * 0.09 + rng() * 5) % 1; // each tongue re-grows
      const hgt = (46 + rng() * 120) * k * (0.45 + P.glow * 0.8) * (0.55 + 0.6 * f1) * (0.4 + Math.sin(life * Math.PI) * 0.6);
      const wid = (14 + rng() * 22) * k * (0.6 + 0.5 * P.glow);
      const dirx = useSide ? pick[2] * 0.7 : 0;
      const lean = (Math.sin(frame * 0.27 + i * 1.9) * 0.28 - facing * 0.12 + dirx) * hgt;
      const tx = bx + lean;
      const ty = by - hgt;
      const g = c.createLinearGradient(bx, by, tx, ty);
      g.addColorStop(0, hexToRgba(PALETTE.ROOT_CYAN_PALE, 0.8));
      g.addColorStop(0.45, hexToRgba(PALETTE.ROOT_CYAN, 0.5));
      g.addColorStop(1, hexToRgba(PALETTE.ROOT_CYAN, 0));
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(bx - wid / 2, by + 4 * k);
      c.quadraticCurveTo(bx - wid * 0.55 + lean * 0.2, by - hgt * 0.55, tx, ty);
      c.quadraticCurveTo(bx + wid * 0.55 + lean * 0.5, by - hgt * 0.45, bx + wid / 2, by + 4 * k);
      c.closePath();
      c.fill();
      // hot core
      c.fillStyle = hexToRgba(PALETTE.PURE_WHITE, 0.28 * P.glow);
      c.beginPath();
      c.moveTo(bx - wid * 0.2, by + 2 * k);
      c.quadraticCurveTo(bx + lean * 0.25, by - hgt * 0.5, bx + lean * 0.7, by - hgt * 0.72);
      c.quadraticCurveTo(bx + wid * 0.3 + lean * 0.3, by - hgt * 0.3, bx + wid * 0.2, by + 2 * k);
      c.fill();
    }
  });
}

/** jagged lightning polyline via midpoint displacement (seeded). */
function bolt(a, b, rng, rough = 0.28, depth = 5) {
  let pts = [a, b];
  let disp = Math.hypot(b[0] - a[0], b[1] - a[1]) * rough;
  for (let d = 0; d < depth; d++) {
    const next = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i];
      const q = pts[i + 1];
      const mx = (p[0] + q[0]) / 2;
      const my = (p[1] + q[1]) / 2;
      const dx = q[0] - p[0];
      const dy = q[1] - p[1];
      const l = Math.hypot(dx, dy) || 1;
      const off = (rng() - 0.5) * 2 * disp;
      next.push([mx - (dy / l) * off, my + (dx / l) * off], q);
    }
    pts = next;
    disp *= 0.55;
  }
  return pts;
}

function strokePts(c, pts, w, color, a) {
  c.strokeStyle = hexToRgba(color, a);
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.stroke();
}

/** ARCS + EYE RINGS/TRAIL + NECK-BACK VEINS + front wisps. Draw AFTER Val. */
export function drawAuraFront(ctx, o) {
  const P = auraParams(o.level);
  P.eye = Math.max(P.eye, o.eyeMin ?? 0);
  if (P.ring <= 0 && P.eye <= 0) return;
  const { anchors: A, frame, seed = 1, scale = 1, facing = 1 } = o;
  if (!A) return;
  const tk = tick(frame);

  withCleanCtx(ctx, (c) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    c.lineJoin = 'round';

    // ── crackling arcs jumping to the copper spike
    const target = A.spikeTip || A.handR;
    const nArcs = Math.floor(P.arcs) + (mulberry32(hashSeed(seed, 'arcn', tk))() < P.arcs - Math.floor(P.arcs) ? 1 : 0);
    const src = (o.noFaceArcs ? [A.shoulders?.[0], A.shoulders?.[1], A.feet, A.handR] : [A.shoulders?.[0], A.shoulders?.[1], A.hips, A.chest, A.head, A.feet, A.handR]).filter(Boolean);
    for (let i = 0; i < nArcs; i++) {
      const rng = mulberry32(hashSeed(seed, 'arc', tk, i));
      const from = src[Math.floor(rng() * src.length)];
      const jump = rng() < 0.65 && target;
      const to = jump && !o.noFaceArcs
        ? [target[0] + (rng() - 0.5) * 12 * scale, target[1] + (rng() - 0.5) * 12 * scale]
        : [from[0] + (rng() - 0.5) * 220 * scale * P.arcLen, from[1] - rng() * 200 * scale * P.arcLen];
      const pts = bolt(from, to, rng, 0.26, 5);
      strokePts(c, pts, 11 * scale, PALETTE.ROOT_CYAN, 0.22);
      strokePts(c, pts, 4.2 * scale, PALETTE.ROOT_CYAN, 0.85);
      strokePts(c, pts, 1.8 * scale, PALETTE.PURE_WHITE, 1);
      if (rng() < 0.5) { // forked twig
        const k = 3 + Math.floor(rng() * (pts.length - 6));
        const tw = bolt(pts[k], [pts[k][0] + (rng() - 0.5) * 130 * scale, pts[k][1] + (rng() - 0.5) * 130 * scale], rng, 0.3, 3);
        strokePts(c, tw, 2.6 * scale, PALETTE.ROOT_CYAN, 0.8);
        strokePts(c, tw, 1.1 * scale, PALETTE.PURE_WHITE, 0.95);
      }
    }
    // glow on the spike tip while arcs land
    if (target && P.arcs > 0.5) {
      const gr = (26 + 30 * P.glow) * scale;
      const g = c.createRadialGradient(target[0], target[1], 0, target[0], target[1], gr);
      g.addColorStop(0, hexToRgba(PALETTE.PURE_WHITE, 0.95));
      g.addColorStop(0.35, hexToRgba(PALETTE.ROOT_CYAN, 0.6));
      g.addColorStop(1, hexToRgba(PALETTE.ROOT_CYAN, 0));
      c.fillStyle = g;
      c.beginPath();
      c.arc(target[0], target[1], gr, 0, TAU);
      c.fill();
    }

    // ── root veins: BACK / SIDE of the neck only (grow away from the nape port, never forward)
    if (A.neckPort && P.veins > 0.05) {
      const back = -facing; // screen direction of "behind the neck"
      const port = A.neckPort;
      const flick = 0.75 + 0.25 * Math.sin(frame * 0.6);
      const nV = 4 + Math.round(P.veins * 3);
      for (let i = 0; i < nV; i++) {
        const rng = mulberry32(hashSeed(seed, 'vein', i));
        const pts = [[port[0], port[1]]];
        let x = port[0];
        let y = port[1];
        const ang0 = -0.9 + (i / (nV - 1)) * 2.8; // fan: up into hairline -> down the back/shoulder
        let ang = ang0;
        const segs = 4 + Math.floor(rng() * 4);
        for (let s = 0; s < segs; s++) {
          ang += (rng() - 0.5) * 0.9;
          const l = (9 + rng() * 11) * scale;
          x += back * Math.abs(Math.sin(ang)) * l * 0.6 * (0.5 + P.veins * 0.7);
          y += Math.cos(ang) * l * (i % 2 ? 0.9 : -0.6);
          // never cross to the front of the nape: clamp to the back side of the port
          const dxBack = (x - port[0]) * back;
          if (dxBack < 0) x = port[0] + Math.abs(x - port[0]) * back;
          pts.push([x, y]);
        }
        strokePts(c, pts, 5.2 * scale, PALETTE.ROOT_CYAN, 0.28 * P.veins * flick);
        strokePts(c, pts, 2.1 * scale, PALETTE.ROOT_CYAN, 0.9 * P.veins * flick);
        strokePts(c, pts, 0.9 * scale, PALETTE.PURE_WHITE, 0.9 * P.veins * flick);
      }
      const g = c.createRadialGradient(port[0], port[1], 0, port[0], port[1], 22 * scale);
      g.addColorStop(0, hexToRgba(PALETTE.ROOT_CYAN_PALE, 0.8 * P.veins));
      g.addColorStop(1, hexToRgba(PALETTE.ROOT_CYAN, 0));
      c.fillStyle = g;
      c.beginPath();
      c.arc(port[0], port[1], 22 * scale, 0, TAU);
      c.fill();
    }

    // ── eye rings: glow + motion trail (ribbons through the last few frames' eye positions)
    if (P.eye > 0.02 && A.eyeL && A.eyeR) {
      const hist = o.eyeTrail || [];
      const eyes = [A.eyeL, A.eyeR];
      for (let e = 0; e < 2; e++) {
        const pts = hist.map((hh) => hh[e]).concat([eyes[e]]);
        // total travel decides trail opacity: still head => no trail
        let travel = 0;
        for (let i = 1; i < pts.length; i++) travel += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        const tr = clamp01(travel / (46 * scale));
        if (tr > 0.04 && pts.length > 1) {
          for (let i = 1; i < pts.length; i++) {
            const u = i / (pts.length - 1);
            c.strokeStyle = hexToRgba(i % 2 ? PALETTE.HEAT_ORANGE : PALETTE.HEAT_AMBER, 0.8 * u * tr * P.eye);
            c.lineWidth = (2 + 7 * u) * Math.min(scale, 3) * P.eye;
            c.beginPath();
            c.moveTo(pts[i - 1][0], pts[i - 1][1]);
            c.lineTo(pts[i][0], pts[i][1]);
            c.stroke();
          }
          strokePts(c, pts, 2.2 * scale, PALETTE.HEAT_WHITE_HOT, 0.9 * tr * P.eye);
        }
        const r = (7 + 9 * P.eye) * Math.min(scale, 3);
        const g = c.createRadialGradient(eyes[e][0], eyes[e][1], 0, eyes[e][0], eyes[e][1], r);
        g.addColorStop(0, hexToRgba(PALETTE.ROOT_CYAN_PALE, 0.9 * P.eye));
        g.addColorStop(0.16, hexToRgba(PALETTE.ROOT_CYAN, 0.55 * P.eye));
        g.addColorStop(0.3, hexToRgba(PALETTE.HEAT_ORANGE, 0.7 * P.eye));
        g.addColorStop(1, hexToRgba(PALETTE.HEAT_ORANGE, 0));
        c.fillStyle = g;
        c.beginPath();
        c.arc(eyes[e][0], eyes[e][1], r, 0, TAU);
        c.fill();
      }
    }
  });
}

/**
 * Wind that the aura blows through his clothes: feeds hairSwing / clothSway / hairLift and the rig's
 * hemLift + flare (see val.mjs). Deterministic gusting.
 */
export function auraWind(level, frame, { seed = 1, facing = 1 } = {}) {
  const P = auraParams(level);
  const w = P.wind;
  if (w <= 0) return { hairSwing: 0, clothSway: 0, hairLift: 0, hemLift: 0, flare: 0, coatOpenAdd: 0 };
  const g = 0.55 + 0.45 * Math.sin(frame * 0.31 + seed) * Math.sin(frame * 0.113 + 1.7);
  const flutter = Math.sin(frame * 0.9 + seed * 2.1) * 0.25;
  return {
    hairSwing: clamp(-0.25 * w * g + flutter * 0.2 * w, -1, 1),
    clothSway: clamp(-0.3 * w * g, -1, 1),
    hairLift: clamp(0.9 * w * (0.7 + 0.3 * g), 0, 1.5),
    hemLift: 34 * w * (0.65 + 0.35 * g),
    flare: 20 * w * (0.7 + 0.3 * g),
    coatOpenAdd: 0.35 * w,
  };
}

/**
 * One-shot ignition flare at the feet: ground ring + upward blast streaks, `at` = real frame.
 */
export function drawIgnite(ctx, { x, y, frame, at, scale = 1, level = 2, seed = 1 }) {
  const dt = frame - at;
  if (dt < 0 || dt > 16) return;
  const u = dt / 16;
  const fade = 1 - u;
  withCleanCtx(ctx, (c) => {
    c.globalCompositeOperation = 'lighter';
    // ground shock ring (ellipse = perspective)
    const rr = (60 + 520 * (1 - Math.pow(1 - u, 3))) * scale;
    c.strokeStyle = hexToRgba(PALETTE.ROOT_CYAN, 0.9 * fade);
    c.lineWidth = 14 * scale * fade + 2;
    c.beginPath();
    c.ellipse(x, y, rr, rr * 0.22, 0, 0, TAU);
    c.stroke();
    c.strokeStyle = hexToRgba(PALETTE.PURE_WHITE, 0.8 * fade);
    c.lineWidth = 4 * scale * fade + 1;
    c.stroke();
    // vertical blast streaks
    const rng = mulberry32(hashSeed(seed, 'ignite', at));
    const n = 14 + level * 4;
    for (let i = 0; i < n; i++) {
      const sx = x + (rng() - 0.5) * 300 * scale;
      const len = (140 + rng() * 520) * scale * (0.3 + 0.7 * Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5));
      const g = c.createLinearGradient(sx, y, sx, y - len);
      g.addColorStop(0, hexToRgba(PALETTE.ROOT_CYAN_PALE, 0.8 * fade));
      g.addColorStop(1, hexToRgba(PALETTE.ROOT_CYAN, 0));
      c.strokeStyle = g;
      c.lineWidth = (3 + rng() * 6) * scale;
      c.beginPath();
      c.moveTo(sx, y - 6 * scale);
      c.lineTo(sx + (rng() - 0.5) * 30 * scale, y - len);
      c.stroke();
    }
  });
}
