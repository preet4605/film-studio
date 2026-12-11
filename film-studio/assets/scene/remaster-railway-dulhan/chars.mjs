// chars.mjs: cyclist (side/front/rear rigs), dulhan, groom in sehra, face close-ups, wedding card, train.
import { createCanvas, clamp, lerp, hash, noise, rgba, glowAt, text, W0 } from './lib.mjs';
const FS = new URL('../../..', import.meta.url).pathname.replace(/\/$/, '');
const { drawToon, CAST } = await import(FS + '/assets/kits/remake-toon/toon.mjs');

const DARK = '#04070b';
// his identity: a dark woollen topi with a pom-pom and a mustard muffler whose tail streams behind him
export const MUFF = [176, 128, 40];
export function mufflerTail(ctx, nx, ny, dir, ph, w, len = 0.55, a = 1) {
  // y-up rig units; dir = -1 streams toward -x
  const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([nx + dir * u * len, ny - 0.02 - u * 0.05 + Math.sin(ph * 1.7 - u * 5) * 0.035 * u]); }
  ctx.strokeStyle = rgba(MUFF, 0.85 * a); ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) { ctx.lineWidth = w * (1 - i / 8 * 0.45); ctx.beginPath(); ctx.moveTo(...pts[i]); ctx.lineTo(...pts[i + 1]); ctx.stroke(); }
  ctx.fillStyle = rgba(MUFF, 0.8 * a); const e = pts[8]; for (let k = 0; k < 3; k++) { ctx.fillRect(e[0] + dir * 0.005, e[1] - w * 0.5 + k * w * 0.35, dir * 0.05, w * 0.12); }
}
// two-bone IK, y-up; dir +1 bends toward +x side of the hip->foot line's "forward" (knees), -1 elbows
export function ik(h, f, a, b, dir) {
  const dx = f[0] - h[0], dy = f[1] - h[1]; let d = Math.hypot(dx, dy); d = Math.min(d, a + b - 1e-4);
  const th = Math.atan2(dy, dx); const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  return [h[0] + a * Math.cos(th + dir * al), h[1] + a * Math.sin(th + dir * al)];
}
export function L(ctx, pts, w) { ctx.lineWidth = w; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); }
export function C(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }

// ---------- cyclist, side view ----------
export const RIG = { rw: 0.34, rear: [-0.52, 0.34], front: [0.53, 0.34], bb: [-0.04, 0.3], crank: 0.17, thigh: 0.46, shin: 0.46, uarm: 0.33, farm: 0.31 };
export function cyclistPose(ph, lean = 0) {
  const R = RIG; const hip = [-0.22, 1.0 + Math.sin(ph * 2) * 0.008];
  const sh = [hip[0] + Math.cos(1.25 - lean) * 0.5, hip[1] + Math.sin(1.25 - lean) * 0.5];
  const head = [sh[0] + 0.07 + lean * 0.08, sh[1] + 0.17 - lean * 0.04];
  const hand = [0.37, 1.07];
  const legs = [0, Math.PI].map((o) => { const a = -(ph + o); const ped = [R.bb[0] + R.crank * Math.cos(a), R.bb[1] + R.crank * Math.sin(a)]; const foot = [ped[0], ped[1] + 0.02]; return { ped, knee: ik(hip, foot, R.thigh, R.shin, +1), foot }; });
  const elbow = ik(sh, hand, R.uarm, R.farm, -1);
  return { hip, sh, head, hand, legs, elbow };
}
export function cyclistSide(ctx, x, y, ppm, o = {}) {
  const { ph = 0, scroll = 0, facing = 1, rim = [140, 190, 205], rimA = 0.85, rimOff = [-0.012, 0.012], lean = 0, card = true, lampOn = 1, fill = DARK, rider = true } = o;
  const R = RIG; const P = cyclistPose(ph, lean);
  ctx.save(); ctx.translate(x, y); ctx.scale(facing * ppm, -ppm); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const pass = (col, off, grow) => {
    ctx.save(); ctx.translate(off[0], off[1]); ctx.strokeStyle = col; ctx.fillStyle = col;
    const far = P.legs[1], near = P.legs[0];
    // far leg + far crank
    if (rider) L(ctx, [P.hip, far.knee, far.foot], 0.11 + grow); L(ctx, [R.bb, far.ped], 0.025 + grow);
    // wheels
    for (const w of [R.rear, R.front]) {
      ctx.lineWidth = 0.035 + grow; ctx.beginPath(); ctx.arc(w[0], w[1], R.rw, 0, 7); ctx.stroke();
      const an = -scroll / R.rw; ctx.lineWidth = 0.006 + grow * 0.3;
      for (let i = 0; i < 12; i++) { const a = an + (i * Math.PI) / 6; ctx.beginPath(); ctx.moveTo(w[0], w[1]); ctx.lineTo(w[0] + Math.cos(a) * R.rw, w[1] + Math.sin(a) * R.rw); ctx.stroke(); }
      C(ctx, w[0], w[1], 0.03 + grow);
    }
    // frame
    const seat = [-0.25, 0.93], headT = [0.42, 0.95], bar = [0.40, 1.08];
    L(ctx, [R.rear, R.bb, seat, R.rear], 0.03 + grow); L(ctx, [seat, headT, R.front], 0.03 + grow); L(ctx, [R.bb, headT], 0.03 + grow); L(ctx, [headT, bar, [0.34, 1.08]], 0.03 + grow);
    L(ctx, [[-0.33, 0.95], [-0.16, 0.95]], 0.05 + grow); // saddle
    // carrier + basket + lamp
    L(ctx, [[-0.25, 0.78], [-0.75, 0.78], R.rear], 0.02 + grow);
    ctx.fillRect(0.5 - grow, 0.74 - grow, 0.26 + 2 * grow, 0.2 + 2 * grow);
    ctx.fillRect(0.6 - grow, 0.82 - grow, 0.07 + 2 * grow, 0.07 + 2 * grow);
    // torso, head
    if (rider) { L(ctx, [P.hip, P.sh], 0.24 + grow);
    C(ctx, P.head[0], P.head[1], 0.115 + grow);
    ctx.beginPath(); ctx.ellipse(P.head[0] - 0.01, P.head[1] + 0.045, 0.125 + grow, 0.105 + grow, -0.2, 0, Math.PI); ctx.fill(); // topi
    C(ctx, P.head[0] - 0.04, P.head[1] + 0.165, 0.04 + grow); } // pom-pom
    // near leg, near arm
    if (rider) L(ctx, [P.hip, near.knee, near.foot], 0.12 + grow); L(ctx, [R.bb, near.ped], 0.025 + grow); L(ctx, [[near.ped[0] - 0.06, near.ped[1]], [near.ped[0] + 0.06, near.ped[1]]], 0.035 + grow);
    if (rider) L(ctx, [P.sh, P.elbow, P.hand], 0.075 + grow);
    ctx.restore();
  };
  pass(rgba(rim, rimA), rimOff, 0.006);
  pass(fill, [0, 0], 0);
  if (rider) { const nk = [lerp(P.sh[0], P.head[0], 0.55), lerp(P.sh[1], P.head[1], 0.55)]; ctx.save(); ctx.strokeStyle = rgba(MUFF, 0.9); ctx.lineWidth = 0.075; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(nk[0] - 0.07, nk[1]); ctx.lineTo(nk[0] + 0.07, nk[1] + 0.01); ctx.stroke(); mufflerTail(ctx, nk[0] - 0.05, nk[1], -1, ph + scroll, 0.06, 0.45 + 0.15 * clamp(Math.abs(scroll) * 0.02, 0, 1)); ctx.restore(); }
  if (card) { ctx.fillStyle = '#7a1d1d'; ctx.save(); ctx.translate(0.6, 0.96); ctx.rotate(0.15); ctx.fillRect(0, 0, 0.1, 0.06); ctx.fillStyle = '#c9963a'; ctx.fillRect(0.01, 0.025, 0.08, 0.008); ctx.restore(); }
  ctx.restore();
  // lamp position in screen space
  const lx = x + facing * 0.635 * ppm, ly = y - 0.855 * ppm;
  return { lamp: [lx, ly], head: [x + facing * P.head[0] * ppm, y - P.head[1] * ppm] };
}

// ---------- cyclist, front (toward camera) and rear ----------
export function cyclistFront(ctx, x, y, ppm, o = {}) {
  const { ph = 0, rear = false, rim = [140, 190, 205], rimA = 0.8, fill = DARK, lean = 0.1, sehra = false, t = 0, noHead = false } = o;
  ctx.save(); ctx.translate(x, y); ctx.scale(ppm, -ppm); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const kneeL = 0.78 + 0.13 * Math.sin(ph), kneeR = 0.78 + 0.13 * Math.sin(ph + Math.PI);
  const footL = 0.2 + 0.15 * Math.sin(ph - 0.6), footR = 0.2 + 0.15 * Math.sin(ph + Math.PI - 0.6);
  const sway = Math.sin(ph) * 0.02;
  const pass = (col, grow, ox) => {
    ctx.save(); ctx.translate(ox, 0); ctx.strokeStyle = col; ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, 0.34, 0.045 + grow, 0.34 + grow, 0, 0, 7); ctx.fill();
    L(ctx, [[0, 0.34], [0, 0.95]], 0.04 + grow);
    // legs
    L(ctx, [[-0.12 + sway, 1.0], [-0.2, kneeL], [-0.14, footL]], 0.12 + grow);
    L(ctx, [[0.12 + sway, 1.0], [0.2, kneeR], [0.14, footR]], 0.12 + grow);
    // torso
    ctx.beginPath(); ctx.moveTo(-0.17 - grow + sway, 0.98); ctx.lineTo(0.17 + grow + sway, 0.98); ctx.lineTo(0.24 + grow + sway, 1.46 + grow); ctx.lineTo(-0.24 - grow + sway, 1.46 + grow); ctx.closePath(); ctx.fill();
    // arms to bars
    L(ctx, [[-0.22 + sway, 1.42], [-0.3, 1.22], [-0.3, 1.06]], 0.07 + grow); L(ctx, [[0.22 + sway, 1.42], [0.3, 1.22], [0.3, 1.06]], 0.07 + grow);
    L(ctx, [[-0.33, 1.06], [0.33, 1.06]], 0.035 + grow);
    // head
    if (!noHead) C(ctx, sway * 1.5, 1.62 - lean * 0.1, 0.12 + grow);
    if (!sehra && !noHead) { ctx.beginPath(); ctx.ellipse(sway * 1.5, 1.66 - lean * 0.1, 0.13 + grow, 0.11 + grow, 0, 0, Math.PI); ctx.fill(); C(ctx, sway * 1.5, 1.79 - lean * 0.1, 0.042 + grow); }
    if (!rear) { ctx.fillRect(-0.06 - grow, 0.8 - grow, 0.12 + 2 * grow, 0.1 + 2 * grow); }
    ctx.restore();
  };
  pass(rgba(rim, rimA), 0.012, -0.008); pass(fill, 0, 0);
  if (sehra) groomHead(ctx, sway * 1.5, 1.62, t, 1);
  else if (!noHead) { ctx.strokeStyle = rgba(MUFF, 0.9); ctx.lineWidth = 0.07; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-0.1 + sway, 1.49); ctx.lineTo(0.1 + sway, 1.5); ctx.stroke(); ctx.lineWidth = 0.055; ctx.beginPath(); ctx.moveTo(0.06 + sway, 1.49); ctx.quadraticCurveTo(0.2 + Math.sin(ph * 1.7) * 0.05, 1.42, 0.26 + Math.sin(ph * 1.7 + 1) * 0.06, 1.3); ctx.stroke(); }
  ctx.restore();
  if (rear) { glowAt(ctx, x, y - 0.55 * ppm, 0.25 * ppm, [255, 40, 30], 0.5); ctx.fillStyle = '#ff3a2a'; ctx.fillRect(x - 0.03 * ppm, y - 0.58 * ppm, 0.06 * ppm, 0.04 * ppm); }
  return { lamp: [x, y - 0.85 * ppm], head: [x, y - 1.62 * ppm] };
}

// ---------- dulhan ----------
const RED = [150, 14, 24], RED2 = [190, 24, 34], GOLD = [214, 168, 70];
export function dulhan(ctx, x, y, ppm, o = {}) {
  const { view = 'front', t = 0, wind = 1, windDir = 1, eyes = 0, rim = [150, 200, 215], rimA = 0.75, rimSide = -1, lit = 0.25, backGlow = 0, float = 0, turn = 0, veilLift = 0, dupatta = true } = o;
  ctx.save(); ctx.translate(x, y - float * ppm); ctx.scale(ppm, -ppm); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (backGlow > 0) { ctx.save(); ctx.scale(1, -1); glowAt(ctx, 0, -1.0, 1.6, [255, 230, 190], backGlow); ctx.restore(); }
  const R = (k) => `rgb(${Math.round(RED[0] * k)},${Math.round(RED[1] * k)},${Math.round(RED[2] * k)})`;
  const k = 0.25 + lit * 0.75;
  const hem = (sd) => [];
  const skirt = (grow) => {
    ctx.beginPath(); ctx.moveTo(-0.15 - grow, 1.02);
    const n = 14; const pts = [];
    for (let i = 0; i <= n; i++) { const u = i / n; const xx = lerp(-0.5, 0.5, u); const yy = 0.02 + Math.sin(t * 3.2 + u * 9) * 0.025 * wind + Math.sin(t * 1.3 + u * 3) * 0.015; pts.push([xx * (1 + grow * 2) + Math.sin(t * 2 + u * 4) * 0.03 * wind * windDir, yy - grow]); }
    ctx.bezierCurveTo(-0.28 - grow, 0.7, -0.45 - grow, 0.3, pts[0][0], pts[0][1]);
    pts.forEach((p) => ctx.lineTo(p[0], p[1]));
    ctx.bezierCurveTo(0.45 + grow, 0.3, 0.28 + grow, 0.7, 0.15 + grow, 1.02); ctx.closePath(); ctx.fill();
  };
  const torso = (grow) => { ctx.beginPath(); ctx.moveTo(-0.15 - grow, 1.0); ctx.lineTo(0.15 + grow, 1.0); ctx.lineTo(0.2 + grow, 1.37 + grow); ctx.lineTo(-0.2 - grow, 1.37 + grow); ctx.closePath(); ctx.fill(); };
  const veil = (grow) => {
    const lift = veilLift * 0.22;
    ctx.beginPath(); ctx.moveTo(0, 1.70 + grow); ctx.bezierCurveTo(0.2 + grow, 1.69, 0.27 + grow, 1.4, 0.3 + grow, 1.12 - grow);
    ctx.lineTo(-0.3 - grow, 1.12 - grow); ctx.bezierCurveTo(-0.27 - grow, 1.4, -0.2 - grow, 1.69, 0, 1.70 + grow); ctx.closePath(); ctx.fill();
  };
  const dupPts = () => {
    const n = 14; const top = [], bot = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n; const wv = (Math.sin(t * 4.2 - u * 6) * 0.07 * wind + Math.sin(t * 1.9 - u * 3) * 0.04) * u;
      const bx = windDir * (0.1 + u * (0.25 + 0.75 * wind)), by = 1.6 - u * (0.5 + (1.2 - wind) * 0.55) + wv;
      const w = 0.1 + 0.26 * u;
      top.push([bx, by + w * 0.35]); bot.push([bx - windDir * 0.03 * u, by - w * 0.65]);
    }
    return [top, bot];
  };
  const dup = (grow) => {
    if (!dupatta) return;
    const [top, bot] = dupPts();
    ctx.beginPath(); ctx.moveTo(windDir * 0.02, 1.66 + grow); top.forEach((p) => ctx.lineTo(p[0], p[1] + grow)); [...bot].reverse().forEach((p) => ctx.lineTo(p[0], p[1] - grow)); ctx.lineTo(windDir * 0.12, 1.3); ctx.closePath(); ctx.fill();
  };
  // rim pass
  ctx.save(); ctx.translate(rimSide * 0.015, 0.008); ctx.fillStyle = rgba(rim, rimA); skirt(0.012); torso(0.012); veil(0.012); dup(0.012); ctx.restore();
  // body
  ctx.fillStyle = R(k * 0.75); skirt(0);
  // lehenga gold border + shading
  ctx.strokeStyle = rgba(GOLD, 0.35 * k + 0.1); ctx.lineWidth = 0.025; ctx.beginPath(); ctx.moveTo(-0.46, 0.1); ctx.quadraticCurveTo(0, 0.05 + Math.sin(t * 3.2) * 0.02, 0.46, 0.1); ctx.stroke();
  ctx.strokeStyle = rgba(GOLD, 0.2 * k); ctx.lineWidth = 0.008; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 0.04, 0.98); ctx.lineTo(i * 0.13, 0.12); ctx.stroke(); }
  ctx.fillStyle = R(k * 0.6); torso(0);
  ctx.fillStyle = R(k * 0.9); dup(0);
  ctx.strokeStyle = rgba(GOLD, 0.3 * k + 0.1); ctx.lineWidth = 0.012; // dupatta border
  if (dupatta) { const [top, bot] = dupPts(); ctx.beginPath(); bot.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); ctx.strokeStyle = rgba(RED2, 0.5 * k); ctx.lineWidth = 0.006; for (let j = 1; j < 4; j++) { ctx.beginPath(); top.forEach((p, i) => { const q = bot[i]; const x = lerp(p[0], q[0], j / 4), y = lerp(p[1], q[1], j / 4); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); } }
  ctx.fillStyle = R(k * 1.05); veil(0);
  if (view === 'front') {
    // face hole: darkness under the veil
    { const fg = ctx.createRadialGradient(0, 1.48, 0.01, 0, 1.48, 0.17); fg.addColorStop(0, 'rgba(2,1,2,0.9)'); fg.addColorStop(1, 'rgba(2,1,2,0)'); ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(0, 1.48, 0.17, 0.2, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = rgba(GOLD, 0.5 * k + 0.2); C(ctx, 0, 1.63, 0.012); // maang tikka
  }
  ctx.restore();
  if (eyes > 0 && view === 'front') {
    const ey = y - (1.5 + veilLift * 0.03 - float) * ppm;
    for (const sd of [-1, 1]) { glowAt(ctx, x + sd * 0.033 * ppm, ey, Math.max(6, 0.04 * ppm), [255, 30, 20], 0.55 * eyes); ctx.fillStyle = `rgba(255,200,185,${eyes})`; ctx.beginPath(); ctx.ellipse(x + sd * 0.033 * ppm, ey, Math.max(1.2, 0.008 * ppm), Math.max(0.8, 0.0035 * ppm), 0, 0, 7); ctx.fill(); }
  }
  return { head: [x, y - (1.5 - float) * ppm] };
}

// backward feet close-up: x,y = heel contact, size in px per metre
export function backwardFeet(ctx, x, y, ppm, t, { lit = 0.4, payal = 1 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(ppm, -ppm);
  const skin = `rgb(${Math.round(60 + 70 * lit)},${Math.round(40 + 45 * lit)},${Math.round(35 + 35 * lit)})`;
  for (const [ox, sc] of [[-0.09, 0.95], [0.08, 1]]) {
    ctx.save(); ctx.translate(ox, 0); ctx.scale(sc, sc);
    // toes point to -x (backwards relative to travel +x)
    ctx.fillStyle = skin; ctx.beginPath(); ctx.moveTo(0.06, 0); ctx.bezierCurveTo(0.07, 0.06, 0.03, 0.09, 0.0, 0.1); ctx.lineTo(-0.16, 0.05); ctx.bezierCurveTo(-0.2, 0.04, -0.21, 0.0, -0.19, 0); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-0.19 - i * 0.0 + 0.0, 0.012 + i * 0.008, 0.012 - i * 0.0015, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(120,20,20,0.7)'; ctx.fillRect(-0.12, 0.002, 0.11, 0.012); // alta red sole edge
    ctx.fillStyle = skin; ctx.fillRect(-0.01, 0.06, 0.07, 0.3); // ankle
    if (payal) { ctx.strokeStyle = rgba(GOLD, 0.9); ctx.lineWidth = 0.008; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-0.01 + i * 0.009, 0.11 + Math.sin(i + t * 9) * 0.004, 0.006, 0, 7); ctx.stroke(); } }
    ctx.restore();
  }
  // hem of lehenga above
  ctx.fillStyle = `rgb(${Math.round(RED[0] * (0.3 + lit * 0.5))},14,20)`; ctx.beginPath(); ctx.moveTo(-0.4, 0.42); for (let i = 0; i <= 10; i++) ctx.lineTo(-0.4 + i * 0.08, 0.3 + Math.sin(t * 4 + i) * 0.02); ctx.lineTo(0.4, 1); ctx.lineTo(-0.4, 1); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rgba(GOLD, 0.5); ctx.lineWidth = 0.02; ctx.beginPath(); for (let i = 0; i <= 10; i++) { const xx = -0.4 + i * 0.08, yy = 0.33 + Math.sin(t * 4 + i) * 0.02; i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke();
  ctx.restore();
}

// ---------- groom: safa + sehra over a head at (hx,hy) in y-up rig units (metres) ----------
export function groomHead(ctx, hx, hy, t, k = 1) {
  ctx.save(); ctx.translate(hx, hy);
  ctx.fillStyle = `rgb(${Math.round(120 * k)},${Math.round(20 * k)},${Math.round(25 * k)})`;
  ctx.beginPath(); ctx.ellipse(0, 0.09, 0.15, 0.1, 0, 0, 7); ctx.fill();
  ctx.fillStyle = rgba(GOLD, 0.8 * k); ctx.fillRect(-0.15, 0.04, 0.3, 0.025);
  ctx.beginPath(); ctx.moveTo(0.05, 0.16); ctx.quadraticCurveTo(0.14, 0.3, 0.1, 0.36); ctx.lineWidth = 0.02; ctx.strokeStyle = rgba(GOLD, 0.8 * k); ctx.stroke(); // kalgi
  for (let i = 0; i < 15; i++) {
    const xx = -0.14 + i * 0.02; const sw = Math.sin(t * 2 + i * 0.6) * 0.01;
    for (let j = 0; j < 9; j++) { ctx.fillStyle = j % 2 ? rgba([240, 235, 215], 0.85 * k) : rgba(GOLD, 0.9 * k); ctx.beginPath(); ctx.arc(xx + sw * j * 0.3, 0.03 - j * 0.03, 0.006, 0, 7); ctx.fill(); }
  }
  ctx.restore();
}

// ---------- face close-up (house style toon head, relit) ----------
let faceBuf = null;
export function faceCU(ctx, x, y, size, st, { key = [255, 40, 30], keyA = 0.55, keySide = -1, fill = [40, 70, 95], fillA = 0.55, ambient = 0.35, spec = CAST.narrator } = {}) {
  const B = 640; if (!faceBuf) faceBuf = createCanvas(B, B);
  const b = faceBuf.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-over'; b.globalAlpha = 1; b.clearRect(0, 0, B, B);
  b.translate(B / 2, B / 2 + 40); b.scale(1.9, 1.9);
  drawToon(b, spec, { ...st, body: 'head', lw: 4 });
  b.setTransform(1, 0, 0, 1, 0, 0);
  // relight: darken to night, then a side key and a cool fill (source-atop keeps it on the head)
  b.globalCompositeOperation = 'source-atop';
  b.fillStyle = `rgba(4,8,14,${1 - ambient})`; b.fillRect(0, 0, B, B);
  let g = b.createLinearGradient(keySide < 0 ? 0 : B, 0, keySide < 0 ? B : 0, 0); g.addColorStop(0, rgba(key, keyA)); g.addColorStop(0.55, rgba(key, keyA * 0.15)); g.addColorStop(1, rgba(key, 0));
  b.globalCompositeOperation = 'lighter'; b.fillStyle = g; b.globalAlpha = 1;
  b.save(); b.globalCompositeOperation = 'source-atop'; b.fillRect(0, 0, B, B); b.restore();
  g = b.createLinearGradient(keySide < 0 ? B : 0, 0, keySide < 0 ? 0 : B, 0); g.addColorStop(0, rgba(fill, fillA)); g.addColorStop(0.5, rgba(fill, 0));
  b.save(); b.globalCompositeOperation = 'source-atop'; b.fillStyle = g; b.fillRect(0, 0, B, B); b.restore();
  const sc = size / B; ctx.drawImage(faceBuf, x - size / 2, y - size / 2, size, size);
}

// ---------- wedding card ----------
export function weddingCard(ctx, x, y, w, rot, { lit = 1, t = 0 } = {}) {
  const h = w * 0.66;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = `rgb(${Math.round(120 * lit + 20)},${Math.round(16 * lit + 6)},${Math.round(18 * lit + 6)})`; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = rgba(GOLD, 0.9 * lit + 0.1); ctx.lineWidth = w * 0.015; ctx.strokeRect(-w / 2 + w * 0.04, -h / 2 + w * 0.04, w * 0.92, h - w * 0.08);
  ctx.restore();
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  text(ctx, 'शुभ विवाह', 0, -h * 0.12, w * 0.16, { color: rgba(GOLD, 0.95 * lit + 0.05) });
  text(ctx, '॥ श्री गणेशाय नमः ॥', 0, -h * 0.34, w * 0.05, { color: rgba(GOLD, 0.8 * lit) });
  text(ctx, 'चि. राहुल', 0, h * 0.16, w * 0.08, { color: rgba([240, 225, 200], 0.9 * lit) });
  ctx.restore();
}

// ---------- train ----------
export function trainFront(ctx, P, X, Z, { head = 1, t = 0 } = {}) {
  const c = (x, y) => P(X + x, y, Z);
  const pts = [[-1.6, 0.4], [1.6, 0.4], [1.6, 3.6], [1.2, 4.2], [-1.2, 4.2], [-1.6, 3.6]].map(([a, b]) => c(a, b));
  if (pts.some((p) => !p)) return null;
  ctx.fillStyle = '#05080b'; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.fill();
  const hl = c(0, 3.85), l1 = c(-1.1, 1.1), l2 = c(1.1, 1.1);
  const k = hl.k;
  ctx.fillStyle = `rgba(255,250,235,${head})`; ctx.beginPath(); ctx.arc(hl.x, hl.y, 0.22 * k, 0, 7); ctx.fill();
  for (const l of [l1, l2]) { ctx.beginPath(); ctx.arc(l.x, l.y, 0.12 * k, 0, 7); ctx.fill(); glowAt(ctx, l.x, l.y, 1.2 * k, [255, 210, 150], 0.4 * head); }
  return { hl, k };
}
// passenger wagons as a 2D strip: x offset (px), top y, height; gaps every wagon
export function wagonStrip(ctx, off, top, h, { L = 980, G = 70, lit = 0.6, t = 0, seed = 1, coupler = true } = {}) {
  const period = L + G; let start = -((off % period) + period) % period - period;
  for (let x = start; x < W0 + period; x += period) {
    const id = Math.round((x - start) / period) + Math.floor(off / period);
    ctx.fillStyle = '#070b0f'; ctx.fillRect(x, top, L, h);
    ctx.fillStyle = '#0d1418'; ctx.fillRect(x, top + h * 0.08, L, h * 0.05);
    for (let i = 0; i < 9; i++) {
      const wx = x + 50 + i * 100, wy = top + h * 0.28, on = hash(id * 13 + i) < 0.75;
      ctx.fillStyle = on ? `rgba(255,${Math.round(190 + 30 * hash(i))},120,${lit})` : '#0a0f12'; ctx.fillRect(wx, wy, 58, h * 0.28);
      if (on) glowAt(ctx, wx + 29, wy + h * 0.14, 90, [255, 190, 110], 0.18 * lit);
    }
    if (coupler) { ctx.fillStyle = '#030507'; ctx.fillRect(x - G, top + h * 0.35, G, h * 0.3); } // coupler shadow
  }
}
