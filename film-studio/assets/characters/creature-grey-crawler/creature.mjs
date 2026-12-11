// Boring reel v2.1 creature: grey, too long, face down when it crawls, elbows and knees bending the wrong way,
// one dim glowing eye, wet hair. Cartoon house style (dark outline, flat fills, soft rim). Always one consistent design.
import { ellipse, fillStroke, mulberry32, noise1, lerp } from '../../kit/core.mjs';
import { ghoulHead } from '../ghoul-under-bed/ghoul.mjs';

const OUT = '#07070a', SK = '#9a9f98', SK_D = '#6a6f6a', SK_DD = '#2c302e', HAIR = '#050407', RAG = '#a7aca8';

// organic tapered limb a -> b (optionally curved through c): bony, skin flat grey, shaded on the far side, thin dark outline
function taper(x, a, b, w0, w1, col, bend = 0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], Lh = Math.hypot(dx, dy) || 1, nx = -dy / Lh, ny = dx / Lh;
  const m = [(a[0] + b[0]) / 2 + nx * bend, (a[1] + b[1]) / 2 + ny * bend], wm = (w0 + w1) / 2 * 0.82; // thinner mid-shaft = bony
  x.beginPath(); x.moveTo(a[0] + nx * w0 / 2, a[1] + ny * w0 / 2); x.quadraticCurveTo(m[0] + nx * wm / 2, m[1] + ny * wm / 2, b[0] + nx * w1 / 2, b[1] + ny * w1 / 2);
  x.lineTo(b[0] - nx * w1 / 2, b[1] - ny * w1 / 2); x.quadraticCurveTo(m[0] - nx * wm / 2, m[1] - ny * wm / 2, a[0] - nx * w0 / 2, a[1] - ny * w0 / 2); x.closePath();
  const g = x.createLinearGradient(a[0] + nx * w0 / 2, a[1] + ny * w0 / 2, a[0] - nx * w0 / 2, a[1] - ny * w0 / 2); g.addColorStop(0, col); g.addColorStop(0.55, col); g.addColorStop(1, SK_DD);
  fillStroke(x, g, OUT, 4);
}
function limb(x, pts, w, col = SK) { for (let i = 0; i < pts.length - 1; i++) taper(x, pts[i], pts[i + 1], w, w * 0.85, col); }
// two-segment limb with a bony joint: a -> j -> b
function arm2(x, a, j, b, w0, w1, col = SK) {
  taper(x, a, j, w0, w0 * 0.7, col, 6); taper(x, j, b, w0 * 0.72, w1 * 0.6, col, -6);
  ellipse(x, j[0], j[1], w0 * 0.42, w0 * 0.38); x.fillStyle = col; x.fill();
  x.strokeStyle = 'rgba(15,18,20,0.55)'; x.lineWidth = 2; for (const o of [-4, 0, 4]) { x.beginPath(); x.moveTo(j[0] - 7, j[1] + o); x.quadraticCurveTo(j[0], j[1] + o - 3, j[0] + 7, j[1] + o); x.stroke(); }
}
// long-fingered hand: wrist at p, fingers fanning along angle a
function hand(x, p, a, s = 1, spread = 0.3, curl = 0) {
  x.save(); x.translate(p[0], p[1]); x.rotate(a); x.scale(s, s);
  const tips = [];
  for (let k = 0; k < 5; k++) {
    const fa = (k - 2) * spread; let px = 34, py = (k - 2) * 11; const pts = [[px, py]]; let ang = fa;
    for (const l of k === 0 ? [30, 24] : [46, 38, 30]) { px += Math.cos(ang) * l; py += Math.sin(ang) * l; pts.push([px, py]); ang += curl; }
    x.beginPath(); x.moveTo(...pts[0]); for (const q of pts.slice(1)) x.lineTo(...q); x.lineCap = 'round'; x.lineJoin = 'round';
    x.lineWidth = 16; x.strokeStyle = OUT; x.stroke(); x.lineWidth = 10; x.strokeStyle = SK; x.stroke();
    tips.push([pts[pts.length - 1], ang]);
  }
  for (const [e, ang] of tips) { x.save(); x.translate(e[0], e[1]); x.rotate(ang); x.beginPath(); x.moveTo(-4, -6); x.lineTo(14, -1); x.lineTo(14, 2); x.lineTo(-4, 6); x.closePath(); x.fillStyle = '#1c150e'; x.fill(); x.restore(); }
  x.beginPath(); x.moveTo(-8, -18); x.bezierCurveTo(14, -36, 44, -34, 50, -14); x.bezierCurveTo(54, 6, 48, 26, 40, 30); x.bezierCurveTo(20, 36, 0, 28, -8, 18); x.closePath(); fillStroke(x, SK, OUT, 5);
  x.strokeStyle = 'rgba(20,24,26,0.3)'; x.lineWidth = 3; x.beginPath(); x.moveTo(8, 22); x.quadraticCurveTo(24, 8, 22, -20); x.stroke();
  x.restore();
}
function eyeGlow(x, ex, ey, r, a, red = 0) {
  if (a <= 0.01) return;
  const c = red > 0 ? `${lerp(230, 255, red)},${lerp(235, 60, red)},${lerp(225, 50, red)}` : '230,235,225';
  const g = x.createRadialGradient(ex, ey, 1, ex, ey, r * 5); g.addColorStop(0, `rgba(${c},${0.55 * a})`); g.addColorStop(1, `rgba(${c},0)`);
  x.fillStyle = g; ellipse(x, ex, ey, r * 5, r * 5); x.fill();
  ellipse(x, ex, ey, r, r * 0.8); x.fillStyle = `rgba(${c},${a})`; x.fill(); ellipse(x, ex, ey, r * 0.25, r * 0.3); x.fillStyle = `rgba(0,0,0,${a})`; x.fill();
}
const tw = (t, k, amt) => noise1(t * 3.1 + k * 7.3, 50 + k) * amt; // idle twitch

// FACE-DOWN CRAWL, side view (moving right): body low and level, head hanging face down at the front, hair to the floor,
// elbows and knees jutting up above the back (wrong way). origin = floor under the middle of the body. o: { t, stride, eye, red }
export function creatureCrawl(x, o = {}) {
  const t = o.t || 0, st = Math.sin((o.stride ?? t * 1.6) * Math.PI), tw2 = (k, a) => tw(t, k, a);
  const hip = [-190, -300 + 6 * st], sh = [170, -330 - 6 * st];
  // far limbs (darker)
  arm2(x, [hip[0] + 10, hip[1] - 10], [-120 + tw2(1, 10), -610 + 30 * st], [-60, 0], 40, 30, SK_D);
  arm2(x, [sh[0] - 10, sh[1] - 12], [240 + tw2(2, 10), -620 - 30 * st], [410, 0], 38, 28, SK_D);
  hand(x, [-60, -12], 0.15, 0.75, 0.22, 0.1); hand(x, [410, -14], 0.1, 0.85, 0.26, 0.12);
  // torso: long, thin, arched, spine bumps
  x.beginPath(); x.moveTo(hip[0] - 40, hip[1] + 20); x.bezierCurveTo(-120, -420, 80, -430, sh[0] + 40, sh[1] - 10); x.lineTo(sh[0] + 30, sh[1] + 50); x.bezierCurveTo(60, -250, -80, -230, hip[0] - 30, hip[1] + 60); x.closePath();
  let g = x.createLinearGradient(0, -420, 0, -220); g.addColorStop(0, '#a4abad'); g.addColorStop(0.5, SK); g.addColorStop(1, SK_DD); fillStroke(x, g, OUT, 7);
  for (let i = 0; i < 9; i++) { const u = i / 8, px = lerp(hip[0], sh[0], u), py = -380 - 30 * Math.sin(u * Math.PI); ellipse(x, px, py + 6, 11, 8); x.fillStyle = '#b9c0c2'; x.fill(); x.strokeStyle = OUT; x.lineWidth = 2.5; x.stroke(); }
  x.strokeStyle = 'rgba(20,24,26,0.45)'; x.lineWidth = 4; for (let i = 0; i < 5; i++) { const px = 20 + i * 28; x.beginPath(); x.moveTo(px, -370); x.quadraticCurveTo(px + 14, -320, px + 4, -275); x.stroke(); }
  // near limbs
  arm2(x, hip, [-210 + tw2(3, 12), -640 - 30 * st], [-380, 0], 46, 34);
  hand(x, [-380, -12], Math.PI - 0.15, 0.85, 0.22, -0.1);
  arm2(x, sh, [300 + tw2(4, 12), -650 + 30 * st], [520, 0], 42, 30);
  hand(x, [520, -14], 0.12, 1.0, 0.28, 0.14);
  // neck dropping to the head that hangs face down; hair curtain to the floor
  limb(x, [[sh[0] + 20, sh[1] + 10], [sh[0] + 90, sh[1] + 70], [sh[0] + 110, sh[1] + 150]], 34);
  const hx = sh[0] + 115, hy = sh[1] + 200;
  ellipse(x, hx, hy, 74, 86); x.fillStyle = HAIR; x.fill(); x.strokeStyle = OUT; x.lineWidth = 4; x.stroke();
  const r = mulberry32(21); x.strokeStyle = HAIR; x.lineCap = 'round';
  for (let i = 0; i < 24; i++) { const u = i / 23, sx = hx - 70 + u * 140, ex = sx + (u - 0.5) * 120 + noise1(t * 0.8 + i, 31) * 14; x.lineWidth = 8 + r() * 9; x.beginPath(); x.moveTo(sx, hy - 20); x.bezierCurveTo(sx, hy + 80, ex, hy + 150, ex + (r() - 0.5) * 30, -4 - r() * 14); x.stroke(); }
  x.strokeStyle = 'rgba(160,175,215,0.25)'; x.lineWidth = 2.5; for (let i = 0; i < 8; i++) { const sx = hx - 50 + i * 14; x.beginPath(); x.moveTo(sx, hy - 40); x.bezierCurveTo(sx, hy + 60, sx + (i - 4) * 12, hy + 130, sx + (i - 4) * 16, -10); x.stroke(); }
  eyeGlow(x, hx + 30, hy + 60, 9, o.eye ?? 0.85, o.red || 0); // one dim eye through the hair, looking ahead
}

// STANDING at full height (taller than the almirah), front-on: knees bowed outward, arms hanging past the knees,
// head tilted, wet hair over the face, one eye. origin = between the feet on the floor; ~1280 tall at scale 1. o: { t, eye, red, lean }
export function creatureStand(x, o = {}) {
  const t = o.t || 0, lean = o.lean ?? 0.05;
  x.save(); x.rotate(lean * 0.3);
  for (const sd of [-1, 1]) arm2(x, [sd * 50, -560], [sd * (190 + tw(t, 8 + sd, 8)), -290], [sd * 70, -20], 48, 36, SK_D);
  for (const sd of [-1, 1]) { x.save(); x.translate(sd * 70, -10); x.scale(sd, 1); x.beginPath(); x.moveTo(-10, -22); x.quadraticCurveTo(70, -30, 110, 0); x.quadraticCurveTo(60, 12, -10, 10); x.closePath(); fillStroke(x, SK_D, OUT, 5); x.restore(); }
  // torso, hunched; ragged grey shift with a jagged hem
  x.beginPath(); x.moveTo(-70, -560); x.bezierCurveTo(-80, -720, -120, -900, -110, -1010); x.quadraticCurveTo(0, -1050, 118, -1015); x.bezierCurveTo(120, -900, 80, -720, 70, -560); x.closePath();
  let g = x.createLinearGradient(-120, 0, 120, 0); g.addColorStop(0, SK_DD); g.addColorStop(0.55, SK); g.addColorStop(1, SK_DD); fillStroke(x, g, OUT, 7);
  x.beginPath(); x.moveTo(-112, -1000); x.quadraticCurveTo(0, -1040, 120, -1005); x.lineTo(104, -720);
  const r = mulberry32(17); for (let i = 0; i <= 10; i++) { const hx = 104 - i * 21, hy = -500 + (i % 2 ? -70 : 0) - r() * 40 + noise1(t * 0.7 + i, 33) * 10; x.lineTo(hx, hy); }
  x.lineTo(-108, -720); x.closePath(); g = x.createLinearGradient(-120, 0, 120, 0); g.addColorStop(0, '#5b605e'); g.addColorStop(0.5, RAG); g.addColorStop(1, '#4b504e'); fillStroke(x, g, OUT, 5);
  x.strokeStyle = 'rgba(30,32,30,0.3)'; x.lineWidth = 3; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(-60 + i * 30, -990); x.quadraticCurveTo(-70 + i * 32, -760, -64 + i * 31, -560); x.stroke(); }
  // arms hanging past the knees, elbows bent out and back
  for (const sd of [-1, 1]) { const hd = [sd * (165 + tw(t, 14 + sd, 14)), -400]; arm2(x, [sd * 105, -990], [sd * (235 + tw(t, 12 + sd, 10)), -740], hd, 40, 32); hand(x, hd, Math.PI / 2 - sd * 0.1, 1.1, 0.16, 0.22 + 0.12 * Math.sin(t * 2 + sd)); }
  // long neck, head tilted
  limb(x, [[0, -1000], [8, -1060], [14, -1110]], 40);
  x.save(); x.translate(14, -1190); x.scale(0.78, 0.78); ghoulHead(x, { t, eye: 0, mouth: 0.4, part: 0.55, glow: 0, tilt: 0.3 + tw(t, 20, 0.05), hairLen: 640 }); x.restore();
  const a = 0.3, ex = 14 + 0.78 * (40 * Math.cos(a) - 10 * Math.sin(a)), ey = -1190 + 0.78 * (40 * Math.sin(a) + 10 * Math.cos(a));
  eyeGlow(x, ex, ey, 11, o.eye ?? 0.9, o.red || 0);
  x.restore();
}

// FACE close (under the bed, the mimic): ghoulHead in grey with a dim eye; red lift optional. origin = face centre
export function creatureFace(x, o = {}) {
  ghoulHead(x, { t: o.t || 0, eye: o.eye ?? 1, mouth: o.mouth ?? 0.3, part: o.part ?? 0.78, glow: o.glow ?? 0.6, look: o.look || [0, 0], hairLen: o.hairLen ?? 320, tilt: o.tilt ?? 0.08 });
}
// a single bony arm with its long-fingered hand: shoulder a -> elbow j -> wrist b, fingers along angle ha
export function creatureArm(x, { a, j, b, ha = -1.6, w = 40, s = 1, spread = 0.28, curl = 0.35 }) {
  arm2(x, a, j, b, w, w * 0.7); hand(x, b, ha, s, spread, curl);
}

// HURT: the chalisa hits it. Front-on, fold 0 = standing at full height (like creatureStand), fold 1 = folded to a low crouch
// on the floor; clutch 0..1 brings both hands up to its head; recoil tips the head back. origin = between the feet on the floor.
export function creatureHurt(x, o = {}) {
  const t = o.t || 0, f = Math.max(0, Math.min(1, o.fold || 0)), c = Math.max(0, Math.min(1, o.clutch || 0)), rc = o.recoil || 0;
  const hipY = lerp(-560, -250, f), shY = lerp(-1000, -470, f), shX = lerp(0, 40, f), headY = lerp(-1190, -560, f) - 40 * rc, headX = lerp(14, 90, f);
  // legs: knees bowed outward, spreading wider as it folds
  for (const sd of [-1, 1]) arm2(x, [sd * 50, hipY], [sd * lerp(190, 300, f), lerp(-290, -170, f)], [sd * lerp(70, 150, f), -20], 48, 36, SK_D);
  for (const sd of [-1, 1]) { x.save(); x.translate(sd * lerp(70, 150, f), -10); x.scale(sd, 1); x.beginPath(); x.moveTo(-10, -22); x.quadraticCurveTo(70, -30, 110, 0); x.quadraticCurveTo(60, 12, -10, 10); x.closePath(); fillStroke(x, SK_D, OUT, 5); x.restore(); }
  // torso + rag, bending over as it folds
  x.beginPath(); x.moveTo(-70, hipY); x.bezierCurveTo(-80, lerp(hipY, shY, 0.4), shX - 120, lerp(hipY, shY, 0.8), shX - 110, shY);
  x.quadraticCurveTo(shX, shY - 40, shX + 118, shY - 5); x.bezierCurveTo(shX + 120, lerp(hipY, shY, 0.8), 80, lerp(hipY, shY, 0.4), 70, hipY); x.closePath();
  let g = x.createLinearGradient(-120, 0, 120, 0); g.addColorStop(0, SK_DD); g.addColorStop(0.55, SK); g.addColorStop(1, SK_DD); fillStroke(x, g, OUT, 7);
  x.beginPath(); x.moveTo(shX - 112, shY + 10); x.quadraticCurveTo(shX, shY - 30, shX + 120, shY + 5); x.lineTo(104, hipY - 160 * (1 - f));
  const r = mulberry32(17); for (let i = 0; i <= 10; i++) { const hx = 104 - i * 21, hy = hipY + 60 + (i % 2 ? -70 : 0) - r() * 40 + noise1(t * 0.7 + i, 33) * 10; x.lineTo(hx, hy); }
  x.lineTo(-108, hipY - 160 * (1 - f)); x.closePath(); g = x.createLinearGradient(-120, 0, 120, 0); g.addColorStop(0, '#5b605e'); g.addColorStop(0.5, RAG); g.addColorStop(1, '#4b504e'); fillStroke(x, g, OUT, 5);
  // neck + head (drawn before the arms so the hands clutch over it)
  limb(x, [[shX, shY], [lerp(shX, headX, 0.5), (shY + headY) / 2 + 40], [headX, headY + 80]], 40);
  x.save(); x.translate(headX, headY); x.scale(0.78, 0.78); ghoulHead(x, { t, eye: 0, mouth: 0.4 + 0.5 * c, part: 0.55, glow: 0, tilt: lerp(0.3, -0.2, rc) + tw(t, 20, 0.05) + 0.25 * f, hairLen: lerp(640, 420, f) }); x.restore();
  eyeGlow(x, headX + 30, headY + 16, 11, o.eye ?? 0.9, o.red || 0);
  // arms: hanging past the knees -> up and clutching both sides of the head, elbows flared out
  for (const sd of [-1, 1]) {
    const s0 = [shX + sd * 105, shY + 10];
    const hang = [sd * (165 + tw(t, 14 + sd, 14)), lerp(-400, -60, f)], grip = [headX + sd * 95, headY - 20 + noise1(t * 22, 70 + sd) * 8 * c];
    const hd = [lerp(hang[0], grip[0], c), lerp(hang[1], grip[1], c)];
    const el = [lerp(sd * (235 + tw(t, 12 + sd, 10)), shX + sd * 300, c), lerp(lerp(-740, -330, f), headY + 140, c)];
    arm2(x, s0, el, hd, 40, 32);
    hand(x, hd, lerp(Math.PI / 2 - sd * 0.1, sd > 0 ? Math.PI + 0.6 : -0.6, c), 1.1, lerp(0.16, 0.3, c), lerp(0.22, 0.5, c));
  }
}
