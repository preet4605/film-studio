/**
 * paper3d.mjs — Deterministic pop-up book paper art, hinge, page-turn, and shadow helpers
 * for scene3d.mjs cards.
 */

import { createCanvas } from '../engine/lib/canvas.mjs';
import { mulberry32, easeOutBack } from '../engine/lib/widgets.mjs';
import * as scene3d from './scene3d.mjs';

export { scene3d };

/**
 * Create a die-cut paper art canvas with off-white border, cardboard edge, and paper grain.
 * drawFn(ctx, w, h) draws onto a transparent canvas.
 */
export function makePaperArt(drawFn, {
  w = 256,
  h = 256,
  ink = '#3a2a24',
  border = '#fffdf7',
  edge = '#b9ad9c',
  borderPx = 10,
  grainSeed = 1,
} = {}) {
  const artCanvas = createCanvas(w, h);
  const artCtx = artCanvas.getContext('2d');
  artCtx.fillStyle = ink;
  artCtx.strokeStyle = ink;
  drawFn(artCtx, w, h);

  const out = createCanvas(w, h);
  const octx = out.getContext('2d');

  // Dilated off-white paper border using concentric rings of offsets
  const borderCanvas = createCanvas(w, h);
  const bctx = borderCanvas.getContext('2d');
  bctx.drawImage(artCanvas, 0, 0);
  if (borderPx > 0) {
    const rings = Math.max(1, Math.ceil(borderPx / 2.5));
    for (let k = 1; k <= rings; k++) {
      const r = (k / rings) * borderPx;
      const steps = Math.max(12, Math.ceil((2 * Math.PI * r) / 2.5));
      for (let s = 0; s < steps; s++) {
        const a = (s / steps) * Math.PI * 2;
        bctx.drawImage(artCanvas, Math.cos(a) * r, Math.sin(a) * r);
      }
    }
  }
  bctx.globalCompositeOperation = 'source-in';
  bctx.fillStyle = border;
  bctx.fillRect(0, 0, w, h);
  bctx.globalCompositeOperation = 'source-over';

  // Grey cardboard thickness edge offset slightly down
  if (borderPx > 0) {
    const edgeCanvas = makeSilhouette(borderCanvas, edge);
    const edgeDy = Math.max(2, Math.round(borderPx * 0.3));
    octx.drawImage(edgeCanvas, 0, edgeDy);
  }

  // Border + art on top
  octx.drawImage(borderCanvas, 0, 0);
  octx.drawImage(artCanvas, 0, 0);

  // Deterministic paper grain constrained to opaque art+border pixels
  const rng = mulberry32(grainSeed >>> 0);
  octx.save();
  octx.globalCompositeOperation = 'source-atop';

  const speckCount = Math.max(40, Math.floor((w * h) / 64));
  for (let i = 0; i < speckCount; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const sz = 1 + rng() * 1.5;
    octx.fillStyle = rng() < 0.5
      ? `rgba(115,90,68,${(0.025 + rng() * 0.035).toFixed(3)})`
      : `rgba(255,250,240,${(0.03 + rng() * 0.04).toFixed(3)})`;
    octx.fillRect(x, y, sz, sz);
  }

  const fiberCount = Math.max(24, Math.floor((w + h) * 0.3));
  octx.lineWidth = 0.8;
  for (let i = 0; i < fiberCount; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const len = 3 + rng() * 8;
    const ang = rng() * Math.PI * 2;
    octx.strokeStyle = `rgba(105,84,65,${(0.025 + rng() * 0.03).toFixed(3)})`;
    octx.beginPath();
    octx.moveTo(x, y);
    octx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    octx.stroke();
  }
  octx.restore();

  return out;
}

/** Convert a canvas/image alpha shape into a single-colour silhouette canvas for shadows. */
export function makeSilhouette(canvas, color = 'rgba(10,6,4,0.55)') {
  const w = canvas.width;
  const h = canvas.height;
  // Resolve color RGBA cleanly so @napi-rs/canvas source-in does not double-multiply alpha
  const swatch = createCanvas(1, 1);
  const swCtx = swatch.getContext('2d');
  swCtx.fillStyle = color;
  swCtx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = swCtx.getImageData(0, 0, 1, 1).data;

  const out = createCanvas(w, h);
  const ctx = out.getContext('2d');
  ctx.globalAlpha = a / 255;
  ctx.drawImage(canvas, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
  return out;
}

/**
 * Compute 4 world points [TL, TR, BR, BL] for a card hinged at bottom-centre {x,y,z}.
 * angle = 0 lies flat toward -z; angle = pi/2 stands vertical. yaw (radians) rotates around +y.
 */
export function hingedCard({ hinge, width, height, yaw = 0, angle }) {
  const hw = width * 0.5;
  const upY = height * Math.sin(angle);
  const upZ = -height * Math.cos(angle);
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);

  const xf = (lx, ly, lz) => ({
    x: hinge.x + lx * cosY + lz * sinY,
    y: hinge.y + ly,
    z: hinge.z - lx * sinY + lz * cosY,
  });

  return [
    xf(-hw, upY, upZ), // TL
    xf(hw, upY, upZ),  // TR
    xf(hw, 0, 0),      // BR
    xf(-hw, 0, 0),     // BL
  ];
}

/**
 * Compute 2 half-page quads [innerQuad, outerQuad] (each [TL, TR, BR, BL]) rotating around
 * the spine line parallel to z at spine.x from angle=0 (lying right) to angle=pi (lying left).
 */
export function pageTurnPoints({ spine, pageW, pageH, angle, curl = 0 }) {
  const halfW = pageW * 0.5;
  const halfH = pageH * 0.5;
  const zTop = spine.z + halfH;
  const zBot = spine.z - halfH;

  const bend = curl * Math.sin(angle);
  const aInner = angle - bend * 0.35;
  const aOuter = angle - bend;

  const x0 = spine.x;
  const y0 = spine.y;
  const xMid = x0 + halfW * Math.cos(aInner);
  const yMid = y0 + halfW * Math.sin(aInner);
  const xEnd = xMid + halfW * Math.cos(aOuter);
  const yEnd = yMid + halfW * Math.sin(aOuter);

  const innerQuad = [
    { x: x0, y: y0, z: zTop },     // TL
    { x: xMid, y: yMid, z: zTop }, // TR
    { x: xMid, y: yMid, z: zBot }, // BR
    { x: x0, y: y0, z: zBot },     // BL
  ];

  const outerQuad = [
    { x: xMid, y: yMid, z: zTop }, // TL
    { x: xEnd, y: yEnd, z: zTop }, // TR
    { x: xEnd, y: yEnd, z: zBot }, // BR
    { x: xMid, y: yMid, z: zBot }, // BL
  ];

  return [innerQuad, outerQuad];
}

/**
 * Project 4 points from a point light {x, y, z} onto y = groundY + 0.0005.
 * Clamps rays that are parallel to or pointing away from the ground plane.
 */
export function groundShadow(points, light, groundY = 0) {
  const planeY = groundY + 0.0005;
  const lyDiff = planeY - light.y;
  const maxT = 6;

  return points.map((p) => {
    if (Math.abs(lyDiff) < 1e-6) {
      return { x: p.x, y: planeY, z: p.z };
    }
    const dx = p.x - light.x;
    const dy = p.y - light.y;
    const dz = p.z - light.z;

    const sign = lyDiff >= 0 ? 1 : -1;
    let t;
    if (dy * sign <= 1e-4) {
      t = maxT;
    } else {
      t = lyDiff / dy;
      if (t > maxT) t = maxT;
      else if (t < 0) t = 0;
    }

    return {
      x: light.x + dx * t,
      y: planeY,
      z: light.z + dz * t,
    };
  });
}

/** 0->1 back-out overshoot ease starting at t0 over duration dur. */
export function popEase(t, t0, dur) {
  if (t <= t0) return 0;
  if (!(dur > 0) || t >= t0 + dur) return 1;
  return easeOutBack((t - t0) / dur);
}
