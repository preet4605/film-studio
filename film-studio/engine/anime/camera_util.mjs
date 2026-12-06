/**
 * Small camera helpers the kit depends on (ported from the Root Access project's
 * ep01/lib/camera.mjs and scene.mjs): named easings, parallax layer factors, camera transform.
 */
import { clamp01, easeInOutQuad, easeOutCubic } from './core.mjs';

export const PARALLAX_FACTORS = Object.freeze({
  sky: 0.1,
  far: 0.4,
  mid: 1.0,
  near: 1.3,
  fg: 1.6,
});

export const EASINGS = Object.freeze({
  linear: (t) => clamp01(t),
  easeInOutQuad: (t) => easeInOutQuad(clamp01(t)),
  easeOutCubic: (t) => easeOutCubic(clamp01(t)),
  easeInCubic: (t) => {
    const u = clamp01(t);
    return u * u * u;
  },
  easeInOutCubic: (t) => {
    const u = clamp01(t);
    return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  },
});

/**
 * Evaluate a named easing curve at normalized t in [0, 1].
 */
export function ease(t01, name = 'easeInOutQuad') {
  const fn = EASINGS[name] || EASINGS.linear;
  return fn(clamp01(t01));
}

/**
 * Apply camera pan (x, y), zoom (around center), and rotation (dutchDeg) in 1080x1920 space.
 */
export function withCameraTransform(ctx, width, height, cam = {}, fn) {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const zoom = cam.zoom ?? 1;
  const dx = cam.x ?? 0;
  const dy = cam.y ?? 0;
  const rad = ((cam.dutchDeg ?? 0) * Math.PI) / 180;

  ctx.save();
  try {
    ctx.translate(cx, cy);
    if (rad !== 0) ctx.rotate(rad);
    if (zoom !== 1) ctx.scale(zoom, zoom);
    ctx.translate(-cx + dx, -cy + dy);
    return fn(ctx);
  } finally {
    ctx.restore();
  }
}
