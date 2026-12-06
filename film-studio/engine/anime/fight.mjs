/**
 * fight.mjs — TV-anime fight-animation layer for ROOT ACCESS (1080x1920, 30 fps).
 *
 * Everything is a pure function of (frame, spec): no Math.random, no Date.now, no module state that
 * changes between frames (spring "memo" caches are append-only and rebuilt identically from frame 0),
 * so any frame can be rendered by any worker in any order.
 *
 * Pieces
 *   1. Joint-angle skeletons + FK adapter (`SKELS`, `fk`, `placeActor`, `drawActor`) so the existing
 *      rig-based character assets (Val, grunts) can take joint ANGLES instead of named poses.
 *   2. Pose timeline / choreography sheet (`choreo`): keys {f, pose, ease, hold, smear} -> interpolated
 *      joints with anticipation / overshoot / spring settle, plus overlapping action (`overlap`,
 *      `secondary`, `makeLag`) so forearms, hair and coat tails lag the body with spring damping.
 *   3. Cadence (`onTwosUnlessFast`): limited animation on 3s/2s for holds, 1s for sakuga bursts.
 *   4. `dash()` with afterimages + speed-line background swap, smear ghosts and swoosh ribbons.
 *   5. `fightFX()` -> `contact()`: impact frame + hit-stop + camera shake + burst + spark particles in
 *      one call, gated by `impactAllowed` (<= 3 impact frames per second).
 *   6. `camera()` director: keyed tracking camera that leads the action, snap zoom / whip pan helpers.
 *
 * Coordinate conventions
 *   Actor-local space: feet at (0,0), +x = the direction the actor faces, -y = up (same as the asset rigs).
 *   Joint angles: radians; 0 = limb hangs straight down, +PI/2 = points forward (+x), PI = straight up.
 */

import { clamp, clamp01, hashSeed, hexToRgba, lerp, mulberry32, withCleanCtx } from './core.mjs';
import { PALETTE } from './palette.mjs';
import { createCanvas } from '../lib/canvas.mjs';
import { impactAllowed, impactFrame, impactBurst, impactShake, speedLines, afterimages } from './impact.mjs';

export const FPS = 30;
const TAU = Math.PI * 2;

// ───────────────────────────── easing ─────────────────────────────
const outBack = (u, c1 = 1.70158) => 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
const inBack = (u, c1 = 1.70158) => (c1 + 1) * u * u * u - c1 * u * u;

/**
 * Named easing curves for key segments (`ease` on the key you ARRIVE at).
 * Parameterised names use `name:amount`, e.g. `anticip:0.3`, `overshoot:0.5`, `spring:1.5`.
 *   linear | in | out | inOut | snap (expo-out, near instant) | whip (very late, very fast)
 *   anticip  - pulls slightly the OPPOSITE way first, then fires (anticipation baked into one segment)
 *   overshoot- passes the target and settles back (follow-through)
 *   spring   - damped oscillation around the target (settle)
 */
export function easeFn(name = 'inOut') {
  const [n, a] = String(name).split(':');
  const amt = a != null ? Number(a) : null;
  switch (n) {
    case 'linear': return (u) => u;
    case 'in': return (u) => u * u * u;
    case 'out': return (u) => 1 - Math.pow(1 - u, 3);
    case 'inOut': return (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
    case 'snap': return (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u));
    case 'whip': return (u) => Math.pow(u, 4.2);
    case 'anticip': return (u) => inBack(u, (amt ?? 0.25) * 6.8);
    case 'overshoot': return (u) => outBack(u, (amt ?? 0.4) * 4.25);
    case 'spring': {
      const cyc = amt ?? 1.25;
      return (u) => {
        if (u >= 1) return 1;
        const s = 1 - Math.exp(-4.6 * u) * Math.cos(TAU * cyc * u);
        const w = Math.pow(u, 6);
        return s * (1 - w) + w;
      };
    }
    default: return (u) => u;
  }
}

// ───────────────────────────── joint skeletons + FK ─────────────────────────────
/**
 * Default joint dictionary (flat numbers so they interpolate trivially):
 *  x      pelvis offset forward (local px)          air    feet height above ground (px)
 *  lean   torso lean about the pelvis (+ forward)   twist  shoulder-line rotation (+ opens toward camera)
 *  head   head nod/tilt rel. torso (+ forward)      hx,hy  head translation (recoil / dip), local px
 *  aR,eR  lead arm upper angle (world), elbow bend  aL,eL  rear arm
 *  tF,kF  lead leg thigh angle (world), knee flex   tB,kB  rear leg
 *  spin   whole-body rotation about the pelvis (launched bodies)
 *  coat   coat opening 0..1.2 (Val)   spikeRot / spikeGlow (Val's held copper spike)   batonAng (grunt)
 */
export const NEUTRAL = Object.freeze({
  x: 0, air: 0, liftF: 0, liftB: 0, lean: 0.04, twist: 0, head: 0, hx: 0, hy: 0,
  aR: 0.1, eR: 0.35, aL: -0.1, eL: 0.35, reachR: 1, reachL: 1,
  tF: 0.08, kF: 0.12, tB: -0.08, kB: 0.1,
  spin: 0, coat: 0.62, spikeRot: Math.PI / 2, spikeGlow: 0, batonAng: 0, hemLift: 0, flare: 0,
});

export const SKELS = {
  val: {
    id: 'val',
    pelvisX: 3,
    hipOff: [[-18, 3], [19, -1]],
    shCenter: [-1, -124], shHalf: 45, shDy: [0, 2],
    neck: [-2, -142], headOff: [2, -40],
    upper: 67, fore: 67, thigh: 116, shin: 121,
    twist0: 0.57,
  },
  grunt: {
    id: 'grunt',
    pelvisX: 0,
    hipOff: [[-20, 2], [20, 2]],
    shCenter: [0, -122], shHalf: 45, shDy: [0, 0],
    neck: [0, -144], headOff: [0, -44],
    upper: 77, fore: 72, thigh: 106, shin: 112,
    twist0: 0.57,
  },
};

const rot = (v, a) => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c];
};
const limbVec = (len, ang) => [Math.sin(ang) * len, Math.cos(ang) * len];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

/** Fill missing joints from NEUTRAL. */
export function full(J) {
  return { ...NEUTRAL, ...(J || {}) };
}

/**
 * Forward kinematics. Returns the rig object the asset adapters accept (`opts.rig`), with feet pinned to
 * y = 0 (minus `air`), plus `off` (pelvis x offset) and `spin`.
 */
export function fk(skel, Jin) {
  const J = full(Jin);
  const S = typeof skel === 'string' ? SKELS[skel] : skel;
  const ps = S.twist0 - clamp(J.twist, -0.9, 1.4);
  const wcos = Math.cos(clamp(ps, 0, Math.PI / 2));
  const lean = J.lean;
  const sh0 = rot([S.shCenter[0] - S.shHalf * wcos, S.shCenter[1] + S.shDy[0]], lean);
  const sh1 = rot([S.shCenter[0] + S.shHalf * wcos, S.shCenter[1] + S.shDy[1]], lean);
  const neck = rot(S.neck, lean);
  const headC = add(add(neck, rot(S.headOff, lean + J.head)), [J.hx, J.hy]);
  const arm = (sh, a, e, rk) => {
    const el = add(sh, limbVec(S.upper * rk, a));
    const ha = add(el, limbVec(S.fore * rk, a + e));
    return [el, ha];
  };
  const [el1, ha1] = arm(sh1, J.aR, J.eR, J.reachR);
  const [el0, ha0] = arm(sh0, J.aL, J.eL, J.reachL);
  // hips narrow/widen a little with twist so the pelvis follows the shoulders (counter-rotation)
  const hw = Math.cos(clamp(S.twist0 - J.twist * 0.5, 0, Math.PI / 2)) / Math.cos(S.twist0);
  const hip0 = [S.hipOff[0][0] * hw, S.hipOff[0][1]];
  const hip1 = [S.hipOff[1][0] * hw, S.hipOff[1][1]];
  // Legs: thigh angle is authored; the shin is solved so planted feet share one ground line (no floating
  // feet in crouches). `liftF/liftB` raise a foot off the ground (steps, kicks); `kF/kB` give the knee sign.
  const nat = (hip, t, k) => {
    const kn = add(hip, limbVec(S.thigh, t));
    return [kn, add(kn, limbVec(S.shin, t - k))];
  };
  const [kn1n, ft1n] = nat(hip1, J.tF, J.kF);
  const [kn0n, ft0n] = nat(hip0, J.tB, J.kB);
  const planted = [];
  if (J.liftF <= 0.5) planted.push(ft1n[1]);
  if (J.liftB <= 0.5) planted.push(ft0n[1]);
  let Gy = planted.length ? Math.max(...planted) : Math.max(ft0n[1] + J.liftB, ft1n[1] + J.liftF);
  // if a leg cannot reach the ground line, move the HIP (ground line), never leave the foot floating
  Gy = Math.max(Gy, kn1n[1] - S.shin + J.liftF, kn0n[1] - S.shin + J.liftB);
  Gy = Math.min(Gy, kn1n[1] + S.shin + J.liftF, kn0n[1] + S.shin + J.liftB);
  const solve = (kn, t, k, lift) => {
    const sgn = t - k >= 0 ? 1 : -1;
    const c = clamp((Gy - lift - kn[1]) / S.shin, -1, 1);
    const sa = sgn * Math.acos(c);
    return add(kn, limbVec(S.shin, sa));
  };
  const kn1 = kn1n;
  const kn0 = kn0n;
  const ft1 = solve(kn1, J.tF, J.kF, J.liftF);
  const ft0 = solve(kn0, J.tB, J.kB, J.liftB);
  const ground = Gy;
  const dy = -ground - J.air;
  const px = S.pelvisX;
  const P = (p) => [p[0] + px, p[1] + dy];
  const rig = {
    pelvis: P([0, 0]),
    neck: P(neck),
    head: P(headC),
    sh: [P(sh0), P(sh1)],
    el: [P(el0), P(el1)],
    ha: [P(ha0), P(ha1)],
    hip: [P(hip0), P(hip1)],
    kn: [P(kn0), P(kn1)],
    ft: [P(ft0), P(ft1)],
    tilt: 0,
    coatOpen: J.coat,
    chin: 2.5,
    hemLift: J.hemLift,
    flare: J.flare,
    pockets: [false, false],
    flow: 0,
  };
  return { rig, off: { x: J.x }, spin: J.spin, headTilt: lean * 0.6 + J.head, J, skel: S };
}

/** Max end-effector displacement (px/frame, central difference) – drives cadence and smear. */
export function jointSpeed(skel, sampleFn, f) {
  const a = fk(skel, sampleFn(f - 1)).rig;
  const b = fk(skel, sampleFn(f + 1)).rig;
  const ja = full(sampleFn(f - 1));
  const jb = full(sampleFn(f + 1));
  let m = Math.abs(jb.x - ja.x) * 0.5;
  for (const k of ['ha', 'ft']) for (let i = 0; i < 2; i++) m = Math.max(m, Math.hypot(b[k][i][0] - a[k][i][0], b[k][i][1] - a[k][i][1]) * 0.5);
  m = Math.max(m, Math.hypot(b.head[0] - a.head[0], b.head[1] - a.head[1]) * 0.5);
  return m;
}

// ───────────────────────────── springs / overlapping action ─────────────────────────────
/**
 * Damped-spring follower of a signal `src(f)` (a 2nd-order lag). Deterministic: the simulation is
 * re-run from `f0` and cached per follower, so frame order never matters.
 * @returns {(f:number)=>number}
 */
export function makeLag(src, { freq = 4, zeta = 0.35, f0 = 0, sub = 4 } = {}) {
  const w = TAU * freq;
  const dt = 1 / FPS / sub;
  const cache = [src(f0)];
  let x = cache[0];
  let v = 0;
  const extend = (n) => {
    while (cache.length <= n) {
      const fr = f0 + cache.length;
      const tgt0 = src(fr - 1);
      const tgt1 = src(fr);
      for (let s = 0; s < sub; s++) {
        const tgt = tgt0 + ((tgt1 - tgt0) * (s + 1)) / sub;
        const a = w * w * (tgt - x) - 2 * zeta * w * v;
        v += a * dt;
        x += v * dt;
      }
      cache.push(x);
    }
  };
  return (f) => {
    const n = Math.max(0, f - f0);
    const i = Math.floor(n);
    extend(i + 1);
    const u = n - i;
    return cache[i] * (1 - u) + cache[i + 1] * u;
  };
}

// ───────────────────────────── pose timeline ─────────────────────────────
/**
 * Choreography sheet. `keys`: `{ f, pose, ease, hold, smear, tag }`
 *   f      anim frame the pose is reached
 *   pose   partial joint dict (missing joints inherit the previous key => sparse key sheets)
 *   ease   how this key is ARRIVED at: see `easeFn` ('anticip:0.3', 'overshoot', 'spring', 'snap', ...)
 *   hold   frames the pose is held after f (deliberate holds / hit-stop moments)
 *   smear  0..1: the segment ending at this key is a smear (multiple-limb) segment
 *   tag    free label (e.g. 'contact') returned by `sample().tag`
 * `opts.overlap`: [{ to:'eR', from:'aR', gain:1, freq:5, zeta:0.35 }] -> forearm drags behind upper arm etc.
 * `opts.skel`: skeleton id for speed/cadence queries.
 */
export function choreo(keys, { skel = 'val', base = NEUTRAL, overlap = [] } = {}) {
  const ks = [...keys].sort((a, b) => a.f - b.f);
  const poses = [];
  let cur = { ...base };
  for (const k of ks) {
    cur = { ...cur, ...(k.pose || {}) };
    poses.push({ ...cur });
  }
  const eases = ks.map((k) => easeFn(k.ease || 'inOut'));
  const names = Object.keys(poses[0]);

  const raw = (f) => {
    if (f <= ks[0].f) return { J: { ...poses[0] }, seg: -1, u: 0, smear: 0, tag: ks[0].tag };
    for (let i = 0; i < ks.length - 1; i++) {
      const s = ks[i].f + (ks[i].hold || 0);
      const e = ks[i + 1].f;
      if (f < s) return { J: { ...poses[i] }, seg: i, u: 0, smear: 0, tag: ks[i].tag, held: true };
      if (f < e) {
        const u = clamp01((f - s) / Math.max(1e-6, e - s));
        const t = eases[i + 1](u);
        const A = poses[i];
        const B = poses[i + 1];
        const J = {};
        for (const n of names) J[n] = A[n] + (B[n] - A[n]) * t;
        return { J, seg: i, u, smear: ks[i + 1].smear ? ks[i + 1].smear : 0, tag: ks[i + 1].tag };
      }
    }
    const last = ks.length - 1;
    return { J: { ...poses[last] }, seg: last, u: 1, smear: 0, tag: ks[last].tag };
  };

  const lags = overlap.map((r) => ({
    r,
    lag: makeLag((fr) => raw(fr).J[r.from], { freq: r.freq ?? 5, zeta: r.zeta ?? 0.35, f0: ks[0].f }),
  }));

  const joints = (f) => {
    const { J } = raw(f);
    for (const { r, lag } of lags) J[r.to] += (lag(f) - raw(f).J[r.from]) * (r.gain ?? 1);
    return J;
  };

  const api = {
    keys: ks,
    skel,
    /** @returns {{pose:object, seg:number, u:number, smear:number, tag?:string}} */
    sample(f) {
      const r = raw(f);
      return { pose: joints(f), seg: r.seg, u: r.u, smear: r.smear, tag: r.tag, held: !!r.held };
    },
    joints,
    speed: (f) => jointSpeed(skel, joints, f),
    /** Frame of the last key (anim length). */
    end: ks[ks.length - 1].f,
  };
  api.cadence = (f, opts) => onTwosUnlessFast(f, api, opts);
  return api;
}

/**
 * Cadence switch. Limited animation on 3s for near-still holds, 2s for normal acting, 1s whenever the
 * limbs are fast (>= `fast` px/frame) or within `keyPad` frames of a key (so key poses always land).
 * Returns the anim frame to evaluate (always <= f).
 */
export function onTwosUnlessFast(f, tl, { fast = 16, slow = 1.1, step = 2, holdStep = 3, forceKeys = true } = {}) {
  if (f <= 0) return f;
  const sp = tl.speed(f);
  if (sp >= fast) return f;
  const st = sp < slow ? holdStep : step;
  let q = Math.floor(f / st) * st;
  if (forceKeys) for (const k of tl.keys) if (k.f > q && k.f <= f) q = k.f;
  return q;
}

/**
 * Secondary motion for Val-style hair + coat: spring-lagged residuals of the body drive.
 * Returns fn(f) -> { hairSwing, clothSway, hairLift, hemLift, flare, coatOpenAdd }.
 */
export function secondary(tl, { hair = {}, coat = {} } = {}) {
  const drive = (f) => {
    const J = tl.joints(f);
    return J.x + J.lean * 70 + J.head * 25 + J.hx;
  };
  const driveY = (f) => {
    const r = fk(tl.skel, tl.joints(f)).rig;
    return r.pelvis[1] + tl.joints(f).air * -1;
  };
  const hairLag = makeLag(drive, { freq: hair.freq ?? 5.5, zeta: hair.zeta ?? 0.28 });
  const coatLag = makeLag(drive, { freq: coat.freq ?? 3.1, zeta: coat.zeta ?? 0.22 });
  const coatYLag = makeLag(driveY, { freq: coat.freq ?? 3.1, zeta: 0.3 });
  const hairYLag = makeLag(driveY, { freq: hair.freq ?? 5.5, zeta: 0.3 });
  return (f) => {
    const d = drive(f);
    const dy = driveY(f);
    const hr = (hairLag(f) - d) * (hair.k ?? 0.05);
    const cr = (coatLag(f) - d) * (coat.k ?? 0.045);
    const cy = (coatYLag(f) - dy) * (coat.ky ?? 0.5);
    const hy = (hairYLag(f) - dy) * 0.06;
    return {
      hairSwing: clamp(hr, -1, 1),
      clothSway: clamp(cr, -1, 1),
      hairLift: clamp(Math.abs(hy) + Math.abs(hr) * 0.3, 0, 1),
      hemLift: clamp(-cy, -6, 40),
      flare: clamp(Math.abs(cr) * 22 + Math.max(0, -cy) * 0.3, 0, 40),
      coatOpenAdd: clamp(Math.abs(cr) * 0.5, 0, 0.5),
    };
  };
}

// ───────────────────────────── actors (rig adapter) ─────────────────────────────
/**
 * Resolve everything needed to draw/anchor an actor at a pose.
 * @param {string} skel 'val' | 'grunt'
 * @param {object} J joint dict
 * @param {{x:number,y:number,scale:number,facing:1|-1}} place feet anchor in world px
 */
export function placeActor(skel, J, place) {
  const r = fk(skel, J);
  const sc = place.scale ?? 1;
  const fc = place.facing ?? 1;
  const x = place.x + fc * r.off.x * sc;
  const y = place.y;
  return { ...r, place: { ...place, x, y, scale: sc, facing: fc } };
}

/** local rig point -> world px (applies whole-body spin about the pelvis). */
export function actorPoint(A, p) {
  const { place, rig, spin } = A;
  let q = p;
  if (spin) {
    const d = rot([p[0] - rig.pelvis[0], p[1] - rig.pelvis[1]], spin);
    q = [rig.pelvis[0] + d[0], rig.pelvis[1] + d[1]];
  }
  return [place.x + q[0] * place.scale * place.facing, place.y + q[1] * place.scale];
}

/**
 * Draw an actor module (`val.mjs` / `grunts.mjs`) through the FK adapter.
 * Handles whole-body spin (launched grunt) by rotating about the world pelvis.
 */
export function drawActor(ctx, mod, A, opts = {}) {
  const { place, rig, spin } = A;
  withCleanCtx(ctx, (c) => {
    if (spin) {
      const pw = actorPoint({ ...A, spin: 0 }, rig.pelvis);
      c.translate(pw[0], pw[1]);
      c.rotate(spin * place.facing);
      c.translate(-pw[0], -pw[1]);
    }
    mod.draw(c, {
      x: place.x,
      y: place.y,
      scale: place.scale,
      facing: place.facing,
      view: '3/4',
      rig,
      headTilt: A.headTilt,
      ...opts,
    });
  });
}

/** Spike tip / baton tip in rig-local coords (matches how the assets draw them). */
export function spikeTipLocal(A, len = 74) {
  const k = 1.14;
  const el = A.rig.el[1];
  const ha = A.rig.ha[1];
  const ang = Math.atan2(ha[1] - el[1], ha[0] - el[0]);
  const th = ang - Math.PI / 2;
  const rotS = A.J.spikeRot;
  const b = len * 0.7;
  const lp = [k * b * Math.cos(rotS), k * (8 + b * Math.sin(rotS))];
  const w = rot(lp, th);
  return [ha[0] + w[0], ha[1] + w[1]];
}
export function batonTipLocal(A, len = 120) {
  const ha = A.rig.ha[1];
  const a = A.J.batonAng;
  return [ha[0] + Math.sin(a) * len, ha[1] - Math.cos(a) * len];
}

// ───────────────────────────── smear ─────────────────────────────
/**
 * Multiple-limb smear: draws extra ghost poses between f-span..f with falling alpha behind the main pose.
 * drawAt(animFrame, alpha) must draw the full actor(s) at that anim frame.
 */
export function smearGhosts(ctx, tl, f, drawAt, { count = 3, span = 1.0, alpha = 0.34 } = {}) {
  const sm = tl.sample(f).smear;
  if (sm <= 0) return false;
  for (let i = count; i >= 1; i--) {
    const af = f - (span * i) / count;
    withCleanCtx(ctx, (c) => {
      c.globalAlpha = alpha * sm * (1 - (i - 1) / (count + 0.5));
      drawAt(af, c);
    });
  }
  return true;
}

/** Sample a moving tip over the last `span` frames -> polyline of world points (oldest first). */
export function tipTrail(tipAt, f, { steps = 9, span = 1.3 } = {}) {
  const pts = [];
  for (let i = steps; i >= 0; i--) pts.push(tipAt(f - (span * i) / steps));
  return pts;
}

/** Tapered crescent "swoosh" ribbon along `pts` (thin tail -> fat head), the classic weapon smear. */
export function swoosh(ctx, pts, { width = 46, color = PALETTE.ROOT_CYAN_PALE, core = PALETTE.PURE_WHITE, alpha = 0.9 } = {}) {
  if (pts.length < 2) return;
  const n = pts.length;
  const L = [];
  const Rr = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0];
    let dy = b[1] - a[1];
    const d = Math.hypot(dx, dy) || 1;
    dx /= d; dy /= d;
    const u = i / (n - 1);
    const w = width * Math.pow(u, 1.4) * 0.5;
    L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]);
    Rr.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
  }
  withCleanCtx(ctx, (c) => {
    c.globalCompositeOperation = 'lighter';
    for (const [col, k, a] of [[color, 1, alpha * 0.55], [core, 0.38, alpha]]) {
      c.beginPath();
      c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < n; i++) c.lineTo(pts[i][0] + (L[i][0] - pts[i][0]) * k, pts[i][1] + (L[i][1] - pts[i][1]) * k);
      for (let i = n - 1; i >= 0; i--) c.lineTo(pts[i][0] + (Rr[i][0] - pts[i][0]) * k, pts[i][1] + (Rr[i][1] - pts[i][1]) * k);
      c.closePath();
      c.fillStyle = hexToRgba(col, a);
      c.fill();
    }
  });
}

// ───────────────────────────── dash ─────────────────────────────
/**
 * Dash descriptor: eased path from -> to over [f0, f1] with afterimages and a speed-line backdrop swap.
 */
export function dash({ from, to, f0, f1, ease = 'out', ghosts = 4, spacing = 1.6, tint = PALETTE.ROOT_CYAN, lineColor = PALETTE.ROOT_CYAN_PALE } = {}) {
  const e = easeFn(ease);
  const u = (f) => clamp01((f - f0) / Math.max(1e-6, f1 - f0));
  const pos = (f) => {
    const t = e(u(f));
    return { x: lerp(from.x, to.x, t), y: lerp(from.y, to.y, t) };
  };
  const active = (f) => f >= f0 && f <= f1 + 2;
  /** 0..1 envelope for backdrop/lines (fast attack, trailing release). */
  const env = (f) => {
    if (f < f0 || f > f1 + 4) return 0;
    const a = clamp01((f - f0) / 2);
    const r = clamp01(1 - (f - f1) / 4);
    return Math.min(a, r);
  };
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  return {
    f0, f1, pos, active, env, angle, u,
    /** draw afterimage ghosts. drawAt(ctx, f) draws the actor(s) at (anim/real) frame f. */
    afterimages(ctx, f, drawAt, opts = {}) {
      if (!active(f)) return;
      const p = pos(f);
      const trail = [];
      for (let i = 1; i <= ghosts; i++) {
        const pf = pos(f - spacing * i);
        trail.push({ dx: opts.offsets ? pf.x - p.x : 0, dy: opts.offsets ? pf.y - p.y : 0, t: -(spacing * i) / FPS });
      }
      afterimages(ctx, (c, tOff) => drawAt(c, f + tOff * FPS), { trail, tint, alphaFalloff: 0.62, ...opts, offsets: undefined });
    },
    /** Swap the background: dim it and lay parallel speed lines along the dash direction (screen space). */
    backdrop(ctx, f, w, h, { dim = 0.5, count = 70, alpha = 0.8, seed = 7 } = {}) {
      const k = env(f);
      if (k <= 0.01) return;
      withCleanCtx(ctx, (c) => {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.fillStyle = hexToRgba(PALETTE.INK_BLACK, dim * k);
        c.fillRect(0, 0, w, h);
      });
      speedLines(ctx, w, h, { mode: 'parallel', angle, count, color: lineColor, alpha: alpha * k, frame: Math.floor(f), seed });
    },
  };
}

// ───────────────────────────── particles ─────────────────────────────
/**
 * Ballistic spark shower, closed-form (pos = p0 + v t + g t^2/2). Draws streaks along velocity.
 */
export function sparkShower(ctx, { x, y, frame, at, n = 26, dir = -Math.PI / 2, spread = 1.2, speed = 1, gravity = 2100, life = 20, seed = 1, colors = [PALETTE.PURE_WHITE, PALETTE.ROOT_CYAN_PALE, PALETTE.ROOT_CYAN], size = 1 } = {}) {
  const dt = frame - at;
  if (dt < 0 || dt >= life) return;
  const rng = mulberry32(hashSeed(seed, 'spark', at));
  const t = dt / FPS;
  withCleanCtx(ctx, (c) => {
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = dir + (rng() - 0.5) * spread * 2;
      const sp = (380 + rng() * 1100) * speed;
      const l = life * (0.45 + rng() * 0.55);
      if (dt >= l) continue;
      const vx = Math.cos(a) * sp;
      const vy = Math.sin(a) * sp;
      const px = x + vx * t;
      const py = y + vy * t + 0.5 * gravity * t * t;
      const vxn = vx;
      const vyn = vy + gravity * t;
      const vl = Math.hypot(vxn, vyn) || 1;
      const tail = Math.min(70, vl * 0.045) * size;
      const fade = 1 - dt / l;
      const col = colors[i % colors.length];
      c.strokeStyle = hexToRgba(col, 0.95 * fade);
      c.lineWidth = (2 + rng() * 2.5) * size * (0.5 + fade * 0.6);
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(px - (vxn / vl) * tail, py - (vyn / vl) * tail);
      c.stroke();
      if (i % 4 === 0) {
        c.fillStyle = hexToRgba(PALETTE.PURE_WHITE, 0.9 * fade);
        c.beginPath();
        c.arc(px, py, 2.2 * size, 0, TAU);
        c.fill();
      }
    }
  });
}

// ───────────────────────────── contact FX ─────────────────────────────
/**
 * Fight FX registry. Contacts are registered up-front (deterministic ledger), then queried per frame:
 *   fx.toAnim(realF)      hit-stop time remap (characters / particles run on this time)
 *   fx.toReal(animF)      inverse for placing things on the real timeline
 *   fx.camKick(realF)     summed shake + zoom punch for the camera
 *   fx.jitter(realF,id)   micro vibration of the struck actor during hit-stop
 *   fx.impactPass(...)    full-frame ink/white impact frame (screen space) -> bool applied
 *   fx.burstPass(...)     burst ring + shards + sparks (call inside the world transform)
 */
export function fightFX({ fps = FPS } = {}) {
  const contacts = [];
  const ledger = [];

  const recompute = () => {
    contacts.sort((a, b) => a.at - b.at);
    let extra = 0;
    for (const c of contacts) {
      c.realAt = c.at + extra;
      extra += c.hold - 1;
    }
  };

  const fx = {
    contacts,
    ledger,
    /**
     * contact({ id, at, hold=4, x, y, dir, color, impact:'ink'|'white'|'invert'|false, shake=26, burst=300, sparks=28 })
     * `at` is in ANIM frames; x,y are WORLD px (burst/sparks are drawn inside the camera transform).
     * Returns the registered contact (with `.realAt`, `.impact` after gating).
     */
    contact(spec) {
      const c = {
        id: spec.id ?? `c${contacts.length}`,
        at: spec.at,
        hold: spec.hold ?? 4,
        x: spec.x ?? 540,
        y: spec.y ?? 960,
        dir: spec.dir ?? -Math.PI / 2,
        color: spec.color ?? PALETTE.ROOT_CYAN,
        shake: spec.shake ?? 26,
        burst: spec.burst ?? 300,
        sparks: spec.sparks ?? 28,
        sparkColors: spec.sparkColors,
        debris: spec.debris ?? 0,
        seed: spec.seed ?? 1,
        zoomPunch: spec.zoomPunch ?? 0.12,
        dutch: spec.dutch ?? -4.5,
        impactStyle: spec.impact === undefined ? 'ink' : spec.impact,
        impactFrames: spec.impactFrames ?? 2,
        lines: spec.lines ?? true,
      };
      if (c.hold < 3 || c.hold > 6) c.hold = clamp(Math.round(c.hold), 3, 6);
      contacts.push(c);
      recompute();
      // gate impact frames: every flash frame must satisfy impactAllowed (<= 3 per second)
      c.flashFrames = [];
      if (c.impactStyle) {
        for (let i = 0; i < c.impactFrames; i++) {
          const rf = c.realAt + i;
          if (impactAllowed(ledger, rf, fps)) {
            ledger.push(rf);
            c.flashFrames.push(rf);
          }
        }
        if (c.flashFrames.length === 0) c.impactStyle = false;
      }
      // later contacts' realAt moved by recompute(): re-key ledger entries is not needed because
      // contacts must be registered in chronological order (asserted below).
      return c;
    },
    toAnim(realF) {
      let a = realF;
      let extra = 0;
      for (const c of contacts) {
        if (realF < c.realAt) break;
        if (realF < c.realAt + c.hold) return c.at;
        extra += c.hold - 1;
        a = realF - extra;
      }
      return a;
    },
    toReal(animF) {
      let extra = 0;
      for (const c of contacts) {
        if (animF < c.at) break;
        extra += c.hold - 1;
      }
      return animF + extra;
    },
    inHold(realF) {
      return contacts.find((c) => realF >= c.realAt && realF < c.realAt + c.hold) || null;
    },
    camKick(realF) {
      let x = 0; let y = 0; let rotv = 0; let zoom = 1; let dutchDeg = 0;
      for (const c of contacts) {
        const s = impactShake(realF, { at: c.realAt, ampPx: c.shake, decayFrames: 11, seed: c.seed });
        x += s.x; y += s.y; rotv += s.rot;
        const dt = realF - c.realAt;
        if (dt >= 0 && dt < 18) zoom += c.zoomPunch * Math.exp(-dt * 0.22);
        if (dt >= 0 && dt < 24) dutchDeg += c.dutch * Math.exp(-dt * 0.16) * Math.cos(dt * 0.12);
      }
      return { x, y, rot: rotv, zoom, dutchDeg };
    },
    jitter(realF, id) {
      const c = contacts.find((k) => k.id === id) || fx.inHold(realF);
      if (!c || realF < c.realAt || realF >= c.realAt + c.hold) return { x: 0, y: 0 };
      const rng = mulberry32(hashSeed(c.seed, 'jit', realF));
      return { x: (rng() - 0.5) * 9, y: (rng() - 0.5) * 6 };
    },
    /** Full-frame ink / white impact frame. Call in SCREEN space after the scene is composited. */
    impactPass(ctx, realF, { w, h, subject, focus } = {}) {
      for (const c of contacts) {
        const i = c.flashFrames.indexOf(realF);
        if (i < 0 || !c.impactStyle) continue;
        const style = c.impactStyle === 'ink' ? ['ink', 'invert', 'ink'][i % 3] : c.impactStyle;
        withCleanCtx(ctx, (x) => {
          x.setTransform(1, 0, 0, 1, 0, 0);
          impactFrame(x, w, h, { style, subject: style === 'ink' ? subject : undefined, focus: focus ?? { x: w / 2, y: h / 2 }, frame: realF, seed: c.seed });
        });
        return true;
      }
      return false;
    },
    /** Burst ring + shards + sparks (+debris). World space (inside camera transform). */
    burstPass(ctx, realF, { debrisFn } = {}) {
      for (const c of contacts) {
        const dt = realF - c.realAt;
        if (dt < 0) continue;
        if (c.burst > 0) impactBurst(ctx, { x: c.x, y: c.y, radius: c.burst, color: c.color, frame: realF, at: c.realAt, seed: c.seed });
        if (c.sparks > 0) sparkShower(ctx, { x: c.x, y: c.y, frame: realF, at: c.realAt, n: c.sparks, dir: c.dir, colors: c.sparkColors, seed: c.seed });
        if (c.debris > 0 && debrisFn) debrisFn(c, realF);
      }
    },
  };
  return fx;
}

// ───────────────────────────── camera director ─────────────────────────────
/**
 * Project a world point to the screen for a camera `{x,y,zoom,dutchDeg}` (same transform the env's
 * mid layer / `applyParallaxTransform` use at factor 1).
 */
export function cameraProject(cam, p, w = 1080, h = 1920) {
  const d = ((cam.dutchDeg ?? 0) * Math.PI) / 180;
  const z = cam.zoom ?? 1;
  const v = rot([(p.x ?? p[0]) - w / 2, (p.y ?? p[1]) - h / 2], d);
  return { x: w / 2 + (cam.x ?? 0) + v[0] * z, y: h / 2 + (cam.y ?? 0) + v[1] * z };
}

/** Apply `cam` as a canvas transform (identical to the env mid layer at factor 1). */
export function withCam(ctx, cam, fn, w = 1080, h = 1920) {
  withCleanCtx(ctx, (c) => {
    c.translate(w / 2 + (cam.x ?? 0), h / 2 + (cam.y ?? 0));
    if (cam.dutchDeg) c.rotate((cam.dutchDeg * Math.PI) / 180);
    c.scale(cam.zoom ?? 1, cam.zoom ?? 1);
    c.translate(-w / 2, -h / 2);
    fn(c);
  });
}

/**
 * Keyed tracking camera. keys: { f, at:{x,y}, zoom, dutch, ease, follow }
 *  - `at` is the WORLD point to centre; `follow` (0..1) blends toward `opts.follow(f)` (a live target,
 *    e.g. midpoint of the fighters + `lead` px of look-ahead along its velocity) so the camera leads.
 * Returns fn(f) -> cam { x, y, zoom, dutchDeg } in pan-px format used by withCam / env layers.
 */
export function camera(keys, { follow = null, lead = 0, margin = true, w = 1080, h = 1920 } = {}) {
  const ks = [...keys].sort((a, b) => a.f - b.f);
  const get = (f) => {
    if (f <= ks[0].f) return { ...ks[0] };
    for (let i = 0; i < ks.length - 1; i++) {
      const A = ks[i];
      const B = ks[i + 1];
      if (f < B.f) {
        const t = easeFn(B.ease || 'inOut')(clamp01((f - A.f) / (B.f - A.f)));
        return {
          at: { x: lerp(A.at.x, B.at.x, t), y: lerp(A.at.y, B.at.y, t) },
          zoom: lerp(A.zoom, B.zoom, t),
          dutch: lerp(A.dutch ?? 0, B.dutch ?? 0, t),
          follow: lerp(A.follow ?? 0, B.follow ?? 0, t),
        };
      }
    }
    return { ...ks[ks.length - 1] };
  };
  return (f) => {
    const k = get(f);
    let ax = k.at.x;
    let ay = k.at.y;
    const fw = k.follow ?? 0;
    if (follow && fw > 0) {
      const p = follow(f);
      const q = follow(f + 3);
      const tx = p.x + (q.x - p.x) * lead;
      const ty = p.y + (q.y - p.y) * lead;
      ax = lerp(ax, tx, fw);
      ay = lerp(ay, ty, fw);
    }
    const z = k.zoom;
    let x = -(ax - w / 2) * z;
    let y = -(ay - h / 2) * z;
    if (margin) {
      const mx = (w / 2) * (z - 1) - 2;
      const my = (h / 2) * (z - 1) - 2;
      x = clamp(x, -Math.max(0, mx), Math.max(0, mx));
      y = clamp(y, -Math.max(0, my), Math.max(0, my));
    }
    return { x, y, zoom: z, dutchDeg: k.dutch ?? 0 };
  };
}

/** Add shake/zoom/rot offsets on top of a base camera (zoom multiplies, x/y/rot add). */
export function composeCam(base, ...adds) {
  const o = { ...base };
  for (const a of adds) {
    if (!a) continue;
    o.x += a.x ?? 0;
    o.y += a.y ?? 0;
    o.zoom *= a.zoom ?? 1;
    o.dutchDeg += ((a.rot ?? 0) * 180) / Math.PI + (a.dutchDeg ?? 0);
  }
  return o;
}

export function makeLayerCanvas(w, h) {
  const c = createCanvas(w, h);
  return { canvas: c, ctx: c.getContext('2d') };
}

/** Blue-white baton crackle: short jagged bolts radiating from (x,y). Re-rolled every 2 frames. */
export function crackle(ctx, { x, y, frame, seed = 1, n = 5, len = 120, color = PALETTE.BATON_ARC }) {
  const tk = Math.floor(frame / 2);
  withCleanCtx(ctx, (c) => {
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const g = c.createRadialGradient(x, y, 0, x, y, len * 0.7);
    g.addColorStop(0, hexToRgba(PALETTE.PURE_WHITE, 0.85));
    g.addColorStop(0.3, hexToRgba(color, 0.5));
    g.addColorStop(1, hexToRgba(color, 0));
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, len * 0.7, 0, TAU);
    c.fill();
    for (let i = 0; i < n; i++) {
      const rng = mulberry32(hashSeed(seed, 'crk', tk, i));
      const a = rng() * TAU;
      const l = len * (0.4 + rng() * 0.7);
      let px = x;
      let py = y;
      const pts = [[px, py]];
      for (let s = 1; s <= 5; s++) {
        px = x + Math.cos(a) * l * (s / 5) + (rng() - 0.5) * l * 0.28;
        py = y + Math.sin(a) * l * (s / 5) + (rng() - 0.5) * l * 0.28;
        pts.push([px, py]);
      }
      for (const [w, col, al] of [[9, color, 0.25], [3.4, color, 0.9], [1.4, PALETTE.PURE_WHITE, 1]]) {
        c.strokeStyle = hexToRgba(col, al);
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(pts[0][0], pts[0][1]);
        for (let s = 1; s < pts.length; s++) c.lineTo(pts[s][0], pts[s][1]);
        c.stroke();
      }
    }
  });
}

/** Additive blurred outline glow of a subject canvas (rim light from a weapon, etc.). */
export function glowOutline(ctx, subject, { color = PALETTE.CYAN_GLOW ?? PALETTE.ROOT_CYAN, blur = 10, alpha = 0.6, passes = 1 } = {}) {
  const w = subject.width;
  const h = subject.height;
  const t = createCanvas(w, h);
  const c = t.getContext('2d');
  c.drawImage(subject, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = color;
  c.fillRect(0, 0, w, h);
  withCleanCtx(ctx, (x) => {
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'lighter';
    x.filter = `blur(${blur}px)`;
    x.globalAlpha = alpha;
    for (let i = 0; i < passes; i++) x.drawImage(t, 0, 0);
  });
}
