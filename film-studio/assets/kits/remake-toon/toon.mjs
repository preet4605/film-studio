// toon.mjs — flat 2D cartoon kit in the doomsday_penguin "Kispe" look:
// big round faces, big brown eyes, rosy cheeks, thick dark outlines, curly hair, sweat drops,
// warm amber interiors with bokeh, cold blue moonlit exteriors, navy silhouettes with a pale rim.
// Deterministic: everything is a function of the arguments (no Math.random / Date.now).
import { createRequire } from 'node:module';
const FS = '/root/film-studio/film-studio';
const require = createRequire(FS + '/engine/package.json');
const { createCanvas } = require('@napi-rs/canvas');
export { createCanvas };
// note: @napi-rs/canvas 0.1.100 leaks ~8 MB per drawImage(canvas); renderers restart workers every few frames.

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, u) => a + (b - a) * u;
export const ease = (u) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const easeOut = (u) => 1 - Math.pow(1 - clamp(u), 3);
export const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const noise1 = (x) => { const i = Math.floor(x), f = x - i; const a = hash(i), b = hash(i + 1); const u = f * f * (3 - 2 * f); return a + (b - a) * u; };

export function hexRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export function mix(a, b, k) { const A = hexRgb(a), B = hexRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(k)).toString(16).padStart(2, '0')).join(''); }
export function rgba(h, a) { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; }

export const INK = '#2a1a12';

// ------------------------------------------------------------------ cast --
export const CAST = {
  narrator: { skin: '#c98a5c', hair: 'curly', hairColor: '#3a2618', topColor: '#efe8d8', bottomColor: '#e7e0cf', brow: '#5b3b46', cheeks: 0.38 },
  raghav: { skin: '#c4875a', hair: 'short', hairColor: '#1d1512', topColor: '#ece6d8', bottomColor: '#e2dccb', brow: '#3a2626', cheeks: 0.3, mustache: false },
  ghost: { skin: '#9aa4a6', hair: 'short', hairColor: '#2a2c2e', topColor: '#b9b6ae', bottomColor: '#a9a59c', brow: '#2c2c30', cheeks: 0, sockets: 0.75, ash: true },
  pandit: { skin: '#b87a4e', hair: 'bald', choti: true, tilak: true, hairColor: '#e8e2d6', topColor: '#e0782a', bottomColor: '#f0ebdc', brow: '#d8d2c6', beard: '#e2ddd2', cheeks: 0.25, mala: true, wrinkles: true },
  dadi: { skin: '#c48a62', hair: 'bun-white', hairColor: '#e9e6e0', saree: { body: '#a3263a', border: '#e3b23c', pallu: '#2f6b4b' }, glasses: '#e8c23a', brow: '#cfc8c0', cheeks: 0.3, wrinkles: true, bangles: '#e3b23c' },
  maa: { skin: '#c98d63', hair: 'bun-black', sindoor: true, bindi: true, hairColor: '#1c1412', saree: { body: '#2c6e62', border: '#e2b24a', pallu: '#7a2236' }, brow: '#3a2420', cheeks: 0.35, bangles: '#c9333f' },
  boy: { skin: '#c98a5c', hair: 'curly', hairColor: '#3a2618', topColor: '#e8b62f', bottomColor: '#efe9dc', brow: '#5b3b46', cheeks: 0.4, child: true },
};

// colour pipeline: optional tint (scene grade) and flat silhouette mode
export function makeC(st) {
  if (st.flat) return () => st.flat.fill;
  const tc = st.tint?.color, tk = st.tint?.k ?? 0;
  return (hex) => (tk > 0 ? mix(hex, tc, tk) : hex);
}

// Two-pass compound shape: thick ink stroke pass then fill pass -> clean outer outline.
export function blob(ctx, paths, fill, line, lw) {
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (line) { ctx.strokeStyle = line; ctx.lineWidth = lw * 2; for (const p of paths) { ctx.beginPath(); p(ctx); ctx.stroke(); } }
  ctx.fillStyle = fill; for (const p of paths) { ctx.beginPath(); p(ctx); ctx.fill(); }
  ctx.restore();
}
export function tube(ctx, pts, width, fill, line, lw) {
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); if (pts.length === 3) ctx.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); else for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };
  if (line) { ctx.strokeStyle = line; ctx.lineWidth = width + lw * 2; path(); ctx.stroke(); }
  ctx.strokeStyle = fill; ctx.lineWidth = width; path(); ctx.stroke();
  ctx.restore();
}
const ell = (x, y, rx, ry, rot = 0) => (c) => c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);

// head outline: round, slightly fuller cheeks, soft chin (head radius ~100)
export function headPath(c, R = 1) {
  c.moveTo(0, -100 * R);
  c.bezierCurveTo(58 * R, -100 * R, 94 * R, -62 * R, 94 * R, -6 * R);
  c.bezierCurveTo(94 * R, 52 * R, 56 * R, 96 * R, 0, 98 * R);
  c.bezierCurveTo(-56 * R, 96 * R, -94 * R, 52 * R, -94 * R, -6 * R);
  c.bezierCurveTo(-94 * R, -62 * R, -58 * R, -100 * R, 0, -100 * R);
  c.closePath();
}

// ------------------------------------------------------------------ body --
// Origin = head centre. Units: head radius = 100. Feet at y ~ 705.
export function drawToon(ctx, spec, st = {}) {
  const C = makeC(st);
  const line = st.flat ? st.flat.line : C(INK);
  const lw = st.lw ?? 5;
  const t = st.t ?? 0;
  const phase = st.phase ?? 0;
  const walk = st.pose === 'walk';
  const breathe = Math.sin(t * 2.1 + (st.seed ?? 0)) * 3;
  const bob = walk ? -Math.abs(Math.cos(phase)) * 10 : breathe * 0.5;
  const sit = st.pose === 'sit';
  const kid = spec.child ? 0.86 : 1;
  ctx.save();
  if (st.alpha != null) ctx.globalAlpha *= st.alpha;
  if (sit) ctx.translate(0, 130); // seated: hips drop by a shin length, feet stay on the floor

  if (st.body !== 'head') {
    ctx.save();
    ctx.translate(0, bob);
    // ---- legs + feet
    const legC = C(spec.bottomColor || (spec.saree ? spec.saree.body : '#ddd'));
    const footC = C('#5a3a24');
    if (sit) {
      // thighs come toward camera, lower legs straight down
      for (const sd of [-1, 1]) {
        tube(ctx, [[sd * 66, 470], [sd * 68, 560]], 52, legC, line, lw);
        blob(ctx, [ell(sd * 70, 576, 36, 12)], footC, line, lw * 0.8);
        tube(ctx, [[sd * 42, 440], [sd * 62, 462], [sd * 66, 476]], 66, legC, line, lw);
        blob(ctx, [ell(sd * 66, 470, 40, 30)], legC, line, lw);
      }
    } else if (!spec.saree) {
      for (const sd of [-1, 1]) {
        const lift = walk ? Math.max(0, Math.sin(phase + (sd > 0 ? Math.PI : 0))) * 26 : 0;
        const sway = walk ? Math.sin(phase + (sd > 0 ? Math.PI : 0)) * 6 : 0;
        tube(ctx, [[sd * 40, 440], [sd * 42 + sway, 690 - lift - bob]], 54, legC, line, lw);
        blob(ctx, [ell(sd * 44 + sway, 708 - lift - bob, 36, 12)], footC, line, lw * 0.8);
        blob(ctx, [ell(sd * 44 + sway, 700 - lift - bob, 22, 9)], C(spec.skin), null, 0);
      }
    } else {
      for (const sd of [-1, 1]) {
        const lift = walk ? Math.max(0, Math.sin(phase + (sd > 0 ? Math.PI : 0))) * 18 : 0;
        blob(ctx, [ell(sd * 46, 708 - lift - bob, 36, 12)], footC, line, lw * 0.8);
      }
    }

    // ---- torso garment
    const sh = 104 * kid;
    if (spec.saree) {
      const S = spec.saree;
      const skirt = (c) => { c.moveTo(-88, 330); c.bezierCurveTo(-110, 470, -128, 600, -132, 700); c.lineTo(132, 700); c.bezierCurveTo(128, 600, 110, 470, 88, 330); c.closePath(); };
      blob(ctx, [skirt], C(S.body), line, lw);
      ctx.save(); ctx.beginPath(); skirt(ctx); ctx.clip();
      ctx.fillStyle = C(S.border); ctx.fillRect(-150, 652, 300, 26);
      ctx.strokeStyle = C(mix(S.body, '#000', 0.25)); ctx.lineWidth = 4;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 14, 400); ctx.lineTo(i * 20, 650); ctx.stroke(); }
      ctx.restore();
      const torso = (c) => { c.moveTo(-30, 112); c.bezierCurveTo(-70, 118, -sh, 132, -sh + 4, 176); c.lineTo(-90, 340); c.lineTo(90, 340); c.lineTo(sh - 4, 176); c.bezierCurveTo(sh, 132, 70, 118, 30, 112); c.closePath(); };
      blob(ctx, [torso], C(S.body), line, lw);
      // pallu: diagonal band from left shoulder to right hip
      const pallu = (c) => { c.moveTo(-sh + 6, 150); c.lineTo(-40, 118); c.lineTo(96, 330); c.lineTo(60, 372); c.closePath(); };
      blob(ctx, [pallu], C(S.pallu), line, lw * 0.8);
      ctx.save(); ctx.strokeStyle = C(S.border); ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-sh + 14, 160); ctx.lineTo(66, 362); ctx.stroke(); ctx.restore();
    } else {
      const top = C(spec.topColor);
      const kurta = (c) => { c.moveTo(-30, 112); c.bezierCurveTo(-70, 116, -sh, 128, -sh + 2, 176); c.bezierCurveTo(-sh + 6, 300, -116, 420, -120, 470); c.quadraticCurveTo(0, 486, 120, 470); c.bezierCurveTo(116, 420, sh - 6, 300, sh - 2, 176); c.bezierCurveTo(sh, 128, 70, 116, 30, 112); c.closePath(); };
      blob(ctx, [kurta], top, line, lw);
      ctx.save(); ctx.beginPath(); kurta(ctx); ctx.clip();
      ctx.fillStyle = rgba(st.flat ? '#000000' : '#000000', st.flat ? 0 : 0.12); ctx.fillRect(20, 100, 140, 400); // soft side shade
      ctx.restore();
      if (!st.flat) {
        ctx.strokeStyle = line; ctx.lineWidth = lw * 0.8; ctx.beginPath(); ctx.moveTo(0, 116); ctx.lineTo(0, 260); ctx.stroke();
        ctx.fillStyle = C(mix(spec.topColor, '#3a2a1a', 0.55));
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, 140 + i * 34, 6, 0, Math.PI * 2); ctx.fill(); }
      }
      if (spec.ash && !st.flat) {
        ctx.save(); ctx.beginPath(); kurta(ctx); ctx.clip();
        for (let i = 0; i < 14; i++) { ctx.fillStyle = rgba('#4a4844', 0.25 + 0.25 * hash(i)); ctx.beginPath(); ctx.ellipse(-110 + hash(i + 3) * 220, 150 + hash(i + 7) * 320, 10 + hash(i) * 26, 6 + hash(i + 1) * 14, hash(i + 2) * 3, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      }
    }
    if (spec.mala && !st.flat) {
      ctx.fillStyle = C('#4a2a18');
      for (let i = 0; i <= 18; i++) { const a = Math.PI * (0.15 + 0.7 * i / 18); ctx.beginPath(); ctx.arc(Math.cos(a) * -60, 120 + Math.sin(a) * 120, 7, 0, Math.PI * 2); ctx.fill(); }
    }

    // ---- arms (sleeves + hands)
    const armC = spec.saree ? C(spec.skin) : C(spec.topColor);
    const handC = C(spec.skin);
    const arm = (sd) => {
      const hand = st.hands?.[sd < 0 ? 'L' : 'R'];
      const swing = walk ? Math.sin(phase + (sd < 0 ? Math.PI : 0)) * 14 : Math.sin(t * 1.3 + sd) * 2;
      const S = [sd * (sh - 14), 168];
      const H = hand ? hand : [sd * 120 + swing * 0.3 * sd, 420 + swing];
      const E = hand?.elbow || [(S[0] + H[0]) / 2 + sd * 22, (S[1] + H[1]) / 2 + 6];
      tube(ctx, [S, E, H], spec.saree ? 40 : 54, armC, line, lw);
      if (spec.saree) blob(ctx, [ell(S[0] + sd * 2, S[1] + 18, 30, 34)], C(spec.saree.pallu), line, lw * 0.8);
      if (spec.bangles && !st.flat) { ctx.save(); ctx.strokeStyle = C(spec.bangles); ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(H[0] - (H[0] - E[0]) * 0.18, H[1] - (H[1] - E[1]) * 0.18, 22, 8, Math.atan2(H[1] - E[1], H[0] - E[0]) + Math.PI / 2, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
      blob(ctx, [ell(H[0], H[1] + 8, 25, 27)], handC, line, lw * 0.9);
    };
    if (!st.noArms) { arm(-1); arm(1); }
    ctx.restore();
  }

  // ---- head group (neck + head) with tilt
  ctx.save();
  ctx.translate(0, bob * 0.9 + (st.headY ?? 0));
  // neck
  blob(ctx, [(c) => c.rect(-26, 60, 52, 64)], C(mix(spec.skin, '#000', 0.12)), line, lw);
  ctx.translate(0, 96); ctx.rotate(st.headTilt ?? 0); ctx.translate(0, -96);
  const hs = spec.child ? 1.04 : 1;
  ctx.scale(hs, hs);
  drawHead(ctx, spec, st, C, line, lw);
  ctx.restore();
  ctx.restore();
}

// ------------------------------------------------------------------ head --
export function drawHead(ctx, spec, st, C, line, lw) {
  const t = st.t ?? 0;
  const turn = st.turn ?? 0; // -1..1 fake 3/4 turn (features slide)
  const fx = turn * 26;
  const skin = C(spec.skin);
  const hairC = C(spec.hairColor);
  // back hair masses
  if (spec.hair === 'curly') {
    const curls = [];
    for (let i = 0; i <= 9; i++) { const a = Math.PI * (1.02 + 0.96 * i / 9); curls.push(ell(Math.cos(a) * 92, Math.sin(a) * 92 - 4, 40, 38)); }
    curls.push(ell(-96, 24, 30, 34), ell(96, 24, 30, 34));
    blob(ctx, curls, hairC, line, lw);
  } else if (spec.hair === 'bun-white' || spec.hair === 'bun-black') {
    blob(ctx, [ell(0, -112, 46, 40)], hairC, line, lw);
  } else if (spec.hair === 'long') {
    blob(ctx, [(c) => { c.moveTo(-104, -10); c.bezierCurveTo(-112, -96, -64, -122, 0, -122); c.bezierCurveTo(64, -122, 112, -96, 104, -10); c.bezierCurveTo(118, 90, 126, 190, 120, 262); c.quadraticCurveTo(0, 290, -120, 262); c.bezierCurveTo(-126, 190, -118, 90, -104, -10); c.closePath(); }], hairC, line, lw);
  }
  // ears
  blob(ctx, [ell(-92 + fx * 0.3, 10, 18, 24), ell(92 + fx * 0.3, 10, 18, 24)], skin, line, lw);
  // face
  blob(ctx, [(c) => headPath(c)], skin, line, lw);
  if (!st.flat) {
    // cel shade on the far side + under-chin
    ctx.save(); ctx.beginPath(); headPath(ctx); ctx.clip();
    ctx.fillStyle = rgba(mix(spec.skin, '#2a0c00', 0.55), 0.28);
    ctx.beginPath(); ctx.ellipse(-60 + fx, 10, 150, 150, 0, 0, Math.PI * 2); ctx.rect(-300, -300, 600, 600); ctx.fill('evenodd');
    if (spec.sockets) { ctx.fillStyle = rgba('#1a1c22', spec.sockets * 0.7); for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 38 + fx, 2, 40, 42, 0, 0, Math.PI * 2); ctx.fill(); } }
    ctx.restore();
    // cheeks
    if (spec.cheeks) { ctx.fillStyle = rgba('#ff6f6f', spec.cheeks); for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 54 + fx, 40, 18, 10, 0, 0, Math.PI * 2); ctx.fill(); } }
    // wrinkles
    if (spec.wrinkles) {
      ctx.strokeStyle = rgba(mix(spec.skin, '#2a1208', 0.6), 0.75); ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.moveTo(-34 + fx, -76 + k * 10); ctx.quadraticCurveTo(fx, -82 + k * 10, 34 + fx, -76 + k * 10); ctx.stroke(); }
      for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 30 + fx, 52); ctx.quadraticCurveTo(sd * 40 + fx, 66, sd * 32 + fx, 78); ctx.stroke(); ctx.beginPath(); ctx.moveTo(sd * 60 + fx, 12); ctx.lineTo(sd * 72 + fx, 6); ctx.stroke(); }
    }
    if (spec.ash) {
      ctx.save(); ctx.beginPath(); headPath(ctx); ctx.clip();
      for (let i = 0; i < 10; i++) { ctx.fillStyle = rgba('#3c3a38', 0.22 + 0.2 * hash(i + 40)); ctx.beginPath(); ctx.ellipse(-80 + hash(i + 41) * 160, -70 + hash(i + 42) * 150, 8 + hash(i + 43) * 18, 5 + hash(i + 44) * 10, hash(i) * 3, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = rgba('#2a2826', 0.6); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-60, -40); ctx.lineTo(-44, -20); ctx.lineTo(-52, 4); ctx.moveTo(56, 30); ctx.lineTo(66, 52); ctx.lineTo(58, 70); ctx.stroke();
      ctx.restore();
    }
  }
  if (!st.flat) drawFace(ctx, spec, st, C, line, lw, fx);
  if (spec.mustache && !st.flat) {
    blob(ctx, [(c) => { c.moveTo(-46 + fx, 46); c.quadraticCurveTo(-30 + fx, 28, fx, 36); c.quadraticCurveTo(30 + fx, 28, 46 + fx, 46); c.quadraticCurveTo(52 + fx, 58, 40 + fx, 56); c.quadraticCurveTo(20 + fx, 46, fx, 50); c.quadraticCurveTo(-20 + fx, 46, -40 + fx, 56); c.quadraticCurveTo(-52 + fx, 58, -46 + fx, 46); c.closePath(); }], C(spec.mustache), line, lw * 0.7);
  }
  // beard
  if (spec.beard && !st.flat) {
    const bc = C(spec.beard);
    blob(ctx, [(c) => { c.moveTo(-78, 30); c.bezierCurveTo(-70, 96, -30, 132, 0, 136); c.bezierCurveTo(30, 132, 70, 96, 78, 30); c.bezierCurveTo(56, 70, 30, 86, 0, 86); c.bezierCurveTo(-30, 86, -56, 70, -78, 30); c.closePath(); }], bc, line, lw * 0.8);
    blob(ctx, [(c) => { c.moveTo(-38 + fx, 50); c.quadraticCurveTo(fx, 34, 38 + fx, 50); c.quadraticCurveTo(fx, 62, -38 + fx, 50); c.closePath(); }], bc, line, lw * 0.7);
    // redraw mouth over beard
    drawMouth(ctx, st, C, line, lw, fx, 64);
  }
  // front hair
  if (spec.hair === 'curly') {
    const top = [];
    for (let i = 0; i <= 6; i++) { const a = Math.PI * (1.12 + 0.76 * i / 6); top.push(ell(Math.cos(a) * 70, Math.sin(a) * 74 - 22, 34, 30)); }
    top.push(ell(0, -88, 60, 30));
    blob(ctx, top, hairC, line, lw);
    if (!st.flat) { ctx.strokeStyle = C(mix(spec.hairColor, '#c9a0b4', 0.45)); ctx.lineWidth = 5; ctx.lineCap = 'round'; for (const [x, y] of [[-48, -78], [0, -96], [48, -78], [-74, -42], [74, -42]]) { ctx.beginPath(); ctx.arc(x, y + 10, 12, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); } }
  } else if (spec.hair === 'short') {
    blob(ctx, [(c) => { c.moveTo(-96, 8); c.bezierCurveTo(-104, -70, -60, -112, 0, -112); c.bezierCurveTo(60, -112, 104, -70, 96, 8); c.lineTo(84, -26); c.lineTo(62, -48); c.lineTo(40, -38); c.lineTo(18, -56); c.lineTo(-6, -44); c.lineTo(-30, -58); c.lineTo(-52, -42); c.lineTo(-80, -36); c.closePath(); }], hairC, line, lw);
  } else if (spec.hair === 'bun-white' || spec.hair === 'bun-black') {
    blob(ctx, [(c) => { c.moveTo(-96, 6); c.bezierCurveTo(-100, -74, -56, -108, 0, -108); c.bezierCurveTo(56, -108, 100, -74, 96, 6); c.bezierCurveTo(88, -30, 50, -56, 4, -58); c.lineTo(0, -64); c.lineTo(-4, -58); c.bezierCurveTo(-50, -56, -88, -30, -96, 6); c.closePath(); }], hairC, line, lw);
    if (!st.flat) {
      ctx.strokeStyle = C(mix(spec.hairColor, '#7a6a6a', 0.45)); ctx.lineWidth = 3;
      for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(sd * 8, -96 + k * 12); ctx.quadraticCurveTo(sd * 60, -84 + k * 14, sd * (84 - k * 4), -28 + k * 8); ctx.stroke(); }
      if (spec.sindoor) { ctx.strokeStyle = C('#d8262e'); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(0, -104); ctx.stroke(); }
    }
  } else if (spec.hair === 'long') {
    for (const sd of [-1, 1]) blob(ctx, [(c) => { c.moveTo(0, -120); c.bezierCurveTo(sd * 70, -120, sd * 110, -80, sd * 106, 0); c.lineTo(sd * 114, 262); c.lineTo(sd * 70, 262); c.bezierCurveTo(sd * 78, 150, sd * 74, 40, sd * 58, -30); c.quadraticCurveTo(sd * 30, -66, 0, -60); c.closePath(); }], hairC, line, lw);
    if (!st.flat) { ctx.strokeStyle = C(mix(spec.hairColor, '#8a90a8', 0.35)); ctx.lineWidth = 3; for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(sd * (20 + k * 22), -100 + k * 8); ctx.quadraticCurveTo(sd * (70 + k * 10), -40, sd * (86 + k * 8), 200); ctx.stroke(); } }
  } else if (spec.hair === 'bald') {
    if (!st.flat) { ctx.fillStyle = rgba('#ffffff', 0.16); ctx.beginPath(); ctx.ellipse(-26, -70, 26, 14, -0.4, 0, Math.PI * 2); ctx.fill(); }
    if (spec.choti) blob(ctx, [(c) => { c.moveTo(-4, -98); c.quadraticCurveTo(-22, -130, 6, -142); c.quadraticCurveTo(0, -122, 8, -98); c.closePath(); }], C('#1a1410'), line, lw * 0.7);
    // grey side hair
    if (!st.flat) for (const sd of [-1, 1]) blob(ctx, [ell(sd * 88, -24, 14, 26, sd * 0.2)], C(spec.hairColor), line, lw * 0.7);
  }
  if (!st.flat) {
    if (spec.tilak) {
      ctx.strokeStyle = C('#f4efe2'); ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-40 + fx, -74 + k * 11); ctx.quadraticCurveTo(fx, -79 + k * 11, 40 + fx, -74 + k * 11); ctx.stroke(); }
      ctx.fillStyle = C('#d0202a'); ctx.beginPath(); ctx.arc(fx, -60, 7, 0, Math.PI * 2); ctx.fill();
    }
    if (spec.bindi) { ctx.fillStyle = C('#c8102e'); ctx.beginPath(); ctx.arc(fx, -36, 8, 0, Math.PI * 2); ctx.fill(); }
    if (spec.glasses) {
      for (const sd of [-1, 1]) {
        ctx.fillStyle = rgba('#ffffff', 0.18); ctx.beginPath(); ctx.arc(sd * 38 + fx, 2, 34, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = line; ctx.lineWidth = 12; ctx.stroke();
        ctx.strokeStyle = C(spec.glasses); ctx.lineWidth = 7; ctx.stroke();
        ctx.strokeStyle = rgba('#ffffff', 0.5); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(sd * 38 + fx, 2, 24, Math.PI * 1.1, Math.PI * 1.4); ctx.stroke();
      }
      ctx.strokeStyle = C(spec.glasses); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-6 + fx, 0); ctx.quadraticCurveTo(fx, -6, 6 + fx, 0); ctx.stroke();
      if (st.glassGlare) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const sd of [-1, 1]) { const g = ctx.createRadialGradient(sd * 38 + fx, 2, 2, sd * 38 + fx, 2, 34); g.addColorStop(0, rgba('#ffffff', 0.9 * st.glassGlare)); g.addColorStop(1, rgba('#ffffff', 0.25 * st.glassGlare)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sd * 38 + fx, 2, 33, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); }
    }
    // sweat drops
    const sweat = st.sweat ?? 0;
    const drops = [[-86, -40, 1], [84, -20, 0.9], [-70, 40, 0.8], [96, 50, 0.75]];
    for (let i = 0; i < Math.min(sweat, drops.length); i++) {
      const [x, y0, sc] = drops[i]; const y = y0 + ((t * 18 + i * 13) % 26);
      drawDrop(ctx, x, y, 18 * sc, line);
    }
    if (st.tears) { ctx.fillStyle = rgba('#a8d8ff', 0.8); for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 30 + fx, 24); ctx.quadraticCurveTo(sd * 36 + fx, 60, sd * 28 + fx, 92); ctx.lineTo(sd * 20 + fx, 92); ctx.quadraticCurveTo(sd * 26 + fx, 60, sd * 22 + fx, 24); ctx.closePath(); ctx.fill(); } }
  }
}

export function drawDrop(ctx, x, y, r, line = INK) {
  ctx.save(); ctx.translate(x, y);
  ctx.beginPath(); ctx.moveTo(0, -r * 1.6); ctx.bezierCurveTo(r * 0.9, -r * 0.4, r, r * 0.4, 0, r); ctx.bezierCurveTo(-r, r * 0.4, -r * 0.9, -r * 0.4, 0, -r * 1.6); ctx.closePath();
  ctx.fillStyle = '#bfe2f6'; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(-r * 0.3, -r * 0.1, r * 0.18, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawFace(ctx, spec, st, C, line, lw, fx) {
  const t = st.t ?? 0;
  const eyes = st.eyes ?? 'open';
  const [gx, gy] = st.gaze ?? [0, 0];
  // natural blink unless overridden
  let blink = st.blink ?? 0;
  if (st.autoBlink !== false && eyes !== 'closed' && eyes !== 'sleep') { const p = ((t + (st.seed ?? 0) * 1.7) % 3.7); if (p < 0.12) blink = Math.max(blink, Math.sin(p / 0.12 * Math.PI)); }
  const wide = eyes === 'wide' ? 1 : 0;
  for (const sd of [-1, 1]) {
    const ex = sd * 38 + fx * (sd === Math.sign(-fx) ? 0.85 : 1.1), ey = 0;
    const rx = (wide ? 31 : 25) * (1 - Math.abs(turn(st)) * (sd * Math.sign(turn(st)) < 0 ? 0.25 : 0));
    const ry = (wide ? 36 : 28) * (1 - blink * 0.95);
    if (eyes === 'closed' || eyes === 'sleep') {
      ctx.strokeStyle = line; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath();
      if (eyes === 'closed') ctx.arc(ex, ey + 4, 22, Math.PI * 1.15, Math.PI * 1.85); else ctx.arc(ex, ey - 8, 22, Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke(); continue;
    }
    if (eyes === 'glow') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(ex, ey, 2, ex, ey, 90); g.addColorStop(0, rgba(st.glowColor || '#ff2a1a', 0.9)); g.addColorStop(0.35, rgba(st.glowColor || '#ff2a1a', 0.35)); g.addColorStop(1, rgba(st.glowColor || '#ff2a1a', 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, 90, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      blob(ctx, [ell(ex, ey, rx, Math.max(2, ry))], C(st.glowColor || '#ff2a1a'), line, lw * 0.9);
      ctx.fillStyle = '#ffe9c0'; ctx.beginPath(); ctx.ellipse(ex, ey, 7, Math.max(1, 10 * (1 - blink)), 0, 0, Math.PI * 2); ctx.fill();
      continue;
    }
    blob(ctx, [ell(ex, ey, rx, Math.max(2, ry))], C(spec.ash ? '#dcdcd6' : '#fbf6ee'), line, lw * 0.9);
    if (eyes !== 'white' && ry > 4) {
      ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, rx, Math.max(2, ry), 0, 0, Math.PI * 2); ctx.clip();
      const ir = wide ? 15 : 18;
      const ix = ex + gx * rx * 0.45, iy = ey + gy * ry * 0.4 + (wide ? 0 : 3);
      ctx.fillStyle = C('#7b4a26'); ctx.beginPath(); ctx.arc(ix, iy, ir, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C('#2a1408'); ctx.beginPath(); ctx.arc(ix, iy, ir * (st.pupil ?? (wide ? 0.42 : 0.55)), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.arc(ix - ir * 0.35, iy - ir * 0.4, ir * 0.32, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(ix + ir * 0.35, iy + ir * 0.3, ir * 0.14, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (eyes === 'half') {
      // heavy upper lid
      ctx.save(); ctx.beginPath(); ctx.ellipse(ex, ey, rx + 3, ry + 3, 0, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = C(mix(spec.skin, '#000', 0.1)); ctx.fillRect(ex - 40, ey - 50, 80, 50 + sd * 0 - 4);
      ctx.restore();
      ctx.strokeStyle = line; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(ex - rx - 2, ey - 2); ctx.lineTo(ex + rx + 2, ey - 6); ctx.stroke();
    }
    if (eyes === 'wide') { ctx.strokeStyle = line; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ex, ey + 4, rx + 9, Math.PI * 0.25, Math.PI * 0.75); ctx.stroke(); }
  }
  // brows
  const brow = st.brows ?? 'neutral';
  ctx.strokeStyle = C(spec.brow || '#4a3030'); ctx.lineWidth = spec.wrinkles ? 8 : 7; ctx.lineCap = 'round';
  for (const sd of [-1, 1]) {
    const bx = sd * 40 + fx, by = (eyes === 'wide' ? -64 : -54) + (brow === 'up' ? -8 : 0);
    const inner = brow === 'worry' ? -10 : brow === 'angry' ? 10 : 0;
    ctx.beginPath(); ctx.moveTo(bx - sd * 16, by + inner); ctx.quadraticCurveTo(bx, by - 8 + inner * 0.3, bx + sd * 16, by + 2); ctx.stroke();
  }
  // nose
  ctx.strokeStyle = line; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(4 + fx * 1.15, 16); ctx.quadraticCurveTo(16 + fx * 1.15, 32, 2 + fx * 1.15, 36); ctx.stroke();
  if (!spec.beard) drawMouth(ctx, st, C, line, lw, fx, 60);
}
const turn = (st) => st.turn ?? 0;

export function drawMouth(ctx, st, C, line, lw, fx, my) {
  const m = st.mouth ?? 'smile';
  const talk = clamp(st.talk ?? 0);
  const mx = fx * 1.1;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const openShape = (w, h) => {
    ctx.beginPath(); ctx.moveTo(mx - w, my - 2); ctx.quadraticCurveTo(mx, my + 4, mx + w, my - 2); ctx.quadraticCurveTo(mx, my + h * 2, mx - w, my - 2); ctx.closePath();
    ctx.fillStyle = C('#6a1e22'); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = C('#f08a92'); ctx.beginPath(); ctx.ellipse(mx, my + h * 1.5, w * 0.6, h * 0.7, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(mx - w, my - 2); ctx.quadraticCurveTo(mx, my + 4, mx + w, my - 2); ctx.quadraticCurveTo(mx, my + h * 2, mx - w, my - 2); ctx.closePath();
    ctx.strokeStyle = line; ctx.lineWidth = 4.5; ctx.stroke();
  };
  if (m === 'grin') {
    const w = 44 + talk * 4, h = 16 + talk * 10;
    ctx.beginPath(); ctx.moveTo(mx - w, my - 10); ctx.quadraticCurveTo(mx, my + 6, mx + w, my - 10); ctx.quadraticCurveTo(mx, my + h * 2.1, mx - w, my - 10); ctx.closePath();
    ctx.fillStyle = C('#2a0a0a'); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = C('#ece6d2');
    for (let i = -5; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(mx + i * 8 - 4, my - 8); ctx.lineTo(mx + i * 8 + 4, my - 8); ctx.lineTo(mx + i * 8, my + 6 + (5 - Math.abs(i))); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = line; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(mx - w, my - 10); ctx.quadraticCurveTo(mx, my + 6, mx + w, my - 10); ctx.quadraticCurveTo(mx, my + h * 2.1, mx - w, my - 10); ctx.closePath(); ctx.stroke();
    return;
  }
  if (talk > 0.08 || m === 'open' || m === 'fear') {
    const w = m === 'fear' ? 12 + talk * 4 : 18 + talk * 6; const h = m === 'fear' ? 12 + talk * 6 : 4 + talk * 12;
    if (m === 'fear') { ctx.beginPath(); ctx.ellipse(mx, my + 6, w, h, 0, 0, Math.PI * 2); ctx.fillStyle = C('#5a1a1e'); ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 4.5; ctx.stroke(); }
    else openShape(w, h);
    return;
  }
  ctx.strokeStyle = line; ctx.lineWidth = 4.5; ctx.beginPath();
  if (m === 'frown') { ctx.moveTo(mx - 18, my + 8); ctx.quadraticCurveTo(mx, my - 4, mx + 18, my + 8); }
  else if (m === 'neutral') { ctx.moveTo(mx - 14, my + 2); ctx.quadraticCurveTo(mx, my + 5, mx + 14, my + 2); }
  else if (m === 'creepy') { ctx.moveTo(mx - 40, my - 10); ctx.quadraticCurveTo(mx, my + 26, mx + 40, my - 10); ctx.stroke(); ctx.beginPath(); ctx.moveTo(mx - 40, my - 10); ctx.lineTo(mx - 46, my - 16); ctx.moveTo(mx + 40, my - 10); ctx.lineTo(mx + 46, my - 16); }
  else { openShape(16, 3); return; } // default smile: small open smile like the account's characters
  ctx.stroke();
}

// ------------------------------------------------------------------ fx --
export function bokeh(ctx, w, h, t, { seed = 1, count = 14, color = '#ffb35c', alpha = 0.18, rMin = 30, rMax = 90, drift = 6 } = {}) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const r = rMin + hash(seed * 7 + i) * (rMax - rMin);
    const x = hash(seed * 13 + i) * w + Math.sin(t * 0.3 + i) * drift;
    const y = hash(seed * 17 + i) * h * 0.75 + Math.cos(t * 0.25 + i) * drift;
    const a = alpha * (0.5 + 0.5 * hash(seed + i * 3)) * (0.8 + 0.2 * Math.sin(t * 1.1 + i));
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(color, a)); g.addColorStop(0.7, rgba(color, a * 0.8)); g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
export function motes(ctx, w, h, t, { seed = 3, count = 50, color = '#ffd9a0', alpha = 0.55, size = 3, speed = 14 } = {}) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < count; i++) {
    const x = ((hash(seed + i) * w + t * speed * (0.4 + hash(i + 9)) + Math.sin(t * 0.7 + i) * 20) % w + w) % w;
    const y = ((hash(seed * 3 + i) * h - t * speed * 0.6 * (0.3 + hash(i + 4))) % h + h) % h;
    const r = size * (0.5 + hash(i + 2));
    ctx.fillStyle = rgba(color, alpha * (0.4 + 0.6 * hash(i + 5)) * (0.6 + 0.4 * Math.sin(t * 2 + i)));
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
export function vignette(ctx, w, h, k = 0.6, color = '#000000') {
  const g = ctx.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.25, w / 2, h * 0.5, Math.max(w, h) * 0.75);
  g.addColorStop(0, rgba(color, 0)); g.addColorStop(1, rgba(color, k));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}
export function glow(ctx, x, y, r, color, a = 0.5) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(color, a)); g.addColorStop(0.4, rgba(color, a * 0.45)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

// Captions in the account's style: Devanagari bold white with a dark outline, 1-2 keywords yellow.
// text uses *word* to mark a keyword. Lines split on \n.
export function drawCaption(ctx, w, h, text, { y = 0.715, size = 72, alpha = 1, pop = 0, key = '#ffc93c' } = {}) {
  if (!text) return;
  const s = w / 1080;
  ctx.save(); ctx.globalAlpha = alpha;
  const fs = Math.round(size * s * (1 + pop * 0.08));
  ctx.font = `bold ${fs}px "Noto Sans Devanagari"`; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  // auto-wrap any line wider than maxW at the space nearest the middle (never inside *keyword*)
  const maxW = 900 * s;
  const prot = text.replace(/\*([^*]+)\*/g, (m0, k) => '*' + k.replace(/ /g, '\u00a0') + '*');
  const lines = [];
  for (const ln of prot.split('\n')) {
    if (ctx.measureText(ln.replace(/\*/g, '')).width <= maxW) { lines.push(ln); continue; }
    const sp = [...ln.matchAll(/ /g)].map((m) => m.index);
    if (!sp.length) { lines.push(ln); continue; }
    const mid = ln.length / 2; const cut = sp.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a));
    lines.push(ln.slice(0, cut), ln.slice(cut + 1));
  }
  const lh = fs * 1.32;
  const y0 = h * y - (lines.length - 1) * lh / 2;
  lines.forEach((ln, li) => {
    const parts = []; const re = /\*([^*]+)\*/g; let last = 0, m;
    while ((m = re.exec(ln))) { if (m.index > last) parts.push([ln.slice(last, m.index), false]); parts.push([m[1], true]); last = m.index + m[0].length; }
    if (last < ln.length) parts.push([ln.slice(last), false]);
    const widths = parts.map(([tx]) => ctx.measureText(tx).width);
    const tot = widths.reduce((a, b) => a + b, 0);
    let x = w / 2 - tot / 2; const yy = y0 + li * lh;
    parts.forEach(([tx, isKey], i) => {
      ctx.textAlign = 'left';
      ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 10 * s; ctx.shadowOffsetY = 3 * s;
      ctx.strokeStyle = 'rgba(12,8,6,0.92)'; ctx.lineWidth = 11 * s; ctx.strokeText(tx, x, yy);
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = isKey ? key : '#ffffff'; ctx.fillText(tx, x, yy);
      x += widths[i];
    });
  });
  ctx.restore();
}

// Film grain light enough for phone viewing.
export function grain(ctx, w, h, t, a = 0.05) {
  ctx.save();
  const n = 900; const s = w / 1080;
  for (let i = 0; i < n; i++) {
    const x = hash(i * 3.1 + Math.floor(t * 24) * 7.7) * w, y = hash(i * 5.3 + Math.floor(t * 24) * 3.3) * h;
    ctx.fillStyle = hash(i + Math.floor(t * 24)) > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 1.4})`;
    ctx.fillRect(x, y, 2 * s, 2 * s);
  }
  ctx.restore();
}
