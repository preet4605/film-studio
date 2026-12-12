// "पैर नीचे मत करना" v2 — account cartoon look on a multiplane fake-3D camera, locked to the creator's audio (audio-only permission).
import fs from 'node:fs';
const T = await import('/root/work/lib/toon.mjs');
const M = await import('/root/work/lib/mp.mjs');
const E = await import('/root/work/lib/env2d.mjs');
const AL = await import('/root/work/lib/autolight.mjs');
const { clamp, lerp, ease, easeOut, hash, rgba, mix, CAST, glow, INK } = T;
const { G } = E;

const DUR = 60.0;
// sync fix (Dec 11): captions on the heard words; picture re-timed to the voice through a time map
const LINES = JSON.parse(fs.readFileSync('/root/work/reel2/lines_v5.json', 'utf8'));
const MAPX = [0.0, 0.1, 2.6, 6.1, 7.2, 9.5, 10.8, 13.7, 15.8, 16.8, 18.6, 21.6, 23.7, 25.4, 26.8, 29.5, 30.9, 32.0, 33.4, 35.4, 36.7, 37.4, 38.0, 39.5, 41.1, 43.2, 44.5, 48.1, 50.9, 52.9, 54.6, 56.2, 58.5], MAPY = [0.0, 0.1, 2.62, 6.1, 6.8, 9.5, 10.8, 13.7, 15.8, 16.75, 17.91, 21.5, 23.7, 25.4, 26.8, 29.5, 30.9, 32.0, 32.83, 35.4, 36.7, 37.13, 37.61, 39.8, 41.1, 43.2, 44.5, 49.21, 50.21, 52.9, 54.07, 55.65, 57.75];
function RINV(T) { if (T <= MAPY[0]) return T; for (let i = 1; i < MAPY.length; i++) if (T <= MAPY[i]) return MAPX[i - 1] + (T - MAPY[i - 1]) * (MAPX[i] - MAPX[i - 1]) / (MAPY[i] - MAPY[i - 1]); return MAPX[MAPX.length - 1] + (T - MAPY[MAPY.length - 1]); }
let __T = 0;
const VENV = JSON.parse(fs.readFileSync('/root/work/reel2/voice_env.json', 'utf8'));
const voice = (t) => VENV[Math.min(VENV.length - 1, Math.max(0, Math.round(__T * 30)))] || 0; // real audio time
const HITS = [0.23, 5.3, 10.9, 17.07, 26.73, 28.93, 32.0, 32.77, 34.87, 36.8, 38.23, 38.7, 41.13, 42.3, 44.67, 47.33, 50.9, 52.9, 53.4, 54.87, 56.17, 58.5, 59.23];
const BIG = new Set([0.23, 26.73, 32.77, 38.23, 50.9, 58.5, 59.23]);
function hitE(t) { let e = 0; for (const h of HITS) { const d = t - h; if (d >= 0 && d < 0.7) e = Math.max(e, (BIG.has(h) ? 1 : 0.4) * Math.exp(-d * 6.5)); } return e; }

const BOY = { ...CAST.boy, topColor: '#f2efe6', hair: 'short' };
const DADI = { ...CAST.dadi };
const HAND = '#5f6e62';
const S = 0.42;

// --------------------------------------------------------------- props --
function charpai(ctx, W, H, c, x0, x1, z0, z1, top = G - 100, o = {}) {
  // legs (posts) + frame + woven net, all in true perspective
  const leg = (x, z) => E.quad(ctx, W, H, c, [[x - 10, top, z], [x + 10, top, z], [x + 10, G, z], [x - 10, G, z]], '#4a2c16', INK, 3);
  leg(x0, z1); leg(x1, z1);
  E.quad(ctx, W, H, c, [[x0, top, z0], [x1, top, z0], [x1, top, z1], [x0, top, z1]], o.net || '#b48a52', INK, 4);
  if (o.weave !== false) for (let k = 1; k < 10; k++) { const u = k / 10; E.line3(ctx, W, H, c, [lerp(x0, x1, u), top, z0], [lerp(x0, x1, u), top, z1], rgba('#6a4820', 0.6), 2); E.line3(ctx, W, H, c, [x0, top, lerp(z0, z1, u)], [x1, top, lerp(z0, z1, u)], rgba('#6a4820', 0.6), 2); }
  if (o.sheet) E.quad(ctx, W, H, c, [[x0 + 20, top - 4, z0 + 20], [x1 - 20, top - 4, z0 + 20], [x1 - 20, top - 4, z1 - 20], [x0 + 20, top - 4, z1 - 20]], o.sheet, null, 0);
  E.quad(ctx, W, H, c, [[x0, top, z0], [x1, top, z0], [x1, top + 16, z0], [x0, top + 16, z0]], '#5a3418', INK, 3);
  leg(x0, z0); leg(x1, z0);
}
// sleeper seen from the side: blanket lump + head on a pillow (in world plane coords at that depth)
function sleeperSide(ctx, x, y, len, spec, st, flip = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1);
  ctx.fillStyle = '#e8e2d2'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(-len * 0.5 - 30, -26, 90, 30, 12); ctx.fill(); ctx.stroke(); // pillow
  ctx.fillStyle = st.blanket || '#3f6a8a'; ctx.beginPath(); ctx.moveTo(-len * 0.5 + 40, 0); ctx.quadraticCurveTo(-len * 0.1, -70, len * 0.2, -46); ctx.quadraticCurveTo(len * 0.45, -36, len * 0.5, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(-len * 0.5 + 10, -46); ctx.rotate(-Math.PI / 2); ctx.scale(0.22 * flip, 0.22);
  T.drawToon(ctx, spec, { ...st, body: 'head' }); ctx.restore();
  ctx.restore();
}
function chappal(ctx, x, y, s, rot = 0, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = o.color || '#6a3a1c'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, -95); ctx.bezierCurveTo(38, -95, 44, -40, 34, 0); ctx.bezierCurveTo(28, 50, 40, 90, 0, 95); ctx.bezierCurveTo(-40, 90, -28, 50, -34, 0); ctx.bezierCurveTo(-44, -40, -38, -95, 0, -95); ctx.fill(); ctx.stroke();
  ctx.fillStyle = rgba('#000000', 0.18); ctx.beginPath(); ctx.ellipse(0, -55, 18, 22, 0, 0, Math.PI * 2); ctx.ellipse(0, 55, 20, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(-30, -10); ctx.quadraticCurveTo(0, -60, 30, -10); ctx.stroke();
  ctx.strokeStyle = o.strap || '#2f6aa0'; ctx.lineWidth = 9; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -42); ctx.lineTo(0, -78); ctx.lineWidth = 7; ctx.stroke();
  if (o.wet) { ctx.fillStyle = rgba('#9cc6e8', 0.55); for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse((hash(i) - 0.5) * 50, (hash(i + 3) - 0.5) * 150, 6, 9, 0, 0, Math.PI * 2); ctx.fill(); } }
  ctx.restore();
}
function clawHand(ctx, x, y, s, rot = 0, o = {}) {
  // grey-green long-fingered hand, palm at origin, fingers toward -y
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const curl = o.curl ?? 0.2;
  const tube = (pts, w, col) => { ctx.strokeStyle = INK; ctx.lineWidth = w + 10; ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts.slice(1)) ctx.lineTo(...p); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
  tube([[0, 420], [0, 60]], 70, HAND); // forearm from below
  for (let i = 0; i < 4; i++) {
    const bx = -48 + i * 32, len = 150 + (i === 1 || i === 2 ? 30 : 0);
    const a = -Math.PI / 2 + (i - 1.5) * 0.12; const k1 = [bx + Math.cos(a) * len * 0.5, -40 + Math.sin(a) * len * 0.5];
    const a2 = a + curl * 1.2; const tip = [k1[0] + Math.cos(a2) * len * 0.5, k1[1] + Math.sin(a2) * len * 0.5];
    tube([[bx, -30], k1, tip], 18, HAND);
    ctx.fillStyle = '#1b1f1c'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tip[0] - 7, tip[1]); ctx.lineTo(tip[0] + Math.cos(a2 + 0.5) * 34, tip[1] + Math.sin(a2 + 0.5) * 34); ctx.lineTo(tip[0] + 7, tip[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = rgba('#1b231d', 0.6); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(k1[0] - 8, k1[1]); ctx.lineTo(k1[0] + 8, k1[1]); ctx.stroke();
  }
  tube([[60, 10], [100, -40], [118, -90]], 22, HAND);
  ctx.fillStyle = HAND; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, 78, 70, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = rgba('#2a332c', 0.5); ctx.lineWidth = 3; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-40, -10 + k * 18); ctx.quadraticCurveTo(0, 0 + k * 18, 40, -14 + k * 18); ctx.stroke(); }
  ctx.restore();
}
function footDangle(ctx, x, yTop, len, s, o = {}) {
  // lower leg hanging straight down, foot at the bottom (side view)
  ctx.save(); ctx.translate(x, yTop); ctx.scale(s, s); ctx.lineCap = 'round';
  const sw = o.swing ?? 0; ctx.rotate(sw);
  ctx.strokeStyle = INK; ctx.lineWidth = 66; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, len); ctx.stroke();
  ctx.strokeStyle = BOY.skin; ctx.lineWidth = 54; ctx.stroke();
  ctx.fillStyle = BOY.skin; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(28, len + 12, 62, 26, 0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(78 + k * 6, len + 6 + k * 4, 9 - k, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.strokeStyle = rgba('#5a3a24', 0.6); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-6, len - 10, 12, -1, 1); ctx.stroke();
  if (o.chappal) { // worn chappal (side view), reversed if o.ulta
    ctx.save(); ctx.translate(28, len + 38); if (o.ulta) ctx.scale(-1, 1);
    ctx.fillStyle = '#6a3a1c'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-80, -6); ctx.quadraticCurveTo(-84, 14, -60, 14); ctx.lineTo(70, 14); ctx.quadraticCurveTo(96, 12, 90, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(20, -4); ctx.quadraticCurveTo(46, -54, 64, -6); ctx.stroke(); ctx.strokeStyle = '#2f6aa0'; ctx.lineWidth = 9; ctx.stroke();
    if (o.wet) { for (let i = 0; i < 5; i++) { const k = ((o.t ?? 0) * 0.9 + hash(i)) % 1; ctx.fillStyle = rgba('#a8d0f0', 0.8 * (1 - k)); ctx.beginPath(); ctx.ellipse(-60 + i * 32, 22 + k * 160, 6, 10, 0, 0, Math.PI * 2); ctx.fill(); } }
    ctx.restore();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- world --
const NIGHT = (W, H, t) => ({ z: 30000, draw: (ctx) => E.sky(ctx, W, H, { top: '#060c20', bottom: '#20335c', t, stars: 90 }) });
function rooftop(W, H, c, t, o = {}) {
  const items = [NIGHT(W, H, t)];
  items.push({ z: 16000, draw: (ctx) => { E.moon(ctx, 1600, -3600, 380, t); E.cloudBand(ctx, 900, -2900, 1500, 80, '#1b2a50', 0.6); } });
  items.push({ z: 11000, draw: (ctx) => E.treeLine(ctx, -12000, 12000, G - 200, '#0b1230', 41, 3) });
  // neighbouring rooftops (houses seen from roof level)
  const hs = [];
  for (let i = 0; i < 9; i++) { const z0 = 3600 + i * 900; const sd = i % 2 ? 1 : -1; const xa = sd * (600 + hash(i) * 1400); hs.push({ xa: Math.min(xa, xa + sd * 1300), xb: Math.max(xa, xa + sd * 1300), z0, z1: z0 + 700, hgt: 350 + hash(i + 4) * 380, seed: 40 + i, wall: '#3e4f78' }); }
  hs.sort((a, b) => b.z0 - a.z0);
  for (const h of hs) items.push({ z: h.z0 + 1, draw: (ctx) => { E.houseBox(ctx, W, H, c, { ...h, t, door: false }); } });
  // water tank on a far roof
  items.push({ z: 5200, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#121a33'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.fillRect(-1500, G - 760, 300, 330); ctx.strokeRect(-1500, G - 760, 300, 330); ctx.beginPath(); ctx.ellipse(-1350, G - 760, 150, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); } });
  // our roof: floor + parapet + clothesline
  items.push({ z: 3200, draw: (ctx) => {
    E.quad(ctx, W, H, c, [[-1400, G, c.z + 5], [1400, G, c.z + 5], [1400, G, 3100], [-1400, G, 3100]], '#46506e', null, 0);
    for (let z = 400; z < 3100; z += 260) E.quad(ctx, W, H, c, [[-1400, G, z], [1400, G, z], [1400, G, z + 5], [-1400, G, z + 5]], rgba('#2a3150', 0.6), null, 0);
    E.groundEllipse(ctx, W, H, c, -300, 1700, 900, 700, rgba('#a9c4ff', 0.08));
    E.quad(ctx, W, H, c, [[-1400, G - 220, 3100], [1400, G - 220, 3100], [1400, G, 3100], [-1400, G, 3100]], '#59648a', INK, 4);
    E.quad(ctx, W, H, c, [[-1400, G - 220, c.z + 5], [-1400, G - 220, 3100], [-1400, G, 3100], [-1400, G, c.z + 5]], '#4c5679', INK, 4);
    E.quad(ctx, W, H, c, [[1400, G - 220, c.z + 5], [1400, G - 220, 3100], [1400, G, 3100], [1400, G, c.z + 5]], '#4c5679', INK, 4);
  } });
  items.push({ z: 2600, draw: (ctx) => { // clothesline with a saree catching the breeze
    E.line3(ctx, W, H, c, [-1400, G - 560, 2600], [1400, G - 520, 2600], 'rgba(10,12,24,0.9)', 3);
    ctx.save(); const sway = Math.sin(t * 0.9) * 18;
    ctx.fillStyle = '#7a2e3a'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(200, G - 548); ctx.lineTo(620, G - 538); ctx.quadraticCurveTo(640 + sway, G - 380, 600 + sway * 1.5, G - 230); ctx.lineTo(230 + sway, G - 250); ctx.quadraticCurveTo(240 + sway * 0.5, G - 400, 200, G - 548); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e3b23c'; ctx.fillRect(230 + sway, G - 280, 370, 14);
    ctx.fillStyle = '#d8d2c2'; ctx.beginPath(); ctx.moveTo(-700, G - 556); ctx.lineTo(-420, G - 552); ctx.lineTo(-430 + sway, G - 360); ctx.lineTo(-690 + sway, G - 366); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  } });
  items.push({ z: 3050, draw: (ctx) => E.lantern(ctx, -900, G - 300, 0.6, t, { on: o.lamp ?? 1 }) });
  // three cots: maa (far), dadi (middle), boy (near)
  if (o.cots !== false) {
    items.push({ z: 2300, draw: (ctx) => { charpai(ctx, W, H, c, 250, 750, 1800, 2300); E.groundEllipse(ctx, W, H, c, 500, 2050, 300, 300, rgba('#000', 0.45)); } });
    items.push({ z: 1799, draw: (ctx) => { const p = M.projectPt(W, H, c, 500, G - 100, 1900); if (!p) return; ctx.save(); M.planeTransform(ctx, W, H, c, 1900); sleeperSide(ctx, 500, G - 104, 440, CAST.maa, { t, eyes: 'sleep', mouth: 'neutral', blanket: '#5a3f6e' }, -1); ctx.restore(); } });
    items.push({ z: 1700, draw: (ctx) => { charpai(ctx, W, H, c, -700, -200, 1200, 1700); E.groundEllipse(ctx, W, H, c, -450, 1450, 300, 300, rgba('#000', 0.45)); } });
    if (o.dadiOnCot !== false) items.push({ z: 1199, draw: (ctx) => { ctx.save(); M.planeTransform(ctx, W, H, c, 1300); sleeperSide(ctx, -450, G - 104, 440, DADI, { t, eyes: 'sleep', mouth: 'neutral', blanket: '#7a2e2e' }); ctx.restore(); } });
    if (o.boyCot !== false) {
      items.push({ z: 1000, draw: (ctx) => { charpai(ctx, W, H, c, 150, 650, 500, 1000); E.groundEllipse(ctx, W, H, c, 400, 750, 300, 300, rgba('#000', 0.55)); } });
      items.push({ z: 499, draw: (ctx) => { ctx.save(); M.planeTransform(ctx, W, H, c, 600); sleeperSide(ctx, 400, G - 104, 440, BOY, { t, eyes: o.boyEyes || 'sleep', mouth: 'neutral', blanket: '#3f6a8a' }, -1); ctx.restore(); } });
    }
  }
  return items;
}
const roofFX = (ctx, W, H, c, t) => { const p = M.projectPt(W, H, c, 1600, -3600, 16000); if (p) M.shaft(ctx, W, H, c, { x: 1600, y: -3600, z: 16000, angle: 115, spread: 14, length: 5000, color: '#bcd0ff', alpha: 0.07, t }); T.motes(ctx, W, H, t, { seed: 5, count: 30, color: '#cfe0ff', alpha: 0.35, size: 2.4 * W / 1080, speed: 8 }); };
const ROOF_ENV = { haze: { color: '#17244a', dist: 4500, max: 0.65 } };

// pillow plane seen from above (top-down inserts)
function pillowPlane(W, H, c, t, o = {}) {
  return [{ z: 1000, draw: (ctx) => {
    ctx.save();
    ctx.fillStyle = '#9a7244'; ctx.fillRect(-1600, -2400, 3200, 4800); // charpai net
    ctx.strokeStyle = rgba('#5a3a18', 0.7); ctx.lineWidth = 6;
    for (let k = -40; k < 40; k++) { ctx.beginPath(); ctx.moveTo(k * 60 - 1600, -2400); ctx.lineTo(k * 60 + 1600, 2400); ctx.stroke(); ctx.beginPath(); ctx.moveTo(k * 60 + 1600, -2400); ctx.lineTo(k * 60 - 1600, 2400); ctx.stroke(); }
    ctx.fillStyle = '#8f8a7a'; ctx.strokeStyle = INK; ctx.lineWidth = 6; // dhurrie sheet
    ctx.fillRect(-640, -2400, 1280, 4800); ctx.strokeRect(-640, -2400, 1280, 4800);
    ctx.fillStyle = rgba('#2f4f6e', 0.6); for (let y = -2400; y < 2400; y += 140) ctx.fillRect(-640, y, 1280, 24);
    ctx.fillStyle = '#efe9da'; ctx.beginPath(); ctx.roundRect(-430, -620, 860, 420, 60); ctx.fill(); ctx.stroke(); // pillow
    ctx.strokeStyle = '#2f6aa0'; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(-400, -590, 800, 360, 50); ctx.stroke();
    for (let k = 0; k < 10; k++) { ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(-360 + k * 80, -575, 7, 0, Math.PI * 2); ctx.fill(); }
    if (o.chappalPillow) chappal(ctx, 560, -460, 1.35, 0.25, {});
    if (o.fan) { const a = Math.sin(t * 7) * 0.35; ctx.save(); ctx.translate(-430, 60); ctx.rotate(-0.6 + a); ctx.fillStyle = '#c9a24a'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, -170, 150, 150, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.strokeStyle = rgba('#7a5a1a', 0.7); ctx.lineWidth = 4; for (let k = -4; k <= 4; k++) { ctx.beginPath(); ctx.moveTo(k * 30, -300); ctx.lineTo(k * 30, -40); ctx.stroke(); } ctx.fillStyle = '#6a3a1c'; ctx.fillRect(-14, -30, 28, 160); ctx.strokeRect(-14, -30, 28, 160); ctx.restore(); }
    ctx.restore();
  } },
  { z: 975, blur: 1, draw: (ctx) => { // sleeper's body under the chadar, covers the neck
    const col = o.sheet ?? '#2e4a7a'; ctx.save(); ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-430, 2400); ctx.lineTo(-430, 20); ctx.quadraticCurveTo(-420, -110, -250, -120); ctx.quadraticCurveTo(0, -95, 250, -120); ctx.quadraticCurveTo(420, -110, 430, 20); ctx.lineTo(430, 2400); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = rgba('#000000', 0.25); ctx.lineWidth = 10; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(-300 + k * 140, 60); ctx.quadraticCurveTo(-260 + k * 140, 400, -320 + k * 150, 900); ctx.stroke(); }
    ctx.fillStyle = rgba('#ffffff', 0.12); ctx.fillRect(-430, -85, 860, 26); ctx.restore(); } },
  { z: c.z + 380, noHaze: true, blur: 3, draw: (ctx) => { ctx.save(); for (let i = 0; i < 22; i++) { const k = (t * 0.07 + hash(i + 70)) % 1; ctx.fillStyle = rgba('#cfe0ff', 0.45 * Math.sin(k * Math.PI)); ctx.beginPath(); ctx.arc(c.x + (hash(i) - 0.5) * 520, c.y + (hash(i + 5) - 0.5) * 940 - k * 50, 2 + hash(i + 9) * 3, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); } },
  { z: c.z + 60, noHaze: true, blur: 14, draw: (ctx) => { // gathered mosquito-net edge right at the lens
    ctx.save(); ctx.fillStyle = rgba('#0a0f20', 0.85); ctx.beginPath(); ctx.moveTo(c.x - 40, c.y - 70); ctx.quadraticCurveTo(c.x - 24, c.y - 10, c.x - 37, c.y + 70); ctx.lineTo(c.x - 60, c.y + 70); ctx.lineTo(c.x - 60, c.y - 70); ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgba('#e8eef8', 0.25); ctx.beginPath(); ctx.ellipse(c.x + 30, c.y - 55, 12, 7, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } }];
}
const nearDust = (c, t) => ({ z: c.z + 380, noHaze: true, blur: 3, draw: (ctx) => { ctx.save(); for (let i = 0; i < 22; i++) { const k = (t * 0.07 + hash(i + 70)) % 1; ctx.fillStyle = rgba('#cfe0ff', 0.4 * Math.sin(k * Math.PI)); ctx.beginPath(); ctx.arc(c.x + (hash(i) - 0.5) * 500, c.y + (hash(i + 5) - 0.5) * 900 - k * 50, 2 + hash(i + 9) * 3, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); } });
const mosquitoNet = (c, t, a = 0.18) => ({ z: c.z + 160, blur: 7, noHaze: true, draw: (ctx) => { ctx.save(); ctx.strokeStyle = rgba('#e8eef8', a); ctx.lineWidth = 2; for (let k = -30; k < 30; k++) { ctx.beginPath(); ctx.moveTo(c.x + k * 24, c.y - 700); ctx.lineTo(c.x + k * 24 + Math.sin(t + k) * 6, c.y + 700); ctx.stroke(); } ctx.restore(); } });

function headOnPillow(spec, st, z = 990) { return { z, char: { spec, st: { ...st, body: 'head', autoBlink: false }, x: 0, y: -320, s: 2.0 }, dark: 0.32, darkColor: '#0b1430', light: { x: 300, y: -700, color: '#cfe0ff', amt: 0.3, r: 900 }, rim: { color: '#d8e6ff', width: 8, side: 1, alpha: 0.7 } }; }
const TOP_ENV = { focus: { z: 990, aperture: 2500 }, haze: { color: '#0e1838', dist: 2500, max: 0.25 }, maxBlur: 12 };
const topPost = (W, H, t, k = 1) => (ctx) => { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = rgba('#3d4f86', 0.62 * Math.min(1, k)); ctx.fillRect(0, 0, W, H); ctx.restore(); T.motes(ctx, W, H, t, { seed: 9, count: 26, color: '#cfe0ff', alpha: 0.3, size: 2.2 * W / 1080, speed: 6 }); };

// under-cot world (camera at floor level)
function underCot(W, H, c, t, o = {}) {
  const items = [{ z: 9000, draw: (ctx) => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#04060c'; ctx.fillRect(0, 0, W, H); ctx.restore(); } }];
  items.push({ z: 2600, draw: (ctx) => { // moonlit roof beyond the cot, far end
    E.quad(ctx, W, H, c, [[-1400, G, 900], [1400, G, 900], [1400, G, 2600], [-1400, G, 2600]], '#2a3354', null, 0);
    E.quad(ctx, W, H, c, [[-1400, G - 220, 2600], [1400, G - 220, 2600], [1400, G, 2600], [-1400, G, 2600]], '#3a4670', INK, 3);
    E.groundEllipse(ctx, W, H, c, 300, 1800, 700, 500, rgba('#a9c4ff', 0.12));
  } });
  // the dark under the cot
  items.push({ z: 899, draw: (ctx) => { E.quad(ctx, W, H, c, [[-500, G, c.z + 5], [500, G, c.z + 5], [500, G, 900], [-500, G, 900]], '#0b0e18', null, 0); } });
  if (o.eyes) items.push({ z: 860, noHaze: true, draw: (ctx) => { const k = o.eyes; const bl = o.blink ? 0.12 : 1; for (const sd of [-1, 1]) { glow(ctx, sd * 60, G - 50, 70, '#ffffff', 0.25 * k); ctx.fillStyle = rgba('#f2f2ea', k); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(sd * 60, G - 50, 30, 30 * bl, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = rgba('#0a0a0a', k); ctx.beginPath(); ctx.arc(sd * 60 + (o.look ?? 0) * 8, G - 50, 9 * bl, 0, Math.PI * 2); ctx.fill(); }
    if (o.grin) { const g = o.grin; ctx.fillStyle = rgba('#f2f2ea', g); ctx.beginPath(); ctx.moveTo(-110, G - 6); ctx.quadraticCurveTo(0, G + 40 * g, 110, G - 6); ctx.quadraticCurveTo(0, G + 10 * g, -110, G - 6); ctx.fill(); ctx.strokeStyle = rgba('#141414', g); ctx.lineWidth = 3; for (let k2 = -9; k2 <= 9; k2++) { ctx.beginPath(); ctx.moveTo(k2 * 12, G - 2 + Math.abs(k2) * -0.4); ctx.lineTo(k2 * 12 + 3, G + 14 * g - Math.abs(k2) * 1.2); ctx.stroke(); } }
  } });
  if (o.hand) items.push({ z: o.hand.z ?? 700, draw: (ctx) => clawHand(ctx, o.hand.x, o.hand.y, o.hand.s ?? 0.5, o.hand.rot ?? 0, o.hand) });
  if (o.chappalFloor !== false) items.push({ z: 760, draw: (ctx) => { ctx.save(); ctx.translate(-260, G - 6); ctx.scale(1, 0.25); chappal(ctx, 0, 0, 0.9, 1.4, {}); ctx.restore(); } });
  // cot underside: rope weave seen from below + frame + legs as FG occluders
  items.push({ z: 520, draw: (ctx) => {
    E.quad(ctx, W, H, c, [[-500, G - 150, 520], [500, G - 150, 520], [500, G - 150, 900], [-500, G - 150, 900]], '#2a1c10', INK, 3);
    for (let k = 1; k < 14; k++) E.line3(ctx, W, H, c, [-500 + k * 72, G - 150, 520], [-500 + k * 72, G - 150, 900], rgba('#6a4820', 0.6), 2);
    E.quad(ctx, W, H, c, [[-500, G - 166, 520], [500, G - 166, 520], [500, G - 146, 520], [-500, G - 146, 520]], '#4a2c16', INK, 3);
  } });
  if (o.foot) items.push({ z: 515, draw: (ctx) => footDangle(ctx, o.foot.x ?? 120, G - 150, 120, 0.75, o.foot) });
  items.push({ z: 470, blur: 6, draw: (ctx) => { E.quad(ctx, W, H, c, [[-520, G - 170, 470], [-480, G - 170, 470], [-480, G, 470], [-520, G, 470]], '#2a1a0c', INK, 3); E.quad(ctx, W, H, c, [[480, G - 170, 470], [520, G - 170, 470], [520, G, 470], [480, G, 470]], '#2a1a0c', INK, 3); } });
  return items;
}
const UNDER_ENV = { haze: { color: '#0a1024', dist: 1600, max: 0.5 } };

// --------------------------------------------------------------- shots --
const SHOTS = []; const shot = (id, a, b, fn, mood = 'normal') => SHOTS.push({ id, a, b, fn, mood });
const lowCot = (t, u, z0, z1, x = 400) => M.lerpCam(M.cam(x - 120, G - 130, z0), M.cam(x - 100, G - 125, z1), ease(u));

shot('hook', 0, 2.6, (W, H, t, u) => { // foot hanging over the cot edge, the dark below
  const c = M.lerpCam(M.cam(150, G - 80, 40), M.cam(125, G - 76, 260), u); // v5: steady push (gate: no still > 1 s)
  const items = underCot(W, H, c, t, { foot: { x: 120, swing: Math.sin(t * 1.4) * 0.1 }, chappalFloor: false });
  items.push(nearDust(c, t));
  return { c, items, env: { ...UNDER_ENV, focus: { z: 515, aperture: 1500 } }, post: (ctx) => { const p = M.projectPt(W, H, c, 500, G - 200, 2000); if (p) M.shaft(ctx, W, H, c, { x: 600, y: -2000, z: 3000, angle: 105, spread: 10, length: 4000, color: '#bcd0ff', alpha: 0.08, t }); } };
}, 'scare');
shot('roof_wide', 2.6, 6.1, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-150, G - 900, -400), M.cam(-80, G - 420, 0), ease(u));
  const items = rooftop(W, H, c, t, { lamp: t > 5.3 && t < 5.6 ? 0.3 : 1 });
  items.push({ z: c.z + 260, blur: 8, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#0b0f1e'; ctx.fillRect(c.x + 280, c.y - 1200, 400, 2400); ctx.restore(); } }); // near parapet pillar
  return { c, items, env: ROOF_ENV, post: (ctx) => roofFX(ctx, W, H, c, t) };
});
shot('rule', 6.1, 9.4, (W, H, t, u) => { // floor level along the cots, everyone's feet tucked up
  const c = M.lerpCam(M.cam(-1000, G - 110, 300), M.cam(-200, G - 120, 420), ease(u));
  return { c, items: rooftop(W, H, c, t), env: ROOF_ENV, post: (ctx) => roofFX(ctx, W, H, c, t) };
});
shot('dadi_chappal', 9.4, 13.7, (W, H, t, u) => {
  const z = 1185, x = -450; const c = M.lerpCam(M.cam(x + 60, G - 300, z - 560), M.cam(x + 50, G - 290, z - 470), ease(u));
  const lift = easeOut((t - 10.9) / 0.6);
  const items = rooftop(W, H, c, t, { dadiOnCot: false });
  const cy = G - 705 * S - 55; const hL = [140, 230 - lift * 330];
  items.push({ z, char: { spec: DADI, st: { t, pose: 'sit', eyes: 'half', mouth: 'smile', gaze: [0.6, 0.4 - lift * 0.7], hands: { R: hL } }, x, y: cy, s: S }, dark: 0.3, darkColor: '#0b1430', light: { x: -900, y: G - 300, color: '#ffcf8a', amt: 0.45, r: 600 }, rim: { color: '#d8e6ff', width: 7, side: 1 } });
  items.push({ z: z - 20, draw: (ctx) => chappal(ctx, x + hL[0] * S + 4, cy + (130 + hL[1]) * S - 18, 0.22, 0.4 + lift * 0.5) });
  return { c, items, env: { ...ROOF_ENV, focus: { z, aperture: 3000 } }, post: (ctx) => roofFX(ctx, W, H, c, t) };
});
shot('pillow_place', 13.7, 17.07, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(80, -360, 0), M.cam(120, -380, 140), ease(u));
  const items = pillowPlane(W, H, c, t, { chappalPillow: true });
  items.push(headOnPillow(BOY, { t, eyes: 'sleep', mouth: 'neutral' }));
  const k = clamp((14.6 - t) / 0.9); // dadi's hand leaving after placing it
  if (k > 0) items.push({ z: 900, draw: (ctx) => { ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 140; ctx.beginPath(); ctx.moveTo(1400, -700); ctx.lineTo(700 + (1 - k) * 600, -480); ctx.stroke(); ctx.strokeStyle = DADI.skin; ctx.lineWidth = 126; ctx.stroke(); ctx.strokeStyle = '#e3b23c'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(900 + (1 - k) * 600, -540, 70, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); } });
  items.push(mosquitoNet(c, t));
  return { c, items, env: TOP_ENV, post: topPost(W, H, t) };
});
const boyTop = (W, H, t, u, st, d0 = 0, d1 = 160, extra = {}) => {
  const c = M.lerpCam(M.cam(0, -320, d0), M.cam(0, -330, d1), ease(u)); c.roll = extra.roll ?? 0;
  const items = pillowPlane(W, H, c, t, extra);
  items.push(headOnPillow(BOY, { t, ...st }));
  items.push(mosquitoNet(c, t, 0.12));
  return { c, items, env: TOP_ENV, post: topPost(W, H, t) };
};
shot('boy_awake', 17.07, 18.5, (W, H, t, u) => boyTop(W, H, t, u, { eyes: t > 17.5 && t < 17.65 ? 'closed' : 'open', gaze: [0, -0.6], mouth: 'neutral' }, 200, 420));
shot('heat', 18.5, 21.5, (W, H, t, u) => {
  const r = boyTop(W, H, t, u, { eyes: 'half', gaze: [0.4, -0.2], mouth: 'frown', brows: 'worry', sweat: 3, headTilt: Math.sin(t * 1.5) * 0.12 }, -150, 0, { fan: true, roll: Math.sin(t * 0.8) * 0.03 });
  return r;
});
shot('slide', 21.5, 25.3, (W, H, t, u) => { // side view at cot height: the foot slips over the edge
  const c = M.lerpCam(M.cam(560, G - 160, 120), M.cam(540, G - 150, 220), ease(u));
  const slip = easeOut((t - 23.55) / 0.5);
  const items = rooftop(W, H, c, t, { boyCot: false });
  items.push({ z: 1000, draw: (ctx) => { charpai(ctx, W, H, c, 150, 650, 500, 1000, G - 100, { sheet: '#dcd6c4' }); } });
  items.push({ z: 495, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#3f6a8a'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(150, G - 104); ctx.quadraticCurveTo(300, G - 150, 560, G - 125); ctx.lineTo(600, G - 104); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(600, G - 106); ctx.rotate(-Math.PI / 2 + slip * Math.PI / 2); footDangle(ctx, 0, 0, 110, 0.55, {}); ctx.restore(); } });
  items.push({ z: c.z + 200, blur: 8, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#0b0f1e'; ctx.fillRect(c.x - 600, G - 140, 250, 400); ctx.restore(); } });
  return { c, items, env: { ...ROOF_ENV, focus: { z: 600, aperture: 2500 } }, post: (ctx) => roofFX(ctx, W, H, c, t) };
});
shot('hand_rises', 25.3, 28.93, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(150, G - 60, 40), M.cam(130, G - 66, 300), u); // v5: steady push
  const rise = easeOut((t - 26.55) / 1.1); const creep = Math.max(0, t - 27.4) * 22; // v5: the hand keeps creeping toward the foot (gate: no still > 1 s)
  const hand = rise > 0 ? { x: 180 - creep * 0.4, y: G + 160 - rise * 170 - creep, s: 0.42, rot: -0.15 - creep * 0.002, curl: 0.25 + 0.12 * Math.sin(t * 3.2), z: 640 } : null;
  const items = underCot(W, H, c, t, { foot: { x: 120 }, hand, chappalFloor: false });
  if (hand) items.push({ z: 630, draw: (ctx) => chappal(ctx, 190, G + 100 - rise * 175, 0.23, 0.9) });
  return { c, items, env: { ...UNDER_ENV, focus: { z: 560, aperture: 1500 } } };
}, 'scare');
shot('put_on', 28.93, 32.0, (W, H, t, u) => { // ECU: the hand slips the chappal on, gently
  const c = M.lerpCam(M.cam(160, G - 20, 300), M.cam(160, G - 22, 360), ease(u));
  const on = easeOut((t - 28.93) / 0.8); const pat = t > 30.9 ? Math.sin((t - 30.9) * 9) * Math.exp(-(t - 30.9) * 3) : 0;
  const items = underCot(W, H, c, t, { foot: { x: 120, chappal: on > 0.95, t }, hand: { x: 210 - (1 - on) * 60, y: G + 40 - on * 10 + pat * 8, s: 0.4, rot: -0.6, curl: 0.45, z: 512 }, chappalFloor: false });
  if (on < 0.95) items.push({ z: 513, draw: (ctx) => chappal(ctx, 160 + (1 - on) * 40, G + 30 - on * 12, 0.25, 1.57 - 0.2 * (1 - on)) });
  return { c, items, env: { ...UNDER_ENV, focus: { z: 515, aperture: 3000 } } };
});
shot('eyes_open', 32.0, 33.4, (W, H, t, u) => boyTop(W, H, t, u, { eyes: t > 32.77 ? 'wide' : 'closed', gaze: [0, 0], mouth: t > 32.77 ? 'fear' : 'neutral', brows: 'worry', sweat: t > 32.77 ? 3 : 1 }, 380, 470), 'tight');
shot('own_chappal', 33.4, 35.4, (W, H, t, u) => {
  const pan = ease(u);
  const c = M.lerpCam(M.cam(0, -330, 400), M.cam(260, -380, 500), pan); // v5: half the pan (gate: camera speed <= 14)
  const items = pillowPlane(W, H, c, t, { chappalPillow: true });
  items.push(headOnPillow(BOY, { t, eyes: 'wide', gaze: [0.9, -0.2], mouth: 'fear', brows: 'worry', sweat: 3 }));
  items.push(mosquitoNet(c, t, 0.12));
  return { c, items, env: { ...TOP_ENV, focus: { z: 990, aperture: 2500 } }, post: topPost(W, H, t) };
}, 'tight');
shot('wet', 35.4, 37.4, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(140, G - 15, 330), M.cam(150, G - 14, 380), ease(u));
  const items = underCot(W, H, c, t, { foot: { x: 120, chappal: true, wet: true, t }, chappalFloor: false });
  if (t > 36.6) items.push({ z: 560, draw: (ctx) => { const k = easeOut((t - 36.8) / 0.4); ctx.save(); ctx.strokeStyle = rgba('#a8d0f0', 0.8 * (1 - k)); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(140, G - 2, 30 + k * 70, 6 + k * 12, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); } });
  return { c, items, env: { ...UNDER_ENV, focus: { z: 515, aperture: 3000 } } };
}, 'tight');
shot('ulti', 37.4, 39.5, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(150, G - 15, 380), M.cam(150, G - 14, 410), ease(u));
  const items = underCot(W, H, c, t, { foot: { x: 120, chappal: true, ulta: true, wet: true, t }, chappalFloor: false });
  const focusZ = t < 38.23 ? 900 : 515; // rack focus lands on the backwards strap at the hit
  return { c, items, env: { ...UNDER_ENV, focus: { z: focusZ, aperture: 3000 } }, post: (ctx) => { if (t > 38.7) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = rgba('#ff4030', 0.4 * Math.exp(-(t - 38.7) * 2)); ctx.fillRect(0, 0, W, H); ctx.restore(); } } };
}, 'scare');
shot('dadi_q', 39.5, 41.13, (W, H, t, u) => boyTop(W, H, t, u, { eyes: 'wide', gaze: [-0.9, 0], mouth: 'fear', talk: clamp(voice(t) * 1.2), brows: 'worry', sweat: 3, turn: -0.35 }, 300, 380, { roll: -0.04 }), 'tight');
shot('dadi_still', 41.13, 44.4, (W, H, t, u) => { // side view, dadi lying motionless, eyes shut
  const c = M.lerpCam(M.cam(-600, G - 150, 900), M.cam(-630, G - 140, 990), ease(u));
  const items = rooftop(W, H, c, t, { boyCot: false, lamp: t > 43.21 ? 0.35 : 1 });
  items.push({ z: c.z + 220, blur: 9, draw: (ctx) => { ctx.save(); ctx.fillStyle = '#0b0f1e'; ctx.fillRect(c.x - 700, G - 160, 360, 500); ctx.fillStyle = '#4a2c16'; ctx.fillRect(c.x + 260, G - 400, 40, 600); ctx.restore(); } });
  return { c, items, env: { ...ROOF_ENV, focus: { z: 1250, aperture: 3000 } }, post: (ctx) => roofFX(ctx, W, H, c, t) };
});
shot('dadi_speaks', 44.4, 48.1, (W, H, t, u) => { // top-down on dadi's pillow, eyes closed, lips move
  const c = M.lerpCam(M.cam(0, -320, 280), M.cam(0, -320, 430), ease(u)); c.roll = 0.05;
  const items = pillowPlane(W, H, c, t, { sheet: '#7a2e2e' });
  items.push(headOnPillow(DADI, { t, eyes: 'closed', mouth: 'neutral', talk: clamp(voice(t) * 1.3), brows: 'neutral', glassGlare: 0.15 }));
  items.push(mosquitoNet(c, t, 0.1));
  return { c, items, env: TOP_ENV, post: (ctx) => { topPost(W, H, t, 1.2)(ctx); const fl = t > 44.67 ? 0.5 + 0.5 * Math.sin(t * 23) * Math.sin(t * 7) : 1; ctx.save(); ctx.fillStyle = rgba('#000000', 0.25 * (1 - fl)); ctx.fillRect(0, 0, W, H); ctx.restore(); } };
}, 'tight');
shot('eyes_under', 48.1, 52.9, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, G - 50, 100), M.cam(0, G - 50, 260), ease(u));
  const eyes = clamp((t - 50.9) / 0.15);
  const down = ease((t - 48.1) / 2.4);
  const items = underCot(W, H, c, t, { foot: { x: 120, chappal: true, ulta: true, wet: true, t }, hand: { x: 220, y: G + 20 + down * 200, s: 0.4, rot: -0.3, curl: 0.3, z: 640 }, eyes, chappalFloor: true });
  return { c, items, env: { ...UNDER_ENV, focus: { z: 860, aperture: 2000 } } };
}, 'scare');
shot('push_dark', 52.9, 58.5, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, G - 50, 260), M.cam(0, G - 50, 640), ease(u)); if (t >= 56.17) c.z += 90 * easeOut((t - 56.17) / 0.18);
  const blink = t > 54.87 && t < 55.0;
  const items = underCot(W, H, c, t, { eyes: 1, blink, look: Math.sin(t * 0.7), grin: clamp((t - 56.17) / 1.5) * 0.6, chappalFloor: true });
  items.push({ z: 700, draw: (ctx) => { for (let i = 0; i < 6; i++) { const k = (t * 0.6 + hash(i + 20)) % 1; ctx.fillStyle = rgba('#a8d0f0', 0.7 * (1 - k)); ctx.beginPath(); ctx.ellipse(-300 + i * 120, G - 100 + k * 100, 4, 7, 0, 0, Math.PI * 2); ctx.fill(); } } });
  return { c, items, env: { ...UNDER_ENV, focus: { z: 860, aperture: 2000 } } };
}, 'scare');
shot('grin', 58.5, DUR, (W, H, t, u) => {
  const snap = easeOut((t - 58.5) / 0.15);
  const c = M.cam(0, G - 50, 640 + snap * 120);
  const items = underCot(W, H, c, t, { eyes: 1, grin: 0.6 + 0.4 * snap, chappalFloor: false });
  return { c, items, env: { ...UNDER_ENV }, post: (ctx) => { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = rgba('#ff3020', 0.35 * snap); ctx.fillRect(0, 0, W, H); ctx.restore();
    const s = W / 1080; ctx.save(); const a = 0; ctx.globalAlpha = a * 0.7; ctx.fillStyle = '#000'; ctx.fillRect(0, H * 0.115, W, 120 * s); ctx.globalAlpha = a; ctx.font = `bold ${Math.round(58 * s)}px "Noto Sans Devanagari"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#000'; ctx.lineWidth = 10 * s; const tx = 'कमेंट करो: तुम पैर ऊपर रखते?'; const ty = H * 0.115 + 60 * s; ctx.strokeText(tx, W / 2, ty); ctx.fillStyle = '#ffffff'; ctx.fillText(tx, W / 2, ty); ctx.restore(); } };
}, 'scare');

// --------------------------------------------------------------- clock --
function shotAt(t) { for (const s of SHOTS) if (t >= s.a && t < s.b) return s; return SHOTS[SHOTS.length - 1]; }
function captionAt(t) {
  for (let i = 0; i < LINES.length; i++) {
    const [a, b, tx] = LINES[i]; const next = i + 1 < LINES.length ? LINES[i + 1][0] : DUR + 1;
    const end = Math.min(next - 0.05, Math.max(b + 0.35, a + 0.9));
    if (t >= a - 0.05 && t < end) return { tx, pop: clamp(1 - (t - a) / 0.12) };
  }
  return null;
}
// lights-off pass (Dec 11): rooftop at night, moon key
const LT = {};
for (const id of ['pillow_place', 'boy_awake', 'heat', 'eyes_open', 'own_chappal', 'dadi_q', 'dadi_speaks']) LT[id] = { key: { x: 400, y: 800, r: 700, a: 0.7, c: [175, 195, 255] } };
const MOONLIT = { ...AL.NIGHT, ambient: [0.42, 0.48, 0.72], rel: 0.5, gain: 2.2, filter: 'saturate(0.62) contrast(1.22) brightness(1.12)', key: { x: 320, y: 560, r: 1000, a: 0.42, c: [170, 190, 255] } };
const GAM = Uint8ClampedArray.from({ length: 256 }, (_, i) => Math.round(255 * Math.pow(i / 255, 1 / 1.5)));
const UNDER = new Set(['hook', 'hand_rises', 'put_on', 'wet', 'ulti', 'eyes_under', 'push_dark', 'grin']);
const MOONFILL = process.env.MOONFILL || '#4a5c84'; const FILL_A = +(process.env.FILL_A || 1);
function lightFor(sh, t) { return { ...MOONLIT, ...(LT[sh.id] || {}) }; }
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
    if (process.env.AL !== '0') AL.autoLight(ctx, W, H, lightFor(sh, t));
    if (UNDER.has(sh.id)) { // v5 relight: moonlight spilling onto the roof floor under the cot, so the hand and eyes read (gate: threat luma 40-55, black <= 25%)
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen';
      const g = ctx.createRadialGradient(W * 0.5, H * 0.6, 0, W * 0.5, H * 0.58, H * 0.62);
      g.addColorStop(0, rgba(MOONFILL, FILL_A)); g.addColorStop(0.35, rgba(MOONFILL, FILL_A * 0.8)); g.addColorStop(0.75, rgba(MOONFILL, FILL_A * 0.35)); g.addColorStop(1, rgba(MOONFILL, 0));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); T.vignette(ctx, W, H, Math.max(0.86, 0.66 + 0.18 * e)); ctx.restore();
    M.chroma(ctx, W, H, e);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const since = t - sh.a; const dip = sh.mood === 'normal' ? 0.16 : 0;
    if (dip && since < dip && sh.a > 0) { ctx.fillStyle = `rgba(0,0,0,${1 - since / dip})`; ctx.fillRect(0, 0, W, H); }
    const hh = HITS.find((h) => t - h >= 0 && t - h < 0.07); if (hh != null && BIG.has(hh)) { ctx.fillStyle = `rgba(255,255,255,${0.3 * e})`; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
    T.grain(ctx, W, H, TT, 0.045);
    const cap = process.env.NOCAP === '1' ? null : captionAt(TT); if (cap) T.drawCaption(ctx, W, H, cap.tx, { pop: cap.pop });
    if (!UNDER.has(sh.id)) { // v5: the v4 video carried a gamma 1.5 lift after render (lost from the scene file); applied here on every shot but the relit under-cot ones
      const d = ctx.getImageData(0, 0, W, H), p = d.data; for (let i = 0; i < p.length; i += 4) { p[i] = GAM[p[i]]; p[i + 1] = GAM[p[i + 1]]; p[i + 2] = GAM[p[i + 2]]; } ctx.putImageData(d, 0, 0);
    }
  },
};
