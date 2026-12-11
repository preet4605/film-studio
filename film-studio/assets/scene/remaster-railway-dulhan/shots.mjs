// shots.mjs: the 38 shots + end card. Each fn(ctx, t, lt, u, S) draws in logical 1080x1920.
import * as Lb from './lib.mjs';
import * as Ch from './chars.mjs';
import { headProfile, eyeECU } from './faces.mjs';
const MUFF = Ch.MUFF;
const { clamp, lerp, sm, ease, eo, ei, hash, noise, rgba, makeCam, sky, moon, clouds, skyline, glowAt, ground, treeline, tracks, signalPost, barrier, pole, house, cone, groundPool, fog, flare, shafts, motes, text, poly, seg3, GAUGE } = Lb;
const { cyclistSide, cyclistFront, dulhan, backwardFeet, groomHead, faceCU, weddingCard, trainFront, wagonStrip } = Ch;
const MOONC = [150, 195, 210], WARM = [255, 186, 104], SIGRED = [255, 34, 26], HEAD = [255, 236, 200];
const W = 1080, H = 1920;
const black = (ctx) => { ctx.fillStyle = '#000'; ctx.fillRect(-300, -300, W + 600, H + 600); };

// out-of-focus foreground occluders (depth)
function fgPole(ctx, x, { w = 110, lampY = null, on = 1 } = {}) {
  ctx.save(); ctx.filter = 'blur(12px)'; ctx.fillStyle = '#010203'; ctx.fillRect(x - w / 2, -300, w, H + 600);
  if (lampY != null) { ctx.fillRect(x - w * 1.3, lampY - 70, w * 2.6, 200); }
  ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(MOONC, 0.08); ctx.fillRect(x - w / 2, -300, 8, H + 600); ctx.restore();
  if (lampY != null) { glowAt(ctx, x - w * 0.6, lampY, 260, SIGRED, 0.5 * on); ctx.fillStyle = `rgba(255,${70 + 60 * on},60,${0.2 + 0.7 * on})`; ctx.beginPath(); ctx.arc(x - w * 0.6, lampY, 44, 0, 7); ctx.fill(); }
}
function fgBranch(ctx, t, drop = 0) {
  ctx.save(); ctx.translate(0, -drop); ctx.filter = 'blur(9px)'; ctx.fillStyle = '#010203';
  const sw = Math.sin(t * 1.3) * 0.03;
  ctx.translate(-60, -40); ctx.rotate(0.35 + sw);
  ctx.lineWidth = 34; ctx.strokeStyle = '#010203'; ctx.beginPath(); ctx.moveTo(-100, 0); ctx.quadraticCurveTo(300, 60, 760, 240); ctx.stroke();
  for (let i = 0; i < 26; i++) { const a = i / 26, x = lerp(0, 740, a), y = lerp(10, 230, a * a); const s = 1 - a * 0.4; ctx.beginPath(); ctx.ellipse(x + (hash(i) - 0.5) * 90, y + 50 + hash(i * 3) * 70, 60 * s, 18 * s, 0.6 + hash(i * 5), 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(x + (hash(i * 7) - 0.5) * 90, y - 40 - hash(i * 9) * 60, 58 * s, 17 * s, -0.5 - hash(i * 11), 0, 7); ctx.fill(); }
  ctx.restore();
}
// moon placed in world (far)
function moonAt(ctx, P, az, el, r, a = 1) { const D = 9000; const p = P(P.cam.x + Math.sin(az) * D, P.cam.y + Math.tan(el) * D, P.cam.z + Math.cos(az) * D); if (p) moon(ctx, p.x, p.y, r, a); return p; }
function nightBase(ctx, P, t, { moonAz = 0.18, moonEl = 0.22, moonR = 70, skyl = true, seed = 2, trees = true, horizonGlow = null } = {}) {
  const hz = P.horizon;
  sky(ctx, hz, { t, glow: horizonGlow });
  clouds(ctx, hz, t, { a: 0.45, seed });
  moonAt(ctx, P, moonAz, moonEl, moonR);
  const shift = -P.cam.yaw * P.f + P.cam.x * 3;
  if (trees) treeline(ctx, hz + 2, shift * 0.3, { seed: seed + 4, color: '#08111a', h: 60 });
  if (skyl) skyline(ctx, hz + 3, shift * 0.6, { seed, color: '#060b10', hMin: 18, hMax: 70, wMin: 30, wMax: 90, lit: 0.12, scale: 1 });
  ground(ctx, hz);
}
// tracks running along X (left-right) at z=Zt
function tracksX(ctx, P, Zt, { x0 = -80, x1 = 80, lit = 0.25 } = {}) {
  poly(ctx, P, [[x0, 0, Zt - 2.2], [x1, 0, Zt - 2.2], [x1, 0, Zt + 2.2], [x0, 0, Zt + 2.2]], '#121a1f');
  for (let x = x0; x < x1; x += 0.62) poly(ctx, P, [[x - 0.11, 0, Zt - 1.3], [x + 0.11, 0, Zt - 1.3], [x + 0.11, 0, Zt + 1.3], [x - 0.11, 0, Zt + 1.3]], `rgb(${Math.round(24 + 50 * lit)},${Math.round(26 + 40 * lit)},${Math.round(28 + 30 * lit)})`);
  for (const sd of [-1, 1]) { seg3(ctx, P, [x0, 0.16, Zt + sd * GAUGE / 2], [x1, 0.16, Zt + sd * GAUGE / 2], '#0b0f12', 6, 40); ctx.save(); ctx.globalCompositeOperation = 'lighter'; seg3(ctx, P, [x0, 0.17, Zt + sd * GAUGE / 2], [x1, 0.17, Zt + sd * GAUGE / 2], 'rgba(150,190,200,0.5)', 2, 60); ctx.restore(); }
}
// village houses list (deterministic)
const VILLAGE = []; for (const sd of [-1, 1]) for (let i = 0; i < 22; i++) { const xa = sd * (7 + hash(i * 3 + sd) * 26); const w = 5 + hash(i * 7 + sd) * 5; VILLAGE.push({ xa: Math.min(xa, xa + sd * w), xb: Math.max(xa, xa + sd * w), za: i * 9 + hash(i + sd * 9) * 4, d: 5 + hash(i * 11) * 3, h: 3 + hash(i * 13 + sd) * 4.5, win: hash(i * 17 + sd) < 0.08 }); }
function village(ctx, P, list = VILLAGE, winA = 0.8) {
  const c = P.cam; const sorted = [...list].sort((a, b) => Math.hypot((b.xa + b.xb) / 2 - c.x, b.za - c.z) - Math.hypot((a.xa + a.xb) / 2 - c.x, a.za - c.z));
  for (const hh of sorted) house(ctx, P, hh.xa, hh.xb, hh.za, hh.za + hh.d, hh.h, { win: hh.win ? { c: WARM, a: winA } : null });
}
// lane: houses on the right (x>3), rails on the left (x=-4), scrolling by `scroll` metres toward +z
function laneWorld(ctx, P, scroll, { winHouse = null, t = 0, streetlights = true, dark = 0 } = {}) {
  const rel = (z) => z - (scroll % 9) ;
  tracks(ctx, P, { x0: -4.5, z0: 0.6, z1: 220 });
  const list = []; for (let i = -1; i < 26; i++) { const za = i * 9 - (scroll % 9) + 2; const k = Math.floor(scroll / 9) + i; list.push({ xa: 3.2, xb: 9, za, d: 8.2, h: 3.2 + hash(k * 3.7) * 3.5, win: winHouse ? false : hash(k * 5.1) < 0.06 }); }
  village(ctx, P, list.filter((h) => h.za + h.d > P.cam.z + 0.5));
  if (streetlights) for (let i = 0; i < 8; i++) { const z = i * 24 - (scroll % 24) + 6; if (z > P.cam.z + 1) pole(ctx, P, 2.8, z, 6, { lamp: 0 }); }
  for (let i = 0; i < 14; i++) { const z = i * 16 - (scroll % 16) + 3; if (z > P.cam.z + 1) pole(ctx, P, -7.2, z, 8, {}); } // OHE masts by the rails
}

// ---------------------------------------------------------------- INTRO
export function s01(ctx, t, lt, u) {
  const P = makeCam({ x: 0.5, y: lerp(48, 7, ease(u)), z: lerp(-60, -14, ease(u)), pitch: lerp(-0.62, -0.08, ease(u)), f: 1050 });
  nightBase(ctx, P, t, { moonAz: 0.12, moonEl: 0.17, moonR: 80 });
  tracks(ctx, P, { z0: Math.max(P.cam.z + 1, -20), z1: 600 });
  village(ctx, P);
  signalPost(ctx, P, 2.6, 160, { on: 0.85 });
  fog(ctx, P.horizon + 40, 260, t, { a: 0.22 });
  // title on the intro onsets
  const a1 = sm(0.058, 0.2, t), a2 = sm(0.479, 0.62, t), a3 = sm(0.824, 1.0, t), out = 1 - sm(1.85, 2.24, t);
  const gl = 'rgba(255,40,30,0.9)';
  text(ctx, 'साजन', 330, 470, 150, { color: '#f6efe4', glow: gl, alpha: a1 * out });
  text(ctx, 'साजन', 750, 470, 150, { color: '#f6efe4', glow: gl, alpha: a2 * out });
  ctx.save(); ctx.globalAlpha = a3 * out; ctx.fillStyle = 'rgba(255,60,40,0.9)'; ctx.fillRect(540 - 260 * a3, 575, 520 * a3, 4); ctx.restore();
  text(ctx, 'एक देसी हॉरर', 540, 635, 54, { color: '#e9e0d2', alpha: a3 * out });
  return { pulse: 0 };
}
export function s02(ctx, t, lt, u) {
  // heroic low angle: rider crosses a giant moon
  const g = ctx.createLinearGradient(0, 0, 0, 1500); g.addColorStop(0, '#03070c'); g.addColorStop(1, '#16303b'); ctx.fillStyle = g; ctx.fillRect(-100, -100, W + 200, H + 200);
  Lb.sky(ctx, 1500, { t, stars: 50 });
  moon(ctx, 560 - lt * 20, 820, 330);
  treeline(ctx, 1500, lt * 60, { seed: 9, color: '#050a10', h: 160 });
  ctx.fillStyle = '#04070b'; ctx.fillRect(-100, 1495, W + 200, 600);
  const x = lerp(-20, 700, u), y = 1500, ppm = 430, ph = lt * 9, scroll = lt * 5.2;
  const r = cyclistSide(ctx, x, y, ppm, { ph, scroll, rim: [170, 215, 225], rimA: 0.95, rimOff: [0, 0.012] });
  const on = sm(0, 0.07, lt) * (1 - 0.15 * (hash(Math.floor(t * 30)) < 0.08 ? 1 : 0));
  cone(ctx, r.lamp[0], r.lamp[1], 0.05, 0.22, 900, WARM, 0.32 * on);
  glowAt(ctx, r.lamp[0], r.lamp[1], 80, WARM, 0.9 * on);
  if (lt < 0.25) flare(ctx, r.lamp[0], r.lamp[1], 0.5, { a: (1 - lt / 0.25) * on });
  fog(ctx, 1460, 200, t, { a: 0.2 });
  text(ctx, 'रात 2:40', 540, 1690, 46, { color: 'rgba(230,225,215,0.85)', alpha: sm(0.1, 0.35, lt) * (1 - sm(1.2, 1.4, lt)), weight: 'bold' });
  return { pulse: 0 };
}
export function s03(ctx, t, lt, u) {
  // OTS over the handlebar: basket + wedding card in the foreground, lamp beam on the road, sign approaching
  const sc = lt * 5.0;
  const P = makeCam({ x: 0.15, y: 1.25, z: 0, pitch: -0.12, f: 900 });
  nightBase(ctx, P, t, { moonAz: -0.3, moonEl: 0.2, moonR: 55, seed: 5 });
  // dirt road with verges scrolling
  poly(ctx, P, [[-2.2, 0, 0.5], [2.2, 0, 0.5], [2.2, 0, 300], [-2.2, 0, 300]], '#1a2126');
  for (let i = 0; i < 40; i++) { const z = i * 3 - (sc % 3) + 1; const p = P(-2.6 + hash(i) * 0.4, 0, z), q = P(2.4 + hash(i * 2) * 0.4, 0, z); if (p) { ctx.fillStyle = '#071015'; ctx.fillRect(p.x - 8 * p.k / 60, p.y - 0.4 * p.k, 16 * p.k / 60, 0.4 * p.k); } if (q) { ctx.fillStyle = '#071015'; ctx.fillRect(q.x, q.y - 0.5 * q.k, 0.08 * q.k, 0.5 * q.k); } }
  for (let i = 0; i < 6; i++) pole(ctx, P, -3.4, i * 25 - (sc % 25) + 8, 7);
  groundPool(ctx, P, 0, 2.4, 0, 14, 0.3, WARM, 0.28);
  // sign "railway phatak" passing at right
  const zS = 26 - sc * 1.0; const sb = P(2.9, 0, zS), stp = P(2.9, 2.3, zS);
  if (sb && stp) { ctx.strokeStyle = '#05080b'; ctx.lineWidth = 0.1 * sb.k; ctx.beginPath(); ctx.moveTo(sb.x, sb.y); ctx.lineTo(stp.x, stp.y); ctx.stroke(); const w = 1.4 * sb.k, h = 0.8 * sb.k; ctx.fillStyle = '#d8c9a4'; ctx.fillRect(stp.x - w / 2, stp.y - h, w, h); ctx.fillStyle = '#7a1414'; ctx.fillRect(stp.x - w / 2, stp.y - h, w, h * 0.12); text(ctx, 'रेलवे फाटक', stp.x, stp.y - h * 0.55, 0.26 * sb.k, { color: '#1c1410' }); text(ctx, '500 मी', stp.x, stp.y - h * 0.22, 0.17 * sb.k, { color: '#1c1410' }); glowAt(ctx, stp.x, stp.y - h / 2, w, WARM, 0.15); }
  fog(ctx, P.horizon + 30, 220, t, { a: 0.2 });
  // foreground: handlebar, hands, basket with card (screen space, rides with bumps)
  const bump = Math.sin(lt * 17) * 4 + Math.sin(lt * 5.3) * 6;
  ctx.save(); ctx.translate(0, bump);
  ctx.strokeStyle = 'rgba(120,170,185,0.6)'; ctx.lineWidth = 46; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-60, 1330); ctx.quadraticCurveTo(540, 1250, 1140, 1330); ctx.stroke();
  ctx.strokeStyle = '#05080b'; ctx.lineWidth = 40; ctx.beginPath(); ctx.moveTo(-60, 1336); ctx.quadraticCurveTo(540, 1256, 1140, 1336); ctx.stroke();
  // basket
  ctx.fillStyle = '#0a0d10'; ctx.beginPath(); ctx.moveTo(300, 1360); ctx.lineTo(780, 1360); ctx.lineTo(740, 1760); ctx.lineTo(340, 1760); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,120,130,0.35)'; ctx.lineWidth = 3; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(310 + i * 58, 1362); ctx.lineTo(345 + i * 50, 1758); ctx.stroke(); } for (let j = 0; j < 5; j++) { ctx.beginPath(); ctx.moveTo(305 + j * 8, 1400 + j * 80); ctx.lineTo(775 - j * 8, 1400 + j * 80); ctx.stroke(); }
  weddingCard(ctx, 540, 1330, 330, -0.12, { lit: 0.55 + 0.1 * Math.sin(lt * 3) });
  ctx.fillStyle = '#0a0d10'; ctx.fillRect(300, 1420, 480, 360); // basket front lip hides card bottom
  ctx.strokeStyle = 'rgba(90,120,130,0.35)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(305 + i * 58, 1420); ctx.lineTo(345 + i * 50, 1780); ctx.stroke(); }
  // lamp housing
  ctx.fillStyle = '#0b0e11'; ctx.fillRect(500, 1235, 80, 60); glowAt(ctx, 540, 1235, 120, WARM, 0.5);
  // hands on grips
  for (const [hx, sd] of [[90, -1], [990, 1]]) { ctx.fillStyle = '#0a0806'; ctx.beginPath(); ctx.ellipse(hx, 1330, 70, 52, sd * 0.2, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(130,175,190,0.55)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(hx, 1330, 70, 52, sd * 0.2, Math.PI * 1.05, Math.PI * 1.9); ctx.stroke(); }
  ctx.restore();
  return { pulse: 0 };
}
export function s04(ctx, t, lt, u) {
  // wide: crossing ahead, barrier down, red signal blinks on the onsets; rider rolls in and stops
  const P = makeCam({ x: 1.0, y: 1.7, z: lerp(-2, -0.6, ease(u)), pitch: -0.03, f: 980 });
  nightBase(ctx, P, t, { moonAz: 0.35, moonEl: 0.24, moonR: 60, seed: 7 });
  poly(ctx, P, [[-2.5, 0, 0.2], [2.5, 0, 0.2], [2.5, 0, 40], [-2.5, 0, 40]], '#1a2126');
  tracksX(ctx, P, 14);
  const blink = Math.max(...[5.065, 5.941, 6.301].map((h) => (t >= h ? Math.exp(-(t - h) * 4) : 0)), 0.35);
  const L = signalPost(ctx, P, 3.8, 11.5, { on: blink, t });
  barrier(ctx, P, -3.4, 11.0, { len: 7, side: 1 });
  if (L) { groundPool(ctx, P, 3.8, 11.5, -0.6, 10, 1.2, SIGRED, 0.22 * blink); }
  pole(ctx, P, -6, 22, 8); pole(ctx, P, 7, 22, 8);
  fog(ctx, P.horizon + 20, 240, t, { a: 0.24, seed: 4 });
  // rider rear view decelerating
  const zr = lerp(3.0, 9.6, eo(clamp(lt / 1.3))); const moving = 1 - sm(1.0, 1.4, lt);
  const rp = P(0.2, 0, zr);
  if (rp) { groundPool(ctx, P, 0.2, zr + 0.3, 0, 7, 0.32, WARM, 0.4); cyclistFront(ctx, rp.x, rp.y, rp.k, { ph: lt * 8 * moving + 1, rear: true, rim: [255, 60, 50], rimA: 0.4 + 0.5 * blink }); }
  fgPole(ctx, 1000 - lt * 50, { lampY: 520, on: blink });
  return { pulse: 0 };
}
export function s05(ctx, t, lt, u) {
  // over his shoulder at the crossing: back of his topi and muffler big in frame, barrier and red signal ahead;
  // on 7.21 his head snaps toward the tracks (we catch the edge of his cheek)
  const P = makeCam({ x: 0.55, y: 1.62, z: lerp(7.6, 7.9, u), pitch: -0.01, f: 1050 });
  nightBase(ctx, P, t, { moonAz: 0.35, moonEl: 0.24, moonR: 60, seed: 7 });
  poly(ctx, P, [[-2.5, 0, 8], [2.5, 0, 8], [2.5, 0, 40], [-2.5, 0, 40]], '#1a2126');
  tracksX(ctx, P, 14);
  const blink = 0.45 + 0.55 * Math.max(0, Math.sin(t * Math.PI / 0.366));
  signalPost(ctx, P, 3.8, 11.5, { on: blink, t }); barrier(ctx, P, -3.4, 11.0, { len: 7, side: 1 });
  groundPool(ctx, P, 3.8, 11.5, -0.6, 10, 1.2, SIGRED, 0.22 * blink);
  pole(ctx, P, -6, 22, 8); fog(ctx, P.horizon + 20, 260, t, { a: 0.26, seed: 4 });
  glowAt(ctx, 540, 1250, 420, WARM, 0.22); // his own lamp on the road ahead
  // him from behind, foreground right
  const turn = t < 7.21 ? 0 : eo(clamp((t - 7.21) / 0.14));
  const hx = 700 - turn * 40, hy = 1080, R = 230, br = Math.sin(t * 5) * 6;
  ctx.save(); ctx.translate(0, br);
  const sil = '#020304', rimC = rgba(SIGRED, 0.5 + 0.5 * blink);
  // shoulders + back
  ctx.fillStyle = sil; ctx.beginPath(); ctx.moveTo(180, 2000); ctx.quadraticCurveTo(220, 1420, 520, 1360); ctx.lineTo(920, 1360); ctx.quadraticCurveTo(1200, 1420, 1260, 2000); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rgba(MOONC, 0.4); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(190, 1990); ctx.quadraticCurveTo(225, 1430, 520, 1366); ctx.stroke();
  // neck, head, cheek edge when he turns
  ctx.fillStyle = sil; ctx.fillRect(hx - 110, hy + 120, 220, 220);
  ctx.beginPath(); ctx.ellipse(hx, hy, R * 0.92, R, 0, 0, 7); ctx.fill();
  if (turn > 0) { ctx.beginPath(); ctx.moveTo(hx - R * 0.85, hy - 40); ctx.quadraticCurveTo(hx - R * 1.1 - 30 * turn, hy + 30, hx - R * 0.98 - 20 * turn, hy + 70); ctx.quadraticCurveTo(hx - R * 0.95, hy + 140, hx - R * 0.7, hy + 200); ctx.fill(); }
  ctx.strokeStyle = rimC; ctx.lineWidth = 7; ctx.shadowColor = rgba(SIGRED, 0.8); ctx.shadowBlur = 24; ctx.beginPath(); ctx.ellipse(hx, hy, R * 0.92, R, 0, -0.9, 0.9); ctx.stroke(); ctx.shadowBlur = 0;
  if (turn > 0) { ctx.strokeStyle = rgba(MOONC, 0.55 * turn); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(hx - R * 0.85, hy - 40); ctx.quadraticCurveTo(hx - R * 1.1 - 30 * turn, hy + 30, hx - R * 0.98 - 20 * turn, hy + 70); ctx.stroke(); }
  // topi: knit dome, ribbed band, pom-pom
  ctx.fillStyle = '#06080b'; ctx.beginPath(); ctx.ellipse(hx, hy - 40, R * 0.98, R * 0.95, 0, Math.PI, Math.PI * 2); ctx.fill(); ctx.fillRect(hx - R * 0.98, hy - 40, R * 1.96, 40);
  ctx.fillStyle = '#0a0d11'; ctx.fillRect(hx - R * 1.0, hy - 50, R * 2.0, 70);
  for (let i = 0; i < 34; i++) { const bx = hx - R + i * (2 * R / 33); ctx.strokeStyle = rgba(SIGRED, 0.1 + 0.3 * clamp((bx - hx) / R + 0.4) * blink); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx, hy - 48); ctx.lineTo(bx, hy + 18); ctx.stroke(); }
  ctx.fillStyle = '#07090c'; ctx.beginPath(); ctx.arc(hx + 10, hy - R - 30, 62, 0, 7); ctx.fill(); ctx.strokeStyle = rimC; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(hx + 10, hy - R - 30, 62, -1.2, 0.6); ctx.stroke();
  // mustard muffler round the neck, tail lifting in the wind
  const sw = Math.sin(t * 6) * 18;
  ctx.fillStyle = rgba([96, 70, 22], 1); ctx.beginPath(); ctx.ellipse(hx, hy + 260, 260, 80, 0.03, 0, 7); ctx.fill();
  const mg = ctx.createLinearGradient(hx + 260, 0, hx - 260, 0); mg.addColorStop(0, rgba(MUFF, 0.8)); mg.addColorStop(1, rgba(MUFF, 0.15)); ctx.fillStyle = mg; ctx.beginPath(); ctx.ellipse(hx, hy + 260, 260, 80, 0.03, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3; for (let k = 0; k < 22; k++) { const xx = hx - 240 + k * 22; ctx.beginPath(); ctx.moveTo(xx, hy + 200); ctx.lineTo(xx + 8, hy + 320); ctx.stroke(); }
  ctx.strokeStyle = rgba([110, 80, 26], 1); ctx.lineCap = 'round'; ctx.lineWidth = 70; ctx.beginPath(); ctx.moveTo(hx + 180, hy + 280); ctx.quadraticCurveTo(hx + 330, hy + 340 + sw, hx + 420, hy + 520 + sw); ctx.stroke();
  ctx.strokeStyle = rgba(MUFF, 0.7); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(hx + 200, hy + 250); ctx.quadraticCurveTo(hx + 360, hy + 310 + sw, hx + 452, hy + 500 + sw); ctx.stroke();
  ctx.restore();
  fgPole(ctx, 90, { lampY: 520, on: blink });
  return {};
}

export function s06(ctx, t, lt, u) {
  // POV down the rails, fog; the dulhan appears far on the tracks on 8.127
  const P = makeCam({ x: 0, y: 1.55, z: lerp(0, 1.4, u), pitch: -0.02, f: 1000 });
  nightBase(ctx, P, t, { moonAz: -0.25, moonEl: 0.3, moonR: 50, seed: 11 });
  tracks(ctx, P, { z0: 0.8, z1: 500 });
  for (let i = 0; i < 12; i++) { pole(ctx, P, -4.5, 8 + i * 20, 8); pole(ctx, P, 4.5, 18 + i * 20, 8); }
  const app = sm(8.127, 8.2, t) * (0.7 + 0.3 * (hash(Math.floor(t * 20)) > 0.3 ? 1 : 0.4));
  const d = P(0, 0, 26); if (d) glowAt(ctx, d.x, d.y - 0.9 * d.k, 2.5 * d.k, MOONC, 0.25 * sm(8.127, 8.4, t));
  if (d && app > 0) { ctx.save(); ctx.globalAlpha = app; dulhan(ctx, d.x, d.y, d.k, { view: 'front', t, wind: 0.8, windDir: 1, lit: 0.35, rimA: 0.8 }); ctx.restore(); }
  fog(ctx, P.horizon + 10, 300, t, { a: 0.3, seed: 2 });
  fgPole(ctx, 1010 - lt * 160, { lampY: null });
  return { pulse: 0 };
}
export function s07(ctx, t, lt, u) {
  // reverse low angle behind her: she fills the left foreground, rider tiny at the barrier far away
  const P = makeCam({ x: lerp(0.9, 0.6, u), y: 0.45, z: -2.4, pitch: 0.08, f: 1000 });
  nightBase(ctx, P, t, { moonAz: 0.2, moonEl: 0.26, moonR: 55, seed: 13 });
  tracks(ctx, P, { z0: 0.3, z1: 500 });
  const far = 60; barrier(ctx, P, -3.4, far - 2, { len: 7, side: 1 }); signalPost(ctx, P, 3.8, far - 1.5, { on: 0.8 });
  const rp = P(0.2, 0, far - 4); if (rp) { cyclistFront(ctx, rp.x, rp.y, rp.k, { ph: 1, rim: [255, 60, 50], rimA: 0.6 }); glowAt(ctx, rp.x, rp.y - 0.85 * rp.k, 2.4 * rp.k, WARM, 0.6); }
  fog(ctx, P.horizon + 20, 260, t, { a: 0.26 });
  const d = P(0, 0, 0.9); dulhan(ctx, d.x - 30, d.y, d.k, { view: 'back', t, wind: 1, windDir: -1, lit: 0.45, rimSide: 1, rimA: 0.85 });
  return { pulse: 0 };
}
export function s08(ctx, t, lt, u) {
  // ECU of his eye: sweat, the red signal reflected, flicker on the 10.68 hit
  const fl = t > 10.68 && t < 11.1 ? (hash(Math.floor(t * 40)) > 0.5 ? 1 : 0.15) : 0.8;
  eyeECU(ctx, 540 + lerp(0, -30, u), 960, lerp(560, 640, u), { key: SIGRED, keyA: fl, look: -0.75, t, sweat: 1, pupil: 0.3, reflect: fl > 0.5 ? [255, 70, 50] : null });
  return {};
}

export function s09(ctx, t, lt, u) {
  // rail-level dolly toward the growing headlight
  const P = makeCam({ x: 0.55, y: 0.32, z: lt * 7, pitch: 0.01, f: 950 });
  const g = sm(12.2, 14.3, t);
  nightBase(ctx, P, t, { moonAz: 0.3, moonEl: 0.3, moonR: 45, seed: 17, horizonGlow: { x: 540, r: 600 + 900 * g, c: [255, 220, 170], a: 0.15 + 0.35 * g } });
  tracks(ctx, P, { z0: P.cam.z + 0.3, z1: P.cam.z + 600, jump: 1 + g * 6, t, lit: (z) => g * 0.4 * clamp(1 - (z - P.cam.z) / 80), railLight: [200 + 55 * g, 200, 180] });
  for (let i = 0; i < 16; i++) { const z = Math.floor(P.cam.z / 16) * 16 + i * 16; pole(ctx, P, -4.5, z, 8); }
  // pebbles jumping near the camera
  for (let i = 0; i < 26; i++) { const z = P.cam.z + 0.6 + hash(i) * 5; const x = 0.55 + (hash(i * 3) - 0.5) * 1.4; const jy = Math.abs(Math.sin(t * 30 + i)) * 0.03 * (1 + g * 4); const p = P(x, 0.02 + jy, z); if (p) { ctx.fillStyle = '#2a3236'; ctx.beginPath(); ctx.arc(p.x, p.y, 0.011 * p.k, 0, 7); ctx.fill(); } }
  const hl = P(0, 3.9, P.cam.z + 700); if (hl) { glowAt(ctx, hl.x, hl.y, 120 + 500 * g, HEAD, 0.5 + 0.5 * g); }
  fog(ctx, P.horizon, 260, t, { a: 0.25 });
  return { pulse: 0.15 * g };
}
export function s10(ctx, t, lt, u) {
  // she slowly turns to us; the halo behind her grows; everything dies at 14.6
  const P = makeCam({ x: 0, y: 1.3, z: lerp(0, 0.7, u), pitch: 0.02, f: 1000 });
  const g = sm(13.9, 14.55, t), die = 1 - sm(14.55, 14.72, t);
  nightBase(ctx, P, t, { moonAz: -0.3, moonEl: 0.3, moonR: 50, seed: 19, horizonGlow: { x: 540, r: 900 + 600 * g, c: [255, 220, 170], a: 0.25 + 0.3 * g } });
  tracks(ctx, P, { z0: 0.5, z1: 500, lit: (z) => 0.3 * g * clamp(z / 60) });
  const hl = P(0, 3.9, 260); if (hl) glowAt(ctx, hl.x, hl.y, 260 + 600 * g, HEAD, 0.45 + 0.3 * g);
  const d = P(0, 0, 9); dulhan(ctx, d.x, d.y, d.k, { view: 'front', t, wind: 0.6, windDir: 1, lit: 0.15, rim: [255, 230, 190], rimA: 0.9, rimSide: 0, eyes: sm(14.1, 14.45, t), backGlow: 0.2 * g });
  fog(ctx, P.horizon + 30, 280, t, { a: 0.25 });
  return { pulse: 0, dark: 1 - die };
}
// ---------------------------------------------------------------- DROP
export function s11(ctx, t, lt, u) {
  const uu = clamp(lt / 1.46); const pt = 14.82 + 1.46 * Math.pow(uu, 1.9); // slow-motion picture time
  const P = makeCam({ x: 0, y: 0.55, z: lerp(0, 1.6, uu), pitch: 0.06, f: lerp(1000, 1120, eo(uu)) });
  nightBase(ctx, P, pt, { moonAz: -0.4, moonEl: 0.3, moonR: 40, seed: 23, horizonGlow: { x: 540, r: 2400, c: [255, 225, 180], a: 0.6 } });
  tracks(ctx, P, { z0: 0.4, z1: 300, lit: (z) => 0.7 * clamp(z / 25), railLight: [255, 235, 200] });
  const tz = lerp(46, 34, uu);
  const tr = trainFront(ctx, P, 0, tz, { head: 1 });
  if (tr) { flare(ctx, tr.hl.x, tr.hl.y, 0.8, { a: 0.9 }); }
  fog(ctx, P.horizon + 40, 300, pt, { a: 0.3, c: [180, 170, 150] });
  shafts(ctx, tr ? tr.hl.x : 540, tr ? tr.hl.y : 900, [1.25, 1.5, 1.75, 1.95], 1500, [255, 230, 190], [0.22, 0.18, 0.15, 0.1], pt);
  const d = P(0, 0, 4.2);
  dulhan(ctx, d.x, d.y, d.k, { view: 'front', t: pt * 0.9, wind: 0.9, windDir: -1, lit: 0.08, rim: [255, 240, 210], rimA: 1, rimSide: 0, eyes: 0.9, backGlow: 0.0 });
  motes(ctx, pt, { n: 90, c: [255, 235, 210], a: 0.6, box: [0, 500, W, 1000] });
  return { flash: Math.max(0, 0.55 - lt * 4), roll: -0.05 * (1 - uu * 0.4), bloom: 0.6 };
}
// ---------------------------------------------------------------- CHASE helpers
function sideTrack(ctx, t, lt, { dutch = 0, train = true, gali = false, lightDie = null } = {}) {
  const speed = 1650; // background px/s for the far plane
  const g = ctx.createLinearGradient(0, 0, 0, 1400); g.addColorStop(0, '#03070c'); g.addColorStop(1, '#14303a'); ctx.fillStyle = g; ctx.fillRect(-200, -200, W + 400, H + 400);
  Lb.sky(ctx, 1150, { t, stars: 40 });
  moon(ctx, 820, 520, 60);
  if (train) {
    // passing train behind him (moving right to left fast)
    wagonStrip(ctx, t * 2600, 760, 400, { L: 980, G: 60, lit: 0.75 });
    glowAt(ctx, 540, 960, 700, WARM, 0.08);
  }
  if (gali) {
    // shop fronts: shuttered chai stall, houses, a streetlight that dies as he passes
    const off = (t * 900) % 2400;
    for (let i = -1; i < 4; i++) {
      const x = i * 800 - off % 800; const id = Math.floor((t * 900) / 800) + i;
      ctx.fillStyle = '#0a1016'; ctx.fillRect(x, 560, 760, 760); ctx.fillStyle = '#070b0f'; ctx.fillRect(x, 530, 780, 40);
      ctx.fillStyle = '#0e161c'; ctx.fillRect(x + 80, 900, 600, 420);
      ctx.strokeStyle = 'rgba(110,140,150,0.25)'; ctx.lineWidth = 3; for (let k = 0; k < 14; k++) { ctx.beginPath(); ctx.moveTo(x + 80, 910 + k * 30); ctx.lineTo(x + 680, 910 + k * 30); ctx.stroke(); }
      if (hash(id * 3.3) > 0.4) { ctx.fillStyle = '#c9b78e'; ctx.fillRect(x + 200, 760, 360, 100); text(ctx, hash(id) > 0.5 ? 'चाय' : 'किराना', x + 380, 812, 64, { color: '#3a1a10' }); }
    }
  }
  ctx.fillStyle = '#05080b'; ctx.fillRect(-200, 1200, W + 400, 800);
  // gravel strip
  for (let i = 0; i < 70; i++) { const x = ((hash(i) * 1400 - t * 700) % 1400 + 1400) % 1400 - 160; ctx.fillStyle = 'rgba(60,80,90,0.5)'; ctx.fillRect(x, 1360 + hash(i * 3) * 120, 6 + hash(i * 5) * 10, 3); }
  const ph = t * 15, scroll = t * 7;
  const x = 470 + Math.sin(lt * 2) * 15;
  const r = cyclistSide(ctx, x, 1360, 360, { ph, scroll, lean: 0.35, rim: [170, 210, 220], rimA: 0.9 });
  cone(ctx, r.lamp[0], r.lamp[1], 0.08, 0.22, 800, WARM, 0.34);
  glowAt(ctx, r.lamp[0], r.lamp[1], 70, WARM, 0.8);
  if (lightDie != null) {
    const on = lt < lightDie ? 1 : (hash(Math.floor(t * 25)) > 0.6 && lt < lightDie + 0.3 ? 0.7 : 0);
    const lx = 800 - (lt * 900) % 2000; ctx.strokeStyle = '#05080b'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(lx, 1360); ctx.lineTo(lx, 520); ctx.lineTo(lx - 120, 520); ctx.stroke();
    glowAt(ctx, lx - 120, 530, 380, [255, 200, 130], 0.45 * on); cone(ctx, lx - 120, 530, Math.PI / 2, 0.45, 900, [255, 200, 130], 0.2 * on);
  }
  // foreground poles whipping past on the half bars
  for (let i = 0; i < 4; i++) { const px = ((-(t * 3200) % 1600) + 1600) % 1600 - 200 + i * 1600 - 1600; if (px > -200 && px < W + 200) { ctx.fillStyle = '#020304'; ctx.fillRect(px, -200, 70, H + 400); ctx.fillStyle = 'rgba(2,3,4,0.5)'; ctx.fillRect(px - 60, -200, 190, H + 400); } }
  fog(ctx, 1300, 180, t, { a: 0.18, speed: 60 });
}
function frontChase(ctx, t, lt, zBride, { scroll = 7, brideEyes = 0, dupReach = 0, flick = 0 } = {}) {
  const P = makeCam({ x: 0.4 + Math.sin(lt * 1.3) * 0.15, y: 0.75, z: 0, pitch: 0.04, f: 900 });
  nightBase(ctx, P, t, { moonAz: 0.25, moonEl: 0.25, moonR: 45, seed: 29 });
  laneWorld(ctx, P, -t * scroll);
  const bz = zBride; const bp = P(0.5, 0, bz);
  if (bp) dulhan(ctx, bp.x, bp.y, bp.k, { view: 'front', t, wind: 1.2, windDir: 1, lit: 0.25, eyes: brideEyes, float: 0.08, rimA: 0.75 });
  fog(ctx, P.horizon + 40, 260, t, { a: 0.24, speed: 30 });
  const rz = 4.4; const rp = P(0.2, 0, rz);
  const lampOn = flick ? (hash(Math.floor(t * 20)) > flick ? 1 : 0.2) : 1;
  groundPool(ctx, P, 0.2, rz - 0.3, Math.PI, 6, 0.4, WARM, 0.45 * lampOn);
  const r = cyclistFront(ctx, rp.x, rp.y, rp.k, { ph: t * 14, lean: 0.2, rim: [255, 200, 140], rimA: 0.35 + 0.4 * lampOn });
  glowAt(ctx, r.lamp[0], r.lamp[1], 160, WARM, 0.9 * lampOn);
  flare(ctx, r.lamp[0], r.lamp[1], 0.45, { a: 0.75 * lampOn });
  { const per = 1.15, ph = ((t / per) % 1 + 1) % 1; const side = Math.floor(t / per) % 2 ? 1 : -1; const xx = side > 0 ? lerp(760, 1500, ph * ph) : lerp(320, -420, ph * ph); fgPole(ctx, xx, { w: lerp(60, 260, ph * ph) }); }
  return P;
}
function mirrorShot(ctx, t, lt, zB, { veil = false } = {}) {
  { const Pb = makeCam({ x: 0.2, y: 1.35, z: 0, pitch: -0.02, f: 820 }); nightBase(ctx, Pb, t, { moonAz: 0.3, moonEl: 0.24, moonR: 50, seed: 61 }); laneWorld(ctx, Pb, -t * 7); fog(ctx, Pb.horizon + 40, 300, t, { a: 0.25 }); groundPool(ctx, Pb, 0.2, 0.8, 0, 12, 0.3, WARM, 0.3); ctx.fillStyle = 'rgba(2,3,5,0.45)'; ctx.fillRect(-200, -200, W + 400, H + 400); }
  // handlebar + gloved hand in the foreground, out of focus
  ctx.save(); ctx.filter = 'blur(6px)'; ctx.strokeStyle = '#020304'; ctx.lineWidth = 70; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-100, 1700); ctx.quadraticCurveTo(500, 1600, 1200, 1680); ctx.stroke(); ctx.fillStyle = '#020304'; ctx.beginPath(); ctx.ellipse(880, 1660, 170, 110, 0.1, 0, 7); ctx.fill(); ctx.strokeStyle = rgba(MOONC, 0.35); ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(880, 1660, 170, 110, 0.1, Math.PI * 1.1, Math.PI * 1.8); ctx.stroke(); ctx.restore();
  // passing light streaks behind the mirror
  for (let i = 0; i < 14; i++) { const y = 300 + hash(i) * 1300; const x = ((hash(i * 3) * 2000 - t * 2400) % 2000 + 2000) % 2000 - 400; ctx.fillStyle = rgba(i % 3 ? WARM : MOONC, 0.12); ctx.fillRect(x, y, 380, 6); }
  const vib = Math.sin(t * 41) * 3 + Math.sin(t * 23) * 2;
  const cx = 540 + vib, cy = 940, R = 400;
  // arm
  ctx.strokeStyle = '#070a0d'; ctx.lineWidth = 46; ctx.beginPath(); ctx.moveTo(cx + 120, cy + R * 0.9); ctx.lineTo(cx + 260, 1900); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
  ctx.translate(cx - 540, cy - 960);
  const P = makeCam({ x: 0.3, y: 1.5, z: 0, pitch: -0.02, f: 760 });
  nightBase(ctx, P, t, { moonAz: -0.2, moonEl: 0.12, moonR: 40, seed: 31 });
  laneWorld(ctx, P, t * 7);
  fog(ctx, P.horizon + 40, 260, t, { a: 0.3 });
  const bp = P(0.3, 0, zB);
  if (bp) dulhan(ctx, bp.x, bp.y, bp.k, { view: 'front', t, wind: veil ? 0.4 : 1, windDir: 1, lit: 0.3, eyes: veil ? 1 : 0.6, float: 0.06 });
  ctx.restore();
  // chrome rim + glass glint
  ctx.strokeStyle = '#11161a'; ctx.lineWidth = 34; ctx.beginPath(); ctx.arc(cx, cy, R + 14, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(170,205,215,0.55)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, R + 2, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();
  const gl = (t % 0.366) / 0.366;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
  const gx = cx - R + gl * 2 * R * 1.4; const gg = ctx.createLinearGradient(gx - 80, 0, gx + 80, 0); gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(0.5, 'rgba(200,230,240,0.12)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gg; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R); ctx.restore();
}
// ---------------------------------------------------------------- CHASE shots
export function s12(ctx, t, lt, u) { sideTrack(ctx, t, lt); return { whipDir: -1 }; }
export function s13(ctx, t, lt, u) { frontChase(ctx, t, lt, lerp(42, 34, u)); return { whipDir: 1 }; }
export function s14(ctx, t, lt, u) {
  const beats = [19.2, 19.566, 19.933, 20.3]; const steps = [30, 18, 11, 6.2]; let z = 42;
  beats.forEach((b, i) => { if (t >= b) z = lerp(i ? steps[i - 1] : 42, steps[i], eo((t - b) / 0.12)); });
  mirrorShot(ctx, t, lt, z); return { whipDir: -1 };
}
export function s15(ctx, t, lt, u) {
  // high drone, steep down-angle, tracking with him along the lane; rooftops slide under camera, she gains behind
  const zc = 2 + t * 7 - 20.666 * 7;
  const P = makeCam({ x: 1.0, y: lerp(10.5, 8.5, u), z: zc - 6.5, pitch: -0.9, yaw: lerp(0.05, -0.08, u), f: 980 });
  ctx.fillStyle = '#0b1318'; ctx.fillRect(-300, -300, W + 600, H + 600);
  poly(ctx, P, [[-12, 0, zc - 20], [14, 0, zc - 20], [14, 0, zc + 60], [-12, 0, zc + 60]], '#10181d');
  poly(ctx, P, [[-2.2, 0, zc - 20], [2.6, 0, zc - 20], [2.6, 0, zc + 60], [-2.2, 0, zc + 60]], '#18222a');
  tracks(ctx, P, { x0: -4.5, z0: zc - 15, z1: zc + 60 });
  const list = []; for (let i = -3; i < 9; i++) { const k = Math.floor(zc / 9) + i; const za = k * 9; list.push({ xa: 3.2, xb: 9.5, za, d: 8.2, h: 3.2 + hash(k * 3.7) * 3.5, win: false }); list.push({ xa: -13, xb: -7.5, za: za + 3, d: 7.5, h: 3 + hash(k * 5.3) * 3, win: false }); }
  village(ctx, P, list);
  for (let i = -2; i < 6; i++) { const z = (Math.floor(zc / 16) + i) * 16; pole(ctx, P, -7.2, z, 8); }
  // her: red figure on the lane behind him, dupatta streaming
  const bz = zc - lerp(7, 3.2, ease(u)); const bp = P(0.3, 0, bz);
  if (bp) { groundPool(ctx, P, 0.3, bz, 0, 1.5, 1.2, [255, 30, 20], 0.12); dulhan(ctx, bp.x, bp.y, bp.k, { view: 'back', t, wind: 1.3, windDir: -1, lit: 0.4, float: 0.1, rimA: 0.8 }); }
  // him with lamp pool ahead
  const rp = P(0.3, 0, zc);
  groundPool(ctx, P, 0.3, zc + 0.3, 0, 9, 0.32, WARM, 0.55);
  if (rp) cyclistFront(ctx, rp.x, rp.y, rp.k, { ph: t * 14, rear: true, rim: [255, 200, 140], rimA: 0.6 });
  fog(ctx, 600, 600, t, { a: 0.18 });
  return { whipDir: 1 };
}

export function s16(ctx, t, lt, u) {
  // ground level: wheel whips past, then her feet glide past, backwards
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#060b10'); g.addColorStop(0.6, '#0f1c22'); g.addColorStop(1, '#05080a'); ctx.fillStyle = g; ctx.fillRect(-200, -200, W + 400, H + 400);
  { const Pl = makeCam({ x: 0, y: 0.35, z: 0, yaw: Math.PI / 2 - 0.25, pitch: 0.08, f: 700, cy: 1020 }); nightBase(ctx, Pl, t, { moonAz: 1.4, moonEl: 0.3, moonR: 42, seed: 19 }); for (let i = -2; i < 8; i++) { const zz = i * 7 + ((t * 7) % 7); house(ctx, Pl, 6 + hash(i) * 3, 12, -zz - 4, -zz + 0.5, 3 + hash(i * 3) * 2.5, { seed: i }); } fog(ctx, 900, 380, t, { a: 0.3 }); }
  // rail in side view close
  ctx.fillStyle = '#0a0e11'; ctx.fillRect(-200, 1190, W + 400, 70); ctx.fillStyle = 'rgba(160,200,210,0.55)'; ctx.fillRect(-200, 1190, W + 400, 5);
  for (let i = 0; i < 6; i++) { const x = ((i * 300 - t * 260) % 1800 + 1800) % 1800 - 300; ctx.fillStyle = '#151c20'; ctx.fillRect(x, 1260, 200, 60); }
  ctx.fillStyle = '#080c0f'; ctx.fillRect(-200, 1320, W + 400, 700);
  for (let i = 0; i < 90; i++) { const x = ((hash(i) * 1500 - t * 260) % 1500 + 1500) % 1500 - 200; ctx.fillStyle = 'rgba(70,90,100,0.4)'; ctx.beginPath(); ctx.arc(x, 1330 + hash(i * 3) * 500, 3 + hash(i * 7) * 9, 0, 7); ctx.fill(); }
  fog(ctx, 1150, 300, t, { a: 0.25, speed: 20 });
  // wheel whip (0-0.32)
  if (lt < 0.34) { const wx = lerp(-500, 1600, lt / 0.34); ctx.save(); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#020304'; ctx.lineWidth = 40; ctx.beginPath(); ctx.arc(wx, 1000, 420, 0, 7); ctx.stroke(); for (let k = 1; k < 5; k++) { ctx.globalAlpha = 0.15; ctx.beginPath(); ctx.arc(wx - k * 60, 1000, 420, 0, 7); ctx.stroke(); } ctx.restore(); }
  // feet glide in from the left on the half bar, slowly, floating
  const fx = lerp(40, 720, ease(clamp((t - 22.34) / 1.15)));
  if (t > 22.3) { const sw = clamp((t - 22.2) / 0.6); glowAt(ctx, lerp(1300, -200, sw), 1170, 520, WARM, 0.35 * (1 - sw)); glowAt(ctx, fx - 40, 1180, 260, MOONC, 0.12); backwardFeet(ctx, fx, 1175 - 18 - Math.sin(t * 3) * 6, 1100, t, { lit: 0.55 }); }
  return { whipDir: -1 };
}
export function s17(ctx, t, lt, u) { frontChase(ctx, t, lt, lerp(20, 15, u), { brideEyes: 0.4 }); return { whipDir: 1 }; }
export function s18(ctx, t, lt, u) {
  // OTS behind her veil: he pedals ahead in his lamp light
  const P = makeCam({ x: 0.9, y: 1.55, z: 0, pitch: -0.03, f: 900 });
  nightBase(ctx, P, t, { moonAz: -0.2, moonEl: 0.25, moonR: 45, seed: 37 });
  laneWorld(ctx, P, t * 7);
  const rz = lerp(11, 9, u); const rp = P(0.4, 0, rz);
  if (rp) { groundPool(ctx, P, 0.4, rz + 0.4, 0, 9, 0.35, WARM, 0.5); cyclistFront(ctx, rp.x, rp.y, rp.k, { ph: t * 14, rear: true, rim: [255, 190, 130], rimA: 0.5 }); glowAt(ctx, rp.x, rp.y - 0.9 * rp.k, 3 * rp.k, WARM, 0.4); }
  fog(ctx, P.horizon + 40, 260, t, { a: 0.22, speed: 30 });
  const d = P(-0.05, 0, 1.15); dulhan(ctx, d.x, d.y + 40, d.k, { view: 'back', t, wind: 1.2, windDir: -1, lit: 0.35, float: 0.05, rimSide: 1, rimA: 0.9 });
  return { whipDir: -1 };
}
export function s19(ctx, t, lt, u) { sideTrack(ctx, t, lt, { train: false, gali: true, lightDie: 0.75 }); return { whipDir: 1, roll: 0.07 }; }
export function s20(ctx, t, lt, u) {
  // riding toward us, low and close; he twists in the saddle and looks back over his shoulder.
  // Down the lane behind him: her, small, red, lit by the last streetlight, gaining.
  const P = makeCam({ x: 0.75, y: 1.25, z: 0, yaw: 0.1, pitch: -0.02, f: 900 });
  nightBase(ctx, P, t, { moonAz: 0.2, moonEl: 0.25, moonR: 45, seed: 29 });
  laneWorld(ctx, P, -t * 7);
  fog(ctx, P.horizon + 40, 260, t, { a: 0.22, speed: 30 });
  const bz = lerp(12, 8.5, u), bp = P(-0.9, 0, bz);
  if (bp) { glowAt(ctx, bp.x, bp.y - 0.9 * bp.k, 1.6 * bp.k, [255, 200, 140], 0.25); dulhan(ctx, bp.x, bp.y, bp.k, { view: 'front', t, wind: 1.3, windDir: 1, lit: 0.45, eyes: 1, float: 0.08, rimA: 0.9, rim: WARM }); }
  const rz = 1.6, rp = P(1.05, 0, rz);
  groundPool(ctx, P, 0.55, rz - 0.3, Math.PI, 5, 0.42, WARM, 0.4);
  const r = cyclistFront(ctx, rp.x, rp.y + Math.sin(t * 13) * 4, rp.k, { ph: t * 14, lean: 0.25, rim: MOONC, rimA: 0.75, noHead: true });
  // head turned back over his left shoulder: profile facing screen-left toward her
  const hx = rp.x - 0.03 * rp.k, hy = rp.y - 1.64 * rp.k + Math.sin(t * 13) * 4, hs = 0.27 * rp.k;
  headProfile(ctx, hx, hy, hs, { facing: -1, open: 0.6, key: MOONC, keyA: 0.95, fill: WARM, fillA: 0.55, look: 1, sweat: 1, t, breath: 1, eyeWide: 1.5 });
  glowAt(ctx, r.lamp[0], r.lamp[1], 200, WARM, 0.9); flare(ctx, r.lamp[0], r.lamp[1], 0.5, { a: 0.7 });
  // streaks: speed
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 18; i++) { const y = hash(i) * H, x = ((hash(i * 3) * 2400 + t * 2600) % 2400) - 600; ctx.fillStyle = rgba(MOONC, 0.05); ctx.fillRect(x, y, 500, 3); } ctx.restore();
  return { whipDir: -1 };
}

export function s21(ctx, t, lt, u) {
  // POV look back: the lane is empty
  const P = makeCam({ x: 0.5 + Math.sin(t * 7) * 0.05, y: 1.5 + Math.sin(t * 11) * 0.03, z: 0, yaw: Math.sin(lt * 1.5) * 0.04, pitch: -0.01, f: 880 });
  nightBase(ctx, P, t, { moonAz: 0.1, moonEl: 0.22, moonR: 45, seed: 41 });
  laneWorld(ctx, P, -t * 7);
  fog(ctx, P.horizon + 40, 300, t, { a: 0.3, speed: 25 });
  // his own shoulder as he looks back: out of focus foreground, moon rim
  ctx.save(); ctx.filter = 'blur(14px)'; ctx.fillStyle = '#020304'; ctx.beginPath(); ctx.ellipse(-60, 1880, 560, 520, -0.25, 0, 7); ctx.fill(); ctx.strokeStyle = rgba(MOONC, 0.35); ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(-60, 1880, 560, 520, -0.25, Math.PI * 1.45, Math.PI * 1.8); ctx.stroke(); ctx.restore();
  return { whipDir: 1, chroma: 2 };
}
export function s22(ctx, t, lt, u) {
  // front medium: he slows and breathes; the red dupatta slides onto his shoulder
  const P = makeCam({ x: 0.25, y: 1.3, z: 0, pitch: 0.0, f: 1000 });
  nightBase(ctx, P, t, { moonAz: 0.25, moonEl: 0.25, moonR: 45, seed: 43 });
  laneWorld(ctx, P, -t * 2.5);
  fog(ctx, P.horizon + 40, 260, t, { a: 0.3 });
  const rp = P(0.2, 0, 2.3);
  const flick = hash(Math.floor(t * 18)) > 0.35 ? 1 : 0.15;
  groundPool(ctx, P, 0.2, 2.0, Math.PI, 3, 0.4, WARM, 0.4 * flick);
  const r = cyclistFront(ctx, rp.x, rp.y + Math.sin(t * 3) * 6, rp.k, { ph: t * 4, lean: 0.05, rim: [255, 200, 140], rimA: 0.2 + 0.35 * flick });
  glowAt(ctx, r.lamp[0], r.lamp[1], 160, WARM, 0.8 * flick);
  // dupatta edge entering from behind his left shoulder
  const e = ease(clamp((lt - 0.9) / 0.5));
  if (e > 0) { const sx = r.head[0] - 0.32 * rp.k, sy = r.head[1] + 0.2 * rp.k; ctx.fillStyle = '#7e0b14'; ctx.beginPath(); ctx.moveTo(sx - 400 * (1 - e) - 60, sy - 260); ctx.quadraticCurveTo(sx + 40 * e, sy - 60, sx + 120 * e, sy + 40); ctx.lineTo(sx + 60 * e, sy + 160); ctx.quadraticCurveTo(sx - 120, sy + 40, sx - 400 * (1 - e) - 200, sy - 120); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(214,168,70,0.55)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(sx - 400 * (1 - e) - 60, sy - 260); ctx.quadraticCurveTo(sx + 40 * e, sy - 60, sx + 120 * e, sy + 40); ctx.stroke(); }
  return { whipDir: -1 };
}
export function s23(ctx, t, lt, u) { mirrorShot(ctx, t, lt, lerp(1.6, 1.15, u), { veil: true }); return { whipDir: 1 }; }
export function s24(ctx, t, lt, u) {
  // crane up: the lane to his house, one warm window
  const P = makeCam({ x: 0.6, y: lerp(2.5, 15, ease(u)), z: lerp(-6, -4, u), pitch: lerp(-0.12, -0.5, ease(u)), f: 950 });
  nightBase(ctx, P, t, { moonAz: 0.15, moonEl: 0.25, moonR: 50, seed: 47 });
  tracks(ctx, P, { x0: -4.5, z0: Math.max(0.5, P.cam.z + 1), z1: 300 });
  const list = []; for (let i = 0; i < 9; i++) list.push({ xa: 3.2, xb: 9, za: i * 9, d: 8.2, h: 3.4 + hash(i * 3.7) * 3, win: false });
  list.push({ xa: -2.5, xb: 9, za: 82, d: 7, h: 5.5, win: false });
  village(ctx, P, list);
  // his house window at the lane's end
  const wq = [[-0.8, 2.2, 82], [0.8, 2.2, 82], [0.8, 3.4, 82], [-0.8, 3.4, 82]]; poly(ctx, P, wq, 'rgba(255,186,104,0.95)');
  const wc = P(0, 2.8, 82); if (wc) glowAt(ctx, wc.x, wc.y, 7 * wc.k, WARM, 0.5);
  const rz = lerp(30, 52, u); const rp = P(0.3, 0, rz); if (rp) { groundPool(ctx, P, 0.3, rz + 0.3, 0, 8, 0.35, WARM, 0.45); cyclistFront(ctx, rp.x, rp.y, rp.k, { ph: t * 14, rear: true, rim: [255, 190, 130], rimA: 0.5 }); }
  const bp = P(0.3, 0, rz - lerp(9, 5, u)); if (bp) dulhan(ctx, bp.x, bp.y, bp.k, { view: 'back', t, wind: 1.2, windDir: -1, lit: 0.35, float: 0.1 });
  fog(ctx, P.horizon + 60, 300, t, { a: 0.25 });
  fgBranch(ctx, t, lerp(0, 900, ease(u)));
  return { whipDir: -1 };
}
export function s25(ctx, t, lt, u) { frontChase(ctx, t, lt, lerp(7.2, 6.1, u), { brideEyes: 1 }); return { whipDir: 1, shake: 6 }; }
function veilCU(ctx, t, { lift = 0, eyes = 1, la = 0.55, sway = 0 } = {}) {
  ctx.fillStyle = '#020203'; ctx.fillRect(-200, -200, W + 400, H + 400);
  glowAt(ctx, 760, 520, 900, MOONC, 0.16);
  // face in deep shadow
  const fg = ctx.createRadialGradient(540, 900, 40, 540, 900, 460); fg.addColorStop(0, '#0d0607'); fg.addColorStop(1, '#030203'); ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(540, 920, 330, 440, 0, 0, 7); ctx.fill();
  // maang tikka + chain
  const ty = 520 - lift * 40; ctx.strokeStyle = rgba(GOLDC, 0.7); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(540, 300); ctx.lineTo(540, ty); ctx.stroke();
  ctx.fillStyle = rgba(GOLDC, 0.85); ctx.beginPath(); ctx.arc(540, ty + 26, 26, 0, 7); ctx.fill(); ctx.fillStyle = '#7a0b14'; ctx.beginPath(); ctx.arc(540, ty + 26, 12, 0, 7); ctx.fill();
  // eyes
  const e = eyes * (0.85 + 0.15 * Math.sin(t * 7));
  for (const sd of [-1, 1]) { glowAt(ctx, 540 + sd * 105, 860, 70, [255, 30, 20], 0.6 * e); ctx.fillStyle = `rgba(255,170,150,${e})`; ctx.beginPath(); ctx.ellipse(540 + sd * 105, 860, 22, 6, sd * 0.12, 0, 7); ctx.fill(); ctx.fillStyle = `rgba(255,250,245,${e})`; ctx.beginPath(); ctx.arc(540 + sd * 105, 860, 4, 0, 7); ctx.fill(); }
  // nath ring + chain to the ear
  ctx.strokeStyle = rgba(GOLDC, 0.55); ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(600, 1040, 52, -0.4, 4.6); ctx.stroke();
  ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(640, 1010); ctx.quadraticCurveTo(780, 1060, 860, 860); ctx.stroke();
  glowAt(ctx, 640, 1000, 40, [255, 230, 170], 0.5 + 0.4 * Math.sin(t * 5));
  // ghunghat sides framing the face
  const side = (sd) => {
    const x0 = 540 + sd * 260, sw = Math.sin(t * 1.4 + sd) * 12 + sway * sd;
    ctx.fillStyle = '#5e0910'; ctx.beginPath(); ctx.moveTo(540 + sd * 40, -200); ctx.bezierCurveTo(x0 + sd * 40 + sw, 300, x0 - sd * 20 + sw, 900, x0 + sd * 120 + sw, 2100); ctx.lineTo(540 + sd * 900, 2100); ctx.lineTo(540 + sd * 900, -200); ctx.closePath(); ctx.fill();
    // folds
    ctx.strokeStyle = 'rgba(20,0,2,0.6)'; ctx.lineWidth = 10; for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(540 + sd * (60 + k * 70), -200); ctx.bezierCurveTo(x0 + sd * (60 + k * 60) + sw, 300, x0 + sd * (k * 60) + sw, 900, x0 + sd * (140 + k * 80) + sw, 2100); ctx.stroke(); }
    // gold zari border + moon rim
    ctx.strokeStyle = rgba(GOLDC, 0.75); ctx.lineWidth = 22; ctx.setLineDash([6, 10]); ctx.beginPath(); ctx.moveTo(540 + sd * 40, -200); ctx.bezierCurveTo(x0 + sd * 40 + sw, 300, x0 - sd * 20 + sw, 900, x0 + sd * 120 + sw, 2100); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = rgba(MOONC, sd > 0 ? la : la * 0.4); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(540 + sd * 28, -200); ctx.bezierCurveTo(x0 + sd * 28 + sw, 300, x0 - sd * 32 + sw, 900, x0 + sd * 108 + sw, 2100); ctx.stroke();
  };
  side(-1); side(1);
  // sheer front veil, lifting up and away
  const edge = lerp(2300, -260, ease(lift));
  if (edge > -250) {
    ctx.save(); ctx.globalAlpha = 0.74; ctx.fillStyle = '#7d0d16'; ctx.beginPath(); ctx.moveTo(-100, -200); ctx.lineTo(1180, -200); ctx.lineTo(1180, edge); ctx.bezierCurveTo(800, edge - 30, 300, edge + 25, -100, edge); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.moveTo(-100, -200); ctx.lineTo(1180, -200); ctx.lineTo(1180, edge); ctx.bezierCurveTo(800, edge - 30, 300, edge + 25, -100, edge); ctx.closePath(); ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = -200; y < edge + 80; y += 14) for (let x = (y / 14) % 2 ? 0 : 7; x < 1080; x += 14) ctx.fillRect(x, y, 3, 3); // netting
    for (const sd of [-1, 1]) glowAt(ctx, 540 + sd * 105, 860, 60, [255, 60, 40], 0.35 * e); ctx.restore();
    ctx.strokeStyle = rgba(GOLDC, 0.8); ctx.lineWidth = 18; ctx.setLineDash([5, 9]); ctx.beginPath(); ctx.moveTo(1180, edge); ctx.bezierCurveTo(800, edge - 30, 300, edge + 25, -100, edge); ctx.stroke(); ctx.setLineDash([]);
  }
}
const GOLDC = [214, 168, 70];
export function s26(ctx, t, lt, u) { veilCU(ctx, t, { lift: 0, eyes: 1, sway: 30 * (1 - u) }); return { whipDir: 1, roll: lerp(0.12, 0, eo(u)), chroma: 4 }; }
export function s27(ctx, t, lt, u) {
  // door slams from inside: moon slit closes
  ctx.fillStyle = '#020304'; ctx.fillRect(-200, -200, W + 400, H + 400);
  const close = eo(clamp(lt / 0.16));
  const gap = lerp(520, 6, close);
  const g = ctx.createLinearGradient(540 - gap / 2, 0, 540 + gap / 2, 0); g.addColorStop(0, '#18303c'); g.addColorStop(0.5, '#3d6676'); g.addColorStop(1, '#18303c');
  ctx.fillStyle = g; ctx.fillRect(540 - gap / 2, 200, gap, 1500);
  glowAt(ctx, 540, 960, gap * 2 + 80, MOONC, 0.3);
  ctx.fillStyle = '#0b0805'; ctx.fillRect(-200, 150, 740 - gap / 2, 1650); ctx.fillRect(540 + gap / 2, 150, 900, 1650);
  ctx.strokeStyle = 'rgba(120,160,170,0.3)'; ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(60 + i * 80, 200); ctx.lineTo(60 + i * 80, 1700); ctx.stroke(); }
  return { shake: 8, chroma: 3 };
}
// ---------------------------------------------------------------- ROOM
function room(ctx, t, { push = 0, shadowA = 1, veilShadow = 0, moonA = 1, inside = null, floorCam = false } = {}) {
  ctx.save(); ctx.translate(540, 960); const sc = 1 + push * 0.25; ctx.scale(sc, sc); ctx.translate(-540 - push * 120, -960 + push * 120);
  ctx.fillStyle = '#05080b'; ctx.fillRect(-300, -300, W + 600, H + 600);
  // back wall + floor
  { const wg = ctx.createLinearGradient(0, -300, 0, 1350); wg.addColorStop(0, '#05080b'); wg.addColorStop(0.35, '#0a1015'); wg.addColorStop(1, '#0a1015'); ctx.fillStyle = wg; ctx.fillRect(-300, -300, W + 600, 1650); }
  // rafters (kadi-shahtir roof) catching a little moon
  for (let i = 0; i < 5; i++) { const y = 40 + i * 62 + i * i * 6; ctx.fillStyle = '#030507'; ctx.fillRect(-300, y, W + 600, 26 + i * 3); ctx.fillStyle = rgba(MOONC, 0.07 + 0.02 * i); ctx.fillRect(-300, y + 24 + i * 3, W + 600, 3); }
  ctx.fillStyle = '#05080b'; ctx.fillRect(-300, 360, W + 600, 30);
  // ceiling fan, still, and a dead bulb on its cord
  ctx.strokeStyle = '#020304'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(470, 120); ctx.lineTo(470, 230); ctx.stroke();
  ctx.fillStyle = '#020304'; ctx.beginPath(); ctx.ellipse(470, 240, 46, 24, 0, 0, 7); ctx.fill();
  for (const [dx, dy] of [[-300, 30], [290, 22], [20, 44]]) { ctx.beginPath(); ctx.moveTo(470, 236); ctx.lineTo(470 + dx, 240 + dy - 14); ctx.lineTo(470 + dx * 1.02, 240 + dy + 10); ctx.lineTo(470, 252); ctx.closePath(); ctx.fill(); }
  ctx.strokeStyle = rgba(MOONC, 0.28); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(470, 232); ctx.lineTo(760, 248); ctx.stroke();
  ctx.strokeStyle = '#030405'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(880, 60); ctx.lineTo(880, 420); ctx.stroke(); ctx.fillStyle = '#1a1c18'; ctx.beginPath(); ctx.ellipse(880, 440, 22, 30, 0, 0, 7); ctx.fill(); ctx.fillStyle = rgba(MOONC, 0.25); ctx.beginPath(); ctx.ellipse(888, 432, 6, 12, 0, 0, 7); ctx.fill();
  // wall calendar with a red date
  ctx.fillStyle = '#1c1a15'; ctx.fillRect(420, 640, 120, 160); ctx.fillStyle = '#5a1010'; ctx.fillRect(420, 640, 120, 34); ctx.fillStyle = 'rgba(120,150,160,0.18)'; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) ctx.fillRect(432 + c * 26, 690 + r * 26, 16, 14); ctx.fillStyle = '#a01818'; ctx.fillRect(458, 742, 16, 14);
  const fg = ctx.createLinearGradient(0, 1350, 0, H); fg.addColorStop(0, '#0d1418'); fg.addColorStop(1, '#040607'); ctx.fillStyle = fg; ctx.fillRect(-300, 1350, W + 600, 900);
  // window with bars (moon outside)
  const wx = 600, wy = 520, ww = 330, wh = 420;
  ctx.fillStyle = '#16303b'; ctx.fillRect(wx, wy, ww, wh); moon(ctx, wx + 220, wy + 120, 55, moonA);
  if (veilShadow > 0) { ctx.save(); ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip(); const vx = lerp(wx - 200, wx + ww + 100, veilShadow); ctx.fillStyle = '#1b0406'; ctx.beginPath(); ctx.ellipse(vx, wy + 200, 90, 170, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(vx, wy + 60, 55, 70, 0, 0, 7); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = '#05080b'; for (let i = 1; i < 6; i++) ctx.fillRect(wx + i * ww / 6 - 7, wy, 14, wh); ctx.fillRect(wx, wy + wh / 2 - 6, ww, 12);
  ctx.strokeStyle = '#05080b'; ctx.lineWidth = 26; ctx.strokeRect(wx, wy, ww, wh);
  // moon shafts down to the floor with bar shadows
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const sa = 0.22 * shadowA * moonA;
  const g = ctx.createLinearGradient(wx, wy, wx - 420, 1700); g.addColorStop(0, rgba(MOONC, sa)); g.addColorStop(1, rgba(MOONC, sa * 0.25));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + ww, wy); ctx.lineTo(wx + ww - 420, 1700); ctx.lineTo(wx - 520, 1700); ctx.closePath(); ctx.fill();
  // floor patch with bar stripes
  for (let i = 0; i < 6; i++) { const x0 = wx - 520 + i * 125, x1 = x0 + 100; ctx.fillStyle = rgba(MOONC, 0.16 * shadowA * moonA); ctx.beginPath(); ctx.moveTo(x0 + 120, 1420); ctx.lineTo(x1 + 110, 1420); ctx.lineTo(x1, 1700); ctx.lineTo(x0, 1700); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  motes(ctx, t, { n: 70, c: MOONC, a: 0.45 * moonA, box: [wx - 450, wy, 700, 1100] });
  // door at left
  ctx.fillStyle = '#0d0a07'; ctx.fillRect(60, 560, 300, 820); ctx.strokeStyle = 'rgba(110,140,150,0.25)'; ctx.lineWidth = 4; ctx.strokeRect(80, 580, 260, 780);
  ctx.fillStyle = 'rgba(80,120,135,0.35)'; ctx.fillRect(60, 1375, 300, 5); // moon slit under door
  if (inside) inside(ctx);
  ctx.restore();
}
function limb(ctx, a, b, wa, wb) { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; ctx.beginPath(); ctx.moveTo(a[0] + nx * wa, a[1] + ny * wa); ctx.lineTo(b[0] + nx * wb, b[1] + ny * wb); ctx.lineTo(b[0] - nx * wb, b[1] - ny * wb); ctx.lineTo(a[0] - nx * wa, a[1] - ny * wa); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(b[0], b[1], wb, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(a[0], a[1], wa, 0, 7); ctx.fill(); }
function slumped(ctx, x, y, s, t) {
  // sitting on the floor against the door: knees up, forearms on knees, head back, chest heaving
  const br = Math.sin(t * 6) * 5;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const sh = [-24, -300 - br], hd = [-34, -378 - br];
  const pass = (col, g) => {
    ctx.fillStyle = col;
    limb(ctx, [20, -18], [170, -190], 34 + g, 26 + g); limb(ctx, [170, -190], [262, -6], 24 + g, 18 + g); ctx.beginPath(); ctx.ellipse(285, -8, 40 + g, 14 + g, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-58 - g, -6); ctx.lineTo(56 + g, -6); ctx.lineTo(sh[0] + 66 + g, sh[1] + 20); ctx.lineTo(sh[0] - 64 - g, sh[1] + 16); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(hd[0], hd[1], 52 + g, 0, 7); ctx.fill(); limb(ctx, [sh[0], sh[1] + 10], [hd[0] + 4, hd[1] + 30], 24 + g, 20 + g);
    ctx.beginPath(); ctx.ellipse(hd[0] - 6, hd[1] - 18, 60 + g, 46 + g, -0.3, Math.PI, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(hd[0] - 22, hd[1] - 70, 17 + g, 0, 7); ctx.fill(); // topi + pom
    limb(ctx, [sh[0] + 40, sh[1] + 18], [140, -150], 20 + g, 16 + g); limb(ctx, [140, -150], [205, -205], 16 + g, 12 + g); ctx.beginPath(); ctx.arc(214, -212, 15 + g, 0, 7); ctx.fill();
  };
  // far leg peeking
  ctx.fillStyle = '#05080b'; limb(ctx, [40, -10], [200, -170], 30, 24); limb(ctx, [200, -170], [300, 0], 22, 16);
  ctx.save(); ctx.translate(5, -3); pass('rgba(130,175,190,0.6)', 3); ctx.restore(); pass('#030507', 0);
  ctx.strokeStyle = 'rgba(120,88,30,0.9)'; ctx.lineCap = 'round'; ctx.lineWidth = 34; ctx.beginPath(); ctx.moveTo(sh[0] - 40, sh[1] + 4); ctx.lineTo(sh[0] + 46, sh[1] + 8); ctx.stroke(); ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(sh[0] + 20, sh[1] + 10); ctx.quadraticCurveTo(sh[0] + 40, sh[1] + 90, sh[0] + 20, sh[1] + 170); ctx.stroke();
  ctx.restore();
}
export function s28(ctx, t, lt, u) { room(ctx, t, { inside: (c) => slumped(c, 300, 1540, 1.15, t) }); return {}; }
export function s29(ctx, t, lt, u) {
  // swell: bar shadows flicker on the roll, a veil shadow crosses the window, lights die
  const roll = []; for (let x = 40.25; x < 41.95; x += 0.1825) roll.push(x);
  let fl = 1; for (const r of roll) if (t >= r && t < r + 0.06) fl = 0.45;
  const die = 1 - sm(41.82, 41.92, t);
  room(ctx, t, { push: ease(u), shadowA: fl, veilShadow: clamp((t - 41.0) / 0.7), moonA: die, inside: (c) => slumped(c, 300, 1540, 1.15, t) });
  return { dark: 1 - die };
}
export function s30(ctx, t, lt, u) {
  // RE-DROP: she is inside, behind him; low angle from the floor; eyes glow
  const uu = clamp(lt / 1.38); const pt = 41.98 + 0.92 * Math.pow(uu, 1.6);
  ctx.fillStyle = '#04070a'; ctx.fillRect(-200, -200, W + 400, H + 400);
  // window behind her, huge in low angle
  const wx = 290, wy = 260, ww = 500, wh = 640;
  ctx.fillStyle = '#1d3d4a'; ctx.fillRect(wx, wy, ww, wh); moon(ctx, wx + 330, wy + 170, 80);
  glowAt(ctx, 540, 600, 800, MOONC, 0.35);
  ctx.fillStyle = '#04070a'; for (let i = 1; i < 6; i++) ctx.fillRect(wx + i * ww / 6 - 10, wy, 20, wh); ctx.fillRect(wx, wy + wh / 2 - 9, ww, 18); ctx.strokeStyle = '#04070a'; ctx.lineWidth = 34; ctx.strokeRect(wx, wy, ww, wh);
  shafts(ctx, 540, 560, [1.9, 2.1, 1.2, 1.0], 1500, MOONC, [0.25, 0.2, 0.18, 0.14], pt);
  ctx.fillStyle = '#080c0f'; ctx.fillRect(-200, 1500, W + 400, 600);
  const ppm = lerp(560, 610, uu);
  dulhan(ctx, 560, 1560, ppm, { view: 'front', t: pt * 0.6, wind: 0.35, windDir: 1, lit: 0.12, eyes: 1, rim: [180, 220, 235], rimA: 1, rimSide: 0, float: 0.04 });
  // his head and shoulder, foreground lower-left, back to us
  ctx.fillStyle = 'rgba(120,165,180,0.5)'; ctx.beginPath(); ctx.arc(180, 1600, 230, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(220, 1950, 480, 260, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#020304'; ctx.beginPath(); ctx.arc(172, 1610, 226, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(212, 1960, 476, 256, 0, 0, 7); ctx.fill();
  motes(ctx, pt, { n: 80, c: MOONC, a: 0.5, box: [200, 300, 700, 1200] });
  return { flash: Math.max(0, 0.4 - lt * 3), bloom: 0.55 };
}
export function s31(ctx, t, lt, u) {
  ctx.save(); const z = lerp(1.0, 1.12, u); ctx.translate(540, 900); ctx.scale(z, z); ctx.translate(-540, -900);
  veilCU(ctx, t, { lift: clamp((t - 44.08) / 1.3), eyes: 1 });
  ctx.restore(); return {};
}
export function s32(ctx, t, lt, u) {
  // her point of view, high angle looking down: he is pressed against the door, face up at her, screaming.
  // Her shadow climbs the floor toward him, her red veil edge hangs into the top of frame, her hand reaches in from below.
  const sc = lerp(1.0, 1.1, ease(u));
  ctx.save(); ctx.translate(540, 1000); ctx.scale(sc, sc); ctx.rotate(lerp(-0.03, 0.02, u)); ctx.translate(-540, -1000);
  // door behind him (top of frame), vertical planks, iron latch
  ctx.fillStyle = '#0c0907'; ctx.fillRect(-400, -400, W + 800, 1560);
  for (let i = -3; i < 12; i++) { const x = i * 130; ctx.fillStyle = i % 2 ? '#0e0b08' : '#100c09'; ctx.fillRect(x, -400, 126, 1560); ctx.fillStyle = '#040302'; ctx.fillRect(x + 126, -400, 4, 1560); }
  ctx.fillStyle = '#050403'; ctx.fillRect(-400, 380, W + 800, 40); ctx.fillStyle = '#1c1a17'; ctx.fillRect(820, 560, 90, 26); ctx.beginPath(); ctx.arc(830, 573, 18, 0, 7); ctx.fill();
  // floor (wood) from y 1160 down, toward camera, with moon bar stripes
  const fl = ctx.createLinearGradient(0, 1160, 0, H); fl.addColorStop(0, '#0a0f13'); fl.addColorStop(1, '#0e151a'); ctx.fillStyle = fl; ctx.fillRect(-400, 1160, W + 800, 1100);
  ctx.fillStyle = 'rgba(110,140,150,0.4)'; ctx.fillRect(-400, 1158, W + 800, 4);
  for (let i = -6; i < 14; i++) { ctx.strokeStyle = '#05080a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(540 + (i - 4) * 110, 1160); ctx.lineTo(540 + (i - 4) * 260, 2400); ctx.stroke(); }
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const y0 = 1260 + i * 140; ctx.fillStyle = rgba(MOONC, 0.1); ctx.beginPath(); ctx.moveTo(-400, y0 + 60); ctx.lineTo(W + 400, y0 - 120); ctx.lineTo(W + 400, y0 - 60); ctx.lineTo(-400, y0 + 120); ctx.closePath(); ctx.fill(); } ctx.restore();
  // her shadow: veiled head and shoulders, climbing from the bottom edge toward him
  const reach = ease(clamp(lt / 1.2));
  ctx.fillStyle = 'rgba(0,0,0,0.75)'; const top = lerp(1600, 1250, reach);
  ctx.beginPath(); ctx.moveTo(160, 2300); ctx.quadraticCurveTo(200, top + 260, 420, top + 120); ctx.quadraticCurveTo(540, top - 60, 660, top + 120); ctx.quadraticCurveTo(880, top + 260, 920, 2300); ctx.closePath(); ctx.fill();
  // him: sitting against the door, knees up near camera, face tilted up
  const hx = 540, hy = 900 + Math.sin(t * 9) * 5;
  ctx.fillStyle = '#030507';
  ctx.beginPath(); ctx.moveTo(hx - 230, 1200); ctx.quadraticCurveTo(hx - 250, hy + 160, hx, hy + 140); ctx.quadraticCurveTo(hx + 250, hy + 160, hx + 230, 1200); ctx.closePath(); ctx.fill(); // shoulders/torso
  ctx.strokeStyle = rgba(MOONC, 0.4); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(hx + 230, 1200); ctx.quadraticCurveTo(hx + 250, hy + 160, hx + 60, hy + 142); ctx.stroke();
  for (const sd of [-1, 1]) { limb(ctx, [hx + sd * 120, 1210], [hx + sd * 160, 1440], 64, 78); ctx.strokeStyle = rgba(MOONC, 0.3); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(hx + sd * 160, 1440, 80, sd > 0 ? -1.4 : 2.0, sd > 0 ? 0.4 : 3.6); ctx.stroke(); } // knees toward camera
  for (const sd of [-1, 1]) { limb(ctx, [hx + sd * 210, hy + 200], [hx + sd * 120, 1380], 36, 28); ctx.beginPath(); ctx.ellipse(hx + sd * 90, 1390, 36, 30, 0, 0, 7); ctx.fill(); } // arms hugging knees
  ctx.strokeStyle = rgba(MOONC, 0.35); ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(hx + 175, 1450, 95, 85, 0, -1.6, 0.2); ctx.stroke();
  // mustard muffler
  ctx.fillStyle = rgba([110, 80, 26], 1); ctx.beginPath(); ctx.ellipse(hx, hy + 140, 150, 50, 0, 0, 7); ctx.fill(); ctx.strokeStyle = rgba(MUFF, 0.75); ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(hx, hy + 140, 150, 50, 0, 0.1, 2.9); ctx.stroke();
  ctx.strokeStyle = rgba([110, 80, 26], 1); ctx.lineWidth = 44; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hx + 70, hy + 160); ctx.quadraticCurveTo(hx + 90, hy + 260, hx + 60, hy + 380); ctx.stroke();
  // face up toward her: red glow from above, moon from the side
  ctx.fillStyle = '#160f0d'; ctx.beginPath(); ctx.ellipse(hx, hy, 100, 122, 0, 0, 7); ctx.fill();
  const g2 = ctx.createRadialGradient(hx - 10, hy - 30, 10, hx, hy, 130); g2.addColorStop(0, 'rgba(140,60,50,0.75)'); g2.addColorStop(1, 'rgba(20,10,10,0)'); ctx.fillStyle = g2; ctx.beginPath(); ctx.ellipse(hx, hy, 100, 122, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = rgba(MOONC, 0.5); ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(hx, hy, 100, 122, 0, -0.9, 0.8); ctx.stroke();
  // topi pulled low + pom
  ctx.fillStyle = '#06080b'; ctx.beginPath(); ctx.ellipse(hx, hy - 52, 108, 96, 0, Math.PI, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#0a0d11'; ctx.fillRect(hx - 110, hy - 66, 220, 34);
  for (let i = 0; i < 22; i++) { ctx.strokeStyle = rgba(SIGRED, 0.18); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx - 104 + i * 10, hy - 64); ctx.lineTo(hx - 104 + i * 10, hy - 34); ctx.stroke(); }
  ctx.fillStyle = '#07090c'; ctx.beginPath(); ctx.arc(hx + 6, hy - 156, 36, 0, 7); ctx.fill();
  // eyes wide, brows up, mouth open
  for (const sd of [-1, 1]) { ctx.fillStyle = 'rgba(225,215,205,0.92)'; ctx.beginPath(); ctx.ellipse(hx + sd * 36, hy - 6, 19, 14, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#100604'; ctx.beginPath(); ctx.arc(hx + sd * 36, hy - 10, 6.5, 0, 7); ctx.fill(); ctx.fillStyle = '#ff5a40'; ctx.beginPath(); ctx.arc(hx + sd * 36 - 2, hy - 12, 2, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#050304'; ctx.lineWidth = 6; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx + sd * 18, hy - 24); ctx.quadraticCurveTo(hx + sd * 38, hy - 38, hx + sd * 58, hy - 28); ctx.stroke(); }
  ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(hx, hy + 60, 24, 32, 0, 0, 7); ctx.fill();
  ctx.restore();
  // her red veil edge hanging into the top-left of frame, her hand reaching in from the bottom right
  ctx.save(); ctx.filter = 'blur(8px)'; ctx.fillStyle = '#4a0909'; ctx.beginPath(); ctx.moveTo(-100, -100); ctx.lineTo(420, -100); ctx.quadraticCurveTo(300, 260, 140, 560); ctx.quadraticCurveTo(40, 700, -100, 760); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(214,168,70,0.7)'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(420, -100); ctx.quadraticCurveTo(300, 260, 140, 560); ctx.quadraticCurveTo(40, 700, -100, 760); ctx.stroke();
  const hr = ease(clamp(lt / 1.3)); ctx.fillStyle = '#120a08'; limb(ctx, [1200, 2100], [lerp(1100, 860, hr), lerp(1950, 1640, hr)], 70, 50);
  for (let k = 0; k < 4; k++) limb(ctx, [lerp(1100, 860, hr), lerp(1950, 1640, hr)], [lerp(1100, 860, hr) - 70 - k * 8, lerp(1950, 1640, hr) - 120 + k * 34], 14, 9);
  ctx.restore();
  glowAt(ctx, 300, 200, 700, [255, 30, 20], 0.16);
  return { shake: 6 };
}

// ---- crossing: a train fills the frame; every coupling gap shows what waits beyond the barrier ----
const TR = { L: 1010, G: 240, speed: 1250 / 0.7316, t0: 47.009 };
function trainOffset(t) { return 590 + TR.speed * (t - TR.t0); }
function crossingWide(ctx, t, { who = 1, train = true, push = 0, eyes = 0 } = {}) {
  const P = makeCam({ x: 0.3, y: 1.45, z: lerp(7, 9.4, push), pitch: -0.01, f: 980 });
  nightBase(ctx, P, t, { moonAz: 0.34, moonEl: 0.3, moonR: 64, seed: 71 });
  poly(ctx, P, [[-30, 0, 9.5], [30, 0, 9.5], [30, 0, 60], [-30, 0, 60]], '#0c1419');
  poly(ctx, P, [[-1.6, 0, 9.5], [2.4, 0, 9.5], [2.4, 0, 60], [-1.6, 0, 60]], '#121b21');
  tracksX(ctx, P, 10.6, { lit: 0.3 });
  pole(ctx, P, 3.4, 15.5, 6.2, { lamp: 1, warm: WARM });
  groundPool(ctx, P, 2.4, 15.2, Math.PI, 3.6, 1.4, WARM, 0.42);
  barrier(ctx, P, -3.3, 11.6, { len: 3.5, side: 1 }); barrier(ctx, P, 4.2, 11.6, { len: 3.4, side: -1 });
  fog(ctx, P.horizon + 20, 260, t, { a: 0.3 });
  const dz = 13.2, d = P(0.35, 0, dz);
  if (who === 2 || who === 3) { const b = P(-1.7, 0, dz + 0.6); if (b) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(-1.45); cyclistSide(ctx, 0, 0, b.k * 0.95, { ph: 1.2, rider: false, rim: MOONC, rimA: 0.55 }); ctx.restore(); } }
  if (d) {
    groundPool(ctx, P, 0.35, dz, Math.PI, 1.2, 3.1, [255, 30, 20], 0.12);
    dulhan(ctx, d.x, d.y, d.k, { view: 'front', t, wind: 0.5, windDir: -1, lit: 0.5, eyes: who === 1 ? 0.6 : 1, rim: WARM, rimA: 0.7, rimSide: 1 });
    if (who === 3) { const g = P(1.05, 0, dz); cyclistFront(ctx, g.x, g.y, g.k, { ph: 0.7, rim: [255, 200, 140], rimA: 0.45, sehra: true, t, lean: 0 }); for (const sd of [-1, 1]) glowAt(ctx, g.x + sd * 0.035 * g.k, g.y - 1.6 * g.k, 0.1 * g.k, [255, 30, 20], 0.6 * eyes + 0.2); }
  }
  ctx.fillStyle = '#060a0d'; ctx.fillRect(-200, 1560, W + 400, 500);
  for (let i = 0; i < 220; i++) { const x = hash(i * 3) * W, y = 1590 + hash(i * 5) ** 1.4 * 340, r = 5 + (y - 1560) * 0.08 * hash(i * 7); const sh = 12 + hash(i) * 18; ctx.fillStyle = `rgb(${sh},${sh + 4},${sh + 7})`; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, 0, 0, 7); ctx.fill(); }
  for (const [y, w] of [[1650, 18], [1790, 30]]) { ctx.fillStyle = '#0b0f12'; ctx.fillRect(-200, y, W + 400, w); ctx.fillStyle = rgba(MOONC, 0.4); ctx.fillRect(-200, y, W + 400, 3); }
  if (train) {
    const off = trainOffset(t), top = 430, h = 1080, per = TR.L + TR.G;
    const sh = Math.sin(t * 47) * 3;
    ctx.save(); ctx.translate(0, sh);
    wagonStrip(ctx, off, top, h, { L: TR.L, G: TR.G, lit: 0.8, seed: 3, coupler: false });
    let start = -((off % per) + per) % per - per;
    for (let x = start; x < W + per; x += per) {
      ctx.fillStyle = 'rgba(255,190,120,0.35)'; ctx.fillRect(x + TR.L - 6, top, 6, h); ctx.fillStyle = rgba(MOONC, 0.25); ctx.fillRect(x, top, 5, h);
      ctx.fillStyle = '#030506'; ctx.fillRect(x + 40, top + h - 10, TR.L - 80, 120);
      for (const wx of [110, 260, TR.L - 260, TR.L - 110]) { ctx.fillStyle = '#05080a'; ctx.beginPath(); ctx.arc(x + wx, top + h + 80, 62, 0, 7); ctx.fill(); ctx.strokeStyle = rgba(MOONC, 0.3); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + wx, top + h + 80, 58, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke(); }
      for (let k = 0; k < 6; k++) { const sx = x + 260 + hash(k + Math.floor(t * 30)) * 30, sy = top + h + 140; ctx.fillStyle = `rgba(255,${160 + 80 * hash(k * 3)},90,${0.6 * hash(k * 9 + Math.floor(t * 40))})`; ctx.fillRect(sx - k * 14, sy - hash(k) * 30, 10, 3); }
      ctx.fillStyle = '#020304'; ctx.fillRect(x + TR.L, top + h * 0.93, TR.G, 22);
    }
    ctx.restore();
    fog(ctx, 600, 500, t, { a: 0.14, c: [120, 110, 95], speed: 400 });
  } else {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { const x = hash(i) * W, y = 300 + hash(i * 3) * 1000; ctx.fillStyle = `rgba(140,160,165,${0.05 + 0.05 * hash(i * 7)})`; ctx.fillRect(x - ((t * 600 + i * 50) % 1400), y, 400, 2); } ctx.restore();
  }
  ctx.save(); ctx.filter = 'blur(10px)'; ctx.fillStyle = '#010203'; ctx.fillRect(-40, -200, 120, H + 400);
  ctx.fillRect(-60, 520, 300, 120); ctx.restore();
  const alt = Math.floor(t * 2.2) % 2; for (let i = 0; i < 2; i++) { const on = (i === alt) ? 1 : 0.12; glowAt(ctx, 40 + i * 150, 580, 210, SIGRED, 0.45 * on); ctx.fillStyle = `rgba(255,${60 + 60 * on},${50 + 40 * on},${0.25 + 0.7 * on})`; ctx.beginPath(); ctx.arc(40 + i * 150, 580, 36, 0, 7); ctx.fill(); }
  fog(ctx, 1250, 300, t, { a: 0.2, speed: 80 });
}
export function s33(ctx, t, lt, u) { crossingWide(ctx, t, { who: 1 }); return {}; }
export function s34(ctx, t, lt, u) { crossingWide(ctx, t, { who: 2, eyes: 0.4 }); return {}; }
export function s35(ctx, t, lt, u) { crossingWide(ctx, t, { who: 3, eyes: 0.5 }); return {}; }
export function s36(ctx, t, lt, u) { crossingWide(ctx, t, { who: 3, train: false, push: ease(u), eyes: sm(51.8, 52.6, t) }); return {}; }
export function s37(ctx, t, lt, u) {
  // two-shot: dulhan and her groom, eyes glowing
  const P = makeCam({ x: 0.85, y: 1.45, z: lerp(14.6, 15.0, u), pitch: 0.0, f: 1000 });
  nightBase(ctx, P, t, { moonAz: 0.3, moonEl: 0.26, moonR: 55, seed: 53 });
  fog(ctx, P.horizon + 30, 240, t, { a: 0.25 });
  const d = P(0.5, 0, 18.1), gp = P(1.25, 0, 18.1);
  glowAt(ctx, 700, 1500, 700, WARM, 0.18);
  dulhan(ctx, d.x, d.y, d.k, { view: 'front', t, wind: 0.4, windDir: -1, lit: 0.45, eyes: 1, rim: WARM, rimA: 0.6, rimSide: -1 });
  cyclistFront(ctx, gp.x, gp.y, gp.k, { ph: 0.7, rim: [255, 200, 140], rimA: 0.45, sehra: true, t, lean: 0 });
  for (const sd of [-1, 1]) { glowAt(ctx, gp.x + sd * 0.035 * gp.k, gp.y - 1.6 * gp.k, 0.12 * gp.k, [255, 30, 20], 0.85); }
  return {};
}
export function s38(ctx, t, lt, u) {
  // final hit: the wedding card on the rail in lamp light
  ctx.fillStyle = '#05080b'; ctx.fillRect(-200, -200, W + 400, H + 400);
  for (let i = 0; i < 420; i++) { const x = hash(i * 3) * W, y = 300 + hash(i * 5) * 1400, r = 10 + hash(i * 7) * 26; const sh = 14 + hash(i) * 22; ctx.fillStyle = `rgb(${sh},${sh + 5},${sh + 8})`; ctx.beginPath(); for (let k = 0; k < 6; k++) { const an = k / 6 * 6.283 + hash(i + k); const rr = r * (0.7 + 0.3 * hash(i * 11 + k)); k ? ctx.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr * 0.7) : ctx.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr * 0.7); } ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(150,185,195,0.12)'; ctx.fillRect(x - r * 0.4, y - r * 0.5, r * 0.6, 2); }
  ctx.save(); ctx.translate(540, 960); ctx.rotate(-0.5); ctx.fillStyle = '#0b0f12'; ctx.fillRect(-900, 80, 1800, 90); ctx.fillStyle = 'rgba(170,205,215,0.55)'; ctx.fillRect(-900, 80, 1800, 6); ctx.restore();
  glowAt(ctx, 560, 900, 520, WARM, 0.35);
  weddingCard(ctx, 560, 900, 520, -0.32, { lit: 0.9 });
  return {};
}
export function sEnd(ctx, t, lt, u) {
  ctx.fillStyle = '#000'; ctx.fillRect(-200, -200, W + 400, H + 400);
  const e = 0.35 + 0.65 * sm(0.05, 0.6, lt); const blink = (t > 56.2 && t < 56.32) ? 0.05 : 1;
  for (const sd of [-1, 1]) { glowAt(ctx, 540 + sd * 60, 860, 90, [255, 30, 20], 0.7 * e * blink); ctx.fillStyle = `rgba(255,170,150,${e * blink})`; ctx.beginPath(); ctx.ellipse(540 + sd * 60, 860, 22, 9 * blink, 0, 0, 7); ctx.fill(); }
  text(ctx, 'उसे उसका साजन मिल गया', 540, 1080, 70, { color: '#f3ebe0', glow: 'rgba(255,40,30,0.7)', alpha: sm(0.15, 0.7, lt) });
  text(ctx, '@doomsday_penguin', 540, 1185, 34, { color: 'rgba(220,210,200,0.75)', font: 'Noto Sans', alpha: sm(0.4, 0.9, lt) });
  return { vignette: 0.6, chroma: 0 };
}
