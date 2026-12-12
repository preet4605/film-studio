// "श्मशान से लौटते वक्त" v2 — the account's cartoon look (Kispe) on a multiplane fake-3D camera.
// Locked to the creator's audio (used with permission, audio only). Deterministic.
import fs from 'node:fs';
const T = await import('/root/work/lib/toon.mjs');
const M = await import('/root/work/lib/mp.mjs');
const E = await import('/root/work/lib/env2d.mjs');
const AL = await import('/root/work/lib/autolight.mjs');
const { clamp, lerp, ease, easeOut, hash, rgba, mix, CAST, glow } = T;
const { G } = E;

const DUR = 78.958;
// sync fix (Dec 11): captions on the heard words; picture re-timed to the voice through a time map
const LINES = JSON.parse(fs.readFileSync('/root/work/reel1/lines_v5.json', 'utf8'));
const MAPX = [0.0, 0.6, 2.7, 3.8, 5.5, 8.6, 10.3, 12.6, 15.3, 16.7, 18.8, 21.0, 22.0, 23.2, 26.1, 29.2, 32.0, 33.2, 34.6, 36.4, 37.8, 39.2, 41.4, 44.1, 46.2, 48.3, 49.6, 51.0, 52.8, 54.1, 55.3, 57.8, 60.4, 62.8, 65.2, 66.6, 68.7, 70.9, 72.3], MAPY = [0.0, 0.6, 2.09, 3.8, 5.5, 8.6, 10.77, 12.6, 14.68, 15.64, 18.8, 21.0, 22.0, 23.2, 26.1, 29.2, 32.0, 33.2, 34.6, 36.4, 37.8, 39.2, 41.4, 44.1, 46.2, 48.3, 49.6, 51.0, 52.8, 54.1, 55.3, 57.8, 60.4, 62.8, 65.2, 66.6, 68.7, 70.9, 72.3];
function RINV(T) { if (T <= MAPY[0]) return T; for (let i = 1; i < MAPY.length; i++) if (T <= MAPY[i]) return MAPX[i - 1] + (T - MAPY[i - 1]) * (MAPX[i] - MAPX[i - 1]) / (MAPY[i] - MAPY[i - 1]); return MAPX[MAPX.length - 1] + (T - MAPY[MAPY.length - 1]); }
let __T = 0;
const VENV = JSON.parse(fs.readFileSync('/root/work/reel1/voice_env.json', 'utf8'));
const voice = (t) => VENV[Math.min(VENV.length - 1, Math.max(0, Math.round(__T * 30)))] || 0; // real audio time
const SPEAK = {
  pandit: [[15.3, 16.1], [16.7, 17.8]],
  dadi: [[21.0, 21.8], [22.0, 22.9]],
  maa: [[48.3, 49.2], [54.1, 54.9], [55.3, 56.3]],
  narrator: [[51.0, 52.1]],
  ghost: [[70.9, 71.8], [72.3, 73.5]],
};
const talk = (who, t) => (SPEAK[who] || []).some(([a, b]) => t >= a - 0.05 && t <= b + 0.1) ? clamp(voice(t) * 1.25) : 0;

const HITS = [3.97, 10.97, 16.03, 20.9, 22.43, 26.53, 29.37, 33.4, 36.7, 41.53, 44.27, 46.97, 54.3, 58.43, 59.77, 63.23, 65.2, 66.53, 68.67, 72.6, 74.6];
const BIG = new Set([3.97, 10.97, 22.43, 29.37, 36.7, 44.27, 66.53, 72.6, 74.6]);
function hitE(t) { let e = 0; for (const h of HITS) { const d = t - h; if (d >= 0 && d < 0.7) e = Math.max(e, (BIG.has(h) ? 1 : 0.45) * Math.exp(-d * 6.5)); } return e; }

const S = 0.42; // character scale (1.7 m tall)
const headY = G - 705 * S; // world y of a standing character's head centre
const C = (name, x, z, st = {}, ex = {}) => ({ z, char: { spec: CAST[name], st: { seed: hash(z + x) * 10, ...st }, x, y: G - 705 * S, s: S }, ...ex });
// camera framing a head at (x, z): d = distance, dy = vertical offset of camera from head centre
const camHead = (x, z, d, dy = 30, dx = 0, roll = 0) => M.cam(x + dx, headY + dy, z - d, roll);

// ------------------------------------------------------------ worlds --
const NIGHT_SKY = (W, H, t, glowCol) => ({ z: 20000, draw: (ctx) => { E.sky(ctx, W, H, { top: '#070d22', bottom: '#22355e', horizonGlow: glowCol, t }); } });

function shamshan(W, H, c, t, o = {}) {
  const burn = o.burn ?? 1;
  const items = [NIGHT_SKY(W, H, t, burn > 0.3 ? '#8a3a1a' : null)];
  items.push({ z: 12000, draw: (ctx) => { E.moon(ctx, -1500, -2400, 260, t); E.cloudBand(ctx, -900, -1900, 900, 60, '#2a3a66', 0.5); } });
  items.push({ z: 7000, draw: (ctx) => { E.treeLine(ctx, -6000, 6000, G, '#0e1430', 11, 2.2); E.temple(ctx, 1500, G, 2.4, '#0b1028'); } });
  items.push({ z: 4200, draw: (ctx) => { E.treeLine(ctx, -4200, -900, G, '#141a36', 5, 1.3); E.treeLine(ctx, 900, 4200, G, '#141a36', 8, 1.3); } });
  // ground with fire light pool
  items.push({ z: 3999, draw: (ctx) => {
    E.quad(ctx, W, H, c, [[-9000, G, c.z + 5], [9000, G, c.z + 5], [9000, G, 6900], [-9000, G, 6900]], '#2a2230', null, 0);
    E.groundEllipse(ctx, W, H, c, 0, 2250, 1400 * burn + 200, 900 * burn + 150, rgba('#c0571f', 0.28 * burn));
    E.groundEllipse(ctx, W, H, c, 0, 2250, 700 * burn + 100, 450 * burn + 80, rgba('#ff9a3a', 0.25 * burn));
    for (let i = 0; i < 40; i++) { const x = (hash(i) - 0.5) * 3000, z = 600 + hash(i + 7) * 3500; E.groundEllipse(ctx, W, H, c, x, z, 30 + hash(i + 3) * 50, 12, rgba('#15101a', 0.6)); }
  } });
  items.push({ z: 2350, draw: (ctx) => { E.smoke(ctx, 60, G - 420, t, { alpha: 0.16 * (o.smoke ?? 1), height: 1800, width: 500 }); } });
  if (o.mourners !== false) {
    for (const [x, z] of [[-620, 2700], [-430, 2800], [520, 2750], [700, 2650]]) items.push(C('narrator', x, z, { t, autoBlink: false }, { dark: 0, rim: { color: '#ffb066', width: 5, side: x > 0 ? -1 : 1 }, char: { spec: { ...CAST.raghav, hair: hash(x) > 0.5 ? 'short' : 'curly' }, st: { t, flat: { fill: '#2a1c18', line: '#2a1c18' } }, x, y: G - 705 * S, s: S } }));
  }
  items.push({ z: 2200, draw: (ctx) => E.pyre(ctx, 0, G, t, { shroud: o.shroud !== false }) });
  if (burn > 0.02) items.push({ z: 2190, draw: (ctx) => { E.flames(ctx, 0, G - 150, 560, 640, t, { seed: 3, level: burn * (1 + 0.35 * (o.flare ?? 0)) }); } });
  if (o.embers !== false) items.push({ z: 2150, draw: (ctx) => { E.sparks(ctx, 0, G - 300, Math.floor(t / 1.6) * 1.6, t, { n: 18, speed: 380, seed: Math.floor(t / 1.6) }); } });
  // foreground dry grass occluders (thin blades, blurred by focus)
  items.push({ z: c.z + 300, blur: 6, draw: (ctx) => {
    ctx.save(); ctx.fillStyle = '#0d0a12'; ctx.strokeStyle = '#0d0a12'; ctx.lineCap = 'round';
    for (let i = 0; i < 70; i++) { const x = c.x + (i - 35) * 11 + hash(i + 9) * 8; const hgt = 25 + hash(i + 50) * 70; const sw = Math.sin(t * 1.3 + i * 0.7) * 5; ctx.lineWidth = 3 + hash(i) * 3; ctx.beginPath(); ctx.moveTo(x, G + 2); ctx.quadraticCurveTo(x + sw * 0.5, G - hgt * 0.6, x + sw + (hash(i + 2) - 0.5) * 20, G - hgt); ctx.stroke(); }
    ctx.restore();
  } });
  return items;
}
const FIRE_LIGHT = { x: 0, y: G - 220, color: '#ff8c3c', amt: 0.55, r: 1200 };

function road(W, H, c, t, o = {}) {
  const items = [NIGHT_SKY(W, H, t, null)];
  items.push({ z: 14000, draw: (ctx) => { E.moon(ctx, 900, -2700, 330, t); E.cloudBand(ctx, 300, -2200, 1300, 70, '#1d2c52', 0.6); E.cloudBand(ctx, 1500, -1900, 900, 50, '#1d2c52', 0.5); } });
  items.push({ z: 9000, draw: (ctx) => { E.treeLine(ctx, -9000, 9000, G, '#0d1430', 21, 2.6); } });
  items.push({ z: 8998, draw: (ctx) => {
    E.quad(ctx, W, H, c, [[-9000, G, c.z + 5], [9000, G, c.z + 5], [9000, G, 8900], [-9000, G, 8900]], '#18223a', null, 0);
    E.quad(ctx, W, H, c, [[-330, G, c.z + 5], [330, G, c.z + 5], [330, G, 8900], [-330, G, 8900]], '#26365a', null, 0);
    for (let i = 0; i < 60; i++) { const x = (hash(i) - 0.5) * 600, z = 300 + hash(i + 7) * 7000; E.groundEllipse(ctx, W, H, c, x, z, 20 + hash(i + 3) * 40, 8, rgba('#141c30', 0.7)); }
    for (const L of LAMPS) E.groundEllipse(ctx, W, H, c, L[0] * 0.6, L[2], 380, 260, rgba('#cfe0ff', 0.16 * lampOn(L, t, o)));
    if (o.pools) o.pools(ctx);
  } });
  // houses, far to near
  const hs = [];
  for (let i = 0; i < 6; i++) { const z0 = 900 + i * 1300; hs.push({ xa: -1500, xb: -440 - hash(i) * 60, z0, z1: z0 + 1050, hgt: 520 + hash(i + 3) * 180, seed: i + 1 }); hs.push({ xa: 440 + hash(i + 9) * 60, xb: 1500, z0: z0 + 400, z1: z0 + 1400, hgt: 500 + hash(i + 5) * 200, seed: i + 20, wall: '#4f5f86' }); }
  hs.sort((a, b) => b.z0 - a.z0);
  for (const h of hs) items.push({ z: h.z0 + 1, noHaze: false, draw: (ctx) => E.houseBox(ctx, W, H, c, { ...h, t }) });
  for (const L of LAMPS) items.push({ z: L[2] - 2, draw: (ctx) => { E.streetLight(ctx, W, H, c, L[0], L[2], Math.sign(L[0]), { on: lampOn(L, t, o) }); } });
  for (const L of LAMPS) items.push({ z: L[2] - 3, noHaze: true, draw: (ctx) => { glow(ctx, L[0] - Math.sign(L[0]) * 170, G - 700, 170, '#e8f0ff', 0.7 * lampOn(L, t, o)); } });
  // electric wires between poles
  items.push({ z: 1200, draw: (ctx) => { for (let k = 0; k < LAMPS.length - 2; k++) { const a = LAMPS[k], b = LAMPS[k + 2]; E.line3(ctx, W, H, c, [a[0], G - 700, a[2]], [b[0], G - 690, b[2]], 'rgba(8,10,20,0.9)', 3); } } });
  return items;
}
const LAMPS = [[-420, 0, 1400], [420, 0, 2700], [-420, 0, 4000], [420, 0, 5300], [-420, 0, 6600]];
function lampOn(L, t, o) { if (!o.flicker) return 1; return L === LAMPS[o.flicker.idx] ? (Math.sin(t * 40) * Math.sin(t * 13) > 0.2 ? 1 : 0.25) : 1; }
function lampFX(ctx, W, H, c, t, o = {}) {
  for (const L of LAMPS) {
    const head = [L[0] - Math.sign(L[0]) * 170, G - 700, L[2]];
    const on = lampOn(L, t, o);
    M.shaft(ctx, W, H, c, { x: head[0], y: head[1], z: head[2], angle: 90, spread: 22, length: 760, color: '#d8e6ff', alpha: 0.16 * on, t });
  }
}

function room(W, H, c, t, o = {}) {
  const items = [];
  const Z = 1900;
  items.push({ z: Z + 2, draw: (ctx) => { // back wall (painted plane)
    E.backWall(ctx, -1100, 1100, G - 900, G, t, {});
    // window on the back wall with blue night
    ctx.save(); ctx.fillStyle = '#20325e'; ctx.strokeStyle = T.INK; ctx.lineWidth = 6; ctx.fillRect(-760, G - 700, 260, 300); ctx.strokeRect(-760, G - 700, 260, 300);
    E.moon(ctx, -690, G - 620, 28, t);
    ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 10; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-760 + k * 65, G - 700); ctx.lineTo(-760 + k * 65, G - 400); ctx.stroke(); }
    ctx.restore();
    E.photoFrame(ctx, 420, G - 600, 150, 190, (cx) => { cx.save(); cx.translate(420, G - 600); cx.scale(0.62, 0.62); T.drawToon(cx, CAST.raghav, { t: 0, autoBlink: false, mouth: 'smile', tint: { color: '#8a7a66', k: 0.25 } }); cx.restore(); });
    // shelf + diya
    ctx.save(); ctx.fillStyle = '#4a2a14'; ctx.strokeStyle = T.INK; ctx.lineWidth = 4; ctx.fillRect(250, G - 440, 340, 22); ctx.strokeRect(250, G - 440, 340, 22); ctx.restore();
  } });
  items.push({ z: Z + 1, draw: (ctx) => {
    // floor, side walls, ceiling
    E.quad(ctx, W, H, c, [[-1100, G, c.z + 5], [1100, G, c.z + 5], [1100, G, Z], [-1100, G, Z]], '#5b3f2c', null, 0);
    for (let z = 200; z < Z; z += 170) E.quad(ctx, W, H, c, [[-1100, G, z], [1100, G, z], [1100, G, z + 4], [-1100, G, z + 4]], rgba('#2a1a10', 0.5), null, 0);
    for (let x = -1100; x <= 1100; x += 220) E.quad(ctx, W, H, c, [[x, G, c.z + 5], [x + 4, G, c.z + 5], [x + 4, G, Z], [x, G, Z]], rgba('#2a1a10', 0.45), null, 0);
    E.quad(ctx, W, H, c, [[-1100, G, c.z + 5], [-1100, G - 900, c.z + 5], [-1100, G - 900, Z], [-1100, G, Z]], '#5a3820', T.INK, 4);
    E.quad(ctx, W, H, c, [[1100, G, c.z + 5], [1100, G - 900, c.z + 5], [1100, G - 900, Z], [1100, G, Z]], '#4e3019', T.INK, 4);
    E.quad(ctx, W, H, c, [[-1100, G - 900, c.z + 5], [1100, G - 900, c.z + 5], [1100, G - 900, Z], [-1100, G - 900, Z]], '#2c1a10', T.INK, 4);
    // warm light pool from the lantern
    E.groundEllipse(ctx, W, H, c, -200, 1250, 700, 520, rgba('#ffb060', 0.16));
    if (o.prints) o.prints(ctx);
  } });
  items.push({ z: 1500, draw: (ctx) => E.sofa(ctx, 120, G, 0.8) });
  items.push({ z: 1200, draw: (ctx) => E.lantern(ctx, -300, G - 620, 0.9, t, { on: o.lamp ?? 1 }) });
  // side table with a diya (mid ground)
  items.push({ z: 1150, draw: (ctx) => {
    ctx.save(); ctx.strokeStyle = T.INK; ctx.lineWidth = 5; ctx.fillStyle = '#5a3418';
    ctx.fillRect(560, G - 230, 220, 24); ctx.strokeRect(560, G - 230, 220, 24); ctx.fillRect(580, G - 206, 20, 206); ctx.strokeRect(580, G - 206, 20, 206); ctx.fillRect(740, G - 206, 20, 206); ctx.strokeRect(740, G - 206, 20, 206);
    ctx.fillStyle = '#b5652a'; ctx.beginPath(); ctx.ellipse(670, G - 240, 40, 14, 0, 0, Math.PI); ctx.fill(); ctx.stroke();
    ctx.restore(); E.flames(ctx, 670, G - 250, 16, 40, t, { seed: 11 }); glow(ctx, 670, G - 270, 110, '#ffb050', 0.55);
  } });
  // floating dust plane between camera and set
  items.push({ z: c.z + 520, noHaze: true, draw: (ctx) => { ctx.save(); for (let i = 0; i < 26; i++) { const k = (t * 0.06 + hash(i + 40)) % 1; ctx.fillStyle = rgba('#ffd9a0', 0.35 * Math.sin(k * Math.PI)); ctx.beginPath(); ctx.arc(c.x + (hash(i) - 0.5) * 700, c.y + (hash(i + 5) - 0.5) * 1100 - k * 60, 2 + hash(i + 9) * 3, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); } });
  // foreground occluders: curtain edge on the left, marigold toran across the top
  items.push({ z: c.z + 230, blur: 9, draw: (ctx) => {
    ctx.save(); ctx.strokeStyle = T.INK; ctx.lineWidth = 4;
    const x0 = c.x - 330; ctx.fillStyle = '#6b1e1a';
    ctx.beginPath(); ctx.moveTo(x0 - 300, c.y - 900); ctx.lineTo(x0 + 30, c.y - 900); for (let y = -900; y <= 900; y += 60) ctx.lineTo(x0 + 30 + Math.sin(y * 0.02 + t * 0.6) * 14, c.y + y); ctx.lineTo(x0 - 300, c.y + 900); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = rgba('#000000', 0.3); for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x0 - k * 70, c.y - 900); ctx.lineTo(x0 - k * 70 + 8, c.y + 900); ctx.stroke(); }
    const ty = c.y - 470; ctx.strokeStyle = '#2a4a1a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(c.x - 450, ty); ctx.quadraticCurveTo(c.x, ty + 70, c.x + 450, ty); ctx.stroke();
    for (let i = 0; i <= 18; i++) { const u = i / 18; const x = c.x - 450 + u * 900; const y = ty + 4 * 70 * u * (1 - u) * 0.5 + 6; ctx.fillStyle = i % 2 ? '#f2a22a' : '#e8641c'; ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(x, y + 24, 11, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  } });
  return items;
}
const LANTERN = { x: -300, y: G - 620, z: 1200 };

function houseFront(W, H, c, t, o = {}) {
  const items = [NIGHT_SKY(W, H, t, null)];
  items.push({ z: 12000, draw: (ctx) => E.moon(ctx, -1300, -2300, 260, t) });
  items.push({ z: 8000, draw: (ctx) => E.treeLine(ctx, -7000, 7000, G, '#0d1430', 31, 2.4) });
  items.push({ z: 7999, draw: (ctx) => {
    E.quad(ctx, W, H, c, [[-9000, G, c.z + 5], [9000, G, c.z + 5], [9000, G, 7900], [-9000, G, 7900]], '#1a2440', null, 0);
    const open = o.open ?? 0;
    if (open > 0) E.groundPoly(ctx, W, H, c, [[-110, 1500], [110, 1500], [110 + 260 * open, 700], [-110 - 260 * open, 700]], rgba('#ffb560', 0.32 * open));
  } });
  const open = o.open ?? 0;
  items.push({ z: 1560, draw: (ctx) => { // interior seen through the door
    const g = ctx.createLinearGradient(0, G - 470, 0, G); g.addColorStop(0, '#4a2810'); g.addColorStop(0.55, '#a8622a'); g.addColorStop(1, '#e8a85a');
    ctx.fillStyle = g; ctx.fillRect(-160, G - 480, 320, 480);
    ctx.fillStyle = '#8e2f22'; ctx.fillRect(-160, G - 330, 320, 18); ctx.fillStyle = '#f0c060'; for (let x = -150; x < 160; x += 22) { ctx.beginPath(); ctx.arc(x, G - 321, 3, 0, Math.PI * 2); ctx.fill(); }
    E.lantern(ctx, 60, G - 420, 0.35, t, {});
  } });
  if (o.maa) items.push(o.maa);
  items.push({ z: 1500, draw: (ctx) => {
    ctx.save(); ctx.strokeStyle = T.INK; ctx.lineWidth = 5;
    // facade
    ctx.fillStyle = '#4c5f8a'; ctx.beginPath(); ctx.rect(-900, G - 760, 1800, 760); ctx.rect(-120, G - 460, 240, 460); ctx.fill('evenodd'); ctx.stroke();
    ctx.fillStyle = '#2a3554'; ctx.fillRect(-940, G - 800, 1880, 50); ctx.strokeRect(-940, G - 800, 1880, 50);
    // lit windows
    for (const wx of [-560, 560]) { ctx.fillStyle = '#ffcf6a'; ctx.fillRect(wx - 120, G - 560, 240, 200); ctx.strokeRect(wx - 120, G - 560, 240, 200); ctx.strokeStyle = '#6a4512'; ctx.lineWidth = 5; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(wx - 120 + k * 60, G - 560); ctx.lineTo(wx - 120 + k * 60, G - 360); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(wx - 120, G - 460); ctx.lineTo(wx + 120, G - 460); ctx.stroke(); ctx.strokeStyle = T.INK; ctx.lineWidth = 5; }
    // door frame + two wooden panels swinging open
    ctx.fillStyle = '#3a2210'; ctx.fillRect(-140, G - 480, 280, 22); ctx.strokeRect(-140, G - 480, 280, 22);
    const pw = 120 * (1 - open * 0.82);
    ctx.fillStyle = '#6a3c1c'; ctx.fillRect(-120, G - 460, pw, 460); ctx.strokeRect(-120, G - 460, pw, 460); ctx.fillRect(120 - pw, G - 460, pw, 460); ctx.strokeRect(120 - pw, G - 460, pw, 460);
    ctx.fillStyle = '#9aa0aa'; if (open < 0.2) { ctx.beginPath(); ctx.arc(-14, G - 230, 8, 0, Math.PI * 2); ctx.arc(14, G - 230, 8, 0, Math.PI * 2); ctx.fill(); }
    // step
    ctx.fillStyle = '#3e4c6e'; ctx.fillRect(-200, G - 26, 400, 26); ctx.strokeRect(-200, G - 26, 400, 26);
    ctx.restore();
  } });
  items.push({ z: 1100, draw: (ctx) => { // tulsi pot on a pedestal
    ctx.save(); ctx.strokeStyle = T.INK; ctx.lineWidth = 5; ctx.fillStyle = '#a0522d'; ctx.fillRect(-640, G - 170, 150, 170); ctx.strokeRect(-640, G - 170, 150, 170);
    ctx.fillStyle = '#2e6b3a'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(-565 + (i - 4) * 16, G - 200 - hash(i) * 70, 14, 26, (i - 4) * 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  } });
  return items;
}

// ------------------------------------------------------------ inserts --
function gripInsert(W, H, c, t, k) {
  const items = [{ z: 6000, draw: (ctx) => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#1a0e0a'; ctx.fillRect(0, 0, W, H); ctx.restore(); T.bokeh(ctx, 0, 0, t, {}); } }];
  items.push({ z: 3000, draw: (ctx) => { E.flames(ctx, 0, 1400, 2600, 2400, t, { seed: 5, level: 1, alpha: 0.85 }); } });
  items.push({ z: 700, draw: (ctx) => {
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // narrator forearm (white sleeve + wrist), horizontal from right
    const stroke = (pts, w, col) => { ctx.strokeStyle = T.INK; ctx.lineWidth = w + 12; ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts.slice(1)) ctx.lineTo(...p); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
    stroke([[700, 140], [60, 80]], 190, '#efe8d8');
    stroke([[60, 80], [-160, 60]], 120, CAST.narrator.skin);
    ctx.fillStyle = CAST.narrator.skin; ctx.strokeStyle = T.INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(-230, 60, 90, 70, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // dadi's hand closing over the wrist from above, bangles
    const sq = 1 + 0.06 * k;
    ctx.save(); ctx.translate(-20, 40); ctx.scale(sq, 1 / sq);
    stroke([[-260, -620], [-80, -120]], 150, CAST.dadi.skin);
    ctx.strokeStyle = '#e3b23c'; ctx.lineWidth = 16; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-200 + i * 24, -460 + i * 60, 90, 26, 1.2, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = CAST.dadi.skin; ctx.strokeStyle = T.INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(-60, -60, 150, 110, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    for (let f = 0; f < 4; f++) { ctx.beginPath(); ctx.ellipse(-160 + f * 70, 70 + Math.abs(f - 1.5) * -8, 34, 70, 0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = rgba('#3a1a08', 0.55); ctx.lineWidth = 4; for (let f = 0; f < 4; f++) { ctx.beginPath(); ctx.moveTo(-180 + f * 70, 50); ctx.lineTo(-140 + f * 70, 50); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(90, -40, 40, 90, -0.6, 0, Math.PI * 2); ctx.fillStyle = CAST.dadi.skin; ctx.fill(); ctx.strokeStyle = T.INK; ctx.lineWidth = 7; ctx.stroke();
    ctx.restore();
    ctx.restore();
  } });
  items.push({ z: 320, draw: (ctx) => { E.sparks(ctx, 200, 400, Math.floor(t / 1.2) * 1.2, t, { n: 12, speed: 300, seed: 9 }); } });
  return items;
}

function feetInsert(W, H, c, t, ghostK) {
  const items = road(W, H, c, t);
  const ph = t * 5.2;
  const legs = (x, z, phase, pant, skin, ghost) => ({ z, draw: (ctx) => {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const sd of [-1, 1]) {
      const sw = Math.sin(phase + (sd > 0 ? Math.PI : 0));
      const lift = Math.max(0, sw) * 22; const fx = x + sd * 34 + sw * 18;
      ctx.strokeStyle = T.INK; ctx.lineWidth = 50; ctx.beginPath(); ctx.moveTo(x + sd * 30, G - 900); ctx.lineTo(fx, G - 34 - lift); ctx.stroke();
      ctx.strokeStyle = pant; ctx.lineWidth = 40; ctx.stroke();
      ctx.fillStyle = skin; ctx.strokeStyle = T.INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(fx + 8, G - 16 - lift, 34, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (!ghost) { ctx.fillStyle = '#6a4024'; ctx.beginPath(); ctx.ellipse(fx + 8, G - 6 - lift, 40, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      else { ctx.strokeStyle = rgba('#2a2a2a', 0.6); ctx.lineWidth = 3; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(fx + 30 + k * 3, G - 22 - lift + k * 4); ctx.lineTo(fx + 38 + k * 3, G - 18 - lift + k * 4); ctx.stroke(); } }
    }
    ctx.restore();
  } });
  items.push(legs(-90, 520, ph, '#efe8d8', CAST.narrator.skin, false));
  if (ghostK > 0) items.push({ ...legs(150, 1050, ph + 0.35, '#7f8588', '#8e9496', true), alpha: ghostK, dark: 0, rim: { color: '#bcd0ff', width: 5, side: 0, alpha: 0.7 } });
  return items;
}

// --------------------------------------------------------------- shots --
const SHOTS = [];
const shot = (id, a, b, fn, mood = 'normal') => SHOTS.push({ id, a, b, fn, mood });

shot('hook', 0, 2.6, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, headY + 40, 700), M.cam(30, headY + 30, 1180), ease(u));
  const ph = t * 5;
  const items = [...shamshan(W, H, c, t), C('narrator', 0, 1500, { t, pose: 'walk', phase: ph, brows: 'worry', mouth: 'frown', gaze: [0, 0.2] }, { light: { x: 0, y: G - 200, color: '#ff8a3a', amt: 0.35, r: 900 }, dark: 0.32, rim: { color: '#ffae5e', width: 7, side: 0 } })];
  // he walks toward camera, away from the pyre
  items[items.length - 1].z = 1900 - u * 500; items[items.length - 1].char.x = 0;
  return { c, items, env: { haze: { color: '#1a1230', dist: 6000, max: 0.5 }, focus: { z: 1900 - u * 500, aperture: 2500 } }, post: (ctx) => fireGlow(ctx, W, H, c, t) };
});
shot('glance', 2.6, 3.97, (W, H, t, u) => {
  const z = 1500; const c = M.lerpCam(camHead(0, z, 230, 40), camHead(0, z, 190, 36), ease(u));
  const looked = t > 3.78;
  const st = { t, pose: 'walk', phase: t * 5, eyes: looked ? 'wide' : 'half', gaze: looked ? [-0.9, 0] : [-0.7 * ease((t - 2.7) / 0.6), 0], brows: 'worry', mouth: looked ? 'fear' : 'neutral', sweat: looked ? 3 : 1, turn: looked ? -0.35 * easeOut((t - 3.78) / 0.2) : 0 };
  return { c, items: [...shamshan(W, H, c, t), C('narrator', 0, z, st, { light: { x: -200, y: G - 260, color: '#ff8a3a', amt: 0.4, r: 700 }, dark: 0.22, rim: { color: '#ffb36a', width: 8, side: -1 } })], env: { haze: { color: '#1a1230', dist: 6000, max: 0.5 }, focus: { z, aperture: 9000 }, maxBlur: 16 }, post: (ctx) => fireGlow(ctx, W, H, c, t) };
}, 'tight');
shot('looked', 3.97, 5.45, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, G - 300, 900), M.cam(0, G - 320, 1350), easeOut(u));
  const items = shamshan(W, H, c, t, { flare: 1 });
  // the dark figure standing in the flames
  const fig = C('narrator', 0, 2180, { t, autoBlink: false }, { char: { spec: { ...CAST.ghost, hair: 'short' }, st: { t, flat: { fill: '#05060c', line: '#05060c' } }, x: 0, y: G - 150 - 705 * 0.5, s: 0.5 }, rim: { color: '#ffd08a', width: 9, side: 0, alpha: 1 } });
  fig.alpha = clamp(1 - (t - 4.9) / 0.5);
  items.push(fig);
  return { c, items, env: { haze: { color: '#1a1230', dist: 6000, max: 0.5 } }, post: (ctx) => fireGlow(ctx, W, H, c, t, 1.4) };
}, 'scare');
shot('shamshan_wide', 5.45, 8.5, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-500, G - 330, 650), M.cam(-150, G - 300, 900), ease(u));
  const items = [...shamshan(W, H, c, t),
    C('narrator', -180, 1700, { t, brows: 'worry', mouth: 'frown', tears: true, gaze: [0.3, 0] }, { light: FIRE_LIGHT, dark: 0.35, rim: { color: '#ffb066', width: 6, side: 1 } }),
    C('dadi', -520, 1850, { t, brows: 'worry', mouth: 'frown', gaze: [0.6, 0] }, { light: FIRE_LIGHT, dark: 0.38, rim: { color: '#ffb066', width: 6, side: 1 } }),
    C('pandit', 420, 1950, { t, eyes: 'half', mouth: 'neutral', gaze: [-0.5, 0] }, { light: FIRE_LIGHT, dark: 0.35, rim: { color: '#ffb066', width: 6, side: -1 } })];
  return { c, items, env: { haze: { color: '#1a1230', dist: 5000, max: 0.5 }, focus: { z: 1800, aperture: 1500 } }, post: (ctx) => fireGlow(ctx, W, H, c, t) };
});
shot('torch', 8.5, 10.2, (W, H, t, u) => {
  const z = 1500; const c = M.lerpCam(camHead(80, z, 420, 180, -60), camHead(40, z, 330, 160, -40), ease(u));
  const torchX = 150 * S, torchY = headY + 250 * S + Math.sin(t * 3) * 6 * S;
  const items = [...shamshan(W, H, c, t, { mourners: false }),
    C('narrator', 0, z, { t, brows: 'worry', mouth: 'frown', tears: true, gaze: [0.6, 0.3], hands: { R: [150, 250 + Math.sin(t * 3) * 6] } }, { light: { x: torchX + 60, y: torchY - 80, color: '#ffa040', amt: 0.6, r: 500 }, dark: 0.3, rim: { color: '#ffb066', width: 7, side: 1 } }),
    { z: z - 40, draw: (ctx) => { ctx.save(); ctx.strokeStyle = T.INK; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(torchX - 8, torchY + 50); ctx.lineTo(torchX + 30, torchY - 70); ctx.stroke(); ctx.strokeStyle = '#6a4022'; ctx.lineWidth = 7; ctx.stroke(); ctx.restore(); E.flames(ctx, torchX + 31, torchY - 66, 34, 80, t, { seed: 7 }); glow(ctx, torchX + 31, torchY - 95, 120, '#ff9a3a', 0.6); } }];
  return { c, items, env: { haze: { color: '#1a1230', dist: 6000, max: 0.45 }, focus: { z, aperture: 5000 } }, post: (ctx) => fireGlow(ctx, W, H, c, t) };
});
shot('crackle', 10.2, 12.58, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(-40, G - 230, 1250), M.cam(10, G - 250, 1420), ease(u));
  const items = shamshan(W, H, c, t, { mourners: false, flare: t > 10.97 ? Math.exp(-(t - 10.97) * 2) : 0 });
  items.push({ z: 2140, draw: (ctx) => { E.sparks(ctx, 0, G - 220, 10.97, t, { n: 70, speed: 700, seed: 4 }); } });
  return { c, items, env: { haze: { color: '#1a1230', dist: 6000, max: 0.4 }, focus: { z: 2200, aperture: 3000 } }, post: (ctx) => fireGlow(ctx, W, H, c, t, 1 + (t > 10.97 ? Math.exp(-(t - 10.97) * 2) : 0)) };
});
shot('pandit_ms', 12.58, 15.2, (W, H, t, u) => {
  const z = 1900; const c = M.lerpCam(camHead(380, z, 560, 170, -40), camHead(400, z, 470, 150, -20), ease(u));
  const turnK = ease((t - 13.2) / 0.8);
  const items = [...shamshan(W, H, c, t, { mourners: false }), C('pandit', 420, z, { t, eyes: 'half', mouth: 'neutral', gaze: [-0.8 * turnK, 0], turn: -0.3 * turnK }, { light: FIRE_LIGHT, dark: 0.3, rim: { color: '#ffb066', width: 8, side: -1 } })];
  return { c, items, env: { haze: { color: '#1a1230', dist: 6000, max: 0.45 }, focus: { z, aperture: 5000 } }, post: (ctx) => fireGlow(ctx, W, H, c, t) };
});
shot('pandit_cu', 15.2, 18.5, (W, H, t, u) => {
  const z = 1900; const c = M.lerpCam(camHead(420, z, 190, 30), camHead(420, z, 140, 26), ease(u));
  const items = [...shamshan(W, H, c, t, { mourners: false, flare: t > 16.03 ? Math.exp(-(t - 16.03) * 2.5) : 0 }), C('pandit', 420, z, { t, eyes: t > 16.6 ? 'half' : 'half', mouth: 'neutral', talk: talk('pandit', t), gaze: [-0.5, 0], turn: -0.3, brows: 'angry' }, { light: { x: 120, y: G - 300, color: '#ff8c3c', amt: 0.55, r: 600 }, dark: 0.32, rim: { color: '#ffb066', width: 9, side: -1 } })];
  return { c, items, env: { haze: { color: '#1a1230', dist: 6000, max: 0.45 }, focus: { z, aperture: 9000 }, maxBlur: 16 }, post: (ctx) => fireGlow(ctx, W, H, c, t, 1 + (t > 16.03 ? Math.exp(-(t - 16.03) * 2.5) : 0)) };
}, 'tight');
shot('grip', 18.5, 20.9, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, 0, -60), M.cam(-30, -20, 40), ease(u));
  const k = t > 20.9 ? Math.exp(-(t - 20.9) * 4) : 0;
  return { c, items: gripInsert(W, H, c, t, 0.4 + k), env: { focus: { z: 700, aperture: 4000 } } };
});
shot('dadi_cu', 20.9, 23.1, (W, H, t, u) => {
  const z = 1850; const push = t > 22.43 ? easeOut((t - 22.43) / 0.35) : 0;
  const c = M.lerpCam(camHead(-520, z, 200, 30), camHead(-520, z, 165, 28), ease(u)); c.z += push * 50; c.y -= push * 6;
  const items = [...shamshan(W, H, c, t, { mourners: false }), C('dadi', -520, z, { t, brows: 'worry', mouth: 'neutral', eyes: t > 22.3 ? 'wide' : 'open', talk: talk('dadi', t), glassGlare: 0.25 + 0.2 * Math.sin(t * 6) }, { light: { x: -200, y: G - 300, color: '#ff8c3c', amt: 0.5, r: 600 }, dark: 0.3, rim: { color: '#ffb066', width: 9, side: 1 } })];
  return { c, items, env: { haze: { color: '#1a1230', dist: 6000, max: 0.45 }, focus: { z, aperture: 9000 }, maxBlur: 16 }, post: (ctx) => fireGlow(ctx, W, H, c, t) };
}, 'tight');
shot('road_wide', 23.1, 26.0, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, G - 520, -400), M.cam(0, G - 470, 300), ease(u));
  const z = 3400 - u * 500;
  const items = [...road(W, H, c, t), C('narrator', 0, z, { t, pose: 'walk', phase: t * 5.2, brows: 'worry', mouth: 'frown' }, { dark: 0.45, darkColor: '#0a1430', rim: { color: '#bcd0ff', width: 5, side: 0 } })];
  return { c, items, env: { haze: { color: '#1b2a4c', dist: 4200, max: 0.75 } }, post: (ctx) => lampFX(ctx, W, H, c, t) };
});
shot('feet', 26.0, 29.2, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, G - 60, 40), M.cam(0, G - 60, 90), ease(u));
  const gk = clamp((t - 26.53) / 0.06);
  return { c, items: feetInsert(W, H, c, t, gk), env: { haze: { color: '#1b2a4c', dist: 3000, max: 0.75 }, focus: { z: 520, aperture: 2500 }, maxBlur: 10 }, post: (ctx) => lampFX(ctx, W, H, c, t) };
});
function shadowsShot(W, H, t, u, stopAt) {
  const c = M.lerpCam(M.cam(-40, G - 220, 640), M.cam(-20, G - 230, 760), ease(u));
  const z = 1500;
  const walking = t < stopAt;
  const ph = (walking ? t : stopAt) * 5.2;
  const ph2 = (t < 33.4 ? t : 33.4) * 5.2;
  const second = clamp((t - 29.37) / 0.25);
  const flick = t > 33.4 && t < 33.9 ? { idx: 1 } : null;
  const items = road(W, H, c, t, { flicker: flick, pools: (ctx) => {
    E.groundEllipse(ctx, W, H, c, 120, 1900, 520, 700, rgba('#dfe9ff', 0.12));
    // lamp behind him: two long shadows reach toward us. his, and one with no owner
    const sh = (x0, len, a, sway) => E.groundPoly(ctx, W, H, c, [[x0 - 34, z], [x0 + 34, z], [x0 - 80 + sway, z - len], [x0 - 190 + sway, z - len + 30]], rgba('#02040a', a));
    sh(0, 560 + Math.sin(ph) * 20, 0.8, Math.sin(ph) * 12);
    if (second > 0) sh(150, 600 + Math.sin(ph2 + 1.3) * 24, 0.78 * second, Math.sin(ph2 + 1.3) * 14);
  } });
  items.push(C('narrator', 0, z, { t, pose: walking ? 'walk' : 'stand', phase: ph, brows: 'worry', mouth: walking ? 'frown' : 'fear', eyes: walking ? 'open' : 'wide', gaze: [0, 0.4] }, { dark: 0.42, darkColor: '#0a1430', light: { x: 300, y: G - 700, color: '#dfe9ff', amt: 0.25, r: 900 }, rim: { color: '#eef4ff', width: 7, side: 0 } }));
  return { c, items, env: { haze: { color: '#1b2a4c', dist: 4200, max: 0.7 }, focus: { z, aperture: 2500 } }, post: (ctx) => lampFX(ctx, W, H, c, t, { flicker: flick }) };
}
shot('shadows', 29.2, 32.0, (W, H, t, u) => shadowsShot(W, H, t, u, 32.0), 'scare');
shot('stop_cu', 32.0, 33.4, (W, H, t, u) => {
  const z = 1500; const c = M.lerpCam(camHead(0, z, 210, 30), camHead(0, z, 175, 28), ease(u));
  return { c, items: [...road(W, H, c, t), C('narrator', 0, z, { t, eyes: 'wide', brows: 'worry', mouth: 'fear', sweat: 3, gaze: [0, 0] }, { dark: 0.25, darkColor: '#0a1430', light: { x: -400, y: G - 700, color: '#dfe9ff', amt: 0.45, r: 600 }, rim: { color: '#cfe0ff', width: 8, side: -1 } })], env: { haze: { color: '#1b2a4c', dist: 4200, max: 0.7 }, focus: { z, aperture: 9000 }, maxBlur: 16 }, post: (ctx) => lampFX(ctx, W, H, c, t) };
}, 'tight');
shot('shadows_stop', 33.4, 34.5, (W, H, t, u) => shadowsShot(W, H, t, 0.6 + u * 0.4, 0), 'scare');
shot('eyes_ecu', 34.5, 36.4, (W, H, t, u) => {
  const z = 1500; const c = M.lerpCam(camHead(0, z, 90, 0), camHead(0, z, 74, -2), u);
  c.x += Math.sin(t * 31) * 0.6; // tremble
  return { c, items: [...road(W, H, c, t), C('narrator', 0, z, { t, eyes: 'wide', brows: 'worry', mouth: 'fear', sweat: 4, gaze: [-0.6, 0], pupil: 0.3 }, { dark: 0.25, darkColor: '#0a1430', light: { x: -400, y: G - 700, color: '#dfe9ff', amt: 0.45, r: 600 }, rim: { color: '#cfe0ff', width: 8, side: -1 } })], env: { haze: { color: '#1b2a4c', dist: 4200, max: 0.7 }, focus: { z, aperture: 9000 }, maxBlur: 18 }, post: (ctx) => lampFX(ctx, W, H, c, t) };
}, 'tight');
shot('whip', 36.4, 37.75, (W, H, t, u) => {
  // whip pan: fast truck sideways landing exactly on the 36.7 hit, then settle on the empty road
  const k = ease((t - 36.4) / 0.30);
  const c = M.cam(lerp(2600, 0, k), G - 430, 600 - (1 - k) * 200, lerp(10, 0, k));
  const items = road(W, H, c, t);
  return { c, items, env: { haze: { color: '#1b2a4c', dist: 4200, max: 0.75 } }, post: (ctx) => { lampFX(ctx, W, H, c, t); if (k < 1) motionBlurSmear(ctx, W, H, 1 - k); ashFX(ctx, W, H, t, clamp((t - 36.9) / 0.8)); } };
}, 'scare');
shot('empty_road', 37.75, 41.3, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, G - 430, 600), M.cam(0, G - 400, 1200), ease(u));
  return { c, items: road(W, H, c, t), env: { haze: { color: '#1b2a4c', dist: 4200, max: 0.75 } }, post: (ctx) => { lampFX(ctx, W, H, c, t); ashFX(ctx, W, H, t, 1); } };
});
shot('fire_out', 41.3, 43.95, (W, H, t, u) => {
  const burn = clamp(1 - (t - 41.53) / 0.9);
  const c = M.lerpCam(M.cam(0, G - 260, 850), M.cam(0, G - 250, 1050), ease(u));
  const items = shamshan(W, H, c, t, { burn: 0.6 * burn, smoke: 1.6, mourners: false, embers: false });
  return { c, items, env: { haze: { color: '#141a33', dist: 4000, max: 0.65 } }, post: (ctx) => { fireGlow(ctx, W, H, c, t, burn * 0.8); ashFX(ctx, W, H, t, 0.6); } };
});
shot('door', 43.95, 46.1, (W, H, t, u) => {
  const open = easeOut((t - 44.25) / 0.5);
  const c = M.lerpCam(M.cam(0, G - 330, 300), M.cam(0, G - 320, 700), ease(u));
  const maa = C('maa', 0, 1530, { t, eyes: 'open', mouth: 'smile', gaze: [0.5, -0.3] }, { light: { x: 0, y: G - 400, color: '#ffcf8a', amt: 0.3, r: 600 }, dark: 0.25, rim: { color: '#ffd59a', width: 7, side: 0 }, alpha: open });
  return { c, items: houseFront(W, H, c, t, { open, maa }), env: { haze: { color: '#1b2a4c', dist: 5000, max: 0.5 } }, post: (ctx) => { const p = M.projectPt(W, H, c, 0, G - 250, 1560); if (p) glow(ctx, p.x, p.y, 700 * p.s, '#ffb860', 0.5 * open); M.shaft(ctx, W, H, c, { x: 0, y: G - 460, z: 1500, angle: 100, spread: 20, length: 900, color: '#ffcf8a', alpha: 0.12 * open, t }); } };
});
const maaCU = (W, H, t, u, d0, d1, smileK) => {
  const z = 1530; const c = M.lerpCam(camHead(0, z, d0, 30), camHead(0, z, d1, 28), ease(u));
  const st = { t, eyes: smileK > 0.5 ? 'wide' : 'open', headTilt: smileK > 0.5 ? 0.12 * easeOut((t - 46.97) / 0.6) : 0, gaze: [1, -0.15], turn: 0.12, mouth: smileK > 0.5 ? 'creepy' : 'smile', talk: talk('maa', t), brows: smileK > 0.5 ? 'up' : 'neutral', autoBlink: false };
  return { c, items: [...houseFront(W, H, c, t, { open: 1 }), C('maa', 0, z, st, { light: { x: 160, y: G - 330, color: '#ffcf8a', amt: 0.3, r: 380 }, dark: 0.4, darkColor: '#1a0c08', rim: { color: '#ffd59a', width: 10, side: 0 } })], env: { haze: { color: '#1b2a4c', dist: 5000, max: 0.5 }, focus: { z, aperture: 9000 }, maxBlur: 16 }, post: () => {} };
};
shot('maa_smile', 46.1, 48.2, (W, H, t, u) => maaCU(W, H, t, u, 230, 175, t > 46.97 ? 1 : 0), 'tight');
shot('two_shot', 48.2, 50.9, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(0, G - 360, 640), M.cam(0, G - 350, 760), ease(u));
  const items = [...room(W, H, c, t),
    C('maa', -170, 1350, { t, mouth: 'smile', talk: talk('maa', t), gaze: [1, -0.2] }, { light: { ...LANTERN, color: '#ffb860', amt: 0.4, r: 900 }, dark: 0.22, rim: { color: '#ffd59a', width: 6, side: 1 } }),
    C('narrator', 170, 1300, { t, eyes: 'open', brows: 'worry', mouth: 'neutral', gaze: [-0.8, 0], turn: -0.2 }, { light: { ...LANTERN, color: '#ffb860', amt: 0.4, r: 900 }, dark: 0.22, rim: { color: '#ffd59a', width: 6, side: -1 } }),
    { z: 1290, draw: (ctx) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const k = (t * 0.4 + hash(i)) % 1; ctx.fillStyle = rgba('#d8d4cc', 0.5 * (1 - k)); ctx.beginPath(); ctx.arc(330 + Math.sin(i + t) * 90 + k * 60, G - 500 + hash(i + 3) * 400 - k * 120, 4 + hash(i) * 4, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); } }];
  return { c, items, env: { haze: { color: '#2a160c', dist: 3000, max: 0.35 }, focus: { z: 1320, aperture: 3000 } }, post: (ctx) => interiorFX(ctx, W, H, c, t) };
});
shot('narr_q', 50.9, 52.7, (W, H, t, u) => {
  const z = 1300; const c = M.lerpCam(camHead(170, z, 210, 30), camHead(170, z, 175, 28), ease(u));
  return { c, items: [...room(W, H, c, t), C('narrator', 170, z, { t, eyes: 'open', brows: 'worry', mouth: 'neutral', talk: talk('narrator', t), gaze: [-0.8, 0], turn: -0.25, sweat: 1 }, { light: { ...LANTERN, color: '#ffb860', amt: 0.45, r: 900 }, dark: 0.2, rim: { color: '#ffd59a', width: 8, side: -1 } })], env: { haze: { color: '#2a160c', dist: 3000, max: 0.35 }, focus: { z, aperture: 9000 }, maxBlur: 16 }, post: (ctx) => interiorFX(ctx, W, H, c, t) };
}, 'tight');
shot('maa_friend', 52.7, 57.6, (W, H, t, u) => {
  const r = maaCU(W, H, t, u, 200, 120, 1);
  if (t > 54.3) { const k = easeOut((t - 54.3) / 0.6); r.c.z += 25 * k; }
  return r;
}, 'tight');
shot('floor', 57.6, 62.6, (W, H, t, u) => {
  // top-down insert: the floor is a plane facing the camera, camera trucks along the trail
  const c = M.lerpCam(M.cam(0, 900, 0), M.cam(0, -500, 120), ease(u));
  const items = [{ z: 1000, draw: (ctx) => {
    ctx.save();
    ctx.fillStyle = '#6a4a33'; ctx.fillRect(-1400, -2600, 2800, 5200);
    ctx.strokeStyle = rgba('#2a1a10', 0.55); ctx.lineWidth = 5; for (let y = -2600; y < 2600; y += 260) { ctx.beginPath(); ctx.moveTo(-1400, y); ctx.lineTo(1400, y); ctx.stroke(); } for (let x = -1400; x < 1400; x += 260) { ctx.beginPath(); ctx.moveTo(x, -2600); ctx.lineTo(x, 2600); ctx.stroke(); }
    for (let i = 0; i < 16; i++) {
      const y = 1500 - i * 240; const left = i % 2 === 0;
      E.footprintFlat(ctx, -150 + (left ? -45 : 45), y, 1.25, left, 'rgba(30,18,10,0.75)');
      const appear = clamp((t - (58.43 + i * 0.22)) / 0.18);
      if (appear > 0) E.footprintFlat(ctx, 150 + (left ? 45 : -45), y - 120, 1.25, !left, rgba('#cfccc4', 0.85 * appear));
    }
    ctx.restore();
  } }, { z: 760, blur: 5, draw: (ctx) => { // a marigold strand hanging into frame from above
    ctx.save(); ctx.strokeStyle = '#2a4a1a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-700, c.y - 700); ctx.quadraticCurveTo(-520, c.y - 200, -640, c.y + 300); ctx.stroke();
    for (let i = 0; i < 14; i++) { const u = i / 13; const x = (1 - u) * (1 - u) * -700 + 2 * u * (1 - u) * -520 + u * u * -640; const y = (1 - u) * (1 - u) * (c.y - 700) + 2 * u * (1 - u) * (c.y - 200) + u * u * (c.y + 300); ctx.fillStyle = i % 2 ? '#f2a22a' : '#e8641c'; ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  } }, { z: 560, blur: 8, draw: (ctx) => { // near blurred sofa leg / chair leg passing as we truck
    ctx.save(); ctx.fillStyle = '#2a160a'; ctx.fillRect(330, c.y - 120 + 900, 70, 900); ctx.fillRect(-520, c.y - 1400, 80, 700); ctx.restore();
  } }, { z: 300, draw: (ctx) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 30; i++) { const k = (t * 0.25 + hash(i)) % 1; ctx.fillStyle = rgba('#e0dcd4', 0.35 * (1 - k)); ctx.beginPath(); ctx.arc((hash(i + 1) - 0.5) * 500 + c.x * 0.3, (hash(i + 2) - 0.5) * 900 + c.y * 0.3 - k * 80, 3 + hash(i) * 3, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); } }];
  return { c, items, env: { focus: { z: 1000, aperture: 2000 }, haze: { color: '#2a160c', dist: 2500, max: 0.3 } }, post: (ctx) => { const p = M.projectPt(W, H, c, -400, -300, 1000); if (p) glow(ctx, p.x, p.y, 900 * p.s, '#ffb060', 0.35); } };
});
shot('track_sofa', 62.6, 65.2, (W, H, t, u) => {
  const c = M.lerpCam(M.cam(120, G - 120, 300), M.cam(120, G - 200, 900), ease(u));
  const items = room(W, H, c, t, { prints: (ctx) => printsOnFloor(ctx, W, H, c, t, 1) });
  return { c, items, env: { haze: { color: '#2a160c', dist: 3000, max: 0.35 }, focus: { z: 1500, aperture: 2500 } }, post: (ctx) => interiorFX(ctx, W, H, c, t) };
});
shot('sofa_reveal', 65.2, 68.67, (W, H, t, u) => {
  const there = t > 66.53;
  const snap = there ? easeOut((t - 66.53) / 0.25) : 0;
  const c = M.lerpCam(M.cam(120, G - 330, 600), M.cam(120, G - 320, 760), ease(u)); c.z += snap * 120 - (there ? 0 : 0);
  const items = room(W, H, c, t, { prints: (ctx) => printsOnFloor(ctx, W, H, c, t, 1), lamp: there ? 0.6 + 0.4 * Math.sin(t * 30) : 1 });
  if (there) items.push(C('ghost', 120, 1480, { t, pose: 'sit', eyes: 'white', mouth: 'neutral', turn: 0.6, gaze: [0.8, 0] }, { dark: 0.15, light: { ...LANTERN, color: '#cfd8e8', amt: 0.3, r: 900 }, rim: { color: '#d8e4ff', width: 8, side: 0 } }));
  return { c, items, env: { haze: { color: '#2a160c', dist: 3000, max: 0.35 }, focus: { z: 1480, aperture: 2500 } }, post: (ctx) => { interiorFX(ctx, W, H, c, t); if (there) ashFX(ctx, W, H, t, 0.6); } };
}, 'scare');
shot('raghav_ms', 68.67, 70.8, (W, H, t, u) => {
  const z = 1480; const tk = ease((t - 68.67) / 1.1);
  const c = M.lerpCam(M.cam(150, G - 330, 1060), M.cam(140, G - 320, 1130), ease(u));
  return { c, items: [...room(W, H, c, t, { lamp: 0.7 }), C('ghost', 120, z, { t, pose: 'sit', eyes: 'white', mouth: 'neutral', turn: 0.6 * (1 - tk), gaze: [0.8 * (1 - tk), 0] }, { dark: 0.12, light: { ...LANTERN, color: '#cfd8e8', amt: 0.3, r: 900 }, rim: { color: '#d8e4ff', width: 8, side: 0 } })], env: { haze: { color: '#2a160c', dist: 3000, max: 0.35 }, focus: { z, aperture: 5000 } }, post: (ctx) => { interiorFX(ctx, W, H, c, t); ashFX(ctx, W, H, t, 0.5); } };
});
const ghostCU = (W, H, t, u, d0, d1, glowK) => {
  const z = 1480; const sitHeadY = G - 705 * S + 130 * S; // sit pose keeps head at the same local origin
  const c = M.lerpCam(M.cam(120, sitHeadY + 30, z - d0), M.cam(120, sitHeadY + 26, z - d1), ease(u));
  const st = { t, pose: 'sit', eyes: glowK > 0 ? 'glow' : 'white', mouth: glowK > 0 ? 'grin' : 'neutral', talk: talk('ghost', t), glowColor: '#ff2a1a' };
  return { c, items: [...room(W, H, c, t, { lamp: 0.6 }), C('ghost', 120, z, st, { dark: 0.12, light: { ...LANTERN, color: '#cfd8e8', amt: 0.3, r: 900 }, rim: { color: glowK > 0 ? '#ff6a4a' : '#d8e4ff', width: 10, side: 0 } })], env: { haze: { color: '#2a160c', dist: 3000, max: 0.35 }, focus: { z, aperture: 9000 }, maxBlur: 16 }, post: (ctx) => { interiorFX(ctx, W, H, c, t, glowK > 0 ? '#ff3a2a' : null); ashFX(ctx, W, H, t, 0.5); } };
};
shot('raghav_cu', 70.8, 72.3, (W, H, t, u) => ghostCU(W, H, t, u, 220, 170, 0), 'tight');
shot('raghav_eyes', 72.3, 74.6, (W, H, t, u) => { const r = ghostCU(W, H, t, u, 150, 105, t > 72.6 ? 1 : 0); if (t > 72.6) r.c.z += 20 * easeOut((t - 72.6) / 0.3); return r; }, 'scare');
shot('end', 74.6, DUR, (W, H, t, u) => ({ c: M.cam(), items: [], end: true }));

function printsOnFloor(ctx, W, H, c, t, k) {
  for (let i = 0; i < 12; i++) {
    const z = 250 + i * 95; const left = i % 2 === 0;
    E.groundEllipse(ctx, W, H, c, -180 + (left ? -30 : 30), z, 13, 26, 'rgba(30,18,10,0.7)');
    if (z < 1430) E.groundEllipse(ctx, W, H, c, 130 + (left ? 28 : -28), z + 45, 13, 26, rgba('#cfccc4', 0.75 * k));
  }
}

// ----------------------------------------------------------- post FX --
function fireGlow(ctx, W, H, c, t, k = 1) {
  const p = M.projectPt(W, H, c, 0, G - 260, 2190); if (!p) return;
  const f = 0.85 + 0.15 * Math.sin(t * 11) * Math.sin(t * 4.3);
  glow(ctx, p.x, p.y, 1100 * p.s * (0.8 + 0.4 * k), '#ff7a2a', 0.45 * k * f);
  T.motes(ctx, W, H, t, { seed: 7, count: 40, color: '#ffb35a', alpha: 0.6 * Math.min(1, k), size: 3 * W / 1080, speed: 30 });
}
function interiorFX(ctx, W, H, c, t, tintRed = null) {
  const p = M.projectPt(W, H, c, LANTERN.x, LANTERN.y, LANTERN.z);
  if (p) M.shaft(ctx, W, H, c, { ...LANTERN, angle: 95, spread: 26, length: 1100, color: '#ffcf8a', alpha: 0.12, t });
  T.bokeh(ctx, W, H, t, { seed: 3, count: 10, color: tintRed || '#ffb35c', alpha: 0.1, rMin: 40 * W / 1080, rMax: 110 * W / 1080 });
  T.motes(ctx, W, H, t, { seed: 11, count: 45, color: '#ffd9a0', alpha: 0.45, size: 2.6 * W / 1080, speed: 10 });
}
function ashFX(ctx, W, H, t, k) {
  if (k <= 0) return;
  ctx.save();
  for (let i = 0; i < 140; i++) {
    const sp = 60 + hash(i + 3) * 160;
    const x = ((hash(i) * W * 1.2 + t * sp * (W / 1080)) % (W * 1.2)) - W * 0.1;
    const y = ((hash(i + 7) * H + Math.sin(t * 1.3 + i) * 40 - t * 25 * hash(i + 2)) % H + H) % H;
    const r = (2 + hash(i + 5) * 5) * W / 1080;
    ctx.fillStyle = rgba(hash(i + 9) > 0.7 ? '#4a4848' : '#d6d2ca', 0.65 * k * (0.5 + 0.5 * hash(i + 4)));
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.4, r, t + i, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
let smearBuf = null;
function motionBlurSmear(ctx, W, H, k) {
  if (!smearBuf || smearBuf.width !== W) smearBuf = T.createCanvas(W, H);
  const b = smearBuf.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, H); b.drawImage(ctx.canvas, 0, 0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 1; i <= 6; i++) { ctx.globalAlpha = 0.18 * k; ctx.drawImage(smearBuf, -i * 40 * k * W / 1080, 0); }
  ctx.restore();
}

function endCard(ctx, W, H, t) {
  const s = W / 1080; const k = clamp((t - 74.6) / 0.5);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createRadialGradient(W / 2, H * 0.42, 50 * s, W / 2, H * 0.5, H * 0.75); g.addColorStop(0, '#5a1420'); g.addColorStop(1, '#14040a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = k;
  // icon: a pair of ash footprints walking up
  for (let i = 0; i < 4; i++) E.footprintFlat(ctx, W / 2 + (i % 2 ? 46 : -46) * s, H * 0.38 - i * 120 * s, 1.1 * s, i % 2 === 0, rgba('#d8d2c8', 0.25 + 0.2 * i));
  ctx.font = `bold ${Math.round(96 * s)}px "Noto Sans Devanagari"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const slam = 1 + 0.25 * Math.exp(-(t - 74.6) * 8);
  ctx.save(); ctx.translate(W / 2, H * 0.52); ctx.scale(slam, slam);
  ctx.strokeStyle = '#120408'; ctx.lineWidth = 14 * s; ctx.strokeText('पीछे मत देखना', 0, 0); ctx.fillStyle = '#ffc93c'; ctx.fillText('पीछे मत देखना', 0, 0);
  ctx.restore();
  ctx.font = `bold ${Math.round(40 * s)}px "Noto Sans Devanagari"`; ctx.fillStyle = '#f2e9e0';
  ctx.restore();
  ashFX(ctx, W, H, t, 0.5 * k);
}

// --------------------------------------------------------------- clock --
function shotAt(t) { for (const s of SHOTS) if (t >= s.a && t < s.b) return s; return SHOTS[SHOTS.length - 1]; }
function captionAt(t) {
  for (let i = 0; i < LINES.length; i++) {
    const [a, b, tx] = LINES[i]; const next = i + 1 < LINES.length ? LINES[i + 1][0] : 74.5;
    const end = Math.min(next - 0.05, Math.max(b + 0.35, a + 1.0));
    if (t >= a - 0.05 && t < end) return { tx, pop: clamp(1 - (t - a) / 0.12) };
  }
  return null;
}
// lights-off pass (Dec 11): per-shot light table on top of autolight NIGHT
const LT = { crackle: { filter: 'saturate(0.6) contrast(1.3) brightness(0.62)', rel: 0.9 } };
for (const id of ['road_wide', 'shadows', 'shadows_stop', 'whip', 'empty_road', 'fire_out']) LT[id] = { ambient: [0.36, 0.43, 0.68], filter: 'saturate(0.6) contrast(1.2) brightness(1.3)' };
for (const id of ['track_sofa', 'sofa_reveal', 'raghav_ms', 'two_shot']) LT[id] = { ambient: [0.34, 0.28, 0.28], filter: 'saturate(0.7) contrast(1.18) brightness(1.25)' };
const HOME = new Set(['door', 'maa_smile', 'two_shot', 'narr_q', 'maa_friend', 'floor', 'track_sofa', 'sofa_reveal', 'raghav_ms', 'raghav_cu', 'raghav_eyes']);
const lut = (k) => Uint8ClampedArray.from({ length: 256 }, (_, i) => Math.round(255 * Math.pow(i / 255, 1 / k)));
const GK = JSON.parse(process.env.GK || '{"_":1.5,"feet":2.3,"shadows":1.8,"shadows_stop":1.8,"eyes_ecu":2.2,"sofa_reveal":1.5,"raghav_ms":1.75,"raghav_cu":1.75,"raghav_eyes":1.4}');
const GAMS = { _: lut(GK._ || 1.45) }; for (const id of ['grip', 'feet', 'shadows', 'shadows_stop', 'eyes_ecu', 'sofa_reveal', 'raghav_ms', 'raghav_cu', 'raghav_eyes']) GAMS[id] = lut(GK[id] || GK._ || 1.45);
function lightFor(sh, t) {
  const o = LT[sh.id] || {};
  return { ...(HOME.has(sh.id) && sh.id !== 'door' ? AL.WARM : AL.NIGHT), ...o };
}
export const SHOT_LIST = SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b, mood: s.mood }));

export const VideoClock = {
  setTime(t) { this.t = Number(t) || 0; },
  draw(ctx, W, H) {
    const TT = this.t; __T = TT; const t = RINV(TT); const sh = shotAt(t); const u = clamp((t - sh.a) / (sh.b - sh.a));
    const e = hitE(t);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.restore();
    const r = sh.fn(W, H, t, u);
    if (r.end) { endCard(ctx, W, H, t); }
    else {
      const c = r.c;
      const hand = 1 + e * 10;
      c.shakeX = (Math.sin(t * 1.7) * 3 + Math.sin(t * 3.1) * 2) * hand * W / 1080 * (sh.mood === 'tight' ? 0.6 : 1);
      c.shakeY = (Math.cos(t * 1.3) * 3 + Math.sin(t * 2.3) * 1.5) * hand * W / 1080 * (sh.mood === 'tight' ? 0.6 : 1);
      M.renderStage(ctx, W, H, c, r.items, r.env || {});
      if (r.post) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); r.post(ctx); ctx.restore(); }
      if (process.env.AL !== '0') AL.autoLight(ctx, W, H, lightFor(sh, t));
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      T.vignette(ctx, W, H, Math.max(0.86, 0.62 + 0.18 * e));
      ctx.restore();
      M.chroma(ctx, W, H, e);
    }
    // cut dips: soft on normal cuts, hard (none) on scare cuts, fade to black at story breaks
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const since = t - sh.a; const dip = sh.mood === 'scare' || sh.mood === 'tight' ? 0.0 : 0.18;
    if (dip && since < dip) { ctx.fillStyle = `rgba(0,0,0,${1 - since / dip})`; ctx.fillRect(0, 0, W, H); }
    for (const [a, b] of [[43.45, 43.95], [73.75, 74.6]]) if (t > a && t < b) { ctx.fillStyle = `rgba(0,0,0,${clamp((t - a) / (b - a - 0.1))})`; ctx.fillRect(0, 0, W, H); }
    if (e > 0.6 && BIG.has(HITS.find((h) => t - h >= 0 && t - h < 0.07))) { ctx.fillStyle = `rgba(255,255,255,${0.35 * e})`; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
    T.grain(ctx, W, H, TT, 0.045);
    const cap = process.env.NOCAP === '1' ? null : captionAt(TT);
    if (cap && !r.end) T.drawCaption(ctx, W, H, cap.tx, { pop: cap.pop });
    { // v5: the v4 video carried a gamma lift after render (lost from the scene file); applied here, stronger on the threat shots so they are seen (gate: threat luma 40-55)
      const g = GAMS[sh.id] || GAMS._; const d = ctx.getImageData(0, 0, W, H), p = d.data; for (let i = 0; i < p.length; i += 4) { p[i] = g[p[i]]; p[i + 1] = g[p[i + 1]]; p[i + 2] = g[p[i + 2]]; } ctx.putImageData(d, 0, 0);
    }
  },
};
export const __shotFn = (id) => SHOTS.find((s) => s.id === id).fn;
