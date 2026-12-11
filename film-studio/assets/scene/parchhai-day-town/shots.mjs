// Parchhai ka jhooth v3: DAY reel. Bright warm afternoon, long sharp shadows. Lies leave your shadow behind.
import { W, H, composeLayers, fog, glow, dust, ellipse, rrect, poly, fillStroke, radial, linear, lerp, smooth, easeInOut, clamp, noise1, mulberry32, talkAmt, FONT } from '../kit/core.mjs';
import { drawCharacter, drawHand, drawSilhouette, SKIN } from '../kit/chars.mjs';
import { devText, hangingBulb } from '../kit/sets.mjs';

const OUT = '#2a1810';
const ease = easeInOut;
const SHADOW = 'rgba(60,32,24,0.52)';
export function camOf(env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) {
  const p = ease(env.p);
  return { x: lerp(x0, x1, p), y: lerp(y0, y1, p), zoom: lerp(z0, z1, p), shakeX: env.shakeX * 0.5, shakeY: env.shakeY * 0.5 };
}
const txt = (x, s, px, py, size, col = '#2a1810') => devText(x, s, px, py, size, col, { stroke: 'rgba(0,0,0,0)', lw: 0 });

// ---------------- new day assets ----------------
export function daySky(x, { top = '#7fbde8', bot = '#f6e6c0' } = {}) { x.fillStyle = linear(x, 0, -300, 0, 1300, [[0, top], [1, bot]]); x.fillRect(-400, -400, W + 800, H + 800); glow(x, 120, 260, 520, '255,240,190', 0.55); }
export function haveliRow(x, y, { seed = 3, cols = ['#e7c08a', '#d99a7a', '#f0d6a2', '#c9a27c'], h = 520 } = {}) {
  const r = mulberry32(seed); let px = -300;
  while (px < W + 300) {
    const w = 220 + r() * 160, hh = h * (0.7 + r() * 0.5), col = cols[Math.floor(r() * cols.length)];
    rrect(x, px, y - hh, w, hh + 600, 4); fillStroke(x, col, OUT, 5);
    x.fillStyle = 'rgba(120,70,40,0.18)'; x.fillRect(px + w - 26, y - hh, 26, hh + 600);
    for (let k = 0; k < 2; k++) for (let j = 0; j < Math.floor(w / 90); j++) {
      const wx = px + 30 + j * 90, wy = y - hh + 60 + k * 170; if (wy > y - 60) continue;
      x.beginPath(); x.moveTo(wx, wy + 90); x.lineTo(wx, wy + 30); x.quadraticCurveTo(wx + 25, wy, wx + 50, wy + 30); x.lineTo(wx + 50, wy + 90); x.closePath(); fillStroke(x, '#5a3a28', OUT, 4);
      x.fillStyle = 'rgba(255,255,255,0.15)'; x.fillRect(wx, wy + 86, 50, 8);
    }
    x.fillStyle = col; x.fillRect(px - 6, y - hh - 18, w + 12, 18); x.strokeStyle = OUT; x.lineWidth = 4; x.strokeRect(px - 6, y - hh - 18, w + 12, 18);
    px += w;
  }
}
export function ground(x, y, { col = '#dcb985', far = '#e8cfa2' } = {}) { x.fillStyle = linear(x, 0, y, 0, H + 300, [[0, far], [1, col]]); x.fillRect(-400, y, W + 800, H + 600 - y); }
export function laundry(x, t, y = 260) {
  x.strokeStyle = '#3a2a1a'; x.lineWidth = 4; x.beginPath(); x.moveTo(-300, y); x.quadraticCurveTo(540, y + 90, 1400, y - 20); x.stroke();
  const cols = ['#d84a4a', '#f2c84a', '#4a8ad8', '#ffffff', '#5ab070', '#e88ab0'];
  for (let i = 0; i < 9; i++) { const px = -120 + i * 150, py = y + 40 * Math.sin((i / 8) * Math.PI) + 8; const sw = Math.sin(t * 1.5 + i) * 0.05; x.save(); x.translate(px, py); x.rotate(sw); rrect(x, -50, 0, 100, 150 + (i % 3) * 30, 6); fillStroke(x, cols[i % cols.length], OUT, 4); x.restore(); }
}
// shadow of a standing figure on the ground; sun low on the left, shadows fall right
export function castShadow(x, footX, footY, s, { lag = 0, alpha = 1, k = -0.7, d = -0.42, seated = false } = {}) {
  x.save(); x.globalAlpha = alpha; x.translate(footX + lag, footY); x.transform(1, 0, k, d, 0, 0);
  if (seated) { x.fillStyle = SHADOW; ellipse(x, 0, -720 * s, 80 * s, 95 * s); x.fill(); rrect(x, -110 * s, -620 * s, 220 * s, 380 * s, 60 * s); x.fill(); rrect(x, -100 * s, -280 * s, 360 * s, 120 * s, 40 * s); x.fill(); }
  else drawSilhouette(x, 0, -520 * s, s, { color: SHADOW, rim: 'rgba(0,0,0,0)' });
  x.restore();
}
export function legs(x, cx, gy, s, { col = '#3a4a6a', shoe = '#2a1c14', skin = SKIN.brown, skirt = null, step = 0 } = {}) {
  // legs from hip (gy-300s) to feet (gy)
  x.save(); x.translate(cx, gy); x.scale(s, s);
  for (const sd of [-1, 1]) { const st = sd * step * 30; rrect(x, sd * 50 - 32 + st, -300, 64, 290, 26); fillStroke(x, skirt ? skin : col, OUT, 5); ellipse(x, sd * 56 + st + sd * 10, -10, 50, 24); fillStroke(x, shoe, OUT, 5); }
  if (skirt) { poly(x, [[-140, -330], [140, -330], [170, -170], [-170, -170]]); fillStroke(x, skirt, OUT, 5); }
  x.restore();
}
export function fig(x, c, cx, gy, s, o = {}) { // full figure standing at ground y
  legs(x, cx, gy, s, o); drawCharacter(x, c, cx, gy - 1000 * s, s, o.opts || {});
}
export function plaits(x, cx, cy, s, col = '#1d120c') {
  x.save(); x.translate(cx, cy); x.scale(s, s);
  for (const sd of [-1, 1]) { for (let i = 0; i < 6; i++) { ellipse(x, sd * (104 + i * 2), 40 + i * 36, 26 - i * 1.5, 22); fillStroke(x, col, OUT, 4); } rrect(x, sd * 116 - 14, 250, 28, 18, 6); fillStroke(x, '#e84a6a', OUT, 3); }
  x.restore();
}
export const chhavi = (o = {}) => ({ hair: 'braid', skin: SKIN.light, clothes: '#9cc8e8', blush: true, eyes: { size: 1.08 }, mouth: 'neutral', ...o });
export const bhalla = (o = {}) => ({ hair: 'bald_white', skin: SKIN.old, clothes: '#f4f2ea', glasses: '#4a3020', mustache: 'thin', mouth: 'smile', eyes: { lids: 0.15 }, blush: false, ...o });
export const mummy = (o = {}) => ({ hair: 'braid', skin: SKIN.brown, type: 'saree', clothes: '#b8402a', pallu: '#e0703a', border: '#f0c040', sindoor: true, bindi: '#c0141a', mouth: 'neutral', ...o });
export function drawChhavi(x, c, cx, cy, s, opts) { plaits(x, cx, cy, s); drawCharacter(x, chhavi(c), cx, cy, s, opts); }
export function coat(x, cx, cy, s) { // doctor's coat lapels + stethoscope over drawCharacter body
  x.save(); x.translate(cx, cy); x.scale(s, s);
  for (const sd of [-1, 1]) { poly(x, [[sd * 20, 150], [sd * 120, 200], [sd * 70, 420]]); fillStroke(x, '#e6e4dc', OUT, 4); }
  x.strokeStyle = '#2a2a30'; x.lineWidth = 9; x.beginPath(); x.moveTo(-60, 160); x.quadraticCurveTo(-80, 330, 0, 360); x.quadraticCurveTo(80, 330, 60, 160); x.stroke();
  ellipse(x, 0, 370, 22, 22); fillStroke(x, '#b8bcc4', OUT, 4);
  x.restore();
}
export function doorway(x, cx, gy, w, h, { col = '#6a3f22', inside = '#3a2418' } = {}) { rrect(x, cx - w / 2 - 30, gy - h - 30, w + 60, h + 30, 6); fillStroke(x, col, OUT, 6); x.fillStyle = inside; x.fillRect(cx - w / 2, gy - h, w, h); }
export function chalkPrint(x, px, py, s, a = 1) { // faint chalk-like footprint of a shadow
  x.save(); x.translate(px, py); x.scale(s, s); x.globalAlpha = a;
  x.fillStyle = 'rgba(90,70,80,0.30)'; ellipse(x, 0, 0, 60, 24); x.fill(); ellipse(x, 30, -14, 40, 16); x.fill();
  x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 3; x.setLineDash([8, 6]); ellipse(x, 0, 0, 64, 27); x.stroke(); x.setLineDash([]);
  x.restore();
}
export function sunWash(x, a = 0.12) { x.save(); x.globalCompositeOperation = 'soft-light'; x.fillStyle = `rgba(255,200,120,${a})`; x.fillRect(-400, -400, W + 800, H + 800); x.restore(); }

export default function spec(tl) {
  const L = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
  const word = (id, i) => { const ws = tl.words.filter((w) => w.line_id === id); return ws[Math.min(i, ws.length - 1)].start_s; };
  const END = L.n27.end_s;
  const talk = (id, t) => talkAmt(tl, id, t);
  const mouthOf = (id, t, rest = 'smile') => { const m = talk(id, t); return m > 0.05 ? { mouth: 'talk', mouthOpen: m } : { mouth: rest }; };

  const galiBack = (x) => { daySky(x); haveliRow(x, 1060, { seed: 7 }); };
  const shots = [
    { // P1 the rule: a man lies to the shopkeeper; his shadow stays a step behind, snaps back on the truth
      start: 0,
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.12, -20, 20, 40, -40);
        const back = smooth((env.t - word('n2', 0)) / 0.8); const lag = lerp(-330, 0, back);
        const m = clamp(talk('n1', env.t) * 0.8);
        composeLayers(ctx, [
          { z: 5, draw: (x) => daySky(x) },
          { z: 2.6, draw: (x) => { haveliRow(x, 1060, { seed: 7 }); } },
          { z: 1.6, draw: (x) => { ground(x, 1060); rrect(x, 600, 700, 420, 380, 6); fillStroke(x, '#c8783a', OUT, 6); x.fillStyle = '#7a4a28'; x.fillRect(620, 760, 380, 260); txt(x, 'किराना', 810, 730, 44, '#fff3d0'); for (let i = 0; i < 6; i++) { rrect(x, 640 + i * 60, 800, 46, 70, 6); fillStroke(x, ['#e8c040', '#d85a3a', '#5aa0d8'][i % 3], OUT, 3); } } },
          { z: 1.0, draw: (x) => { castShadow(x, 360, 1500, 0.62, { lag }); castShadow(x, 820, 1440, 0.5); fig(x, { hair: 'short', skin: SKIN.brown, clothes: '#e8e0c8', mustache: 'thin', mustacheColor: '#1d120c', mouth: m > 0.05 ? 'talk' : 'smile', mouthOpen: m, eyes: { lookX: 0.6 }, headRot: back > 0.1 && back < 0.9 ? 0.12 * Math.sin(back * Math.PI) : 0 }, 360, 1500, 0.62, { col: '#6a5a4a' }); fig(x, { hair: 'bald_white', skin: SKIN.old, clothes: '#f0c860', mouth: 'neutral', eyes: { lookX: -0.6, lids: 0.3 } }, 820, 1440, 0.5, { col: '#5a4a3a' }); } },
          { z: 0.55, blur: 6, draw: (x) => laundry(x, env.t, 200) },
        ], cam, env.t);
        sunWash(ctx);
      },
    },
    { // P2 rishta in the sun; auntie checks the boy's shadow
      start: 'n3',
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.08, 30, -30, 0, -20);
        const bend = smooth((env.t - word('n3', 9)) / 1.0);
        composeLayers(ctx, [
          { z: 4, draw: (x) => { daySky(x); haveliRow(x, 980, { seed: 11, cols: ['#f0d6a2', '#e7c08a'] }); } },
          { z: 1.8, draw: (x) => { ground(x, 980, { col: '#d9b27a', far: '#ecd2a0' }); x.strokeStyle = 'rgba(120,80,50,0.35)'; x.lineWidth = 3; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(-200, 1100 + i * 110); x.lineTo(1300, 1100 + i * 110); x.stroke(); } } },
          { z: 1.0, draw: (x) => {
            castShadow(x, 260, 1560, 0.52); castShadow(x, 430, 1580, 0.5); castShadow(x, 760, 1560, 0.55);
            fig(x, { hair: 'short', skin: SKIN.brown, clothes: '#f2f0e6', mouth: 'smile', eyes: {}, mustache: 'thin', mustacheColor: '#1d120c' }, 260, 1560, 0.52, { col: '#f2f0e6' });
            fig(x, { hair: 'short', skin: SKIN.light, clothes: '#e86a3a', mouth: 'smile', eyes: { lookX: 0.3 } }, 430, 1580, 0.5, { col: '#2a2a3a' });
            const ax = 760, ay = 1560; fig(x, mummy({ clothes: '#4a8a5a', pallu: '#7ac08a', mouth: 'frown', brows: 'raised', eyes: { lookY: 0.8, lookX: -0.8, size: 1.1 } }), ax, ay, 0.55, { col: '#4a8a5a', opts: { rot: -0.25 * bend } });
            glow(x, 560, 1700, 160, '255,250,220', 0.25 * bend);
          } },
          { z: 0.6, blur: 8, draw: (x) => { x.fillStyle = '#8a5a2a'; x.fillRect(-200, -300, 260, 2600); glow(x, -40, 800, 300, '255,230,180', 0.25); } },
        ], cam, env.t);
        sunWash(ctx, 0.16);
      },
    },
    { // P3 neta speaks only at night, under one bulb
      start: 'n4', vig: 0.86,
      draw(ctx, env) {
        const cam = camOf(env, 1.05, 1.15, 0, 0, 0, 30);
        const m = clamp(0.4 + 0.6 * Math.abs(Math.sin(env.t * 7)));
        composeLayers(ctx, [
          { z: 4, draw: (x) => { x.fillStyle = '#1a1830'; x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 2, draw: (x) => { rrect(x, 80, 1050, 920, 140, 8); fillStroke(x, '#e8a040', OUT, 6); x.fillStyle = '#ff9a40'; for (let i = 0; i < 12; i++) { ellipse(x, 120 + i * 76, 1060, 30, 22); x.fill(); } } },
          { z: 1.6, draw: (x) => { hangingBulb(x, 540, 300, env.t, { on: 1 }); glow(x, 540, 360, 700, '255,200,120', 0.5); drawCharacter(x, { hair: 'short', skin: SKIN.brown, clothes: '#f6f4ec', mouth: 'talk', mouthOpen: m, eyes: { lookX: 0.2 }, mustache: 'bushy', mustacheColor: '#1d120c', brows: 'raised', blush: false }, 540, 640, 0.8); drawHand(x, 700, 820, 0.8, { rot: 0.3, pose: 'point' }); } },
          { z: 0.7, draw: (x) => { const r = mulberry32(4); for (let i = 0; i < 14; i++) { const px = -60 + i * 90 + r() * 20, py = 1500 + (i % 2) * 90; ellipse(x, px, py, 70, 80); x.fillStyle = '#120f1e'; x.fill(); x.strokeStyle = 'rgba(255,190,110,0.5)'; x.lineWidth = 4; x.beginPath(); x.arc(px, py, 72, -2.6, -0.5); x.stroke(); } } },
        ], cam, env.t);
      },
    },
    { // P4 kids measure the gap between a man and his shadow with a tailor's tape
      start: 'n5',
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.1, -30, 30, 0, -40);
        const pull = smooth((env.t - word('n5', 4)) / 1.4);
        composeLayers(ctx, [
          { z: 4, draw: (x) => galiBack(x) },
          { z: 1.8, draw: (x) => ground(x, 1060) },
          { z: 1.0, draw: (x) => {
            castShadow(x, 300, 1460, 0.55, { lag: 380 });
            fig(x, { hair: 'curly', skin: SKIN.brown, clothes: '#7a5aa8', mouth: 'frown', eyes: { lookX: 0.8, lookY: 0.5 }, sweat: [[70, -50, 1]] }, 300, 1460, 0.55, { col: '#3a3a4a' });
            x.strokeStyle = '#f2d23a'; x.lineWidth = 16; x.beginPath(); x.moveTo(330, 1640); x.lineTo(lerp(330, 760, pull), 1640); x.stroke();
            x.fillStyle = OUT; for (let i = 0; i < 24 * pull; i++) x.fillRect(340 + i * 18, 1632, 3, 16);
            castShadow(x, 360, 1700, 0.34); castShadow(x, 790, 1700, 0.34);
            fig(x, { hair: 'short', skin: SKIN.light, clothes: '#e85a4a', mouth: 'open', mouthOpen: 0.5, eyes: { size: 1.1, lookX: 0.6 } }, 360, 1720, 0.34, { col: '#3a5a8a' });
            fig(x, chhavi({ hair: 'short', clothes: '#f2c84a', mouth: 'smile', eyes: { lookX: -0.6 } }), 790, 1720, 0.34, { col: '#5a3a2a' });
          } },
          { z: 0.55, blur: 7, draw: (x) => laundry(x, env.t, 160) },
        ], cam, env.t);
        sunWash(ctx);
      },
    },
    { // P5 school gate, picnic bus in the sun; Chhavi waves from the verandah shade
      start: 'n6',
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.12, 40, 120, 0, -20);
        const hop = Math.abs(Math.sin(env.t * 4));
        composeLayers(ctx, [
          { z: 4, draw: (x) => { daySky(x); x.fillStyle = '#6aa04a'; for (let i = 0; i < 8; i++) { ellipse(x, i * 160, 940, 140, 90); x.fill(); } } },
          { z: 2.2, draw: (x) => { ground(x, 1000, { col: '#d9b27a', far: '#e9cf9c' }); rrect(x, -40, 760, 760, 360, 40); fillStroke(x, '#f2c230', OUT, 7); for (let i = 0; i < 5; i++) { rrect(x, 0 + i * 140, 800, 110, 110, 12); fillStroke(x, '#cfe8f8', OUT, 5); } txt(x, 'स्कूल बस', 360, 960, 60, '#2a1810'); for (const wx of [120, 560]) { ellipse(x, wx, 1120, 60, 60); fillStroke(x, '#222', OUT, 6); } for (let i = 0; i < 4; i++) drawCharacter(x, { hair: i % 2 ? 'braid' : 'short', skin: SKIN.light, clothes: '#9cc8e8', mouth: 'smile', eyes: {} }, 60 + i * 140, 870 - hop * 6 * (i % 2), 0.32); } },
          { z: 1.2, draw: (x) => { x.fillStyle = '#b07848'; x.fillRect(720, 520, 520, 1500); x.fillStyle = 'rgba(40,25,20,0.45)'; x.fillRect(720, 520, 520, 1500); x.fillStyle = '#e8d8b8'; for (const px of [740, 1060]) x.fillRect(px, 520, 40, 1500); rrect(x, 700, 470, 600, 60, 4); fillStroke(x, '#c88a58', OUT, 5);
            const wave = Math.sin(env.t * 6) * 0.3; drawChhavi(x, { mouth: 'smile', eyes: { lookX: -0.7 }, lightDir: 1 }, 920, 1100, 0.6); x.save(); x.fillStyle = 'rgba(30,20,30,0.25)'; x.fillRect(820, 1000, 260, 700); x.restore(); drawHand(x, 1020, 1000, 0.5, { skin: SKIN.light, rot: 0.3 + wave }); } },
          { z: 0.6, blur: 8, draw: (x) => { x.strokeStyle = '#2a2a2a'; x.lineWidth = 14; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(-100 + i * 70, 1250); x.lineTo(-100 + i * 70, 2100); x.stroke(); } x.beginPath(); x.moveTo(-200, 1300); x.lineTo(320, 1300); x.stroke(); } },
        ], cam, env.t);
        sunWash(ctx);
      },
    },
    { // P6 the skipping rope lands in the sun; she doesn't step out. Mummy at the kitchen window
      start: 'n7',
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.1, 0, -30, 0, 0);
        const ropeA = smooth((env.lt - 0.4) / 0.8);
        composeLayers(ctx, [
          { z: 3.2, draw: (x) => { daySky(x); x.fillStyle = '#e7c08a'; x.fillRect(-300, 300, W + 600, 900); rrect(x, 640, 420, 300, 260, 10); fillStroke(x, '#6a3f22', OUT, 6); x.fillStyle = '#3a2418'; x.fillRect(660, 440, 260, 220); drawCharacter(x, mummy({ mouth: 'frown', eyes: { lookX: -0.6, lookY: 0.5 }, brows: 'worried' }), 790, 560, 0.42); x.fillStyle = '#6a3f22'; x.fillRect(640, 600, 300, 80); } },
          { z: 1.6, draw: (x) => { ground(x, 1150, { col: '#e3c290', far: '#efd6a6' }); x.fillStyle = 'rgba(60,35,25,0.42)'; poly(x, [[-300, 1150], [420, 1150], [300, 2200], [-300, 2200]]); x.fill(); } },
          { z: 1.0, draw: (x) => { x.strokeStyle = '#d84a6a'; x.lineWidth = 10; x.beginPath(); x.moveTo(lerp(250, 520, ropeA), lerp(1300, 1560, ropeA)); x.quadraticCurveTo(700, 1500 + 80 * ropeA, 880, lerp(1400, 1620, ropeA)); x.stroke(); for (const [hx, hy] of [[lerp(250, 520, ropeA), lerp(1300, 1560, ropeA)], [880, lerp(1400, 1620, ropeA)]]) { rrect(x, hx - 14, hy - 40, 28, 80, 10); fillStroke(x, '#f2c84a', OUT, 4); } } },
          { z: 0.9, draw: (x) => { fig(x, chhavi({ mouth: 'frown', eyes: { lookX: 0.8, lookY: 0.4 }, brows: 'worried', lightDir: 1 }), 170, 1700, 0.58, { col: '#9cc8e8', skirt: '#2a4a7a' }); plaits(x, 170, 1700 - 580, 0.58); x.fillStyle = 'rgba(40,25,30,0.25)'; x.fillRect(-100, 900, 500, 900); } },
          { z: 0.55, blur: 9, draw: (x) => { x.fillStyle = '#7a4a28'; x.fillRect(-300, -300, 300, 2600); x.fillRect(-300, -300, W + 600, 220); } },
        ], cam, env.t);
        sunWash(ctx);
      },
    },
    { // P7 the class photo: everyone in the sun, Chhavi in the verandah shade at the edge
      start: 'n8',
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.35, 0, 230, 0, -40);
        composeLayers(ctx, [
          { z: 3, blur: 10, draw: (x) => { x.fillStyle = '#c89a6a'; x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1, draw: (x) => {
            x.save(); x.translate(540, 900); x.rotate(-0.02);
            rrect(x, -470, -360, 940, 720, 8); fillStroke(x, '#fbf6ea', OUT, 6);
            x.save(); x.beginPath(); x.rect(-440, -330, 880, 600); x.clip();
            daySky(x); x.translate(-540, -900); x.fillStyle = '#e7c08a'; x.fillRect(0, 700, 1080, 600); ground(x, 1000);
            for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) drawCharacter(x, { hair: (i + r) % 2 ? 'braid' : 'short', skin: [SKIN.light, SKIN.brown][(i + r) % 2], clothes: '#9cc8e8', mouth: 'smile', eyes: {}, life: 0 }, 160 + i * 120, 840 + r * 150, 0.32);
            x.fillStyle = 'rgba(40,25,30,0.5)'; x.fillRect(840, 600, 260, 700); x.fillStyle = '#e8d8b8'; x.fillRect(840, 600, 20, 700);
            plaits(x, 915, 900, 0.32); drawCharacter(x, chhavi({ mouth: 'neutral', life: 0 }), 915, 900, 0.32); x.fillStyle = 'rgba(40,25,30,0.3)'; x.fillRect(860, 800, 200, 400);
            x.restore();
            txt(x, 'कक्षा 6 — 2026', 0, 320, 36, '#5a3a28');
            x.restore();
          } },
          { z: 0.7, blur: 6, draw: (x) => { glow(x, 160, 300, 400, '255,240,200', 0.25); } },
        ], cam, env.t);
      },
    },
    { // P8 Dr. Bhalla in his sunny clinic doorway. No shadow anywhere near him
      start: 'n9',
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.12, 0, 0, 0, -60);
        composeLayers(ctx, [
          { z: 4, draw: (x) => galiBack(x) },
          { z: 1.8, draw: (x) => { ground(x, 1300); x.fillStyle = '#e9d0a0'; x.fillRect(120, 400, 840, 900); txt(x, 'डॉ. भल्ला — बच्चों के डॉक्टर', 540, 470, 46, '#1a4a8a'); doorway(x, 540, 1300, 420, 700); } },
          { z: 1.0, draw: (x) => { fig(x, bhalla({ eyes: { lids: 0.15, lookX: 0.1 } }), 540, 1330, 0.66, { col: '#4a4a5a' }); coat(x, 540, 1330 - 660, 0.66); } },
          { z: 0.6, blur: 8, draw: (x) => { x.fillStyle = '#5a8a3a'; for (let i = 0; i < 6; i++) { ellipse(x, 980 + (i % 2) * 60, 1500 + i * 70, 120, 70); x.fill(); } rrect(x, 900, 1600, 220, 400, 20); fillStroke(x, '#b8643a', OUT, 6); } },
        ], cam, env.t);
        sunWash(ctx);
      },
    },
    { // P9 "बस चींटी काटेगी": a crying kid gets a lollipop
      start: 'n11',
      draw(ctx, env) {
        const cam = camOf(env, 1.1, 1.22, 0, 0, -60, -100);
        const mo = mouthOf('d1', env.t);
        composeLayers(ctx, [
          { z: 3, blur: 6, draw: (x) => { x.fillStyle = '#e9d0a0'; x.fillRect(-300, -300, W + 600, H + 600); x.fillStyle = '#3a2418'; x.fillRect(330, 300, 420, 1100); } },
          { z: 1.0, draw: (x) => { drawCharacter(x, bhalla({ ...mo, eyes: { lids: 0.2, lookX: 0.5, lookY: 0.4 } }), 420, 700, 0.95); coat(x, 420, 700, 0.95); } },
          { z: 0.8, draw: (x) => { drawCharacter(x, { hair: 'short', skin: SKIN.light, clothes: '#e8603a', mouth: env.t > word('d1', 3) ? 'smile' : 'open', mouthOpen: 0.6, eyes: { lookX: -0.6, mode: env.t > word('d1', 3) ? undefined : 'scared' }, brows: 'worried', sweat: [[-50, 20, 0.8]] }, 830, 1420, 0.7); const lx = 700, ly = 1320; x.strokeStyle = '#f4f0e6'; x.lineWidth = 8; x.beginPath(); x.moveTo(lx, ly + 120); x.lineTo(lx, ly); x.stroke(); ellipse(x, lx, ly - 40, 50, 50); fillStroke(x, '#e84a8a', OUT, 5); x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.arc(lx, ly - 40, 26, 0, 5); x.stroke(); } },
          { z: 0.55, blur: 10, draw: (x) => { x.fillStyle = '#6a3f22'; x.fillRect(-300, -300, 330, 2600); } },
        ], cam, env.t);
        sunWash(ctx);
      },
    },
    { // P10 the lane behind him, all the way to the town's edge: no shadow anywhere
      start: 'n12',
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.3, 0, 0, 200, -100);
        composeLayers(ctx, [
          { z: 6, draw: (x) => { daySky(x); haveliRow(x, 820, { seed: 21, h: 260 }); } },
          { z: 3, draw: (x) => { ground(x, 820); poly(x, [[500, 820], [580, 820], [1400, 2200], [-320, 2200]]); x.fillStyle = '#e6c896'; x.fill(); } },
          { z: 1.5, draw: (x) => { for (let i = 0; i < 4; i++) { const s = 0.15 + i * 0.08, px = i % 2 ? 300 - i * 40 : 760 + i * 40, py = 900 + i * 160; castShadow(x, px, py, s); fig(x, { hair: i % 2 ? 'short' : 'braid', skin: SKIN.brown, clothes: ['#d85a3a', '#5aa0d8', '#f2c84a', '#7a5aa8'][i], mouth: 'neutral', eyes: {} }, px, py, s); } } },
          { z: 0.6, blur: 8, draw: (x) => laundry(x, env.t, 120) },
        ], cam, env.t);
        sunWash(ctx);
      },
    },
    { // P11 the prescription on the fridge: "धूप से बचें". Her suspicion
      start: 'n13',
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.1, 0, -40, 0, 0);
        composeLayers(ctx, [
          { z: 3, blur: 4, draw: (x) => { x.fillStyle = '#e8d4b0'; x.fillRect(-300, -300, W + 600, H + 600); rrect(x, -60, 100, 260, 380, 10); fillStroke(x, '#cfe8f8', OUT, 5); glow(x, 70, 290, 400, '255,240,200', 0.4); } },
          { z: 1.6, draw: (x) => { rrect(x, 420, 200, 700, 1800, 30); fillStroke(x, '#e8eef0', OUT, 7); x.fillStyle = '#c8d0d4'; x.fillRect(420, 900, 700, 10); rrect(x, 520, 420, 380, 460, 6); fillStroke(x, '#fffdf4', OUT, 4); txt(x, 'डॉ. भल्ला', 710, 470, 40, '#1a4a8a'); txt(x, 'छवि, 12 साल', 690, 540, 34, '#333'); txt(x, 'धूप से बचें', 710, 650, 54, '#c02020'); x.strokeStyle = '#1a4a8a'; x.lineWidth = 3; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(560, 730 + i * 40); x.lineTo(860 - i * 50, 730 + i * 40); x.stroke(); } ellipse(x, 710, 400, 26, 26); fillStroke(x, '#e84a4a', OUT, 4); } },
          { z: 0.9, draw: (x) => { drawChhavi(x, { mouth: 'frown', brows: 'angry', eyes: { lookX: 0.9, lookY: -0.3, lids: 0.25 } }, 240, 1020, 0.95); } },
        ], cam, env.t);
        sunWash(ctx, 0.08);
      },
    },
    { // P12 she decides: "मैं उनका झूठ पकड़ूँगी"
      start: 'n14',
      draw(ctx, env) {
        const cam = camOf(env, 1.15, 1.3, 0, 0, -80, -120);
        composeLayers(ctx, [
          { z: 3, blur: 10, draw: (x) => { x.fillStyle = '#b07848'; x.fillRect(-300, -300, W + 600, H + 600); x.fillStyle = 'rgba(40,25,30,0.4)'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 980, 400, 600, '255,230,170', 0.45); } },
          { z: 1.0, draw: (x) => { drawChhavi(x, { mouth: 'frown', brows: 'angry', eyes: { lookX: 0.3, size: 1.1 }, lightDir: -1 }, 540, 860, 1.25); } },
          { z: 0.6, blur: 8, draw: (x) => { x.fillStyle = '#e8d8b8'; x.fillRect(900, -300, 300, 2600); } },
        ], cam, env.t);
      },
    },
    { // P13 Sunday: faint chalk prints of a shadow down the road; she follows
      start: 'n15',
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.15, 0, 0, 100, -40);
        const walk = env.p;
        composeLayers(ctx, [
          { z: 5, draw: (x) => { daySky(x); haveliRow(x, 760, { seed: 31, h: 320 }); } },
          { z: 2.4, draw: (x) => { ground(x, 760); poly(x, [[470, 760], [610, 760], [1300, 2200], [-220, 2200]]); x.fillStyle = '#e8cc98'; x.fill(); for (let i = 0; i < 9; i++) { const u = i / 8; chalkPrint(x, lerp(560, 400 + (i % 2) * 300, u), lerp(800, 1900, u * u), lerp(0.25, 1.6, u * u), 0.9); } } },
          { z: 1.0, draw: (x) => { const gy = lerp(1500, 1380, walk); castShadow(x, 640, gy, 0.6); fig(x, chhavi({ mouth: 'neutral', brows: 'angry', eyes: { lookY: 0.7, lookX: -0.3 } }), 640, gy, 0.6, { col: '#9cc8e8', skirt: '#2a4a7a', step: Math.sin(env.t * 6) }); plaits(x, 640, gy - 600, 0.6); rrect(x, 720, gy - 560, 110, 200, 24); fillStroke(x, '#d84a3a', OUT, 5); } },
          { z: 0.55, blur: 8, draw: (x) => laundry(x, env.t, 140) },
        ], cam, env.t);
        sunWash(ctx);
      },
    },
    { // P14 halwai: a print beside the jalebi kadhai. "मैं मीठा नहीं खाता"
      start: 'n16',
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.12, 40, -20, 0, 40);
        composeLayers(ctx, [
          { z: 3.5, draw: (x) => { x.fillStyle = '#d88a3a'; x.fillRect(-300, -300, W + 600, H + 600); txt(x, 'गुप्ता मिष्ठान भंडार', 540, 380, 64, '#fff3d0'); x.fillStyle = '#7a3a1a'; x.fillRect(-300, 460, W + 600, 30); for (let i = 0; i < 6; i++) { rrect(x, 60 + i * 170, 560, 140, 220, 10); fillStroke(x, '#f4e8c8', OUT, 4); for (let k = 0; k < 4; k++) { ellipse(x, 130 + i * 170, 620 + k * 40, 40, 14); x.fillStyle = ['#f2c84a', '#e88a3a', '#f4f0e0'][i % 3]; x.fill(); } } } },
          { z: 1.6, draw: (x) => { ground(x, 1300, { col: '#c89a68', far: '#d8ae78' }); ellipse(x, 420, 1260, 300, 90); fillStroke(x, '#3a3a40', OUT, 7); ellipse(x, 420, 1240, 260, 60); x.fillStyle = '#c87a28'; x.fill(); x.strokeStyle = '#f29a20'; x.lineWidth = 12; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(320 + i * 50, 1240, 26, 0, Math.PI * 1.8); x.stroke(); } glow(x, 420, 1300, 300, '255,140,40', 0.3); for (let i = 0; i < 4; i++) { x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 8; x.beginPath(); x.moveTo(380 + i * 30, 1180); x.quadraticCurveTo(360 + i * 30 + Math.sin(env.t * 2 + i) * 30, 1040, 400 + i * 30, 900); x.stroke(); } } },
          { z: 1.0, draw: (x) => { chalkPrint(x, 800, 1480, 1.4, 0.95); glow(x, 800, 1480, 160, '255,255,255', 0.12 + 0.08 * Math.sin(env.t * 3)); } },
          { z: 0.6, blur: 8, draw: (x) => { x.fillStyle = '#5a2a10'; x.fillRect(-300, 1700, W + 600, 600); } },
        ], cam, env.t);
        sunWash(ctx, 0.1);
      },
    },
    { // P15 optician: a print below the eye chart. "मुझे सब साफ़ दिखता है"
      start: 'n17',
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.1, -30, 20, 0, 30);
        composeLayers(ctx, [
          { z: 3.2, draw: (x) => { x.fillStyle = '#cfe0e8'; x.fillRect(-300, -300, W + 600, H + 600); txt(x, 'शर्मा ऑप्टिकल्स', 540, 300, 60, '#1a4a8a'); rrect(x, 300, 420, 480, 700, 8); fillStroke(x, '#fffdf6', OUT, 5); ['E', 'F P', 'T O Z', 'L P E D', 'P E C F D', 'E D F C Z P'].forEach((r, i) => { x.fillStyle = '#111'; x.font = `bold ${120 - i * 18}px sans-serif`; x.textAlign = 'center'; x.fillText(r, 540, 540 + i * 100); }); } },
          { z: 1.6, draw: (x) => { ground(x, 1350, { col: '#b8c8cc', far: '#c8d6da' }); for (let i = 0; i < 4; i++) { ellipse(x, 160 + i * 250, 1300, 60, 28); x.strokeStyle = '#3a2a1a'; x.lineWidth = 8; x.stroke(); ellipse(x, 260 + i * 250, 1300, 60, 28); x.stroke(); } } },
          { z: 1.0, draw: (x) => { chalkPrint(x, 560, 1520, 1.5, 0.95); } },
          { z: 0.6, blur: 8, draw: (x) => { x.fillStyle = '#7a8a90'; x.fillRect(800, -300, 500, 2600); } },
        ], cam, env.t);
        sunWash(ctx, 0.08);
      },
    },
    { // P16 the prints cross the canal bridge to the town's edge; mustard fields
      start: 'n18',
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.15, -60, 60, 60, -40);
        composeLayers(ctx, [
          { z: 6, draw: (x) => { daySky(x, { top: '#8ccaf0', bot: '#fff0c8' }); } },
          { z: 3.5, draw: (x) => { x.fillStyle = '#e8c830'; x.fillRect(-300, 820, W + 600, 400); const r = mulberry32(8); for (let i = 0; i < 300; i++) { x.fillStyle = r() > 0.5 ? '#f2d83a' : '#7aa03a'; ellipse(x, r() * 1600 - 260, 830 + r() * 380, 8, 6); x.fill(); } } },
          { z: 2.0, draw: (x) => { x.fillStyle = '#4a8ab8'; x.fillRect(-300, 1200, W + 600, 300); x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 4; for (let i = 0; i < 8; i++) { const yy = 1240 + i * 30; x.beginPath(); x.moveTo(-300 + ((env.t * 40 + i * 90) % 300), yy); x.lineTo(-200 + ((env.t * 40 + i * 90) % 300) + 200, yy); x.stroke(); } rrect(x, -300, 1120, W + 600, 90, 4); fillStroke(x, '#c8b090', OUT, 6); for (let i = 0; i < 12; i++) { x.fillStyle = '#a8906a'; x.fillRect(-260 + i * 140, 1060, 26, 70); } x.fillRect(-300, 1050, W + 600, 20); ground(x, 1500, { col: '#d8b47e', far: '#e2c08c' }); } },
          { z: 1.0, draw: (x) => { for (let i = 0; i < 7; i++) chalkPrint(x, 120 + i * 150, 1160 - (i % 2) * 14, 0.5, 0.9); } },
          { z: 0.55, blur: 9, draw: (x) => { x.fillStyle = '#5a8a2a'; for (let i = 0; i < 8; i++) { ellipse(x, -40 + i * 160, 1900, 150, 120); x.fill(); } } },
        ], cam, env.t);
        sunWash(ctx);
      },
    },
    { // P17 government hospital: pale green walls, children's ward, an iron bench in a patch of sun
      start: 'n19',
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.12, 0, 0, 0, 40);
        composeLayers(ctx, [
          { z: 4, draw: (x) => { x.fillStyle = '#bcd8c0'; x.fillRect(-300, -300, W + 600, H + 600); x.fillStyle = '#8ab090'; x.fillRect(-300, 1100, W + 600, 30); rrect(x, 230, 300, 620, 160, 8); fillStroke(x, '#1a5a3a', OUT, 5); txt(x, 'बाल रोग वार्ड', 540, 380, 70, '#ffffff'); for (const dx of [80, 860]) { rrect(x, dx, 560, 160, 540, 6); fillStroke(x, '#6a8a70', OUT, 5); } } },
          { z: 2.0, draw: (x) => { x.fillStyle = '#d8d4c4'; x.fillRect(-300, 1120, W + 600, 1200); x.save(); x.globalCompositeOperation = 'screen'; x.fillStyle = 'rgba(255,240,190,0.55)'; poly(x, [[200, 1150], [760, 1150], [980, 1700], [80, 1700]]); x.fill(); x.restore(); } },
          { z: 1.0, draw: (x) => { benchAt(x, 540, 1420, 1.0); } },
          { z: 0.6, blur: 8, draw: (x) => { x.fillStyle = '#9ab89e'; x.fillRect(-300, -300, 260, 2600); x.fillRect(W + 40, -300, 300, 2600); } },
        ], cam, env.t);
        sunWash(ctx, 0.08);
      },
    },
    { // P18 on the bench: a seated adult shadow with no body, cradling a tiny bundle. Slow push-in
      start: 'n20', vig: 0.82,
      draw(ctx, env) {
        const cam = camOf(env, 1.15, 1.6, 0, 0, 120, 180);
        const show = smooth((env.t - word('n20', 2)) / 1.4);
        composeLayers(ctx, [
          { z: 4, draw: (x) => { x.fillStyle = '#bcd8c0'; x.fillRect(-300, -300, W + 600, H + 600); x.fillStyle = '#8ab090'; x.fillRect(-300, 1100, W + 600, 30); } },
          { z: 2.0, draw: (x) => { x.fillStyle = '#d8d4c4'; x.fillRect(-300, 1120, W + 600, 1200); x.save(); x.globalCompositeOperation = 'screen'; x.fillStyle = 'rgba(255,240,190,0.55)'; poly(x, [[200, 1150], [760, 1150], [980, 1700], [80, 1700]]); x.fill(); x.restore(); } },
          { z: 1.0, draw: (x) => { benchAt(x, 540, 1420, 1.0); x.save(); x.globalAlpha = show; seatedShadow(x, 520, 1330, env.t); x.restore(); } },
        ], cam, env.t);
      },
    },
    { // P19 clinic, late golden light: Dr. Bhalla at his desk, glasses off, eyes wet; Chhavi in the doorway
      start: 'n22',
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.1, 0, 30, 0, 0);
        const m = talk('c1', env.t);
        composeLayers(ctx, [
          { z: 3.5, draw: (x) => { x.fillStyle = '#c8a068'; x.fillRect(-300, -300, W + 600, H + 600); rrect(x, 640, 260, 360, 420, 10); fillStroke(x, '#ffe8b0', OUT, 6); glow(x, 820, 470, 700, '255,190,90', 0.55); x.fillStyle = 'rgba(255,200,110,0.35)'; poly(x, [[640, 680], [1000, 680], [700, 1700], [100, 1700]]); x.fill(); } },
          { z: 1.6, draw: (x) => { drawCharacter(x, bhalla({ glasses: null, mouth: 'frown', eyes: { lids: 0.4, lookY: 0.5, lookX: -0.3 }, brows: 'worried', sweat: [[-40, 30, 0.6], [40, 30, 0.6]] }), 680, 940, 0.62); coat(x, 680, 940, 0.62); rrect(x, 300, 1260, 760, 60, 6); fillStroke(x, '#7a4a28', OUT, 6); x.fillStyle = '#6a3f22'; x.fillRect(340, 1320, 680, 500); ellipse(x, 560, 1250, 60, 16); x.strokeStyle = '#4a3020'; x.lineWidth = 7; x.stroke(); ellipse(x, 640, 1250, 60, 16); x.stroke(); } },
          { z: 0.8, draw: (x) => { x.fillStyle = '#4a2a14'; x.fillRect(-300, -300, 400, 2600); x.fillStyle = '#ffeec8'; x.fillRect(100, 300, 40, 1800); drawChhavi(x, { mouth: m > 0.05 ? 'talk' : 'neutral', mouthOpen: m, eyes: { lookX: 0.8 }, lightDir: 1 }, 190, 1010, 0.75); } },
        ], cam, env.t);
      },
    },
    { // P20 close on Dr. Bhalla: the confession
      start: 'd4', vig: 0.84,
      draw(ctx, env) {
        const cam = camOf(env, 1.2, 1.38, 40, 60, -120, -160);
        const id = env.t < L.d5.start_s - 0.2 ? 'd4' : 'd5';
        const mo = mouthOf(id, env.t, 'frown');
        composeLayers(ctx, [
          { z: 3, blur: 12, draw: (x) => { x.fillStyle = '#b88a58'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 900, 400, 600, '255,190,90', 0.6); } },
          { z: 1.0, draw: (x) => { drawCharacter(x, bhalla({ glasses: null, ...mo, eyes: { lids: 0.45, lookY: 0.3, lookX: -0.5 }, brows: 'worried', life: 0.6 }), 560, 860, 1.25); coat(x, 560, 860, 1.25); for (const sd of [-1, 1]) { x.fillStyle = 'rgba(160,210,250,0.85)'; ellipse(x, 560 + sd * 50 * 1.25, 860 + 32 * 1.25 + (env.lt * 20) % 40, 7, 11); x.fill(); } } },
          { z: 0.6, blur: 9, draw: (x) => { rrect(x, -100, 1500, 1300, 600, 20); x.fillStyle = '#5a3418'; x.fill(); } },
        ], cam, env.t);
      },
    },
    { // P21 that evening she steps into the courtyard sun. Everything casts a long shadow except her
      start: 'n24',
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.08, 0, 0, 0, -30);
        const step = smooth((env.t - word('n24', 5)) / 1.4);
        composeLayers(ctx, [
          { z: 4, draw: (x) => { daySky(x, { top: '#e8a86a', bot: '#ffe0a8' }); glow(x, 60, 520, 700, '255,200,120', 0.6); x.fillStyle = '#e0b07a'; x.fillRect(-300, 560, W + 600, 700); for (const wx of [220, 760]) { rrect(x, wx, 700, 160, 220, 8); fillStroke(x, '#6a3f22', OUT, 5); x.fillStyle = '#3a2418'; x.fillRect(wx + 14, 714, 132, 192); } } },
          { z: 1.8, draw: (x) => { ground(x, 1200, { col: '#e8c48c', far: '#f2d4a0' }); x.fillStyle = 'rgba(60,35,25,0.42)'; poly(x, [[700, 1200], [1400, 1200], [1400, 2200], [600, 2200]]); x.fill(); for (const [px, py, h] of [[200, 1260, 0.5], [470, 1300, 0.35]]) { rrect(x, px - 40, py - 260 * h * 3, 80, 260 * h * 3, 8); fillStroke(x, '#9a6a3a', OUT, 5); castShadow(x, px, py, h * 0.9); } x.save(); x.translate(330, 1420); rrect(x, -50, -120, 100, 120, 12); fillStroke(x, '#5aa060', OUT, 5); x.restore(); castShadow(x, 330, 1420, 0.25); } },
          { z: 1.0, draw: (x) => { const cx = lerp(900, 640, step), gy = 1650; fig(x, chhavi({ mouth: 'smile', eyes: { lookY: -0.3, lookX: -0.4 }, lightDir: -1 }), cx, gy, 0.62, { col: '#9cc8e8', skirt: '#2a4a7a', step: step < 1 ? Math.sin(env.t * 6) : 0 }); plaits(x, cx, gy - 620, 0.62); } },
          { z: 0.55, blur: 9, draw: (x) => { x.fillStyle = '#6a3f22'; x.fillRect(-300, -300, W + 600, 200); x.fillRect(-300, -300, 200, 2600); } },
        ], cam, env.t);
        sunWash(ctx, 0.14);
      },
    },
    { // P22 tilt down to her feet: bright floor, no shadow. Hold
      start: 'n25', vig: 0.82,
      draw(ctx, env) {
        const tilt = smooth(env.lt / 1.6);
        const cam = { x: 0, y: lerp(-350, 700, tilt), zoom: 1.35, shakeX: 0, shakeY: 0 };
        composeLayers(ctx, [
          { z: 2.5, draw: (x) => { ground(x, -400, { col: '#f0cf98', far: '#f6dcaa' }); x.strokeStyle = 'rgba(150,100,60,0.3)'; x.lineWidth = 3; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(-300, i * 180); x.lineTo(1400, i * 180 - 60); x.stroke(); } castShadow(x, 120, 1500, 0.5); rrect(x, 80, 1500 - 600, 80, 600, 8); fillStroke(x, '#9a6a3a', OUT, 5); } },
          { z: 1.0, draw: (x) => { fig(x, chhavi({ mouth: 'neutral', eyes: { lookY: 0.9, size: 1.1 }, life: 0.3 }), 600, 1500, 0.9, { col: '#9cc8e8', skirt: '#2a4a7a' }); plaits(x, 600, 1500 - 900, 0.9); } },
          { z: 0.6, blur: 8, draw: (x) => { dust(x, env.t, { n: 30, color: '255,230,170', alpha: 0.4, size: 4 }); } },
        ], cam, env.t);
        sunWash(ctx, 0.1);
      },
    },
    { // P23 Dr. Bhalla at his window, watching
      start: 'n26',
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.1, 0, 0, 0, -30);
        composeLayers(ctx, [
          { z: 3, draw: (x) => { x.fillStyle = '#d8a46a'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 0, 300, 600, '255,190,110', 0.5); haveliRow(x, 1900, { seed: 41, h: 1400, cols: ['#e0a878', '#d89a6a'] }); } },
          { z: 1.6, draw: (x) => { rrect(x, 250, 520, 580, 700, 10); fillStroke(x, '#6a3f22', OUT, 8); x.fillStyle = '#2a1810'; x.fillRect(274, 544, 532, 652); drawCharacter(x, bhalla({ glasses: '#4a3020', mouth: 'frown', eyes: { lids: 0.35, lookY: 0.6, lookX: -0.4 }, brows: 'worried' }), 540, 860, 0.85); coat(x, 540, 860, 0.85); x.fillStyle = 'rgba(255,190,110,0.18)'; x.fillRect(274, 544, 532, 652); x.strokeStyle = '#6a3f22'; x.lineWidth = 12; x.beginPath(); x.moveTo(274, 1120); x.lineTo(806, 1120); x.stroke(); } },
          { z: 0.6, blur: 8, draw: (x) => { x.fillStyle = '#4a7a3a'; for (let i = 0; i < 6; i++) { ellipse(x, 900 + (i % 2) * 120, 200 + i * 120, 150, 90); x.fill(); } } },
        ], cam, env.t);
        sunWash(ctx, 0.12);
      },
    },
    { // P24 Mummy at the kitchen window, watching her. Hold to the end
      start: 'n27',
      draw(ctx, env) {
        const cam = camOf(env, 1.0, 1.08, 0, 0, 0, -20);
        composeLayers(ctx, [
          { z: 3, draw: (x) => { x.fillStyle = '#e0b07a'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 0, 200, 700, '255,190,110', 0.5); } },
          { z: 1.6, draw: (x) => { rrect(x, 220, 500, 640, 640, 10); fillStroke(x, '#6a3f22', OUT, 8); x.fillStyle = '#3a2418'; x.fillRect(244, 524, 592, 592); drawCharacter(x, mummy({ mouth: 'frown', eyes: { lids: 0.3, lookY: 0.7, lookX: -0.4 }, brows: 'worried', life: 0.4 }), 540, 820, 0.85); x.fillStyle = 'rgba(255,190,110,0.15)'; x.fillRect(244, 524, 592, 592); x.fillStyle = '#6a3f22'; x.fillRect(220, 1040, 640, 100); for (let i = 0; i < 3; i++) { rrect(x, 300 + i * 160, 960, 90, 80, 10); fillStroke(x, ['#c8ccd2', '#d8a040', '#c8ccd2'][i], OUT, 4); } } },
          { z: 0.6, blur: 8, draw: (x) => { x.strokeStyle = '#3a2a1a'; x.lineWidth = 4; x.beginPath(); x.moveTo(-300, 220); x.quadraticCurveTo(540, 320, 1400, 200); x.stroke(); rrect(x, 760, 230, 120, 200, 6); fillStroke(x, '#d84a4a', OUT, 4); } },
        ], cam, env.t);
        sunWash(ctx, 0.12);
      },
    },
  ];

  function benchAt(x, cx, cy, s) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    for (const sd of [-1, 1]) { x.fillStyle = '#3a4048'; x.fillRect(sd * 300 - 12, -40, 24, 200); }
    for (let i = 0; i < 3; i++) { rrect(x, -340, -60 + i * 26, 680, 16, 6); fillStroke(x, '#5a6470', OUT, 4); }
    for (let i = 0; i < 3; i++) { rrect(x, -340, -260 + i * 50, 680, 18, 6); fillStroke(x, '#5a6470', OUT, 4); }
    for (const sd of [-1, 1]) { x.fillStyle = '#3a4048'; x.fillRect(sd * 320 - 10, -270, 20, 230); }
    x.fillStyle = 'rgba(60,50,40,0.25)'; poly(x, [[-340, 160], [340, 160], [520, 260], [-160, 260]]); x.fill();
    x.restore();
  }
  function seatedShadow(x, cx, cy, t) {
    // the doctor's shadow sitting upright on the bench, flat against the light, cradling a tiny bundle
    const br = Math.sin(t * 1.4) * 4;
    x.save(); x.translate(cx, cy);
    x.fillStyle = 'rgba(55,35,45,0.62)';
    ellipse(x, 0, -330 + br, 78, 92); x.fill();
    rrect(x, -120, -250 + br, 240, 300, 70); x.fill();
    rrect(x, -110, 30, 300, 90, 40); x.fill();
    x.fillStyle = 'rgba(40,25,35,0.72)'; ellipse(x, 40, -60 + br, 70, 46, -0.3); x.fill(); // the bundle
    x.fillStyle = 'rgba(55,35,45,0.62)'; rrect(x, -130, -110 + br, 240, 60, 30); x.fill(); // arms around it
    x.restore();
  }

  return {
    duration: END + 3.0,
    shots,
    capY: 1300,
    fadeOut: true,
    keywords: { n1: ['झूठ', 'परछाईं'], n2: ['सच'], n3: ['धूप'], n4: ['रात'], n5: ['फ़ीते'], n6: ['बारह', 'पिकनिक', 'छोड़कर'], n7: ['धूप'], n8: ['छाँव'], n9: ['डॉक्टर', 'भल्ला'], n10: ['पुराने'], n11: ['हँसते'], d1: ['चींटी', 'दर्द'], n12: ['परछाईं'], n13: ['झूठ'], n14: ['झूठ', 'पकड़ूँगी'], n15: ['निशान'], n16: ['हलवाई'], d2: ['मीठा'], n17: ['चश्मे'], d3: ['साफ़'], n18: ['आख़िरी', 'छोर'], n19: ['बेंच'], n20: ['बारह', 'साल'], n21: ['छोटा'], n22: ['क्लिनिक'], c1: ['झूठ'], n23: ['धीमी'], d4: ['साँस'], d5: ['ठीक'], n24: ['धूप'], n25: ['कुछ', 'नहीं'], n26: ['कभी', 'नहीं'], n27: ['झूठ'] },
    hits: [
      { at: word('n25', 3), amt: 0.15, len: 0.9 },
    ],
    noLifeHit: true,
  };
}
