// Dhund FM v2: NIGHT reel. Fog highway, 2:10 AM. Every shot names its light (comment on each).
import { W, H, composeLayers, fog, glow, ellipse, rrect, poly, fillStroke, radial, linear, lerp, smooth, easeInOut, clamp, noise1, mulberry32, talkAmt, FONT } from '../kit/core.mjs';
import { drawCharacter, drawHand, drawSilhouette, SKIN } from '../kit/chars.mjs';
import { devText } from '../kit/sets.mjs';
import fs from 'node:fs';
const HITS = JSON.parse(fs.readFileSync(new URL('./hits.json', import.meta.url), 'utf8')); // shared with sound.py

const OUT = '#05070c';
const ease = easeInOut;
export function camOf(env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) {
  const p = ease(env.p);
  return { x: lerp(x0, x1, p), y: lerp(y0, y1, p), zoom: lerp(z0, z1, p), shakeX: env.shakeX, shakeY: env.shakeY };
}

// ---------------- new assets (added to the library after review) ----------------
export function nightAir(x, top = '#0a1122', bot = '#25314c') { x.fillStyle = linear(x, 0, -300, 0, H + 300, [[0, top], [1, bot]]); x.fillRect(-400, -400, W + 800, H + 800); }
export function highway(x, vpY, { glowA = 0.0 } = {}) {
  // ground and road in perspective; light = headlights only
  x.fillStyle = '#121a29'; x.fillRect(-400, vpY, W + 800, H + 400 - vpY);
  poly(x, [[540 - 18, vpY], [540 + 18, vpY], [W + 500, H + 300], [-500, H + 300]]); x.fillStyle = '#1b2436'; x.fill();
  x.fillStyle = 'rgba(200,205,190,0.55)';
  for (let i = 0; i < 9; i++) { // lane dashes
    const a = i / 9, b = (i + 0.45) / 9; const ya = vpY + (H + 300 - vpY) * a * a, yb = vpY + (H + 300 - vpY) * b * b;
    const wa = 2 + 26 * a * a, wb = 2 + 26 * b * b;
    poly(x, [[540 - wa / 2, ya], [540 + wa / 2, ya], [540 + wb / 2, yb], [540 - wb / 2, yb]]); x.fill();
  }
  for (const s of [-1, 1]) { x.strokeStyle = 'rgba(190,190,170,0.35)'; x.lineWidth = 4; x.beginPath(); x.moveTo(540 + s * 22, vpY); x.lineTo(540 + s * 1500, H + 300); x.stroke(); }
}
export function beams(x, t, pts, tip, { a = 0.55, spread = 520, flick = 1 } = {}) {
  // two headlight cones (cold white-blue) with fog motes inside
  x.save(); x.globalCompositeOperation = 'screen';
  for (const [px, py] of pts) {
    const dx = tip[0] - px, dy = tip[1] - py, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
    const g = linear(x, px, py, tip[0], tip[1], [[0, `rgba(225,236,255,${a * flick})`], [0.55, `rgba(190,210,245,${a * 0.45 * flick})`], [1, 'rgba(160,190,240,0)']]);
    x.fillStyle = g;
    poly(x, [[px + nx * 14, py + ny * 14], [px - nx * 14, py - ny * 14], [tip[0] - nx * spread, tip[1] - ny * spread], [tip[0] + nx * spread, tip[1] + ny * spread]]); x.fill();
    glow(x, px, py, 90, '230,240,255', 0.9 * flick);
  }
  x.restore();
  // motes inside the cones
  x.save(); x.globalCompositeOperation = 'lighter';
  const r = mulberry32(17);
  for (let i = 0; i < 90; i++) {
    const u = r(), v = r() - 0.5; const [px, py] = pts[i % pts.length];
    const mx = lerp(px, tip[0], u) + v * spread * 1.6 * u + noise1(t * 0.4 + i, 3) * 30, my = lerp(py, tip[1], u) + v * 60 * u + ((t * 40 * (0.3 + r())) % 80);
    x.fillStyle = `rgba(220,230,255,${0.25 * (1 - u) * flick})`; x.fillRect(mx, my, 3, 3);
  }
  x.restore();
}
export function roadPool(x, t, vpY, { a = 0.5, flick = 1, cx = 540, nearW = 1500 } = {}) {
  // headlight pool on the road + glow in the fog ahead (cold white-blue)
  x.save(); x.globalCompositeOperation = 'screen';
  const g = linear(x, 0, H + 200, 0, vpY, [[0, `rgba(200,215,245,${0.18 * a * flick})`], [0.55, `rgba(215,228,255,${0.55 * a * flick})`], [1, 'rgba(200,215,250,0)']]);
  x.fillStyle = g; poly(x, [[cx - nearW / 2, H + 200], [cx + nearW / 2, H + 200], [cx + 90, vpY + 30], [cx - 90, vpY + 30]]); x.fill();
  x.fillStyle = radial(x, cx, vpY + 120, 520, [[0, `rgba(205,220,250,${0.35 * a * flick})`], [1, 'rgba(205,220,250,0)']]); x.fillRect(cx - 600, vpY - 500, 1200, 1100);
  x.restore();
  x.save(); x.globalCompositeOperation = 'lighter'; const r = mulberry32(23);
  for (let i = 0; i < 70; i++) { const u = r(); const mx = cx + (r() - 0.5) * (200 + 900 * u) + noise1(t * 0.5 + i, 2) * 30; const my = vpY + 60 + u * (H - vpY) * 0.7 - ((t * 60 * (0.4 + r())) % 120); x.fillStyle = `rgba(225,235,255,${0.22 * (1 - u * 0.6) * flick})`; x.fillRect(mx, my, 3, 3); }
  x.restore();
}
export function carRear(x, cx, cy, s, { tail = 1 } = {}) {
  // light: own taillights (red) + back-scatter of the beams on the roof
  x.save(); x.translate(cx, cy); x.scale(s, s);
  ellipse(x, 0, 120, 300, 40); x.fillStyle = 'rgba(0,0,0,0.6)'; x.fill();
  rrect(x, -270, -60, 540, 180, 40); fillStroke(x, '#1a2232', OUT, 6);
  poly(x, [[-200, -60], [200, -60], [150, -190], [-150, -190]]); fillStroke(x, '#151b28', OUT, 6);
  poly(x, [[-170, -70], [170, -70], [130, -175], [-130, -175]]); x.fillStyle = '#05070c'; x.fill();
  x.strokeStyle = 'rgba(170,195,240,0.35)'; x.lineWidth = 5; x.beginPath(); x.moveTo(-148, -188); x.lineTo(148, -188); x.stroke();
  for (const sd of [-1, 1]) { rrect(x, sd * 215 - 45, -30, 90, 44, 10); x.fillStyle = `rgba(220,40,40,${0.5 + 0.5 * tail})`; x.fill(); }
  rrect(x, -70, 20, 140, 40, 6); fillStroke(x, '#d8d6c8', OUT, 4);
  x.restore();
  for (const sd of [-1, 1]) glow(x, cx + sd * 215 * s, cy - 8 * s, 120 * s, '255,50,40', 0.35 * tail);
}
export function walker(x, px, py, s, t, ph = 0, rim = 0.35) {
  const sway = Math.sin(t * 3 + ph) * 6;
  drawSilhouette(x, px + sway, py, s, { color: '#03040a', rim: `rgba(150,180,235,${rim})` });
}
export function radioPanel(x, cx, cy, s, { text = 'धुंध FM', freq = null, on = 1, bars = 4, flick = 0, t = 0 } = {}) {
  // light: the display itself (amber), the one warm source
  x.save(); x.translate(cx, cy); x.scale(s, s);
  rrect(x, -420, -170, 840, 340, 30); fillStroke(x, '#0b0d12', '#000', 6);
  rrect(x, -360, -110, 720, 220, 16); x.fillStyle = on ? '#1c1206' : '#050505'; x.fill();
  if (on) {
    const a = on * (1 - flick * (0.5 + 0.5 * noise1(t * 24, 2)));
    x.save(); x.shadowColor = `rgba(255,170,50,${a})`; x.shadowBlur = 30;
    x.fillStyle = `rgba(255,178,60,${a})`; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (freq) { x.font = `bold 150px "DejaVu Sans Mono", monospace`; x.fillText(freq, 0, 6); }
    else { x.font = `bold 96px ${FONT}`; x.fillText(text, 0, 0); }
    x.restore();
    for (let i = 0; i < 5; i++) { x.fillStyle = i < bars ? `rgba(255,178,60,${a})` : 'rgba(255,178,60,0.12)'; x.fillRect(250 + i * 20, 60 - i * 14, 12, 14 + i * 14); }
  }
  for (const sd of [-1, 1]) { ellipse(x, sd * 520, 0, 90, 90); fillStroke(x, '#14161c', '#000', 6); x.strokeStyle = 'rgba(255,180,80,0.25)'; x.lineWidth = 4; x.beginPath(); x.arc(sd * 520, 0, 60, -2.2, -0.8); x.stroke(); }
  x.restore();
}
export function battery(x, cx, cy, s, pct, flash, t) {
  // light: the red warning icon
  const on = flash ? (Math.sin(t * 9) > 0 ? 1 : 0.25) : 1;
  x.save(); x.translate(cx, cy); x.scale(s, s);
  rrect(x, -110, -60, 200, 120, 14); x.lineWidth = 12; x.strokeStyle = `rgba(255,40,30,${on})`; x.stroke();
  x.fillStyle = `rgba(255,40,30,${on})`; x.fillRect(96, -24, 22, 48); x.fillRect(-92, -42, 164 * pct, 84);
  x.restore();
  glow(x, cx, cy, 260 * s, '255,30,20', 0.35 * on);
}
export function turban(x, cx, cy, s, col = '#c0571c') {
  x.save(); x.translate(cx, cy); x.scale(s, s);
  x.beginPath(); x.moveTo(-108, -20); x.quadraticCurveTo(-120, -150, 0, -160); x.quadraticCurveTo(120, -150, 108, -20); x.quadraticCurveTo(60, -70, 0, -66); x.quadraticCurveTo(-60, -70, -108, -20); x.closePath();
  fillStroke(x, col, OUT, 5);
  for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(-100 + i * 10, -40 - i * 30); x.quadraticCurveTo(0, -150 + i * 18, 100 - i * 10, -40 - i * 30); x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = 4; x.stroke(); }
  x.restore();
}
export function dashboard(x, { glowCol = '90,200,170', a = 0.5 } = {}) {
  // light: instrument glow (cool green) from below
  poly(x, [[-300, 1500], [W + 300, 1460], [W + 300, H + 300], [-300, H + 300]]); x.fillStyle = '#0e121b'; x.fill();
  x.fillStyle = linear(x, 0, 1460, 0, 1700, [[0, `rgba(${glowCol},${a * 0.35})`], [1, 'rgba(0,0,0,0)']]); x.fillRect(-300, 1460, W + 600, 160);
}
export function wheel(x, cx, cy, s, rot = 0) {
  x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s);
  x.lineWidth = 46; x.strokeStyle = '#05060a'; x.beginPath(); x.arc(0, 0, 330, 0, Math.PI * 2); x.stroke();
  x.lineWidth = 6; x.strokeStyle = 'rgba(120,200,180,0.25)'; x.beginPath(); x.arc(0, 0, 352, Math.PI * 1.1, Math.PI * 1.9); x.stroke();
  x.fillStyle = '#05060a'; rrect(x, -120, -60, 240, 140, 40); x.fill(); x.fillRect(-300, -18, 600, 40);
  x.restore();
}
export function windshieldView(x, t, { vpY = 820, flick = 1, people = 0, wipe = true, milestone = 0 } = {}) {
  // POV through the windshield; light = our headlights on fog
  nightAir(x, '#030409', '#0e1422');
  highway(x, vpY);
  if (people) for (let i = 0; i < 7; i++) { const px = 540 + (i - 3) * 120 + (i % 2) * 30, s = 0.3 + (i % 3) * 0.04; x.save(); x.globalAlpha = people; walker(x, px, vpY + 90 + (i % 2) * 20, s, 0, i, 0.12); x.restore(); }
  roadPool(x, t, vpY, { a: 0.6, flick });
  fog(x, t, { color: '170,190,225', alpha: 0.24 * flick, y: vpY + 120, h: 360, n: 9, speed: 30 });
  if (milestone) {
    const k = smooth(milestone); const mx = lerp(640, 990, k), my = lerp(vpY + 40, 1180, k), s = lerp(0.25, 1.1, k);
    x.save(); x.translate(mx, my); x.scale(s, s);
    rrect(x, -110, -180, 220, 300, 90); fillStroke(x, '#e8e4d8', OUT, 6); x.fillStyle = '#e8b030'; rrect(x, -110, -180, 220, 110, 90); x.fill(); x.fillRect(-110, -120, 220, 50);
    devText(x, '47 KM', 0, -10, 52, '#151515', { stroke: 'rgba(0,0,0,0)', lw: 0 }); devText(x, 'करनाल', 0, 60, 46, '#151515', { stroke: 'rgba(0,0,0,0)', lw: 0 });
    x.restore();
  }
}
export function cabin(x, t, { flick = 1, dim = 0.55 } = {}) {
  // our car's interior behind a radio close-up. Light: headlights on the fog through the windshield (cold), dash glow
  windshieldView(x, t, { vpY: 560, flick });
  x.fillStyle = `rgba(4,6,12,${dim})`; x.fillRect(-400, -400, W + 800, H + 800);
  x.fillStyle = '#0a0e16'; poly(x, [[-400, 1180], [W + 400, 1140], [W + 400, H + 400], [-400, H + 400]]); x.fill();
  x.fillStyle = linear(x, 0, 1140, 0, 1500, [[0, 'rgba(120,150,200,0.22)'], [1, 'rgba(0,0,0,0)']]); x.fillRect(-400, 1140, W + 800, 360);
  x.strokeStyle = 'rgba(150,175,225,0.35)'; x.lineWidth = 6; x.beginPath(); x.moveTo(-400, 1182); x.lineTo(W + 400, 1142); x.stroke();
  x.fillStyle = '#05070c'; poly(x, [[-400, -400], [60, -400], [-60, 1180], [-400, 1180]]); x.fill(); poly(x, [[W + 400, -400], [W - 60, -400], [W + 60, 1150], [W + 400, 1150]]); x.fill();
}
export function windowFrame(x, { a = 1 } = {}) {
  // dark car interior around a side window (occluder)
  x.save(); x.fillStyle = `rgba(14,18,27,${a})`;
  x.beginPath(); x.rect(-400, -400, W + 800, H + 800); x.moveTo(90, 520); x.quadraticCurveTo(120, 380, 330, 360); x.lineTo(1020, 360); x.lineTo(1020, 1240); x.lineTo(90, 1240); x.closePath();
  x.fill('evenodd'); x.strokeStyle = `rgba(120,140,180,${0.25 * a})`; x.lineWidth = 6; x.beginPath(); x.moveTo(90, 520); x.quadraticCurveTo(120, 380, 330, 360); x.lineTo(1020, 360); x.lineTo(1020, 1240); x.lineTo(90, 1240); x.closePath(); x.stroke(); x.restore();
}
export function mirror(x, cx, cy, s, { eyes = 0, t = 0, rim = 0.5 } = {}) {
  // rear-view mirror; inside: the back seat, lit by moon rim through the rear glass and amber spill
  x.save(); x.translate(cx, cy); x.scale(s, s);
  x.fillStyle = '#020306'; x.fillRect(-14, -260, 28, 120);
  rrect(x, -400, -150, 800, 300, 120); fillStroke(x, '#0a0b10', '#000', 10);
  x.save(); rrect(x, -380, -132, 760, 264, 104); x.clip();
  x.fillStyle = '#05070d'; x.fillRect(-400, -150, 800, 300);
  x.fillStyle = `rgba(110,140,200,${0.35 * rim})`; poly(x, [[-300, -132], [300, -132], [240, -40], [-240, -40]]); x.fill(); // rear glass, moonlit
  rrect(x, -320, -30, 640, 200, 30); x.fillStyle = '#0b0d14'; x.fill(); // seat back
  x.strokeStyle = `rgba(150,175,230,${0.4 * rim})`; x.lineWidth = 5; x.beginPath(); x.moveTo(-300, -28); x.lineTo(300, -28); x.stroke();
  for (const sd of [-1, 1]) { rrect(x, sd * 190 - 70, -110, 140, 90, 30); x.fillStyle = '#0a0c12'; x.fill(); x.strokeStyle = `rgba(150,175,230,${0.3 * rim})`; x.lineWidth = 3; x.stroke(); }
  if (eyes > 0) for (const sd of [-1, 1]) { const ex = sd * 34, ey = 40; x.fillStyle = `rgba(255,175,70,${eyes})`; ellipse(x, ex, ey, 15, 9); x.fill(); x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = radial(x, ex, ey, 70, [[0, `rgba(255,170,60,${eyes * 0.7})`], [1, 'rgba(255,170,60,0)']]); x.fillRect(ex - 70, ey - 70, 140, 140); x.restore(); }
  x.restore();
  x.strokeStyle = 'rgba(160,180,220,0.25)'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 0, 0, 0); rrect(x, -392, -142, 784, 284, 112); x.stroke();
  x.restore();
}

export default function spec(tl) {
  const L = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
  const word = (id, i) => { const ws = tl.words.filter((w) => w.line_id === id); return ws[Math.min(i, ws.length - 1)].start_s; };
  const END = L.n11.end_s;
  const talk = (id, t) => talkAmt(tl, id, t);

  const shots = [
    { // S1 the rule. Light: our headlights (cold white-blue) in fog; red taillights
      start: 0, vig: 0.8,
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.12, 0, 0, 40, -40);
        composeLayers(ctx, [
          { z: 6, draw: (x) => nightAir(x) },
          { z: 3, draw: (x) => { highway(x, 760); fog(x, env.t, { color: '120,140,190', alpha: 0.25, y: 760, h: 200, n: 8, speed: 10 }); } },
          { z: 2.2, draw: (x) => { for (let i = 0; i < 3; i++) walker(x, 900 + i * 70 - (env.t * 8) % 40, 820 + i * 10, 0.34 - i * 0.03, env.t, i, 0.4); walker(x, 150, 830, 0.3, env.t, 4, 0.25); } },
          { z: 1.6, draw: (x) => beams(x, env.t, [[380, 1260], [700, 1260]], [560, 780], { a: 0.6, spread: 300 }) },
          { z: 1, draw: (x) => carRear(x, 540, 1330, 1.0) },
          { z: 0.7, blur: 4, draw: (x) => fog(x, env.t, { color: '160,180,220', alpha: 0.2, y: 1500, h: 500, n: 6, speed: 26, seed: 9 }) },
          { z: 0.45, blur: 10, draw: (x) => { x.fillStyle = '#020306'; poly(x, [[-300, 1950], [-300, 1300], [120, 1500], [260, 2100]]); x.fill(); } },
        ], cam, env.t);
      },
    },
    { // S1b they walk only in the dark band. Light: beam edge only
      start: 'n2', vig: 0.86,
      draw(ctx, env) {
        const cam = camOf(env, 1.15, 1.25, -60, -20, -40, -60);
        composeLayers(ctx, [
          { z: 5, draw: (x) => nightAir(x) },
          { z: 2.6, draw: (x) => highway(x, 700) },
          { z: 2.0, draw: (x) => { for (let i = 0; i < 5; i++) walker(x, 40 + i * 95 + Math.sin(env.t + i) * 10, 960 + (i % 2) * 50, 0.5 + (i % 3) * 0.05, env.t, i, 0.12); } },
          { z: 1.5, draw: (x) => roadPool(x, env.t, 700, { a: 0.7, cx: 700, nearW: 1100 }) },
          { z: 0.8, blur: 3, draw: (x) => fog(x, env.t, { color: '150,170,215', alpha: 0.24, y: 1100, h: 600, n: 8, speed: 18, seed: 5 }) },
        ], cam, env.t);
      },
    },
    { // S2 petrol pump in fog. Light: canopy tube lights (cold white)
      start: 'n3', vig: 0.82,
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.1, 30, -30, 0, -20);
        const a = smooth(env.lt / 0.4);
        composeLayers(ctx, [
          { z: 5, draw: (x) => nightAir(x, '#05070e', '#121a2c') },
          { z: 2.4, draw: (x) => {
            x.fillStyle = '#0a0d15'; x.fillRect(-300, 1180, W + 600, 900);
            rrect(x, 40, 520, 1000, 110, 8); fillStroke(x, '#d8dde6', OUT, 6);
            x.fillStyle = '#1f6a3a'; x.fillRect(40, 600, 1000, 30); devText(x, 'पेट्रोल पंप', 540, 575, 56, '#123', { stroke: 'rgba(0,0,0,0)', lw: 0 });
            for (const px of [120, 960]) { x.fillStyle = '#c8ccd4'; x.fillRect(px - 18, 630, 36, 600); }
            for (let i = 0; i < 6; i++) { x.fillStyle = '#f4fbff'; x.fillRect(110 + i * 150, 632, 110, 10); }
            for (const px of [330, 750]) { rrect(x, px - 70, 900, 140, 300, 14); fillStroke(x, '#c03028', OUT, 6); rrect(x, px - 46, 940, 92, 70, 8); x.fillStyle = '#111'; x.fill(); devText(x, '88.5', px, 975, 34, '#ffb040', { stroke: 'rgba(0,0,0,0)', lw: 0 }); }
          } },
          { z: 2.39, draw: (x) => { x.save(); x.globalCompositeOperation = 'screen'; x.fillStyle = linear(x, 0, 640, 0, 1300, [[0, `rgba(230,240,255,${0.35 * a})`], [1, 'rgba(230,240,255,0)']]); poly(x, [[60, 640], [1020, 640], [1200, 1300], [-120, 1300]]); x.fill(); x.restore(); } },
          { z: 1.2, draw: (x) => drawCharacter(x, { hair: 'short', skin: SKIN.brown, type: 'shawl', clothes: '#3a3a44', shawl: '#5a4a3a', eyes: { lids: 0.45 }, mouth: 'neutral', blush: false, lightDir: 1 }, 560, 960, 0.62) },
          { z: 0.9, draw: (x) => fog(x, env.t, { color: '190,205,235', alpha: 0.28, y: 1200, h: 700, n: 9, speed: 14 }) },
          { z: 0.5, blur: 9, draw: (x) => { x.fillStyle = '#020306'; x.fillRect(-300, -300, 220, 2600); } },
        ], cam, env.t);
      },
    },
    { // S3 a family car alongside; grandpa asleep upright in its back seat. Light: their dashboard glow + our headlights spill
      start: 'n4', vig: 0.86,
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.06, 40, -40, 0, 0);
        const slide = lerp(160, -160, env.p);
        composeLayers(ctx, [
          { z: 4, draw: (x) => { nightAir(x); fog(x, env.t, { color: '140,160,205', alpha: 0.42, y: 900, h: 900, n: 10, speed: 40 }); } },
          { z: 1.4, draw: (x) => {
            x.save(); x.translate(slide, 0);
            rrect(x, -60, 560, 1200, 700, 80); fillStroke(x, '#1b2333', OUT, 8);
            rrect(x, 40, 620, 470, 380, 40); x.fillStyle = '#070a12'; x.fill(); rrect(x, 560, 620, 470, 380, 40); x.fill();
            x.save(); rrect(x, 40, 620, 470, 380, 40); x.clip();
            x.fillStyle = 'rgba(80,190,170,0.18)'; x.fillRect(40, 620, 470, 380);
            drawCharacter(x, { hair: 'bald_white', skin: SKIN.old, clothes: '#d8d2c0', eyes: { mode: 'closed' }, mustache: 'thin', mouth: 'neutral', blush: false, life: 0.2, lightDir: 1, glasses: '#3a2a1a' }, 280, 830, 0.85, { rot: 0.04 });
            x.restore();
            x.save(); rrect(x, 560, 620, 470, 380, 40); x.clip(); x.fillStyle = 'rgba(80,190,170,0.25)'; x.fillRect(560, 900, 470, 100); x.restore();
            x.restore();
          } },
          { z: 1.0, draw: (x) => { x.save(); x.globalCompositeOperation = 'screen'; x.fillStyle = 'rgba(150,170,210,0.08)'; x.fillRect(90, 360, 930, 880); x.restore(); } },
          { z: 0.85, draw: (x) => windowFrame(x) },
          { z: 0.6, blur: 6, draw: (x) => { x.fillStyle = 'rgba(120,150,200,0.10)'; for (let i = 0; i < 40; i++) { const r = mulberry32(i + 3); ellipse(x, 100 + r() * 920, 380 + r() * 840, 6 + r() * 10, 6 + r() * 10); x.fill(); } } },
        ], cam, env.t);
      },
    },
    { // S4 "tum", alone; the mirror shows the empty back seat. Light: dashboard green on hands, moon rim in mirror
      start: 'n5', vig: 0.86,
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.1, 0, 30, 0, -30);
        composeLayers(ctx, [
          { z: 3, draw: (x) => windshieldView(x, env.t, { vpY: 760 }) },
          { z: 1.6, draw: (x) => mirror(x, 540, 300, 0.75, { rim: 0.8 }) },
          { z: 1.2, draw: (x) => { dashboard(x); wheel(x, 540, 1760, 1.0, Math.sin(env.t * 0.6) * 0.03); drawHand(x, 250, 1520, 0.9, { skin: '#5e4636', rot: -0.5, pose: 'fist' }); drawHand(x, 830, 1520, 0.9, { skin: '#5e4636', rot: 0.5, pose: 'fist' }); } },
          { z: 0.55, blur: 12, draw: (x) => { x.fillStyle = '#010204'; rrect(x, -160, 700, 380, 700, 120); x.fill(); } },
        ], cam, env.t);
      },
    },
    { // S5 the radio. Light: amber display (the one warm source)
      start: 'r1', vig: 0.86,
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.15, 0, 0, 0, 0);
        const flick = clamp(1 - env.lt / 0.6) * 0.8 + 0.12 * (noise1(env.t * 6, 3) > 0.6 ? 1 : 0);
        composeLayers(ctx, [
          { z: 3, blur: 10, draw: (x) => cabin(x, env.t) },
          { z: 1, draw: (x) => { radioPanel(x, 540, 960, 1.05, { text: 'धुंध FM', on: 1, flick, t: env.t }); glow(x, 540, 960, 520, '255,160,50', 0.22); } },
        ], cam, env.t);
      },
    },
    { // S6 truck cab; something keeps pace outside. Light: dashboard green on the face, orange side marker outside
      start: 't1', vig: 0.86,
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.1, 20, -20, 0, 0);
        const m = talk('t1', env.t);
        const bob = Math.sin(env.t * 9) * 14;
        composeLayers(ctx, [
          { z: 3.5, draw: (x) => { nightAir(x, '#04050a', '#0c111c'); fog(x, env.t, { color: '130,150,195', alpha: 0.3, y: 800, h: 900, n: 10, speed: 120 }); } },
          { z: 2.2, draw: (x) => { glow(x, 260, 760, 420, '150,165,200', 0.3); x.save(); x.translate(260, 1090 + bob); x.rotate(-0.1); drawSilhouette(x, 0, 0, 0.85, { color: '#04050a', rim: 'rgba(255,150,60,0.85)', eyes: 'rgba(255,225,190,1)' }); x.restore(); glow(x, 260 - 0.085 * 430 * 0.85 + 22, 1090 + bob - 430 * 0.85, 60, '255,200,150', 0.5); glow(x, 120, 1180, 200, '255,130,40', 0.6); fog(x, env.t + 3, { color: '120,140,180', alpha: 0.32, y: 700, h: 800, n: 8, speed: 160 }); } },
          { z: 1.6, draw: (x) => { x.fillStyle = '#05070b'; x.beginPath(); x.rect(-400, -400, W + 800, H + 800); x.moveTo(-100, 420); x.lineTo(560, 420); x.lineTo(560, 1250); x.lineTo(-100, 1250); x.closePath(); x.fill('evenodd'); } },
          { z: 1.0, draw: (x) => { drawCharacter(x, { hair: 'short', skin: SKIN.brown, clothes: '#3f4a36', beard: '#1d140e', mustache: 'bushy', mustacheColor: '#1d140e', mouth: m > 0.05 ? 'talk' : 'neutral', mouthOpen: m, eyes: { mode: 'scared', lookX: -0.7, size: 1.08 }, brows: 'worried', blush: false, lightDir: -1, life: 0.5 }, 790, 980, 1.25); turban(x, 790, 980, 1.25); } },
          { z: 0.99, draw: (x) => { x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = linear(x, 600, 0, 1000, 0, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(30,40,40,1)']]); x.fillRect(560, 700, 520, 1300); x.restore(); glow(x, 760, 1500, 420, '70,210,160', 0.22); } },
          { z: 0.6, blur: 8, draw: (x) => { wheel(x, 860, 1820, 0.9, 0.2); } },
        ], cam, env.t);
      },
    },
    { // S7 POV windshield. Light: our headlights only
      start: 'r2', vig: 0.86,
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.06, 0, 0, 0, -20);
        composeLayers(ctx, [
          { z: 2.5, draw: (x) => windshieldView(x, env.t, { vpY: 800 }) },
          { z: 1.2, draw: (x) => { dashboard(x); radioPanel(x, 540, 1640, 0.42, { text: 'धुंध FM', t: env.t }); } },
          { z: 0.7, blur: 6, draw: (x) => { x.strokeStyle = '#020305'; x.lineWidth = 26; const a = -0.9 + 1.4 * (0.5 + 0.5 * Math.sin(env.t * 2.2)); x.beginPath(); x.moveTo(150, 1500); x.lineTo(150 + Math.cos(a - 1.57) * -900, 1500 + Math.sin(a - 1.57) * 900); x.stroke(); } },
        ], cam, env.t);
      },
    },
    { // S8 small car, woman caller, seen from outside through her windshield; palm prints on the INSIDE of the misted glass.
      // Light: her phone screen (blue) on her face + our headlights on the glass from the front
      start: 'w1', vig: 0.86,
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.16, 0, 30, 0, -60);
        const m = talk('w1', env.t);
        const rack = smooth((env.lt - 1.0) / 1.0);
        const glass = (x) => { poly(x, [[150, 430], [930, 430], [1040, 1180], [40, 1180]]); };
        composeLayers(ctx, [
          { z: 3.2, blur: 4, draw: (x) => { nightAir(x); fog(x, env.t, { color: '150,170,215', alpha: 0.34, y: 300, h: 1300, n: 10, speed: 15 }); } },
          { z: 1.6, draw: (x) => { // car body: roof, pillars, hood; our headlight spill on it
            rrect(x, 60, 330, 960, 140, 60); fillStroke(x, '#2a2f3c', OUT, 6);
            poly(x, [[-200, 1160], [W + 200, 1160], [W + 300, H + 300], [-300, H + 300]]); fillStroke(x, '#323848', OUT, 6);
            x.fillStyle = linear(x, 0, 1160, 0, 1700, [[0, 'rgba(200,215,245,0.35)'], [1, 'rgba(200,215,245,0)']]); x.fillRect(-300, 1160, W + 600, 540);
            for (const sd of [-1, 1]) { rrect(x, 540 + sd * 380 - 110, 1330, 220, 80, 30); fillStroke(x, '#d8e4f4', OUT, 5); glow(x, 540 + sd * 380, 1370, 220, '220,232,255', 0.55); }
            x.save(); glass(x); x.fillStyle = '#0b1018'; x.fill(); x.restore();
          } },
          { z: 1.5, blur: lerp(0, 5, rack), draw: (x) => { x.save(); glass(x); x.clip();
            drawCharacter(x, { hair: 'open_long', skin: SKIN.light, clothes: '#5a2d4a', eyes: { mode: 'scared', lookY: -0.3, size: 1.12 }, brows: 'worried', mouth: m > 0.05 ? 'talk' : 'frown', mouthOpen: m, blush: false, lightDir: 1, sweat: [[70, -60, 1]] }, 560, 900, 1.05);
            rrect(x, 360, 880, 100, 190, 16); fillStroke(x, '#101218', OUT, 5); x.fillStyle = '#9fd0ff'; x.fillRect(370, 892, 80, 166); glow(x, 410, 930, 360, '120,180,255', 0.35);
            x.lineWidth = 34; x.strokeStyle = '#07090e'; x.beginPath(); x.arc(560, 1330, 300, Math.PI * 1.12, Math.PI * 1.88); x.stroke();
            x.restore(); } },
          { z: 1.45, draw: (x) => { x.save(); glass(x); x.clip(); // condensation on the glass, with clear palm prints from inside
            x.fillStyle = 'rgba(170,185,210,0.20)'; x.fillRect(0, 400, W, 820);
            x.restore(); } },
          { z: 0.8, blur: lerp(5, 0, rack), draw: (x) => { x.save(); glass(x); x.clip();
            for (const [hx, hy, r, k] of [[330, 600, -0.3, 1], [760, 560, 0.25, 1.1], [430, 760, 0.05, 0.95], [860, 860, 0.4, 1], [240, 930, -0.5, 0.9], [650, 1020, 0.15, 1.05]]) {
              x.save(); x.translate(hx, hy); x.rotate(r); x.scale(k, k);
              x.fillStyle = 'rgba(225,235,250,0.42)'; ellipse(x, 0, 30, 52, 62); x.fill();
              for (let f = 0; f < 4; f++) { ellipse(x, -38 + f * 25, -58 - (f === 1 || f === 2 ? 10 : 0), 11, 34); x.fill(); }
              ellipse(x, -66, 22, 11, 26, -0.6); x.fill();
              x.fillStyle = 'rgba(225,235,250,0.22)'; for (let d = 0; d < 3; d++) x.fillRect(-30 + d * 28, 80, 4, 50 + d * 25); // drips
              x.restore();
            }
            x.restore();
            x.strokeStyle = '#05070c'; x.lineWidth = 46; x.beginPath(); x.moveTo(150, 430); x.lineTo(40, 1180); x.moveTo(930, 430); x.lineTo(1040, 1180); x.stroke(); } },
          { z: 0.5, blur: 10, draw: (x) => { x.fillStyle = 'rgba(2,3,6,0.9)'; x.fillRect(-300, -300, W + 600, 300); } },
        ], cam, env.t);
      },
    },
    { // S9 POV again, closer. Light: headlights
      start: 'r3', vig: 0.88,
      draw(ctx, env) {
        const cam = camOf(env, 1.08, 1.16, 0, 0, -40, -60);
        composeLayers(ctx, [
          { z: 2.5, draw: (x) => windshieldView(x, env.t, { vpY: 820 }) },
          { z: 1.2, draw: (x) => dashboard(x) },
          { z: 0.6, blur: 12, draw: (x) => { x.fillStyle = '#010204'; x.fillRect(-300, -300, 330, 2600); x.fillRect(W - 30, -300, 330, 2600); } },
        ], cam, env.t);
      },
    },
    { // S10 km 47 milestone; parked truck "Horn OK Please". Light: headlights
      start: 'n6', vig: 0.86,
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.08, 0, 30, 0, 0);
        composeLayers(ctx, [
          { z: 2.5, draw: (x) => { windshieldView(x, env.t, { vpY: 800, milestone: env.p }); } },
          { z: 1.8, draw: (x) => { const k = smooth(env.p * 0.8); x.save(); x.translate(lerp(380, 120, k), lerp(860, 1000, k)); x.scale(lerp(0.4, 0.9, k), lerp(0.4, 0.9, k)); rrect(x, -260, -300, 520, 420, 10); fillStroke(x, '#3a3226', OUT, 6); x.fillStyle = '#e8c040'; x.fillRect(-240, -60, 480, 120); devText(x, 'HORN OK PLEASE', 0, 0, 52, '#c02020', { stroke: 'rgba(0,0,0,0)', lw: 0 }); for (const sd of [-1, 1]) { rrect(x, sd * 200 - 30, 60, 60, 30, 6); x.fillStyle = '#5a1510'; x.fill(); } x.restore(); } },
          { z: 1.2, draw: (x) => dashboard(x) },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = '#010204'; x.fillRect(-300, -300, W + 600, 300); } },
        ], cam, env.t);
      },
    },
    { // S11 the radio asks for the lights; battery icon flashes. Light: red warning + amber display
      start: 'r4', vig: 0.88,
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.22, 0, 0, 40, 60);
        composeLayers(ctx, [
          { z: 3, blur: 10, draw: (x) => cabin(x, env.t, { dim: 0.6 }) },
          { z: 1.3, draw: (x) => { radioPanel(x, 540, 1060, 0.8, { text: 'धुंध FM', t: env.t }); glow(x, 540, 1060, 420, '255,160,50', 0.16); } },
          { z: 1.0, draw: (x) => { rrect(x, 220, 520, 640, 420, 40); fillStroke(x, '#07080c', '#000', 6); battery(x, 540, 730, 1.3, 0.12, true, env.t); devText(x, 'बैटरी कम', 540, 880, 44, 'rgba(255,90,80,0.9)', { stroke: 'rgba(0,0,0,0)', lw: 0 }); } },
        ], cam, env.t);
      },
    },
    { // S12 the display: 00.0. Light: amber digits only
      start: 'n7', vig: 0.88, capY: 1420,
      draw(ctx, env) {
        const reveal = smooth((env.t - (word('n7', 7) - 0.3)) / 0.5);
        const cam = { x: 0, y: lerp(-120, 0, reveal), zoom: lerp(1.1, 1.3, ease(env.p)), shakeX: env.shakeX, shakeY: env.shakeY };
        composeLayers(ctx, [
          { z: 2.5, blur: 14, draw: (x) => cabin(x, env.t, { dim: 0.68 }) },
          { z: 1, draw: (x) => { radioPanel(x, 540, 760, 1.0, { freq: '00.0', bars: 0, t: env.t }); devText(x, 'धुंध FM', 540, 520, 50, 'rgba(255,178,60,0.55)', { stroke: 'rgba(0,0,0,0)', lw: 0 }); glow(x, 540, 760, 420, '255,160,50', 0.1); } },
        ], cam, env.t);
      },
    },
    { // S13 the trucker on static, very close. Light: dashboard green, flickering
      start: 't2', vig: 0.88,
      draw(ctx, env) {
        const cam = camOf(env, 1.35, 1.55, 60, 80, -120, -160);
        const m = talk('t2', env.t);
        const fl = noise1(env.t * 18, 4) > 0.55 ? 0.35 : 1;
        composeLayers(ctx, [
          { z: 3, draw: (x) => { nightAir(x, '#030409', '#0a0e18'); } },
          { z: 1.0, draw: (x) => { drawCharacter(x, { hair: 'short', skin: SKIN.brown, clothes: '#3f4a36', beard: '#1d140e', mustache: 'bushy', mustacheColor: '#1d140e', mouth: m > 0.05 ? 'talk' : 'frown', mouthOpen: m, eyes: { mode: 'scared', lookX: 0.8, size: 1.12 }, brows: 'worried', blush: false, life: 0.6, sweat: [[-70, -70, 1.2], [80, -40, 0.9]] }, 700, 960, 1.6); turban(x, 700, 960, 1.6); } },
          { z: 0.99, draw: (x) => { x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgba(${Math.round(60 + 140 * fl)},${Math.round(90 + 150 * fl)},${Math.round(80 + 130 * fl)},1)`; x.fillRect(-300, -300, W + 600, H + 600); x.restore(); } },
          { z: 0.6, blur: 6, draw: (x) => { x.save(); x.globalCompositeOperation = 'screen'; const r = mulberry32(Math.floor(env.t * 20)); for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(200,220,210,${0.08 * r()})`; x.fillRect(r() * W, r() * H, 2 + r() * 40, 2); } x.restore(); } },
        ], cam, env.t);
      },
    },
    { // S14 the mirror: the empty back seat is black; two dim points. Light: amber spill into the mirror, moon rim
      start: 'n8', vig: 0.88,
      draw(ctx, env) {
        const cam = camOf(env, 1.15, 1.6, 0, 0, -380, -380);
        const e = smooth((env.t - (word('n8', 8) - 0.2)) / 1.0);
        composeLayers(ctx, [
          { z: 3, blur: 6, draw: (x) => windshieldView(x, env.t, { vpY: 900 }) },
          { z: 1, draw: (x) => mirror(x, 540, 580, 1.0, { eyes: e, rim: 0.7 }) },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = '#010203'; x.fillRect(-300, -300, 300, 2600); } },
        ], cam, env.t);
      },
    },
    { // S15 the whisper. Push to the black seat. Light: amber points
      start: 'x1', lead: 0.25, vig: 0.88,
      draw(ctx, env) {
        const cam = camOf(env, 2.1, 2.5, 0, 0, -380, -360);
        composeLayers(ctx, [
          { z: 3, blur: 8, draw: (x) => windshieldView(x, env.t, { vpY: 900, flick: 0.8 }) },
          { z: 1, draw: (x) => mirror(x, 540, 580, 1.0, { eyes: 1, rim: 0.6 }) },
        ], cam, env.t);
      },
    },
    { // S16 wide: the ring of standing people at the beam's edge. Light: our headlights, their edge only
      start: 'n9', vig: 0.86,
      draw(ctx, env) {
        const cam = camOf(env, 1.3, 1.0, 0, 0, 120, 0);
        composeLayers(ctx, [
          { z: 5, draw: (x) => nightAir(x, '#030409', '#0d1322') },
          { z: 2.8, draw: (x) => highway(x, 720) },
          { z: 2.2, draw: (x) => { const r = mulberry32(5); for (let i = 0; i < 22; i++) { const a = Math.PI * (0.05 + 0.9 * (i / 21)); const rx = 470 + r() * 60, ry = 210 + r() * 30; walker(x, 540 + Math.cos(a) * rx, 1050 - Math.sin(a) * ry, 0.42 + r() * 0.08, 0, i, 0.14); } fog(x, env.t, { color: '140,160,205', alpha: 0.3, y: 900, h: 300, n: 8, speed: 6, seed: 4 }); } },
          { z: 1.5, draw: (x) => beams(x, env.t, [[420, 1330], [660, 1330]], [540, 820], { a: 0.5, spread: 260 }) },
          { z: 1.0, draw: (x) => carRear(x, 540, 1400, 0.85) },
          { z: 0.7, draw: (x) => { const r = mulberry32(9); for (let i = 0; i < 9; i++) { const a = Math.PI * (1.08 + 0.84 * (i / 8)); walker(x, 540 + Math.cos(a) * 640, 1450 - Math.sin(a) * 300, 0.7 + r() * 0.1, 0, i + 30, 0.12); } } },
          { z: 0.55, blur: 4, draw: (x) => fog(x, env.t, { color: '150,170,215', alpha: 0.22, y: 1300, h: 900, n: 9, speed: 8, seed: 11 }) },
        ], cam, env.t);
      },
    },
    { // S17 two minutes; headlights flicker once. Light: red icon, beams through the glass
      start: 'n10', vig: 0.88,
      draw(ctx, env) {
        const cam = camOf(env, 1.05, 1.12, 0, 0, 0, 0);
        const fl = Math.abs(env.lt - 1.1) < 0.12 ? 0.15 : 1;
        composeLayers(ctx, [
          { z: 2.5, draw: (x) => windshieldView(x, env.t, { vpY: 800, flick: fl, people: 1 }) },
          { z: 1.2, draw: (x) => { dashboard(x); battery(x, 540, 1640, 0.8, 0.03, false, env.t); devText(x, '2%', 690, 1640, 60, '#ff4030', { stroke: 'rgba(0,0,0,0)', lw: 0 }); } },
        ], cam, env.t);
      },
    },
    { // S18 the instruction: thumb on the knob, the display dies. Light: amber display until it dies
      start: 'n11', vig: 0.88,
      draw(ctx, env) {
        const off = env.t >= word('n11', 11) ? 1 : 0;
        const press = smooth((env.t - (word('n11', 10) - 0.4)) / 0.6);
        const cam = camOf(env, 1.15, 1.3, 0, 0, 0, 30);
        composeLayers(ctx, [
          { z: 2.5, blur: 12, draw: (x) => cabin(x, env.t, { dim: 0.6 }) },
          { z: 1, draw: (x) => { radioPanel(x, 540, 960, 1.0, { freq: '00.0', on: off ? 0 : 1, bars: 0, t: env.t }); if (!off) glow(x, 540, 960, 520, '255,160,50', 0.2); } },
          { z: 0.8, draw: (x) => { drawHand(x, lerp(1180, 1080, press), lerp(1300, 1010, press), 1.2, { skin: '#6a4c38', rot: -1.3, pose: 'point' }); } },
        ], cam, env.t);
      },
    },
    { // S19 the radio is off; the headlights stay on. Light: headlights only
      start: 'n11+' + 0, lead: 0, vig: 0.85,
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.04, 0, 0, 0, 0);
        composeLayers(ctx, [
          { z: 2.5, draw: (x) => windshieldView(x, env.t, { vpY: 800, people: 0.7 }) },
          { z: 1.2, draw: (x) => { dashboard(x); radioPanel(x, 540, 1640, 0.42, { on: 0, t: env.t }); } },
        ], cam, env.t);
      },
    },
  ];
  // S19 starts when the line reaches "लाइट नहीं"
  shots[shots.length - 1].start = word('n11', 13) - 0.05;
  const CUT = HITS[HITS.length - 1].at; // cut to black on the loudest hit
  shots.push({ start: CUT, vig: 0.8, draw(ctx) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); } });
  return {
    duration: CUT + 1.2,
    shots,
    capY: 1290,
    fadeOut: false,
    noCaptions: [],
    keywords: { n1: ['हेडलाइट'], n2: ['अँधेरे'], n3: ['जगमगाते'], n4: ['पीछे', 'सीट'], n5: ['अकेले', 'ख़ाली'], r1: ['धुंध', 'एफ़एम'], t1: ['सैंतालीस'], r2: ['शीशा'], w1: ['हथेलियों', 'अंदर'], r3: ['हम'], n6: ['नाम'], r4: ['हेडलाइट', 'बंद'], n7: ['ज़ीरो'], t2: ['हम'], n8: ['ख़ाली', 'सीट'], x1: ['लाइट'], n9: ['लोग'], n10: ['दो', 'मिनट'], n11: ['रेडियो', 'लाइट'] },
    hits: HITS.slice(0, -1).map((h) => ({ at: h.at, amt: h.amt, len: h.amt > 0.7 ? 0.8 : 0.5 })), // the last hit is the cut to black itself: no flash, or black reads grey
  };
}
