// "कमरा नंबर 13" v2 — account cartoon look on a multiplane fake-3D camera, locked to the creator's audio (audio-only permission).
import fs from 'node:fs';
const T = await import('../kits/remake-toon/toon.mjs');
const M = await import('../kits/remake-toon/mp.mjs');
const E = await import('../kits/remake-toon/env2d.mjs');
const AL = await import('../kits/remake-toon/autolight.mjs');
const { clamp, lerp, ease, easeOut, hash, rgba, mix, CAST, glow, INK } = T;
const { G } = E;

const DUR = 110.92;
// v4 (Dec 11): captions re-timed to Whisper word times on the creator audio; picture re-cut to the voice through a time map
const LINES = (() => { try { return JSON.parse(fs.readFileSync(process.env.REEL_DIR ? process.env.REEL_DIR + '/lines_v4.json' : '/root/work/reel3/lines_v4.json', 'utf8')); } catch { return []; } })();
const MAPX = [0, 2.0, 5.1, 7.8, 9.7, 11.4, 15.4, 18.4, 20.1, 22.6, 23.5, 26.4, 27.5, 29.4, 30.9, 33.9, 36.0, 40.3, 41.9, 43.5, 46.4, 48.6, 50.6, 52.2, 54.5, 56.3, 57.3, 59.8, 60.7, 63.0, 65.5, 67.1, 69.5, 71.2, 73.7, 75.3, 76.2, 78.0, 79.7, 83.6, 85.9, 86.5, 87.7, 90.0, 92.7, 95.1, 99.0, 100.5, 102.7, 104.1, 106.3, 106.9, 110.92], MAPY = [0, 2.52, 5.26, 7.42, 9.26, 11.72, 14.92, 17.78, 19.28, 22.3, 24.56, 26.5, 27.94, 30.3, 32.32, 34.1, 36.52, 39.38, 41.52, 44.52, 45.78, 47.96, 50.06, 51.78, 53.14, 54.84, 55.84, 58.44, 59.5, 61.42, 63.48, 65.02, 66.6, 69.0, 70.66, 72.1, 73.16, 74.9, 76.88, 79.7, 81.56, 82.76, 85.12, 86.96, 89.44, 92.14, 94.4, 98.5, 100.98, 102.26, 104.54, 106.22, 110.92]; // old caption start -> heard start
export function RINV(T) { if (T <= MAPY[0]) return T; for (let i = 1; i < MAPY.length; i++) if (T <= MAPY[i]) return MAPX[i - 1] + (T - MAPY[i - 1]) * (MAPX[i] - MAPX[i - 1]) / (MAPY[i] - MAPY[i - 1]); return T; }
let __T = 0;
const VENV = (() => { try { return JSON.parse(fs.readFileSync(process.env.REEL_DIR ? process.env.REEL_DIR + '/voice_env.json' : '/root/work/reel3/voice_env.json', 'utf8')); } catch { return {}; } })();
const voice = (t) => VENV[Math.min(VENV.length - 1, Math.max(0, Math.round(__T * 30)))] || 0; // real audio time
const HITS = [0.3, 1.37, 9.7, 10.93, 15.4, 18.23, 20.03, 23.4, 30.8, 33.77, 37.87, 40.27, 41.73, 42.23, 43.0, 43.8, 46.5, 52.17, 54.37, 57.27, 59.83, 60.63, 63.0, 67.0, 71.03, 71.47, 72.13, 73.67, 77.8, 79.57, 83.53, 84.27, 85.97, 87.53, 88.6, 94.97, 99.13, 100.4, 102.6, 103.9, 106.1, 109.4];
const BIG = new Set([0.3, 10.93, 43.8, 59.83, 72.13, 84.27, 88.6, 99.13, 103.9, 109.4]);
export function hitE(t) { let e = 0; for (const h of HITS) { const d = t - h; if (d >= 0 && d < 0.7) e = Math.max(e, (BIG.has(h) ? 1 : 0.4) * Math.exp(-d * 6.5)); } return e; }
const after = (t, h, k = 6) => (t < h ? 0 : Math.exp(-(t - h) * k));
const LIGHTNING = [0.3, 1.37, 78.4, 84.27];
const flash = (t) => { let f = 0; for (const L of LIGHTNING) { const d = t - L; if (d >= 0 && d < 0.9) f = Math.max(f, Math.exp(-d * 7) * (0.6 + 0.4 * Math.sin(d * 60))); } return clamp(f); };

const RAHUL = { ...CAST.raghav, topColor: '#2d4a7a', bottomColor: '#3a3a48' };
const UNCLE = { skin: '#b07850', hair: 'bald', hairColor: '#cfc8bc', mustache: '#d8d2c6', wrinkles: true, topColor: '#d9d4c6', bottomColor: '#cfc9b8', brow: '#d8d2c6', cheeks: 0.2 };
const GIRL = { skin: '#b9c0c4', hair: 'long', hairColor: '#0e0e12', saree: { body: '#d9d6cf', border: '#9a958c', pallu: '#d9d6cf' }, brow: '#2a2a30', cheeks: 0, sockets: 0.6, child: true };
const S = 0.42;
const HEAD = G - 705 * S; // head-centre y for a standing adult at scale S
const KID = G - 705 * S * 0.86;
const NIGHT = '#0b1430', AMBER = '#ffcf8a', MOON = '#cfe0ff';

// ------------------------------------------------------------ helpers --
const view = (c, z, k = 1.25) => { const d = Math.max(1, z - c.z); return [540 * d / 1000 * k, 960 * d / 1000 * k]; };
export function rain(c, t, z, o = {}) {
  const { n = 70, a = 0.32, len = 70, seed = 1, color = '#9fb4d8', speed = 2600, blur } = o;
  return { z, blur, noHaze: true, draw: (ctx) => {
    const d = z - c.z; const [hw, hh] = view(c, z); const L = len * d / 1000; const sp = speed * d / 1000;
    ctx.save(); ctx.strokeStyle = rgba(color, a); ctx.lineWidth = 2.2 * d / 1000; ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i < n; i++) { const x = c.x + (hash(i * 1.3 + seed) - 0.5) * 2 * hw; const y = c.y - hh + ((hash(i * 3.1 + seed) * 2 * hh + t * sp * (0.8 + 0.4 * hash(i + seed))) % (2 * hh)); ctx.moveTo(x, y); ctx.lineTo(x - L * 0.12, y + L); }
    ctx.stroke(); ctx.restore(); } };
}
export function dust(c, t, z, o = {}) {
  const { n = 26, a = 0.4, color = MOON, seed = 3, blur = 3 } = o;
  return { z, blur, noHaze: true, draw: (ctx) => { const d = z - c.z; const [hw, hh] = view(c, z, 1); ctx.save(); for (let i = 0; i < n; i++) { const k = (t * 0.05 + hash(i + seed * 7)) % 1; ctx.fillStyle = rgba(color, a * Math.sin(k * Math.PI)); ctx.beginPath(); ctx.arc(c.x + (hash(i + seed) - 0.5) * 2 * hw + Math.sin(t * 0.4 + i) * 10, c.y + (hash(i + 5 + seed) - 0.5) * 2 * hh - k * 60, (2 + hash(i + 9) * 3) * d / 1000, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); } };
}
export function talkSt(t, extra = {}) { return { t, mouth: 'neutral', talk: clamp(voice(t) * 1.25), ...extra }; }
export function clockFace(ctx, x, y, s, txt, glowA = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#1a1416'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-150, -70, 300, 140, 18); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#0a0606'; ctx.fillRect(-128, -50, 256, 100);
  ctx.font = 'bold 92px "Noto Sans Devanagari"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = rgba('#ff2a1a', 0.9 * glowA); ctx.shadowBlur = 24; ctx.fillStyle = mix('#5a1010', '#ff3b2a', glowA); ctx.fillText(txt, 0, 4);
  ctx.restore();
}
export function phone(ctx, x, y, s, t, { label = 'मकान मालिक', timer = '00:03', lit = 1, crack = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#1b1d24'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-60, -110, 120, 220, 18); ctx.fill(); ctx.stroke();
  ctx.fillStyle = mix('#202838', '#e6eefc', lit); ctx.beginPath(); ctx.roundRect(-50, -96, 100, 192, 10); ctx.fill();
  if (lit > 0.2) { ctx.fillStyle = '#26344c'; ctx.font = 'bold 15px "Noto Sans Devanagari"'; ctx.textAlign = 'center'; ctx.fillText(label, 0, -58); ctx.font = '14px "Noto Sans Devanagari"'; ctx.fillText(timer, 0, -36); ctx.fillStyle = '#d8342c'; ctx.beginPath(); ctx.arc(0, 62, 15, 0, Math.PI * 2); ctx.fill(); }
  if (crack) { ctx.strokeStyle = rgba('#ffffff', 0.85); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-10, -20); ctx.lineTo(-40, -80); ctx.moveTo(-10, -20); ctx.lineTo(30, -90); ctx.moveTo(-10, -20); ctx.lineTo(44, 30); ctx.moveTo(-10, -20); ctx.lineTo(-46, 60); ctx.moveTo(-10, -20); ctx.lineTo(6, 90); ctx.stroke(); }
  ctx.restore();
  if (lit > 0.2) glow(ctx, x, y, 260 * s, '#bcd4ff', 0.35 * lit);
}
export function girlPortrait(cx, x, y, s, t, o = {}) { cx.save(); cx.translate(x, y); cx.scale(s, s); T.drawToon(cx, GIRL, { t: 0, body: 'head', autoBlink: false, eyes: o.eyes ?? 'open', pupil: 0.3, mouth: 'neutral', tint: o.tint ?? { color: '#7d8a8e', k: 0.25 } }); cx.restore(); }

// ------------------------------------------------------------ exterior --
export function building(ctx, t, o = {}) {
  const x0 = -700, x1 = 700, top = G - 2600; const f = o.flash ?? 0;
  ctx.save();
  ctx.fillStyle = mix('#29324a', '#8fa2c8', f * 0.6); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.fillRect(x0, top, x1 - x0, G - top); ctx.strokeRect(x0, top, x1 - x0, G - top);
  ctx.fillStyle = rgba('#000000', 0.25); for (let k = 0; k < 14; k++) ctx.fillRect(x0 + 40 + hash(k + 3) * 1200, top + hash(k + 9) * 2400, 6 + hash(k) * 10, 80 + hash(k + 1) * 220); // damp streaks
  ctx.strokeStyle = rgba('#000000', 0.45); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0 + 200, top + 300); ctx.lineTo(x0 + 240, top + 520); ctx.lineTo(x0 + 210, top + 700); ctx.moveTo(x1 - 260, top + 1300); ctx.lineTo(x1 - 300, top + 1500); ctx.stroke();
  for (let r = 0; r < 12; r++) for (let q = 0; q < 6; q++) {
    const wx = x0 + 90 + q * 215, wy = top + 120 + r * 205; const lit = hash(r * 7 + q * 13) > 0.72; const is13 = r === 1 && q === 3;
    ctx.fillStyle = is13 ? mix('#3a2a1a', '#ffd27a', o.lit13 ?? 0.9) : lit ? mix('#ffcf6a', '#ffe7b0', hash(r + q)) : mix('#10141f', '#3a4664', f); ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.fillRect(wx, wy, 120, 140); ctx.strokeRect(wx, wy, 120, 140); ctx.beginPath(); ctx.moveTo(wx + 60, wy); ctx.lineTo(wx + 60, wy + 140); ctx.moveTo(wx, wy + 70); ctx.lineTo(wx + 120, wy + 70); ctx.stroke();
    ctx.fillStyle = '#1c2232'; ctx.fillRect(wx - 10, wy + 140, 140, 14);
    if (is13 && (o.girl ?? 0) > 0) { ctx.save(); ctx.globalAlpha = o.girl; ctx.beginPath(); ctx.rect(wx, wy, 120, 140); ctx.clip(); ctx.translate(wx + 60, wy + 40); ctx.scale(0.15, 0.15); T.drawToon(ctx, GIRL, { t, flat: { fill: '#05060a', line: '#05060a' } }); ctx.restore(); }
  }
  ctx.fillStyle = '#1a1f2e'; ctx.fillRect(x0 + 120, top - 220, 260, 220); ctx.strokeRect(x0 + 120, top - 220, 260, 220); // water tank
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x1 - 200, top); ctx.lineTo(x1 - 200, top - 420); ctx.moveTo(x1 - 260, top - 340); ctx.lineTo(x1 - 140, top - 340); ctx.stroke();
  ctx.fillStyle = '#3b2a1a'; ctx.fillRect(-120, G - 380, 240, 380); ctx.strokeRect(-120, G - 380, 240, 380); // entrance
  ctx.fillStyle = mix('#ffcf6a', '#fff', 0.2); ctx.fillRect(-100, G - 360, 200, 120);
  ctx.restore();
}
export function streetSet(W, H, c, t, o = {}) {
  const f = flash(t);
  const items = [];
  items.push({ z: 6000, noHaze: true, draw: (ctx) => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mix('#05070f', '#6a7ca8', f)); g.addColorStop(1, mix('#1a2440', '#9fb0d8', f)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (f > 0.2) { ctx.strokeStyle = rgba('#eaf2ff', f); ctx.lineWidth = 5 * W / 1080; ctx.beginPath(); let x = W * 0.72, y = 0; ctx.moveTo(x, y); for (let i = 0; i < 9; i++) { x += (hash(i + 77) - 0.5) * 90 * W / 1080; y += H * 0.05; ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.restore(); } });
  items.push({ z: 4200, draw: (ctx) => { ctx.save(); ctx.fillStyle = mix('#0d1220', '#3a4a70', f); for (let k = -3; k <= 3; k++) { if (k === 0) continue; const hgt = 1800 + hash(k + 40) * 1400; ctx.fillRect(k * 1100 - 450, G - hgt, 900, hgt + 200); } ctx.fillStyle = '#ffcf6a'; for (let i = 0; i < 26; i++) { const k = Math.floor(hash(i) * 6) - 3; if (k === 0) continue; ctx.fillRect(k * 1100 - 400 + hash(i + 2) * 760, G - 200 - hash(i + 5) * 1600, 50, 70); } ctx.restore(); } });
  items.push({ z: 2000, draw: (ctx) => building(ctx, t, { flash: f, girl: o.girl ?? 0, lit13: o.lit13 }) });
  items.push({ z: 1999, draw: (ctx) => { ctx.save(); ctx.fillStyle = mix('#151b2a', '#4a5a80', f); ctx.fillRect(-6000, G, 12000, 3000); ctx.fillStyle = rgba('#ffcf6a', 0.12); ctx.fillRect(-120, G + 10, 240, 900); ctx.restore(); } });
  items.push({ z: 1990, draw: (ctx) => { E.quad(ctx, W, H, c, [[-3000, G, Math.max(c.z + 20, 200)], [3000, G, Math.max(c.z + 20, 200)], [3000, G, 1990], [-3000, G, 1990]], mix('#121826', '#3a4868', f), INK, 0); for (let k = 0; k < 7; k++) { const z = 500 + k * 220; E.line3(ctx, W, H, c, [-20, G, z], [-20, G, z + 110], rgba('#c8d2e8', 0.25), 8); } E.groundEllipse(ctx, W, H, c, -560, 900, 260, 160, rgba('#ffe0a0', 0.22)); E.groundEllipse(ctx, W, H, c, 0, 1700, 240, 220, rgba('#ffcf6a', 0.16)); } });
  items.push(rain(c, t, 1600, { n: 90, a: 0.22, seed: 2 }));
  if (o.post !== false) items.push({ z: 900, draw: (ctx) => { E.streetLight(ctx, W, H, c, -420, 900, 1, { color: '#2a3346', on: 0.8 }); } });
  items.push(rain(c, t, Math.max(c.z + 300, 700), { n: 60, a: 0.3, seed: 5, len: 90 }));
  items.push(rain(c, t, c.z + 140, { n: 26, a: 0.35, seed: 9, len: 120, blur: 4 }));
  return items;
}
const EXT_ENV = { haze: { color: '#101830', dist: 1400, max: 0.45 }, maxBlur: 12 };

// ------------------------------------------------------------ corridor --
const CW = 300, CT = G - 760;
export function doorOnWall(ctx, W, H, c, side, z0, z1, num, o = {}) {
  const x = side * CW; const top = G - 520;
  E.quad(ctx, W, H, c, [[x, top, z0], [x, top, z1], [x, G, z1], [x, G, z0]], o.color || '#4a3020', INK, 4);
  const p = M.projectPt(W, H, c, x, top + 70, (z0 + z1) / 2);
  if (p && num) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = num === '13' ? '#c9a24a' : '#8a7a5a'; ctx.font = `bold ${Math.max(6, 34 * p.s)}px "Noto Sans Devanagari"`; ctx.textAlign = 'center'; ctx.fillText(num, p.x, p.y); ctx.restore(); }
}
export function corridor(W, H, c, t, o = {}) {
  const fl = o.flicker ? (0.55 + 0.45 * Math.sin(t * 31) * Math.sin(t * 7.7) > 0.25 ? 1 : 0.35) : 1;
  const L = (o.lamp ?? 1) * fl; const items = [];
  items.push({ z: 3400, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#05060a'; ctx.fillRect(-CW, CT, 2 * CW, G - CT); if (o.endWindow !== false) { ctx.fillStyle = '#1c2a48'; ctx.fillRect(-90, CT + 160, 180, 240); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.strokeRect(-90, CT + 160, 180, 240); } ctx.restore(); } });
  items.push({ z: 3300, draw: (ctx) => {
    E.quad(ctx, W, H, c, [[-CW, G, 300], [CW, G, 300], [CW, G, 3400], [-CW, G, 3400]], mix('#1d1a1a', '#5a4a3a', L * 0.6), INK, 3);
    E.quad(ctx, W, H, c, [[-CW, CT, 300], [CW, CT, 300], [CW, CT, 3400], [-CW, CT, 3400]], mix('#0c0d12', '#3a3630', L * 0.5), INK, 3);
    for (const sd of [-1, 1]) E.quad(ctx, W, H, c, [[sd * CW, CT, 300], [sd * CW, CT, 3400], [sd * CW, G, 3400], [sd * CW, G, 300]], mix(sd < 0 ? '#1a2234' : '#161c2c', sd < 0 ? '#6a6050' : '#5a5244', L * 0.55), INK, 3);
    for (let z = 500; z < 3400; z += 220) E.line3(ctx, W, H, c, [-CW, G, z], [CW, G, z], rgba('#000000', 0.35), 2);
    const doors = [[1, 700, 960, '12'], [-1, 1250, 1510, '14'], [1, 1800, 2060, o.d13 ? '' : '15'], [-1, 2300, 2560, '16']];
    for (const [sd, z0, z1, n] of doors) doorOnWall(ctx, W, H, c, sd, z0, z1, n);
    for (const z of [900, 1900, 2900]) { const p = M.projectPt(W, H, c, 0, CT + 20, z); if (p) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = rgba('#ffe7b0', 0.9 * L); ctx.beginPath(); ctx.ellipse(p.x, p.y, 26 * p.s, 12 * p.s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); M.shaft(ctx, W, H, c, { x: 0, y: CT + 20, z, spread: 24, length: 900, color: '#ffd9a0', alpha: 0.08 * L, t }); } }
  } });
  items.push(dust(c, t, c.z + 420, { color: '#ffe0b0', a: 0.35 * L }));
  return { items, L };
}
const COR_ENV = { haze: { color: '#0a0c14', dist: 1200, max: 0.55 }, maxBlur: 12 };

// door 13 seen head-on (from the corridor or from inside the room)
export function doorFront(W, H, c, t, o = {}) {
  const z = o.z ?? 1000; const shake = o.shake ?? 0; const items = [];
  const inside = o.inside; const L = o.light ?? 1;
  items.push({ z: z + 1, draw: (ctx) => { ctx.save(); ctx.fillStyle = inside ? '#141a2a' : mix('#1a1e2a', '#5a5040', L * 0.6); ctx.fillRect(-1600, G - 1800, 3200, 1800); ctx.fillStyle = inside ? '#2a2420' : '#3a2a20'; ctx.fillRect(-1600, G, 3200, 1200); ctx.strokeStyle = rgba('#000', 0.3); ctx.lineWidth = 3; for (let x = -1600; x < 1600; x += 160) { ctx.beginPath(); ctx.moveTo(x, G); ctx.lineTo(x * 1.6, G + 1200); ctx.stroke(); } ctx.restore(); } });
  items.push({ z, draw: (ctx) => {
    ctx.save(); ctx.translate((hash(Math.floor(t * 40)) - 0.5) * 8 * shake, 0);
    ctx.fillStyle = '#3a2516'; ctx.fillRect(-240, G - 680, 480, 680); // frame
    ctx.fillStyle = inside ? '#4a3626' : mix('#4a3020', '#7a5236', L * 0.5); ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.fillRect(-200, G - 650, 400, 640); ctx.strokeRect(-200, G - 650, 400, 640);
    ctx.strokeStyle = rgba('#000', 0.35); ctx.lineWidth = 5; ctx.strokeRect(-160, G - 610, 320, 250); ctx.strokeRect(-160, G - 330, 320, 290);
    ctx.fillStyle = '#c9a24a'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(inside ? -150 : 150, G - 330, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (!inside) { ctx.save(); ctx.translate(0, G - 560); ctx.rotate(o.plateTilt ?? 0); ctx.fillStyle = '#b08a3a'; ctx.fillRect(-60, -40, 120, 80); ctx.strokeRect(-60, -40, 120, 80); ctx.fillStyle = '#2a1a0c'; ctx.font = 'bold 62px "Noto Sans Devanagari"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('13', 0, 4); ctx.restore(); }
    else { ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.arc(0, G - 520, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.restore();
    if (inside && (o.gap ?? 0) > 0) { // light under the door, broken by two small feet
      ctx.save(); const g = o.gap; ctx.fillStyle = rgba('#ffd9a0', 0.9 * g); ctx.fillRect(-200, G - 12, 400, 12);
      const gr = ctx.createLinearGradient(0, G, 0, G + 260); gr.addColorStop(0, rgba('#ffd9a0', 0.5 * g)); gr.addColorStop(1, rgba('#ffd9a0', 0)); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(-200, G); ctx.lineTo(200, G); ctx.lineTo(330, G + 260); ctx.lineTo(-330, G + 260); ctx.closePath(); ctx.fill();
      if ((o.feet ?? 0) > 0) { for (const fx of [-38, 16]) { ctx.fillStyle = rgba('#05060a', o.feet); ctx.fillRect(fx, G - 12, 22, 12); const sg = ctx.createLinearGradient(0, G, 0, G + 150); sg.addColorStop(0, rgba('#05060a', 0.75 * o.feet)); sg.addColorStop(1, rgba('#05060a', 0)); ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(fx, G); ctx.lineTo(fx + 22, G); ctx.lineTo(fx * 1.4 + 30, G + 150); ctx.lineTo(fx * 1.4, G + 150); ctx.closePath(); ctx.fill(); } }
      ctx.restore();
    }
  } });
  return items;
}

// ------------------------------------------------------------ room 13 --
export function room(W, H, c, t, o = {}) {
  const night = o.night ?? 1; const f = flash(t); const items = [];
  const wallC = mix('#8a5a34', '#1a2238', night), sideC = mix('#74492a', '#141a2c', night), floorC = mix('#6a4426', '#1a1a24', night);
  items.push({ z: 1800, draw: (ctx) => { ctx.save();
    ctx.fillStyle = wallC; ctx.fillRect(-900, G - 1400, 1800, 1400);
    ctx.fillStyle = mix('#7a2e22', '#2a1a2a', night); ctx.fillRect(-900, G - 1000, 1800, 26);
    // window with rain outside
    ctx.fillStyle = mix('#1c2a48', '#6a7ca8', f); ctx.fillRect(-640, G - 1060, 380, 460); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.strokeRect(-640, G - 1060, 380, 460);
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-450, G - 1060); ctx.lineTo(-450, G - 600); ctx.moveTo(-640, G - 830); ctx.lineTo(-260, G - 830); ctx.stroke();
    ctx.strokeStyle = rgba('#9fb4d8', 0.35); ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 24; i++) { const x = -630 + hash(i) * 360, y = G - 1060 + ((hash(i + 3) * 460 + t * 700) % 460); ctx.moveTo(x, y); ctx.lineTo(x - 4, Math.min(G - 600, y + 30)); } ctx.stroke();
    ctx.fillStyle = mix('#b8463a', '#3a2440', night); for (const sx of [-700, -290]) { ctx.beginPath(); ctx.moveTo(sx, G - 1100); ctx.quadraticCurveTo(sx + 50, G - 800, sx + 20, G - 560); ctx.lineTo(sx + 70, G - 560); ctx.quadraticCurveTo(sx + 100, G - 820, sx + 70, G - 1100); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); }
    // calendar + switchboard
    ctx.fillStyle = mix('#efe6d0', '#4a4a5a', night * 0.8); ctx.fillRect(250, G - 1020, 150, 190); ctx.strokeRect(250, G - 1020, 150, 190); ctx.fillStyle = '#c0392b'; ctx.fillRect(250, G - 1020, 150, 40);
    ctx.restore(); } });
  items.push({ z: 1790, draw: (ctx) => {
    E.quad(ctx, W, H, c, [[-900, G, 400], [900, G, 400], [900, G, 1800], [-900, G, 1800]], floorC, INK, 3);
    for (let z = 500; z < 1800; z += 120) E.line3(ctx, W, H, c, [-900, G, z], [900, G, z], rgba('#000', 0.25), 2);
    E.quad(ctx, W, H, c, [[-900, G - 1400, 400], [-900, G - 1400, 1800], [-900, G, 1800], [-900, G, 400]], sideC, INK, 3);
    E.quad(ctx, W, H, c, [[900, G - 1400, 400], [900, G - 1400, 1800], [900, G, 1800], [900, G, 400]], sideC, INK, 3);
    if (night > 0.5) { // moonlight patch from the window
      const a = 0.18 + 0.4 * f; E.quad(ctx, W, H, c, [[-640, G, 1500], [-240, G, 1500], [-120, G, 1000], [-560, G, 1000]], rgba(MOON, a), null, 0);
    }
  } });
  // bed (side-on box) with blanket, at x 250
  const bx0 = 40, bx1 = 640, bz0 = 1250, bz1 = 1550, top = G - 230;
  items.push({ z: 1400, draw: (ctx) => {
    E.quad(ctx, W, H, c, [[bx0, top, bz1], [bx1, top, bz1], [bx1, G, bz1], [bx0, G, bz1]], '#3a2416', INK, 3);
    E.quad(ctx, W, H, c, [[bx0 - 20, G - 520, bz1], [bx0 + 20, G - 520, bz1], [bx0 + 20, G, bz1], [bx0 - 20, G, bz1]], '#4a2c18', INK, 3);
    E.quad(ctx, W, H, c, [[bx0, top, bz0], [bx1, top, bz0], [bx1, top, bz1], [bx0, top, bz1]], mix('#d8cfbf', '#5a6078', night), INK, 3);
    E.quad(ctx, W, H, c, [[bx0, top, bz0], [bx1, top, bz0], [bx1, top + 60, bz0], [bx0, top + 60, bz0]], mix('#b8a88f', '#3a4058', night), INK, 3);
    E.quad(ctx, W, H, c, [[bx0, top + 60, bz0], [bx1, top + 60, bz0], [bx1, G, bz0], [bx0, G, bz0]], '#05060a', null, 0); // dark gap under the bed
    E.quad(ctx, W, H, c, [[bx0 - 20, G - 520, bz0], [bx0 + 20, G - 520, bz0], [bx0 + 20, G, bz0], [bx0 - 20, G, bz0]], '#4a2c18', INK, 3);
    E.quad(ctx, W, H, c, [[bx1 - 20, top - 60, bz0], [bx1 + 20, top - 60, bz0], [bx1 + 20, G, bz0], [bx1 - 20, G, bz0]], '#4a2c18', INK, 3);
    if ((o.eyes ?? 0) > 0) { const p1 = M.projectPt(W, H, c, 300, G - 70, bz0 + 40), p2 = M.projectPt(W, H, c, 350, G - 70, bz0 + 40); for (const p of [p1, p2]) if (p) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); glow(ctx, p.x, p.y, 40 * p.s, '#e8f2ff', 0.5 * o.eyes); ctx.fillStyle = rgba('#f4f8ff', o.eyes); ctx.beginPath(); ctx.ellipse(p.x, p.y, 9 * p.s, 5 * p.s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } }
  } });
  if (o.sleeper) items.push({ z: 1360, draw: (ctx) => { ctx.save(); ctx.translate(0, 0); const p = M.projectPt(W, H, c, bx0 + 90, top - 30, 1400); ctx.restore();
    ctx.save(); ctx.fillStyle = mix('#e8e2d2', '#8a90a8', night); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(bx0 + 30, top - 40, 130, 44, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = mix('#3f6a8a', '#2a3a5a', night); ctx.beginPath(); ctx.moveTo(bx0 + 150, top); ctx.quadraticCurveTo(bx0 + 280, top - 110, bx0 + 420, top - 70); ctx.quadraticCurveTo(bx1 - 40, top - 50, bx1 - 10, top); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.translate(bx0 + 120, top - 70); ctx.rotate(-Math.PI / 2 + 0.15); ctx.scale(0.3, 0.3); T.drawToon(ctx, RAHUL, { t, body: 'head', eyes: o.sleeperEyes ?? 'sleep', mouth: 'neutral', tint: { color: '#26345a', k: 0.35 * night } }); ctx.restore(); } });
  // side table + clock
  items.push({ z: 1300, draw: (ctx) => {
    E.quad(ctx, W, H, c, [[-200, G - 260, 1260], [-20, G - 260, 1260], [-20, G, 1260], [-200, G, 1260]], '#3a2416', INK, 3);
    E.quad(ctx, W, H, c, [[-210, G - 260, 1160], [-10, G - 260, 1160], [-10, G - 260, 1260], [-210, G - 260, 1260]], '#5a3a22', INK, 3);
    ctx.save(); clockFace(ctx, -110, G - 300, 0.3, o.clock ?? '3:13', o.clockGlow ?? 0.8); ctx.restore();
    if (night < 0.5) { E.lantern(ctx, -150, G - 380, 0.35, t, { on: 1 }); }
  } });
  items.push(dust(c, t, c.z + 360, { color: night > 0.5 ? MOON : '#ffe0b0', a: 0.35 }));
  return items;
}
const ROOM_ENV = { haze: { color: '#0a0e1c', dist: 1500, max: 0.5 }, maxBlur: 12 };
const WARM_ENV = { haze: { color: '#2a160c', dist: 1600, max: 0.45 }, maxBlur: 12 };

// landlord's own room (warm, one lamp)
export function uncleRoom(W, H, c, t, o = {}) {
  const fl = o.flicker ? (Math.sin(t * 37) * Math.sin(t * 9.1) > -0.2 ? 1 : 0.3) : 1; const items = [];
  items.push({ z: 1600, draw: (ctx) => { ctx.save(); ctx.fillStyle = mix('#1a1410', '#6a4a2e', 0.8 * fl); ctx.fillRect(-1200, G - 1600, 2400, 1700); ctx.fillStyle = mix('#200e0a', '#6a2a1c', fl); ctx.fillRect(-1200, G - 1100, 2400, 24);
    E.photoFrame(ctx, 380, G - 1250, 150, 180, (cx) => { cx.fillStyle = '#5a5040'; cx.fillRect(300, G - 1340, 160, 190); }, { garland: true });
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(-520, G - 1500, 200, 280); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeRect(-520, G - 1500, 200, 280); ctx.fillStyle = mix('#3a2a1a', '#e9dcc0', fl * 0.8); ctx.beginPath(); ctx.arc(-420, G - 1360, 80, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); // wall clock
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-420, G - 1360); ctx.lineTo(-420, G - 1420); ctx.moveTo(-420, G - 1360); ctx.lineTo(-380, G - 1350); ctx.stroke();
    ctx.restore(); } });
  items.push({ z: 1200, draw: (ctx) => { E.lantern(ctx, -380, G - 900, 0.55, t, { on: fl }); } });
  items.push(dust(c, t, c.z + 360, { color: '#ffe0b0', a: 0.4 }));
  return { items, fl };
}
const UNCLE_ENV = { haze: { color: '#1e1008', dist: 1500, max: 0.45 }, maxBlur: 12 };

// ------------------------------------------------------------ shots --
const SHOTS = [];
export function lensLayers(c, t, warm, seed) {
  const col = warm ? '#ffd9a0' : '#cfdcff';
  const mk = (dz, n, rad, al, blur, sd) => ({ z: c.z + dz, blur, noHaze: true, draw: (ctx) => { const [hw, hh] = view(c, c.z + dz, 1); ctx.save(); for (let i = 0; i < n; i++) { const k = (t * 0.03 + hash(i * 2.7 + sd)) % 1; const x = c.x + (hash(i + sd) - 0.5) * 2 * hw + Math.sin(t * 0.3 + i) * hw * 0.05, y = c.y + (hash(i + sd + 9) - 0.5) * 2 * hh - k * hh * 0.3; ctx.fillStyle = rgba(col, al * Math.sin(k * Math.PI)); ctx.beginPath(); ctx.arc(x, y, rad * dz / 1000, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); } });
  return [mk(70, 5, 60, 0.18, 14, seed), mk(170, 9, 14, 0.3, 6, seed + 31)];
}
const WARM_SET = new Set();
const shot = (id, a, b, fn, mood = 'normal') => SHOTS.push({ id, a, b, mood, fn: (W, H, t, u) => { const r = fn(W, H, t, u); if (id !== 'end' && id !== 'hook' && id !== 'facade') { const e = r.env || {}; const warm = e.haze && ['#2a160c', '#1e1008'].includes(e.haze.color) || ['key', 'warn', 'warn_ecu', 'laugh', 'ots', 'whisper'].includes(id); r.items.push(...lensLayers(r.c, t, warm, id.length * 7.3)); } return r; } });
const charIt = (z, spec, st, x, y, s, extra = {}) => ({ z, char: { spec, st, x, y, s }, ...extra });
const NIGHT_LIT = (x, y, amt = 0.4, color = MOON) => ({ dark: 0.42, darkColor: NIGHT, light: { x, y, color, amt, r: 700 }, rim: { color: '#bcd0ff', width: 7, side: 1, alpha: 0.8 } });
const WARM_LIT = (x, y, amt = 0.45) => ({ dark: 0.18, darkColor: '#1a0c06', light: { x, y, color: AMBER, amt, r: 800 }, rim: { color: '#ffd9a0', width: 6, side: -1, alpha: 0.7 } });

shot('hook', 0, 2.0, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(40, G - 1700, -500), M.cam(95, G - 2190, 1150), ease(u));
  const items = streetSet(W, H, c, t, { girl: 1, lit13: 0.75, post: false });
  return { c, items, env: EXT_ENV };
}, 'scare');
shot('arrive', 2.0, 5.23, (W, H, t, u) => {
  const zc = lerp(1150, 1080, u); const c = M.lerpCam(M.cam(-40, G - 330, 650), M.cam(-30, G - 320, 600), ease(u));
  const items = streetSet(W, H, c, t);
  items.push(charIt(zc, RAHUL, { t, pose: 'walk', phase: t * 5, eyes: 'open', gaze: [0, -0.5], mouth: 'smile', hands: { R: [80, 200] } }, 0, HEAD, S, NIGHT_LIT(-420, G - 700, 0.5, '#ffd9a0')));
  items.push({ z: zc + 2, draw: (ctx) => { E.groundEllipse(ctx, W, H, c, 0, zc, 120, 40, rgba('#000000', 0.45)); E.groundEllipse(ctx, W, H, c, 0, zc + 60, 70, 140, rgba('#2d4a7a', 0.25)); } });
  items.push({ z: zc - 5, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#5a3a22'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(60 * S + 40, HEAD + 240 * S, 110, 80, 12); ctx.fill(); ctx.stroke(); ctx.restore(); } });
  return { c, items, env: { ...EXT_ENV, focus: { z: zc, aperture: 2500 } } };
});
shot('facade', 5.23, 9.7, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(120, G - 1100, -900), M.cam(60, G - 1600, -350), ease(u));
  const items = streetSet(W, H, c, t, { lit13: 1 });
  return { c, items, env: EXT_ENV, post: (ctx) => { const a = clamp((t - 5.4) / 0.4) * clamp((7.7 - t) / 0.4); if (a > 0) { const s = W / 1080; ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `bold ${Math.round(104 * s)}px "Noto Sans Devanagari"`; ctx.shadowColor = 'rgba(255,40,30,0.8)'; ctx.shadowBlur = 30 * s; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1a0606'; ctx.lineWidth = 12 * s; ctx.strokeText('कमरा नंबर 13', W / 2, H * 0.24); ctx.fillStyle = '#f2e6e0'; ctx.fillText('कमरा नंबर 13', W / 2, H * 0.24); ctx.restore(); } } };
});
shot('door13', 9.7, 11.4, (W, H, t, u) => {
  const snap = easeOut((t - 10.93) / 0.25);
  const c = M.lerpCam(M.cam(0, G - 540, 380), M.cam(0, G - 560, 560 + snap * 120), ease(u));
  const items = doorFront(W, H, c, t, { z: 1000, light: t > 10.93 && t < 11.05 ? 0.2 : 1, plateTilt: Math.sin(t * 3) * 0.03 + snap * 0.12 * Math.sin((t - 10.93) * 14) * Math.exp(-(t - 10.93) * 3) });
  items.push(dust(c, t, c.z + 300, { color: '#ffe0b0' }));
  items.push({ z: c.z + 120, blur: 12, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#0a0806'; ctx.fillRect(c.x + 30, c.y - 200, 60, 400); ctx.restore(); } }); // corridor wall edge FG
  return { c, items, env: { ...COR_ENV, focus: { z: 1000, aperture: 2500 } }, post: (ctx) => { M.shaft(ctx, W, H, c, { x: 0, y: G - 900, z: 900, spread: 22, length: 1300, alpha: 0.1, t, flicker: t > 10.9 ? 0.8 : 0.1 }); } };
}, 'tight');
shot('key', 11.4, 15.4, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-10, G - 330, 560), M.cam(10, G - 320, 660), ease(u));
  const { items } = corridor(W, H, c, t, { d13: true });
  const give = ease((t - 12.2) / 1.2);
  items.push(charIt(1180, UNCLE, talkSt(t, { gaze: [0.6, 0], eyes: 'half', hands: { R: [150 + give * 60, 200 - give * 120] } }), -150, HEAD, S, WARM_LIT(0, CT + 40)));
  items.push(charIt(1220, RAHUL, { t, gaze: [-0.6, 0], mouth: 'smile', hands: { L: [-150, 200 - give * 100] } }, 150, HEAD, S, WARM_LIT(0, CT + 40)));
  items.push({ z: 1170, draw: (ctx) => { const kx = lerp(-150 + 210 * S, 150 - 150 * S, give * 0.5), ky = HEAD + (130 + 200 - give * 120) * S; ctx.save(); ctx.strokeStyle = '#c9a24a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(kx, ky, 10, 0, Math.PI * 2); ctx.moveTo(kx + 10, ky); ctx.lineTo(kx + 34, ky); ctx.stroke(); ctx.restore(); glow(ctx, kx, ky, 40, '#ffe7a0', 0.4 + 0.4 * Math.sin(t * 6)); } });
  return { c, items, env: { ...COR_ENV, focus: { z: 1200, aperture: 2200 } } };
});
shot('warn', 15.4, 18.23, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-150, HEAD + 40, 1180 - 300), M.cam(-150, HEAD + 30, 1180 - 240), ease(u));
  const { items } = corridor(W, H, c, t, { d13: true });
  items.push(charIt(1180, UNCLE, talkSt(t, { gaze: [0.3, 0], eyes: 'open', brows: 'worry' }), -150, HEAD, S, { dark: 0.35, darkColor: '#0a0604', light: { x: -150, y: G, color: '#ffb060', amt: 0.55, r: 500 }, rim: { color: '#ffd9a0', width: 8, side: -1 } }));
  return { c, items, env: { ...COR_ENV, focus: { z: 1180, aperture: 2400 } } };
}, 'tight');
shot('warn_ecu', 18.23, 20.03, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-150, HEAD, 1180 - 170), M.cam(-150, HEAD, 1180 - 130), ease(u));
  const { items } = corridor(W, H, c, t, { d13: true });
  items.push(charIt(1180, UNCLE, talkSt(t, { gaze: [0, 0], eyes: 'wide', brows: 'worry', pupil: 0.3 }), -150, HEAD, S, { dark: 0.45, darkColor: '#0a0604', light: { x: -150, y: G, color: '#ff9a4a', amt: 0.6, r: 400 }, rim: { color: '#ffd9a0', width: 8, side: -1 } }));
  return { c, items, env: { ...COR_ENV, focus: { z: 1180, aperture: 2400 } } };
}, 'scare');
shot('laugh', 20.03, 23.4, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(150, HEAD + 70, 1220 - 330), M.cam(140, HEAD + 60, 1220 - 280), ease(u));
  const { items } = corridor(W, H, c, t, { d13: true });
  const laughing = t < 22.6;
  items.push(charIt(1220, RAHUL, laughing ? { t, eyes: 'closed', mouth: 'open', talk: 0.6 + 0.3 * Math.abs(Math.sin(t * 9)), headTilt: Math.sin(t * 8) * 0.04 } : talkSt(t, { gaze: [-0.6, 0], eyes: 'open', mouth: 'smile', brows: 'up' }), 150, HEAD, S, WARM_LIT(0, CT + 40)));
  items.push({ z: 1120, blur: 9, draw: (ctx) => { ctx.save(); ctx.translate(-30, HEAD + 40); ctx.scale(S, S); T.drawToon(ctx, UNCLE, { t, flat: { fill: '#120a06', line: '#120a06' } }); ctx.restore(); } }); // landlord's shoulder FG
  return { c, items, env: { ...COR_ENV, focus: { z: 1220, aperture: 2400 } } };
});
shot('ots', 23.4, 27.5, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-40, HEAD + 60, 780), M.cam(-80, HEAD + 50, 880), ease(u));
  const { items } = corridor(W, H, c, t, { d13: true, lamp: 0.8 });
  const lean = ease((t - 26.4) / 1.0);
  items.push(charIt(1180 - lean * 40, UNCLE, talkSt(t, { gaze: [0.4, 0], eyes: 'half', brows: 'worry' }), -150, HEAD, S, { dark: 0.3, darkColor: '#0a0604', light: { x: -150, y: CT + 40, color: AMBER, amt: 0.45, r: 600 }, rim: { color: '#ffd9a0', width: 7, side: -1 } }));
  items.push(charIt(1000, RAHUL, { t, flat: { fill: '#0a0c14', line: '#0a0c14' } }, 60, HEAD + 20, S, { blur: 8, rim: { color: '#ffd9a0', width: 6, side: -1, alpha: 0.7 } }));
  return { c, items, env: { ...COR_ENV, focus: { z: 1180, aperture: 2400 } } };
});
shot('whisper', 27.5, 30.8, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-150, HEAD + 20, 1180 - 240), M.cam(-150, HEAD + 10, 1180 - 150), ease(u));
  const { items } = corridor(W, H, c, t, { d13: true, lamp: 0.6, flicker: t > 29.8 });
  items.push(charIt(1180, UNCLE, talkSt(t, { gaze: [0, 0.1], eyes: 'half', brows: 'worry', pupil: 0.3 }), -150, HEAD, S, { dark: 0.55, darkColor: '#05040a', light: { x: -150, y: G - 100, color: '#ff9a4a', amt: 0.5, r: 380 }, rim: { color: '#bcd0ff', width: 7, side: 1 } }));
  return { c, items, env: { ...COR_ENV, focus: { z: 1180, aperture: 2600 } } };
}, 'tight');
shot('unpack', 30.8, 33.77, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-260, G - 360, 560), M.cam(-230, G - 350, 680), ease(u));
  const items = room(W, H, c, t, { night: 0, clock: '9:42', clockGlow: 0.5 });
  items.push(charIt(1150, RAHUL, { t, eyes: 'happy', mouth: 'smile', headTilt: 0.05, hands: { R: [120, 120 + Math.sin(t * 3) * 30] } }, -380, HEAD, S, WARM_LIT(-150, G - 380, 0.5)));
  items.push({ z: 1140, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#4a5a6a'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(-250, G - 150, 220, 150, 16); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#c0392b'; ctx.fillRect(-240, G - 160, 200, 20); ctx.restore(); } });
  items.push({ z: c.z + 160, blur: 12, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#1a0e08'; ctx.fillRect(c.x - 340, c.y - 400, 100, 800); ctx.restore(); } });
  return { c, items, env: { ...WARM_ENV, focus: { z: 1150, aperture: 2200 } } };
});
shot('sleep_wide', 33.77, 36.0, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(250, G - 400, 420), M.cam(300, G - 390, 600), ease(u));
  const items = room(W, H, c, t, { night: 1, sleeper: true, clock: '2:45' });
  items.push({ z: c.z + 140, blur: 12, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#05060a'; ctx.fillRect(c.x + 200, c.y - 400, 120, 800); ctx.restore(); } });
  return { c, items, env: { ...ROOM_ENV, focus: { z: 1400, aperture: 2500 } }, post: (ctx) => M.shaft(ctx, W, H, c, { x: -450, y: G - 1000, z: 1790, angle: 70, spread: 16, length: 1600, color: MOON, alpha: 0.18, t }) };
});
shot('clock', 36.0, 40.27, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-110, G - 300, 820), M.cam(-110, G - 300, 1040), ease(u));
  const flip = t >= 37.87; const items = room(W, H, c, t, { night: 1, sleeper: true, clock: flip ? '3:13' : '3:12', clockGlow: flip ? 1 : 0.7 });
  return { c, items, env: { ...ROOM_ENV, focus: { z: 1300, aperture: 3000 } }, post: (ctx) => { const e = after(t, 37.87, 3); if (e > 0) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = rgba('#ff2a1a', 0.25 * e); ctx.fillRect(0, 0, W, H); ctx.restore(); } } };
}, 'tight');
shot('door_in', 40.27, 41.73, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, G - 400, 250), M.cam(0, G - 395, 380), ease(u));
  const k = after(t, 40.4, 8);
  const items = doorFront(W, H, c, t, { z: 1000, inside: true, gap: 0.7, shake: k });
  items.push({ z: 620, blur: 10, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#0a0a12'; ctx.beginPath(); ctx.roundRect(-700, G - 230, 380, 230, 30); ctx.fill(); ctx.restore(); } }); // bed corner FG
  items.push(dust(c, t, c.z + 380));
  return { c, items, env: { ...ROOM_ENV, focus: { z: 1000, aperture: 2400 } } };
});
shot('knock', 41.73, 43.5, (W, H, t, u) => {
  const k = Math.max(after(t, 41.73, 7), after(t, 42.23, 7), after(t, 43.0, 7));
  const c = M.lerpCam(M.cam(0, G - 420, 560), M.cam(0, G - 430, 640), ease(u));
  const items = doorFront(W, H, c, t, { z: 1000, inside: true, gap: 0.8, shake: k * 1.6 });
  items.push({ z: 940, draw: (ctx) => { ctx.save(); for (let i = 0; i < 16; i++) { const d0 = [41.73, 42.23, 43.0].filter((h) => t >= h).pop(); if (d0 == null) break; const dt = t - d0; ctx.fillStyle = rgba('#d8c8a8', 0.6 * Math.exp(-dt * 1.5)); ctx.fillRect(-200 + hash(i + d0) * 400, G - 680 + dt * dt * 900 + hash(i) * 40, 4, 4); } ctx.restore(); } });
  items.push(dust(c, t, c.z + 260));
  return { c, items, env: { ...ROOM_ENV, focus: { z: 1000, aperture: 2400 } } };
}, 'scare');

// top-down pillow close-up (re-used for waking)
export function pillowTop(W, H, c, t, spec, st, sheet = '#2a3a5a') {
  return [
    { z: 1000, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#5a6078'; ctx.fillRect(-1600, -2400, 3200, 4800); ctx.fillStyle = rgba('#000', 0.25); for (let y = -2400; y < 2400; y += 120) ctx.fillRect(-1600, y, 3200, 30); ctx.fillStyle = '#c8ccd8'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-430, -620, 860, 420, 60); ctx.fill(); ctx.stroke(); ctx.restore(); } },
    { z: 990, char: { spec, st: { ...st, body: 'head', autoBlink: false }, x: 0, y: -320, s: 2.0 }, dark: 0.4, darkColor: NIGHT, light: { x: -400, y: -700, color: MOON, amt: 0.35, r: 900 }, rim: { color: '#d8e6ff', width: 8, side: -1, alpha: 0.7 } },
    { z: 975, blur: 1, draw: (ctx) => { ctx.save(); ctx.fillStyle = sheet; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-430, 2400); ctx.lineTo(-430, 20); ctx.quadraticCurveTo(-420, -110, -250, -120); ctx.quadraticCurveTo(0, -95, 250, -120); ctx.quadraticCurveTo(420, -110, 430, 20); ctx.lineTo(430, 2400); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); } },
    dust(c, t, c.z + 380),
    { z: c.z + 60, noHaze: true, blur: 14, draw: (ctx) => { ctx.save(); ctx.fillStyle = rgba('#05060c', 0.85); ctx.fillRect(c.x + 26, c.y - 80, 40, 160); ctx.restore(); } },
  ];
}
const TOP_ENV = { focus: { z: 990, aperture: 2500 }, haze: { color: '#0e1838', dist: 2500, max: 0.25 }, maxBlur: 12 };
shot('wake', 43.5, 46.5, (W, H, t, u) => {
  const open = t >= 43.8; const c = M.lerpCam(M.cam(0, -330, 260), M.cam(0, -330, 420), easeOut(u)); c.roll = -4;
  const items = pillowTop(W, H, c, t, RAHUL, { t, eyes: open ? 'wide' : 'sleep', gaze: [0.7, 0.2], mouth: open ? 'fear' : 'neutral', brows: 'worry', sweat: open ? 2 : 0 });
  return { c, items, env: TOP_ENV, post: (ctx) => { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = rgba('#3d4f86', 0.55); ctx.fillRect(0, 0, W, H); ctx.restore(); } };
}, 'tight');
shot('corridor_girl', 46.5, 48.6, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, G - 380, 200), M.cam(0, G - 380, 320), ease(u));
  const { items } = corridor(W, H, c, t, { d13: true, lamp: 0.55, flicker: true });
  items.push(charIt(1930, GIRL, { t, flat: { fill: '#05060a', line: '#05060a' } }, 200, KID, S, { rim: { color: '#ffe0b0', width: 6, side: -1 } }));
  return { c, items, env: { ...COR_ENV, focus: { z: 1900, aperture: 2400 } } };
});
shot('under_door', 48.6, 52.17, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, G - 90, 300), M.cam(0, G - 70, 560), ease(u));
  const items = doorFront(W, H, c, t, { z: 1000, inside: true, gap: 1, feet: clamp((t - 48.9) / 0.6) });
  items.push({ z: 700, blur: 6, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#0c0c14'; ctx.beginPath(); ctx.ellipse(380, G, 120, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } });
  items.push(dust(c, t, c.z + 240, { color: '#ffe0b0', a: 0.45 }));
  return { c, items, env: { ...ROOM_ENV, focus: { z: 1000, aperture: 2400 } } };
});
shot('walk_door', 52.17, 54.37, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, G - 420, 100), M.cam(0, G - 420, 260), ease(u));
  const items = doorFront(W, H, c, t, { z: 1300, inside: true, gap: 0.8, feet: 1 });
  const zc = lerp(780, 1000, ease(u));
  items.push(charIt(zc, RAHUL, { t, pose: 'walk', phase: t * 4, turn: 1, flat: { fill: '#0c0e18', line: '#05060a' } }, 60, HEAD, S, { rim: { color: '#ffd9a0', width: 5, side: 0, alpha: 0.6 } }));
  items.push(dust(c, t, c.z + 300));
  return { c, items, env: { ...ROOM_ENV, focus: { z: zc, aperture: 2000 } } };
});
shot('ask', 54.37, 57.27, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-90, HEAD + 50, 700), M.cam(-70, HEAD + 40, 760), ease(u));
  const items = doorFront(W, H, c, t, { z: 1060, inside: true, gap: 0.8, feet: 1 });
  items.push(charIt(1000, RAHUL, talkSt(t, { eyes: 'open', gaze: [0.9, 0], brows: 'worry', turn: 0.7, sweat: 1 }), -120, HEAD, S, NIGHT_LIT(100, G - 600, 0.35, '#ffd9a0')));
  return { c, items, env: { ...ROOM_ENV, focus: { z: 1000, aperture: 2400 } } };
}, 'tight');
shot('girl_cu', 57.27, 59.83, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, KID + 30, 1300 - 230), M.cam(0, KID + 20, 1300 - 170), ease(u));
  const { items } = corridor(W, H, c, t, { d13: true, lamp: 0.5 });
  items.push(charIt(1300, GIRL, { t, eyes: 'white', mouth: 'open', talk: clamp(0.15 + voice(t) * 1.1), headTilt: 0.18, tint: { color: '#6a7a90', k: 0.3 } }, 0, KID, S, { dark: 0.5, darkColor: '#05060a', light: { x: 0, y: G - 300, color: '#bcd0ff', amt: 0.3, r: 500 }, rim: { color: '#ffe0b0', width: 7, side: 0 } }));
  return { c, items, env: { ...COR_ENV, focus: { z: 1300, aperture: 2600 } } };
}, 'tight');
shot('scared', 59.83, 60.63, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-120, HEAD + 10, 1000 - 150), M.cam(-120, HEAD + 10, 1000 - 120), easeOut(u));
  const items = doorFront(W, H, c, t, { z: 1200, inside: true, gap: 0.7 });
  items.push(charIt(1000, RAHUL, { t, eyes: 'wide', mouth: 'fear', brows: 'worry', sweat: 3, gaze: [0, 0] }, -120, HEAD, S, NIGHT_LIT(100, G - 500, 0.3)));
  return { c, items, env: { ...ROOM_ENV, focus: { z: 1000, aperture: 2400 } } };
}, 'scare');
shot('phone_dial', 60.63, 63.0, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-140, HEAD + 80, 680), M.cam(-130, HEAD + 70, 760), ease(u));
  const items = room(W, H, c, t, { night: 1 });
  items.push(charIt(1000, RAHUL, { t, eyes: 'wide', mouth: 'fear', brows: 'worry', sweat: 2, gaze: [0.2, 0.8], hands: { R: [110, 110] } }, -120, HEAD, S, { dark: 0.45, darkColor: NIGHT, light: { x: -120 + 110 * S, y: HEAD + 240 * S, color: '#bcd4ff', amt: 0.3, r: 260 }, rim: { color: '#bcd0ff', width: 7, side: 1 } }));
  items.push({ z: 990, draw: (ctx) => phone(ctx, -120 + 120 * S, HEAD + 230 * S, 0.36, t, { timer: 'कॉलिंग...' }) });
  return { c, items, env: { ...ROOM_ENV, focus: { z: 1000, aperture: 2400 } } };
});
shot('uncle_phone', 63.0, 67.0, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(40, HEAD + 70, 720), M.cam(20, HEAD + 60, 820), ease(u));
  const { items } = uncleRoom(W, H, c, t);
  items.push(charIt(1000, UNCLE, talkSt(t, { eyes: 'open', brows: 'worry', gaze: [-0.4, 0], hands: { R: [70, -60] } }), 0, HEAD, S, WARM_LIT(-380, G - 900, 0.5)));
  items.push({ z: 990, draw: (ctx) => phone(ctx, 95 * S, HEAD + 40 * S, 0.3, t, { label: 'राहुल', timer: '00:01', lit: 0.7 }) });
  items.push({ z: c.z + 150, blur: 12, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#120a06'; ctx.fillRect(c.x - 330, c.y - 300, 90, 700); ctx.restore(); } });
  return { c, items, env: { ...UNCLE_ENV, focus: { z: 1000, aperture: 2400 } } };
});
shot('rahul_phone', 67.0, 71.03, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-120, HEAD + 40, 1000 - 230), M.cam(-120, HEAD + 30, 1000 - 180), ease(u));
  const items = room(W, H, c, t, { night: 1 });
  const tr = Math.sin(t * 40) * 3;
  items.push(charIt(1000, RAHUL, talkSt(t, { eyes: 'wide', brows: 'worry', sweat: 3, gaze: [-0.3, 0], turn: -0.3, hands: { R: [80, -40] } }), -120 + tr * 0.3, HEAD, S, { dark: 0.45, darkColor: NIGHT, light: { x: -120 + 90 * S, y: HEAD, color: '#bcd4ff', amt: 0.25, r: 220 }, rim: { color: '#bcd0ff', width: 7, side: -1 } }));
  items.push({ z: 990, draw: (ctx) => phone(ctx, -120 + 105 * S + tr * 0.4, HEAD + 30 * S, 0.3, t, { timer: '00:24' }) });
  return { c, items, env: { ...ROOM_ENV, focus: { z: 1000, aperture: 2400 } } };
}, 'tight');
shot('silence', 71.03, 73.67, (W, H, t, u) => {
  const z1 = after(t, 71.47, 1) > 0 ? easeOut((t - 71.47) / 0.2) : 0, z2 = t >= 72.13 ? easeOut((t - 72.13) / 0.18) : 0;
  const c = M.cam(0, HEAD + 10, 1000 - 300 + z1 * 70 + z2 * 80);
  const { items } = uncleRoom(W, H, c, t, { flicker: t > 72.1 });
  items.push(charIt(1000, UNCLE, { t, eyes: 'wide', pupil: 0.25, mouth: 'neutral', brows: 'worry', sweat: z2 > 0 ? 2 : 0, hands: { R: [70, -60] } }, 0, HEAD, S, WARM_LIT(-380, G - 900, 0.4)));
  items.push({ z: 990, draw: (ctx) => phone(ctx, 95 * S, HEAD + 40 * S, 0.3, t, { label: 'राहुल', timer: '00:31', lit: 0.7 }) });
  return { c, items, env: { ...UNCLE_ENV, focus: { z: 1000, aperture: 2400 } } };
}, 'scare');
shot('shout', 73.67, 77.8, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, HEAD + 20, 1000 - 200), M.cam(0, HEAD + 20, 1000 - 150), ease(u)); c.roll = Math.sin(t * 2) * 2;
  const { items } = uncleRoom(W, H, c, t, { flicker: true });
  items.push(charIt(1000, UNCLE, { t, eyes: 'wide', pupil: 0.3, mouth: 'open', talk: clamp(0.4 + voice(t) * 1.4), brows: 'angry', sweat: 2, hands: { R: [70, -60] } }, 0, HEAD, S, { dark: 0.3, darkColor: '#1a0604', light: { x: 0, y: G, color: '#ff6a3a', amt: 0.5, r: 500 }, rim: { color: '#ffb080', width: 8, side: 0 } }));
  return { c, items, env: { ...UNCLE_ENV, focus: { z: 1000, aperture: 2400 } }, post: (ctx) => { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = rgba('#ff5a40', 0.18 + 0.1 * voice(t)); ctx.fillRect(0, 0, W, H); ctx.restore(); } };
}, 'scare');
shot('window_open', 77.8, 79.57, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, G - 640, 560), M.cam(0, G - 630, 660), ease(u));
  const open = easeOut((t - 78.0) / 0.9); const f = flash(t);
  const wx0 = -230, wx1 = 230, wy0 = G - 920, wy1 = G - 380;
  const items = [];
  items.push({ z: 1500, draw: (ctx) => { ctx.save(); ctx.fillStyle = mix('#3a2a1e', '#6a5040', 0.3); ctx.fillRect(-800, G - 1400, 1600, 1500); E.lantern(ctx, 260, G - 1000, 0.45, t, { on: 0.5 }); ctx.restore(); } });
  items.push(charIt(1250, RAHUL, { t, eyes: 'wide', mouth: 'fear', brows: 'worry', sweat: 2, gaze: [0, 0.7], hands: { L: [-120, 120], R: [120, 120] } }, 0, G - 660, 0.55, { dark: 0.4, darkColor: NIGHT, light: { x: 0, y: G - 900, color: MOON, amt: 0.35 + 0.4 * f, r: 500 }, rim: { color: '#bcd0ff', width: 7, side: 1 } }));
  items.push({ z: 1100, draw: (ctx) => { ctx.save();
    ctx.beginPath(); ctx.rect(-1400, G - 1800, 2800, 2300); ctx.rect(wx0, wy0, wx1 - wx0, wy1 - wy0); ctx.fillStyle = mix('#1a2030', '#6a7ca8', f); ctx.fill('evenodd');
    ctx.strokeStyle = rgba('#000', 0.3); ctx.lineWidth = 4; for (let r = 0; r < 20; r++) { const y = G - 1800 + r * 110; if (y > wy0 - 20 && y < wy1 + 20) { ctx.beginPath(); ctx.moveTo(-1400, y); ctx.lineTo(wx0 - 20, y); ctx.moveTo(wx1 + 20, y); ctx.lineTo(1400, y); ctx.stroke(); } else { ctx.beginPath(); ctx.moveTo(-1400, y); ctx.lineTo(1400, y); ctx.stroke(); } }
    ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.strokeRect(wx0 - 7, wy0 - 7, wx1 - wx0 + 14, wy1 - wy0 + 14);
    ctx.fillStyle = '#4a3a2a'; ctx.fillRect(wx0 - 50, wy1, wx1 - wx0 + 100, 34); ctx.lineWidth = 5; ctx.strokeRect(wx0 - 50, wy1, wx1 - wx0 + 100, 34);
    ctx.restore(); } });
  items.push({ z: 1060, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#3a2a1a'; ctx.strokeStyle = INK; ctx.lineWidth = 6; const hw = (wx1 - wx0) / 2; const k = Math.cos(open * 1.35);
    for (const sd of [-1, 1]) { const hx = sd < 0 ? wx0 : wx1; const w = hw * k; const x0 = sd < 0 ? hx : hx - w; ctx.fillRect(x0, wy0, w, wy1 - wy0); ctx.strokeRect(x0, wy0, w, wy1 - wy0); ctx.strokeRect(x0 + w * 0.15, wy0 + 30, w * 0.7, (wy1 - wy0) / 2 - 40); ctx.strokeRect(x0 + w * 0.15, wy0 + (wy1 - wy0) / 2 + 10, w * 0.7, (wy1 - wy0) / 2 - 40);
      const xo = sd < 0 ? wx0 - hw * Math.sin(open * 1.35) * 0.9 : wx1; if (open > 0.05) { const ow = hw * Math.sin(open * 1.35) * 0.9; ctx.fillStyle = '#2a1c10'; ctx.fillRect(sd < 0 ? wx0 - ow : wx1, wy0 - 10, ow, wy1 - wy0 + 20); ctx.strokeRect(sd < 0 ? wx0 - ow : wx1, wy0 - 10, ow, wy1 - wy0 + 20); ctx.fillStyle = '#3a2a1a'; } }
    ctx.restore(); } });
  items.push(rain(c, t, 900, { n: 70, a: 0.35, seed: 4 }));
  items.push(rain(c, t, c.z + 160, { n: 26, a: 0.4, seed: 8, len: 120, blur: 5 }));
  return { c, items, env: { ...EXT_ENV, focus: { z: 1100, aperture: 2400 } } };
});
shot('pov_down', 79.57, 83.53, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-60, G - 760, 200), M.cam(20, G - 700, 1150), ease(u)); const f = flash(t);
  const items = [];
  items.push({ z: 3000, noHaze: true, draw: (ctx) => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = mix('#0a0e18', '#4a5a80', f); ctx.fillRect(0, 0, W, H); ctx.restore(); } });
  items.push({ z: 1800, draw: (ctx) => { ctx.save(); ctx.fillStyle = mix('#3a2a24', '#8a7060', f * 0.5); ctx.fillRect(-1200, G - 1500, 2400, 1500); ctx.strokeStyle = rgba('#000', 0.35); ctx.lineWidth = 4; for (let r = 0; r < 14; r++) for (let q = 0; q < 12; q++) ctx.strokeRect(-1200 + q * 200 + (r % 2) * 100, G - 1500 + r * 107, 200, 107);
    ctx.fillStyle = rgba('#1a3a1a', 0.5); for (let k = 0; k < 8; k++) ctx.fillRect(-1200 + hash(k + 50) * 2400, G - 1500 + hash(k + 60) * 1300, 60 + hash(k) * 120, 30 + hash(k + 2) * 60);
    E.photoFrame(ctx, 0, G - 760, 240, 300, (cx) => { cx.fillStyle = '#6a6a66'; cx.fillRect(-120, G - 910, 240, 300); girlPortrait(cx, 0, G - 760, 0.95, t); }, { garland: false });
    ctx.fillStyle = '#2a2a28'; ctx.fillRect(-140, G - 560, 280, 60); ctx.restore(); } });
  items.push({ z: 1790, draw: (ctx) => { E.quad(ctx, W, H, c, [[-1200, G, 600], [1200, G, 600], [1200, G, 1800], [-1200, G, 1800]], mix('#12161f', '#40506a', f), INK, 3); } });
  items.push(rain(c, t, 1500, { n: 80, a: 0.25, seed: 3 }));
  items.push(rain(c, t, Math.max(c.z + 250, 500), { n: 60, a: 0.3, seed: 6, len: 90 }));
  items.push({ z: c.z + 120, blur: 12, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#05060a'; ctx.fillRect(c.x - 400, c.y + 100, 800, 300); ctx.fillRect(c.x - 400, c.y - 400, 70, 800); ctx.restore(); } }); // window sill + frame FG
  return { c, items, env: { ...EXT_ENV, focus: { z: 1800, aperture: 2400 } } };
});
shot('photo', 83.53, 85.97, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, G - 770, 1800 - 520), M.cam(0, G - 770, 1800 - 420), ease(u)); const f = flash(t);
  const items = [];
  items.push({ z: 1800, draw: (ctx) => { ctx.save(); ctx.fillStyle = mix('#3a2a24', '#b09888', f * 0.6); ctx.fillRect(-1200, G - 1500, 2400, 1500); ctx.strokeStyle = rgba('#000', 0.35); ctx.lineWidth = 4; for (let r = 0; r < 14; r++) for (let q = 0; q < 12; q++) ctx.strokeRect(-1200 + q * 200 + (r % 2) * 100, G - 1500 + r * 107, 200, 107);
    E.photoFrame(ctx, 0, G - 760, 240, 300, (cx) => { cx.fillStyle = '#6a6a66'; cx.fillRect(-120, G - 910, 240, 300); girlPortrait(cx, 0, G - 760, 0.95, t, { tint: { color: mix('#7d8a8e', '#f0f4ff', f), k: 0.25 } }); }, { garland: false });
    ctx.strokeStyle = rgba('#ffffff', 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-40, G - 880); ctx.lineTo(10, G - 780); ctx.lineTo(-20, G - 700); ctx.moveTo(10, G - 780); ctx.lineTo(70, G - 760); ctx.stroke(); ctx.restore(); } });
  items.push(rain(c, t, 1600, { n: 50, a: 0.25, seed: 7 }));
  items.push(rain(c, t, c.z + 150, { n: 20, a: 0.35, seed: 11, len: 110, blur: 5 }));
  items.push(dust(c, t, c.z + 300, { color: '#9fb4d8', a: 0.3 }));
  return { c, items, env: { ...EXT_ENV, focus: { z: 1800, aperture: 2400 } }, post: (ctx) => { if (f > 0.05) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = rgba('#dfe8ff', 0.35 * f); ctx.fillRect(0, 0, W, H); ctx.restore(); } } };
}, 'scare');
shot('plate', 85.97, 87.53, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-30, G - 530, 1800 - 300), M.cam(20, G - 530, 1800 - 250), ease(u));
  const items = [];
  items.push({ z: 1800, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#3a2a24'; ctx.fillRect(-1200, G - 1500, 2400, 1500); ctx.strokeStyle = rgba('#000', 0.35); ctx.lineWidth = 4; for (let r = 0; r < 14; r++) for (let q = 0; q < 12; q++) ctx.strokeRect(-1200 + q * 200 + (r % 2) * 100, G - 1500 + r * 107, 200, 107);
    ctx.fillStyle = '#3a2412'; ctx.fillRect(-150, G - 630, 300, 100); ctx.fillStyle = '#2a2a28'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.fillRect(-200, G - 562, 400, 66); ctx.strokeRect(-200, G - 562, 400, 66); ctx.fillStyle = '#d8d0c0'; ctx.font = 'bold 30px "Noto Sans Devanagari"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('मृत्यु: 13 साल पहले', 0, G - 528);
    for (let i = 0; i < 5; i++) { const k = (t * 0.6 + hash(i)) % 1; ctx.fillStyle = rgba('#9fb4d8', 0.7 * (1 - k)); ctx.beginPath(); ctx.ellipse(-120 + i * 60, G - 500 + k * 120, 3, 6, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore(); } });
  items.push(rain(c, t, 1650, { n: 40, a: 0.2, seed: 12 }));
  items.push(rain(c, t, c.z + 140, { n: 18, a: 0.35, seed: 13, len: 110, blur: 5 }));
  items.push(dust(c, t, c.z + 260, { color: '#9fb4d8', a: 0.3 }));
  return { c, items, env: { ...EXT_ENV, focus: { z: 1800, aperture: 2400 } } };
}, 'tight');
shot('phone_fall', 87.53, 89.8, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-40, G - 70, 500), M.cam(-30, G - 60, 560), ease(u));
  const items = room(W, H, c, t, { night: 1 });
  items.push(charIt(1060, RAHUL, { t, eyes: 'wide', mouth: 'fear' }, -40, HEAD, S, { dark: 0.5, darkColor: NIGHT, rim: { color: '#bcd0ff', width: 6, side: 1 } }));
  const fall = clamp((t - 87.9) / 0.7); const landed = t >= 88.6; const y = lerp(G - 700, G - 18, fall * fall);
  const bounce = landed ? Math.abs(Math.sin((t - 88.6) * 18)) * 30 * Math.exp(-(t - 88.6) * 6) : 0;
  items.push({ z: 820, draw: (ctx) => { ctx.save(); ctx.translate(-20, (landed ? G - 16 : y) - bounce); ctx.rotate(landed ? 1.52 : fall * 2.8); phone(ctx, 0, 0, 0.4, t, { timer: '00:58', crack: landed ? 1 : 0, lit: landed ? 0.75 : 1 }); ctx.restore();
    if (landed) E.groundEllipse(ctx, W, H, c, -20, 820, 160, 60, rgba('#bcd4ff', 0.25)); } });
  items.push(dust(c, t, c.z + 200));
  return { c, items, env: { ...ROOM_ENV, focus: { z: 820, aperture: 2400 } }, post: (ctx) => { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = rgba('#4a5a8a', 0.6); ctx.fillRect(0, 0, W, H); ctx.restore(); } };
}, 'scare');
shot('door_voice', 89.8, 94.97, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-60, G - 420, 200), M.cam(-40, G - 420, 420), ease(u));
  const items = doorFront(W, H, c, t, { z: 1300, inside: true, gap: 0.9, feet: 1 });
  items.push(charIt(820, RAHUL, { t, turn: 1, flat: { fill: '#0a0c14', line: '#05060a' } }, -140, HEAD, S, { rim: { color: '#ffd9a0', width: 5, side: 0, alpha: 0.6 } }));
  items.push(dust(c, t, c.z + 280));
  return { c, items, env: { ...ROOM_ENV, focus: { z: 1300, aperture: 2400 } } };
});
shot('room_low', 94.97, 100.4, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(240, G - 160, 300), M.cam(320, G - 120, 760), ease(u));
  const pulse = after(t, 99.13, 2);
  const items = room(W, H, c, t, { night: 1, eyes: pulse * 0.6 });
  return { c, items, env: { ...ROOM_ENV, focus: { z: 1300, aperture: 2600 } }, post: (ctx) => { if (pulse > 0) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = rgba('#ff3020', 0.35 * pulse); ctx.fillRect(0, 0, W, H); ctx.restore(); } } };
});
shot('turn', 100.4, 102.6, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-120, HEAD + 40, 1000 - 260), M.cam(-120, HEAD + 30, 1000 - 200), ease(u));
  const items = doorFront(W, H, c, t, { z: 1200, inside: true, gap: 0.6, feet: 0 });
  const tr = lerp(-0.9, 0.5, ease(u));
  items.push(charIt(1000, RAHUL, { t, eyes: 'wide', gaze: [tr * 0.8 + 0.2, 0], mouth: 'fear', brows: 'worry', sweat: 3, turn: tr }, -120, HEAD, S, NIGHT_LIT(300, G - 600, 0.35)));
  return { c, items, env: { ...ROOM_ENV, focus: { z: 1000, aperture: 2400 } } };
}, 'tight');
export function underBed(W, H, c, t, o = {}) {
  const items = [];
  items.push({ z: 1600, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#05060a'; ctx.fillRect(-1600, G - 900, 3200, 1100); ctx.restore(); } });
  items.push({ z: 1590, draw: (ctx) => { E.quad(ctx, W, H, c, [[-1200, G, 500], [1200, G, 500], [1200, G, 1600], [-1200, G, 1600]], '#14141c', INK, 3); E.quad(ctx, W, H, c, [[-1200, G - 260, 500], [1200, G - 260, 500], [1200, G - 260, 1600], [-1200, G - 260, 1600]], '#0a0a10', INK, 3); for (let x = -1100; x < 1200; x += 160) E.line3(ctx, W, H, c, [x, G - 260, 500], [x, G - 260, 1600], rgba('#2a2a36', 0.8), 3); } });
  items.push({ z: 1200, draw: (ctx) => { const k = o.eyes ?? 0; if (k <= 0) return; for (const sx of [-60, 60]) { glow(ctx, sx, G - 110, 70, '#dfe9ff', 0.45 * k); ctx.save(); ctx.fillStyle = rgba('#f4f8ff', k); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(sx, G - 110, 38, 22 * (1 - (o.blink ?? 0)), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#05060a'; ctx.beginPath(); ctx.arc(sx + (o.look ?? 0) * 8, G - 108, 7, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } if ((o.hair ?? 0) > 0) { ctx.save(); ctx.fillStyle = rgba('#0e0e12', o.hair); ctx.beginPath(); ctx.ellipse(0, G - 150, 160, 70, 0, Math.PI, 0); ctx.fill(); ctx.restore(); } } });
  items.push({ z: 700, blur: 6, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#2a1a10'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.fillRect(-560, G - 300, 70, 300); ctx.strokeRect(-560, G - 300, 70, 300); ctx.fillRect(490, G - 300, 70, 300); ctx.strokeRect(490, G - 300, 70, 300); ctx.fillStyle = '#141826'; ctx.fillRect(-700, G - 330, 1400, 60); ctx.restore(); } }); // bed legs + blanket edge FG
  items.push(dust(c, t, c.z + 250, { a: 0.3 }));
  return items;
}
const UNDER_ENV = { haze: { color: '#05060a', dist: 900, max: 0.6 }, maxBlur: 12 };
shot('eyes', 102.6, 106.1, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, G - 120, 250), M.cam(0, G - 112, 760), ease(u));
  const items = underBed(W, H, c, t, { eyes: clamp((t - 103.9) / 0.12), look: Math.sin(t * 0.8), hair: clamp((t - 104.3) / 1.2) * 0.9, blink: t > 105.2 && t < 105.32 ? 1 : 0 });
  return { c, items, env: { ...UNDER_ENV, focus: { z: 1200, aperture: 2400 } } };
}, 'scare');
shot('end', 106.1, DUR, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, G - 112, 760), M.cam(0, G - 110, 860), ease(clamp((t - 106.1) / 4.8)));
  const items = underBed(W, H, c, t, { eyes: 0.8 + 0.2 * after(t, 109.4, 2), look: 0, hair: 0.9 });
  return { c, items, env: { ...UNDER_ENV, focus: { z: 1200, aperture: 2400 } }, post: (ctx) => {
    const a = clamp((t - 106.75) / 0.25); ctx.save(); ctx.fillStyle = rgba('#000000', 0.45 * a); ctx.fillRect(0, 0, W, H); ctx.restore();
    const b = clamp((t - 108.1) / 0.3); if (b > 0) { const s = W / 1080; ctx.save(); ctx.globalAlpha = b; ctx.fillStyle = rgba('#3a0606', 0.92); ctx.fillRect(0, H * 0.1, W, 150 * s); ctx.font = `bold ${Math.round(68 * s)}px "Noto Sans Devanagari"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#000'; ctx.lineWidth = 10 * s; const tx = 'कमेंट करो: बिस्तर के नीचे कौन था?'; ctx.strokeText(tx, W / 2, H * 0.1 + 75 * s); ctx.fillStyle = '#fff'; ctx.fillText(tx, W / 2, H * 0.1 + 75 * s); ctx.restore(); }
  } };
}, 'scare');

// ------------------------------------------------------------ captions --
export function shotAt(t) { for (const s of SHOTS) if (t >= s.a && t < s.b) return s; return SHOTS[SHOTS.length - 1]; }
export function captionAt(t) {
  for (let i = 0; i < LINES.length; i++) {
    const [a, b, tx] = LINES[i]; const next = i + 1 < LINES.length ? LINES[i + 1][0] : DUR + 1;
    const end = Math.min(next - 0.05, Math.max(b + 0.3, a + 0.9));
    if (t >= a - 0.05 && t < end) return { tx, pop: clamp(1 - (t - a) / 0.12), last: i === LINES.length - 1 };
  }
  return null;
}
// lights-off pass (Dec 11): warm lamp interiors early, blue night from lights-out on
const LT = {};
const WARMS = new Set(['key', 'warn', 'warn_ecu', 'laugh', 'ots', 'whisper', 'unpack', 'uncle_phone', 'rahul_phone']);
const N13 = { ...AL.NIGHT, ambient: [0.5, 0.56, 0.82], rel: 0.45, gain: 2.2, filter: 'saturate(0.62) contrast(1.2) brightness(1.15)' };
const W13 = { ...AL.WARM, ambient: [0.56, 0.46, 0.42], rel: 0.5, gain: 2.0, filter: 'saturate(0.72) contrast(1.18) brightness(1.1)' };
for (const id of ['warn_ecu', 'girl_cu', 'scared', 'wake', 'ask', 'turn']) LT[id] = { key: { x: 360, y: 820, r: 700, a: 0.55, c: id === 'warn_ecu' ? [255, 210, 160] : [175, 195, 255] } };
for (const id of ['sleep_wide', 'corridor_girl', 'walk_door', 'door_voice', 'room_low', 'pov_down', 'door_in', 'knock']) LT[id] = { ambient: [0.64, 0.72, 1.0], filter: 'saturate(0.62) contrast(1.2) brightness(1.3)' };
export function lightFor(sh, t) { return { ...(WARMS.has(sh.id) ? W13 : N13), ...(LT[sh.id] || {}) }; }
export const SHOT_LIST = SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b, mood: s.mood }));
export const __shotFn = (id) => SHOTS.find((s) => s.id === id).fn;

export const VideoClock = {
  setTime(t) { this.t = Number(t) || 0; },
  draw(ctx, W, H) {
    const TT = this.t; __T = TT; const t = RINV(TT); const sh = shotAt(t); const u = clamp((t - sh.a) / (sh.b - sh.a));
    const e = hitE(t);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.restore();
    const r = sh.fn(W, H, t, u); const c = r.c;
    const hand = 1 + e * 10; const k = sh.mood === 'tight' ? 0.6 : 1;
    c.shakeX = (Math.sin(t * 1.7) * 3 + Math.sin(t * 3.1) * 2) * hand * W / 1080 * k;
    c.shakeY = (Math.cos(t * 1.3) * 3 + Math.sin(t * 2.3) * 1.5) * hand * W / 1080 * k;
    M.renderStage(ctx, W, H, c, r.items, r.env || {});
    if (r.post) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); r.post(ctx); ctx.restore(); }
    if (process.env.AL !== '0' && !r.end) AL.autoLight(ctx, W, H, lightFor(sh, t));
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); T.vignette(ctx, W, H, Math.max(0.86, 0.68 + 0.18 * e)); ctx.restore();
    M.chroma(ctx, W, H, e);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const since = t - sh.a; const dip = sh.mood === 'normal' ? 0.14 : 0;
    if (dip && since < dip && sh.a > 0) { ctx.fillStyle = `rgba(0,0,0,${1 - since / dip})`; ctx.fillRect(0, 0, W, H); }
    const hh = HITS.find((h) => t - h >= 0 && t - h < 0.07); if (hh != null && BIG.has(hh)) { ctx.fillStyle = `rgba(255,255,255,${0.3 * e})`; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
    T.grain(ctx, W, H, TT, 0.045);
    const cap = process.env.NOCAP === "1" ? null : captionAt(TT); if (cap) T.drawCaption(ctx, W, H, cap.tx, cap.last ? { pop: cap.pop, y: 0.66, size: 76, key: '#ff5a48' } : { pop: cap.pop });
  },
};
