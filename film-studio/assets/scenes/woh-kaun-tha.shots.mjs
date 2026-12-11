// Woh kaun tha? (remake 4): all-new visuals over the creator's untouched audio.
// Shot starts are absolute seconds measured from the source audio (speech windows, knocks, stings).
import { off, W, H, FONT, composeLayers, cached, dust, fog, lightShaft, glow, ellipse, rrect, poly, fillStroke, radial, linear, lerp, smooth, easeInOut, easeOut, clamp, noise1, mulberry32 } from '../kit/core.mjs';
import { drawCharacter, drawHand, drawSilhouette, SKIN } from '../kit/chars.mjs';
import { nightSky, rooftops, wallClock, hangingBulb, framedPicture } from '../kit/sets.mjs';

const OUT = '#24150c';

// ---------- lights-off grade (Love: "doesn't look scary enough... bright like lights are on") ----------
const [mC, mX] = off(540, 960);
const GAIN = Number(process.env.LGAIN || 1.8), AMBG = Number(process.env.LAMB || 3.0), LG = Number(process.env.LGAM || 0.92);
const SCARES = [25.07, 29.11, 40.17, 43.74, 52.80, 58.29, 62.59];
function flick(t) { // the key light stutters in the 0.6 s before each scare
  for (const s of SCARES) { const d = s - t; if (d > 0 && d < 0.6) { const n = noise1(t * 22, 11); return n > 0.15 ? 1 : 0.25 + 0.3 * (n + 1); } }
  return 1;
}
const COL = { white: '255,255,255', moon: '150,175,255', phone: '165,195,255', warm: '255,180,110', red: '255,90,80' };
function lightsOff(ctx, env, cfg) {
  const L = typeof cfg === 'function' ? cfg(env) : cfg; const f = flick(env.t);
  const amb = (L.amb ?? 0.08) * AMBG;
  mX.save(); mX.globalCompositeOperation = 'source-over';
  mX.fillStyle = `rgb(${Math.round(70 * amb)},${Math.round(80 * amb)},${Math.round(130 * amb)})`; mX.fillRect(0, 0, 540, 960);
  mX.globalCompositeOperation = 'lighter';
  for (const l of L.lights) {
    const i = (l.i ?? 1) * (l.rect ? 1 : GAIN) * (l.steady ? 1 : f); if (i <= 0.01) continue;
    if (l.rect) { // emissive screen: feathered rounded rect, so the phone stays readable
      const [rx, ry, rw, rh] = l.rect.map((v) => v / 2); const c = COL[l.c || 'white'];
      for (let q = 6; q >= 0; q--) { const e = q * 10; mX.fillStyle = `rgba(${c},${i * (q === 0 ? 1 : 0.12)})`; rrect(mX, rx - e, ry - e, rw + 2 * e, rh + 2 * e, 26 + e); mX.fill(); }
      continue;
    }
    const g = mX.createRadialGradient(l.x / 2, l.y / 2, 0, l.x / 2, l.y / 2, l.r / 2);
    const c = COL[l.c || 'moon'];
    g.addColorStop(0, `rgba(${c},${i})`); g.addColorStop(0.45, `rgba(${c},${0.55 * i})`); g.addColorStop(1, `rgba(${c},0)`);
    mX.fillStyle = g; mX.fillRect(0, 0, 540, 960);
  }
  mX.restore();
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.imageSmoothingEnabled = true; ctx.drawImage(mC, 0, 0, W, H); ctx.restore();
  // crush blacks
  const id = ctx.getImageData(0, 0, W, H); const d = id.data; const lut = LUT;
  for (let k = 0; k < d.length; k += 4) { d[k] = lut[d[k]]; d[k + 1] = lut[d[k + 1]]; d[k + 2] = lut[d[k + 2]]; }
  ctx.putImageData(id, 0, 0);
}
const LUT = new Uint8ClampedArray(256).map((_, x) => x < 6 ? 0 : Math.round(255 * Math.pow((x - 6) / 249, LG)));

// measured events in the creator's track (seconds)
const EV = { notif: 5.47, msg1: 7.88, reply: 22.82, sting: 25.07, door: 26.68, knocks: [29.11, 29.49, 29.84], papaNotif: 31.07, papa1: 32.40, papa2: 35.63, reveal: 40.17, grin: 43.74, taps: [47.48, 47.81, 48.11, 48.53], msg3: 52.80, outside: 54.86, khol: 56.91, sting2: 58.29, ask: 59.08, final: 62.59 };

export default function spec(tl) {
  // ---------- characters ----------
  const girl = (o = {}) => ({ hair: 'open_long', skin: SKIN.light, clothes: '#6a4a8a', blush: true, brows: 'neutral', eyes: {}, mouth: 'neutral', ...o });
  const mummy = (o = {}) => ({ hair: 'bun_white', hairColor: '#1d120c', skin: SKIN.brown, clothes: '#a84050', type: 'saree', pallu: '#c85a6a', border: '#e0b040', sindoor: true, bindi: '#b01a2a', blush: false, bags: true, brows: 'neutral', eyes: { mode: 'closed' }, mouth: 'neutral', ...o });

  // ---------- helpers ----------
  function txt(x, s, px, py, size, color, align = 'left', weight = 'bold') {
    x.save(); x.font = `${weight} ${size}px ${FONT}`; x.textAlign = align; x.textBaseline = 'middle'; x.fillStyle = color; x.fillText(s, px, py); x.restore();
  }
  function wrap(x, s, maxW, size) {
    x.save(); x.font = `bold ${size}px ${FONT}`;
    const ws = s.split(' '); const out = []; let cur = '';
    for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
    if (cur) out.push(cur); x.restore(); return out;
  }
  const knockEnv = (t) => { let v = 0; for (const k of EV.knocks) { const d = t - k; if (d >= 0 && d < 0.35) v = Math.max(v, Math.pow(1 - d / 0.35, 2)); } return v; };

  // family chat (dark theme). st: { items, pop, typing, input, caret, sub }
  function phone(x, cx, cy, s, st = {}) {
    x.save(); x.translate(cx, cy); x.rotate(st.rot || 0); x.scale(s, s);
    rrect(x, -270, -550, 540, 1100, 64); fillStroke(x, '#15151d', OUT, 8);
    x.save(); rrect(x, -252, -532, 504, 1064, 48); x.clip();
    x.fillStyle = '#0d1530'; x.fillRect(-260, -540, 520, 1080);
    // faint wallpaper pattern
    x.strokeStyle = 'rgba(255,255,255,0.03)'; x.lineWidth = 3; for (let k = -10; k < 10; k++) { x.beginPath(); x.moveTo(-260 + k * 60, -540); x.lineTo(-260 + k * 60 + 500, 540); x.stroke(); }
    let y = 420 + (st.scroll || 0);
    const items = st.items || [];
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      const lines = it.kind === 'sys' ? [it.text] : wrap(x, it.text, 330, 31);
      const h = it.kind === 'sys' ? 64 : (it.mine ? 34 : 70) + lines.length * 42 + 30;
      y -= h + 18;
      const pop = i === items.length - 1 ? (st.pop ?? 1) : 1;
      if (pop <= 0) continue;
      x.save(); x.translate(0, y + h / 2); const sc = lerp(0.7, 1, easeOut(pop)); x.scale(sc, sc); x.globalAlpha = clamp(pop * 1.5); x.translate(0, -h / 2);
      if (it.kind === 'sys') {
        x.font = `bold 25px ${FONT}`; const w = x.measureText(it.text).width + 44;
        rrect(x, -w / 2, 6, w, 50, 25); x.fillStyle = 'rgba(255,255,255,0.10)'; x.fill();
        txt(x, it.text, 0, 32, 25, '#c8d2ea', 'center');
      } else {
        x.font = `bold 31px ${FONT}`; const tw = Math.max(...lines.map((l) => x.measureText(l).width));
        const w = Math.min(400, Math.max(tw, it.mine ? 120 : 160) + 52);
        const bx = it.mine ? 236 - w : -170;
        if (!it.mine) { ellipse(x, -210, h - 36, 30, 30); x.fillStyle = it.color; x.fill(); txt(x, it.ini, -210, h - 34, 28, '#fff', 'center'); }
        rrect(x, bx, 0, w, h, 26); x.fillStyle = it.mine ? '#2c5a9a' : '#22325e'; x.fill();
        if (it.hi) { rrect(x, bx, 0, w, h, 26); x.strokeStyle = `rgba(255,70,60,${it.hi})`; x.lineWidth = 5; x.stroke(); }
        let ty = 26;
        if (!it.mine) { txt(x, it.from, bx + 24, 28, 25, it.color); ty = 74; }
        lines.forEach((l, k) => txt(x, l, bx + 24, ty + k * 42, 31, '#eef2ff'));
        txt(x, it.time || '', bx + w - 20, h - 20, 21, '#9fb0d8', 'right');
        if (it.mine) txt(x, '✓✓', bx + w - 96, h - 20, 20, '#7fc8ff', 'right');
      }
      x.restore();
    }
    // header
    x.fillStyle = '#18264e'; x.fillRect(-260, -540, 520, 140);
    x.strokeStyle = '#c8d2ea'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(-210, -484); x.lineTo(-230, -466); x.lineTo(-210, -448); x.stroke();
    ellipse(x, -160, -466, 36, 36); x.fillStyle = '#c0508a'; x.fill(); txt(x, 'फ़', -160, -463, 34, '#fff', 'center');
    txt(x, 'फ़ैमिली', -110, -486, 38, '#f2f5ff');
    if (st.typing) txt(x, st.typing, -110, -440, 25, '#7fe0a0');
    else txt(x, st.sub || 'मम्मी, पापा, दीदी, आप', -110, -440, 26, '#9fb0d8');
    // input bar
    x.fillStyle = '#0d1530'; x.fillRect(-260, 446, 520, 100);
    rrect(x, -236, 456, 392, 62, 31); x.fillStyle = '#1c2a52'; x.fill();
    if (st.input) {
      x.save(); rrect(x, -236, 456, 392, 62, 31); x.clip();
      x.font = `bold 26px ${FONT}`; const iw = x.measureText(st.input).width;
      const ox = Math.min(0, 330 - iw);
      txt(x, st.input, -210 + ox, 488, 26, '#eef2ff');
      if (st.caret) { x.fillStyle = '#7fc8ff'; x.fillRect(-206 + ox + iw, 470, 3, 36); }
      x.restore();
    } else txt(x, 'संदेश', -206, 488, 26, '#6a78a8');
    ellipse(x, 202, 487, 34, 34); x.fillStyle = '#2f7de0'; x.fill();
    poly(x, [[188, 470], [220, 487], [188, 504], [194, 487]]); x.fillStyle = '#fff'; x.fill();
    x.restore(); x.restore();
  }
  // lock screen with the time and a notification banner sliding down
  function lockScreen(x, cx, cy, s, { time = '2:00', banner = null, slide = 0 } = {}) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -270, -550, 540, 1100, 64); fillStroke(x, '#15151d', OUT, 8);
    x.save(); rrect(x, -252, -532, 504, 1064, 48); x.clip();
    const g = linear(x, 0, -540, 0, 540, [[0, '#1a2250'], [1, '#05070f']]); x.fillStyle = g; x.fillRect(-260, -540, 520, 1080);
    txt(x, time, 0, -300, 130, '#e8ecff', 'center', 'bold');
    txt(x, 'शुक्रवार', 0, -200, 32, '#a8b4e0', 'center');
    if (banner && slide > 0) {
      x.translate(0, lerp(-260, 0, easeOut(slide)));
      rrect(x, -230, -110, 460, 170, 30); x.fillStyle = 'rgba(40,52,96,0.96)'; x.fill();
      ellipse(x, -170, -26, 34, 34); x.fillStyle = '#c0508a'; x.fill(); txt(x, 'फ़', -170, -24, 30, '#fff', 'center');
      txt(x, banner.title, -118, -60, 27, '#ffffff');
      txt(x, 'अभी', 206, -60, 22, '#a8b4e0', 'right');
      const ls = wrap(x, banner.body, 320, 28);
      ls.slice(0, 2).forEach((l, k) => txt(x, l, -118, -16 + k * 38, 28, '#dfe6ff'));
    }
    x.restore(); x.restore();
  }
  function holdHand(x, cx, cy, s, skin = SKIN.light, part = 'all', sleeve = '#6a4a8a') {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    if (part !== 'front') {
      poly(x, [[-60, 480], [230, 470], [400, 1100], [60, 1100]]); fillStroke(x, skin, OUT, 6);
      poly(x, [[40, 900], [420, 860], [520, 1200], [80, 1200]]); fillStroke(x, sleeve, OUT, 6);
      ellipse(x, 40, 520, 170, 90, -0.15); fillStroke(x, skin, OUT, 6);
      for (let i = 0; i < 3; i++) { rrect(x, 236, 170 + i * 92, 66, 80, 34); fillStroke(x, skin, OUT, 5); }
    }
    if (part !== 'back') { ellipse(x, -262, 300, 44, 118, 0.3); fillStroke(x, skin, OUT, 5); ellipse(x, -246, 222, 26, 22, 0.3); x.fillStyle = 'rgba(255,230,210,0.5)'; x.fill(); }
    x.restore();
  }
  function heldPhone(x, cx, cy, s, st, lock = false) { holdHand(x, cx, cy, s, SKIN.light, 'back'); (lock ? lockScreen : phone)(x, cx, cy, s, st); holdHand(x, cx, cy, s, SKIN.light, 'front'); }

  // bed pieces
  function pillow(x, cx, cy, s) { x.save(); x.translate(cx, cy); x.scale(s, s); rrect(x, -300, -110, 600, 220, 90); fillStroke(x, '#e6dccb', OUT, 6); x.strokeStyle = 'rgba(120,100,80,0.35)'; x.lineWidth = 4; x.beginPath(); x.moveTo(-200, -40); x.quadraticCurveTo(0, 10, 220, -50); x.stroke(); x.restore(); }
  function quilt(x, pts, breathe = 0) {
    x.save(); x.translate(0, -breathe);
    x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath();
    fillStroke(x, '#7a3a4a', OUT, 6); x.save(); x.clip();
    const r = mulberry32(12); x.fillStyle = 'rgba(240,200,120,0.25)';
    for (let k = 0; k < 90; k++) { const px = -200 + r() * 1500, py = 600 + r() * 1600; ellipse(x, px, py, 12, 9, r() * 3); x.fill(); }
    x.strokeStyle = 'rgba(0,0,0,0.22)'; x.lineWidth = 6; for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(-200, 900 + k * 220); x.quadraticCurveTo(540, 860 + k * 230, 1300, 920 + k * 220); x.stroke(); }
    x.restore(); x.restore();
  }
  function backOfHead(x, cx, cy, s) { // mummy lying with her back to us: dark hair, black bun, a strip of neck
    x.save(); x.translate(cx, cy); x.scale(s, s);
    ellipse(x, 30, 90, 70, 40); fillStroke(x, SKIN.brown, OUT, 5);
    ellipse(x, 0, 0, 105, 112); fillStroke(x, '#1d120c', OUT, 6);
    ellipse(x, 40, 64, 52, 40); fillStroke(x, '#150c08', OUT, 5);
    x.strokeStyle = 'rgba(255,255,255,0.14)'; x.lineWidth = 5; x.beginPath(); x.arc(-10, -10, 80, 3.6, 5.2); x.stroke();
    x.restore();
  }
  // mummy lying on her side facing the camera; quilt covers the lower face until `uncover`
  function lyingFace(x, cx, cy, s, c, { breathe = 0, cover = 1, sheet = true } = {}) {
    const k = s / 2.6, ROT = -1.15;
    const d = [-Math.sin(ROT), Math.cos(ROT)], n = [-d[1], d[0]]; // d: towards her chin/body, n: across
    const P = (a, b) => [cx + d[0] * a + n[0] * b, cy + d[1] * a + n[1] * b];
    if (sheet) { x.fillStyle = '#3e3038'; x.fillRect(-400, -400, W + 800, H + 800); x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 6; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(-300, 200 + i * 340); x.quadraticCurveTo(540, 120 + i * 360, 1400, 260 + i * 330); x.stroke(); } }
    x.save(); x.translate(cx, cy); x.rotate(ROT + Math.PI / 2 - 0.06 + Math.PI / 2);
    rrect(x, -760 * k, -330 * k, 1300 * k, 600 * k, 180 * k); fillStroke(x, '#e6dccb', OUT, 6); // pillow under her head
    x.fillStyle = 'rgba(0,0,0,0.12)'; rrect(x, -760 * k, 150 * k, 1300 * k, 120 * k, 60 * k); x.fill();
    x.restore();
    x.save(); x.translate(cx, cy); drawCharacter(x, c, 0, 0, s, { headOnly: true, rot: ROT }); x.restore();
    // quilt pulled up to the cheek; a shoulder rises under it
    const e = lerp(150, 50, cover) * s, b = breathe;
    x.save(); x.translate(d[0] * -b * 0.3, d[1] * -b * 0.3 - b * 0.4);
    const pts = [P(e + 20 * s, -1400), P(e + 10 * s, -260 * s), P(e - 6 * s, -60 * s), P(e + 4 * s, 120 * s), P(e - 40 * s, 230 * s), P(e - 10 * s, 380 * s), P(e + 30 * s, 1400), P(3000, 1400), P(3000, -1400)];
    x.beginPath(); x.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) { const [px, py] = pts[i]; x.lineTo(px, py); } x.closePath();
    fillStroke(x, '#7a3a4a', OUT, 6); x.clip();
    const r = mulberry32(12); x.fillStyle = 'rgba(240,200,120,0.25)';
    for (let q = 0; q < 140; q++) { ellipse(x, -300 + r() * 1700, -300 + r() * 2500, 12, 9, r() * 3); x.fill(); }
    x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 7; for (let q = 1; q < 6; q++) { const [ax, ay] = P(e + q * 90 * s, -1400), [bx, by] = P(e + q * 90 * s, 1400); x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo((ax + bx) / 2 + 60, (ay + by) / 2, bx, by); x.stroke(); }
    x.restore();
  }

  // ---------- sets ----------
  const bedroom = cached('bedroom', (x) => { // dim room: amber night lamp at left, blue moon window at right, clock at 2:00
    const g = linear(x, 0, 0, W, 0, [[0, '#5a3418'], [0.55, '#2a1c20'], [1, '#18203c']]); x.fillStyle = g; x.fillRect(-300, -300, W + 600, H + 600);
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(-300, 1180, W + 600, 30);
    rrect(x, 700, 260, 320, 460, 10); fillStroke(x, '#3a5590', OUT, 7);
    x.fillStyle = '#c8d8ff'; ellipse(x, 900, 360, 46, 46); x.fill();
    x.fillStyle = '#1a2440'; x.fillRect(855, 260, 12, 460); x.fillRect(700, 480, 320, 12);
    wallClock(x, 330, 430, 110, 2, 0);
    framedPicture(x, 560, 520, 170, 210, { inner: '#7a5a3a' });
  });
  const roomDark = cached('roomDark', (x) => { const g = linear(x, 0, 0, 0, H, [[0, '#2a1e24'], [1, '#120c10']]); x.fillStyle = g; x.fillRect(-300, -300, W + 600, H + 600); rrect(x, 760, 200, 260, 380, 10); fillStroke(x, '#2a3a66', OUT, 6); });
  const doorWall = cached('doorWall', (x) => {
    const g = linear(x, 0, 0, 0, H, [[0, '#3a2618'], [1, '#1a100a']]); x.fillStyle = g; x.fillRect(-300, -300, W + 600, H + 600);
    x.fillStyle = '#120a06'; x.fillRect(-300, 1540, W + 600, 900);
    x.fillStyle = '#4a3020'; x.fillRect(-300, 1520, W + 600, 30);
  });
  const extFar = cached('extFar', (x) => { nightSky(x, { moonX: 820, moonY: 300, moonR: 85 }); rooftops(x, { y: 980, color: '#23336a', seed: 6, lit: 0.12 }); });
  const extHouse = cached('extHouse', (x) => {
    x.fillStyle = '#2e3e72'; x.fillRect(120, 760, 840, 760); fillStroke(x, null, OUT, 7);
    poly(x, [[80, 780], [540, 520], [1000, 780]]); fillStroke(x, '#1e2a52', OUT, 7);
    for (const wx of [200, 760]) { rrect(x, wx, 900, 140, 180, 6); fillStroke(x, '#121a34', OUT, 6); x.fillStyle = '#1a2444'; x.fillRect(wx + 66, 900, 8, 180); }
    rrect(x, 440, 1090, 200, 430, 6); fillStroke(x, '#4a2c18', OUT, 7); // front door
    x.fillStyle = '#2a1a0e'; x.fillRect(460, 1110, 70, 390); x.fillRect(550, 1110, 70, 390);
    ellipse(x, 610, 1310, 10, 10); x.fillStyle = '#d8b050'; x.fill();
    x.fillStyle = '#3a466e'; x.fillRect(380, 1520, 320, 40); x.fillRect(340, 1560, 400, 40); // steps
    x.fillStyle = '#1c2546'; x.fillRect(-300, 1600, W + 600, 800);
  });

  const camPush = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => ({ x: lerp(x0, x1, easeInOut(env.p)), y: lerp(y0, y1, easeInOut(env.p)), zoom: lerp(z0, z1, easeInOut(env.p)), shakeX: env.shakeX, shakeY: env.shakeY });
  const roomPost = (ctx, env) => { lightShaft(ctx, { x0: 900, y0: 260, x1a: 200, x1b: 760, y1: 1900, color: '160,190,255', alpha: 0.08, t: env.t }); fog(ctx, env.t, { color: '200,170,150', alpha: 0.06, y: 1200, n: 5, speed: 5 }); dust(ctx, env.t, { n: 36, seed: 3, color: '255,214,170', alpha: 0.35, bokeh: true }); };
  const bluePost = (ctx, env, a = 0.22) => { fog(ctx, env.t, { y: 1350, alpha: a }); dust(ctx, env.t, { n: 30, seed: 9, color: '200,220,255', alpha: 0.35 }); };

  // ---------- chat states ----------
  const M = { from: 'मम्मी', ini: 'म', color: '#f08ab0' };
  const P = { from: 'पापा', ini: 'प', color: '#7ad0a0' };
  const hist = [
    { ...P, text: 'सब लोग खाना खा लेना', time: '8:12 PM' },
    { kind: 'sys', text: 'आज' },
  ];
  const c1 = { ...M, text: 'बेटा, दरवाज़ा खोल... मैं बाहर खड़ी हूँ।', time: '2:00 AM' };
  const mine = { mine: true, text: 'मम्मी, आप तो मेरे पास सो रही हो।', time: '2:01 AM' };
  const c2 = { ...M, text: 'जो तेरे पास सो रही है... वो मैं नहीं हूँ।', time: '2:01 AM' };
  const p1 = { ...P, text: 'बेटा, मम्मी आज मौसी के घर रुकी है।', time: '2:02 AM' };
  const p2 = { ...P, text: 'तू किसके साथ सो रही है?', time: '2:02 AM' };
  const c3 = { ...M, text: 'दरवाज़ा मत खोलना।', time: '2:03 AM' };
  const popAt = (t, t0, d = 0.3) => clamp((t - t0) / d);

  const phoneShot = (start, st, o = {}) => ({
    start, lead: o.lead ?? 0.08, capY: 1680, grade: o.grade || ['#3050b0', 0.12], vig: 0.85,
    draw(ctx, env) {
      const cam = camPush(env, o.z0 ?? 1.0, o.z1 ?? 1.1, 0, 0, o.y0 ?? 0, o.y1 ?? -30);
      const s = typeof st === 'function' ? st(env) : st;
      composeLayers(ctx, [
        { z: 3, blur: 16, ...(o.bg || bedroom) },
        { z: 2.2, blur: 10, draw: (x) => { if (o.behind) o.behind(x, env); } },
        { z: 1, draw: (x) => { glow(x, 540, 760, 620, '120,160,255', 0.16); heldPhone(x, 540, 760, 1.18, s, o.lock); } },
        { z: 0.6, blur: 9, draw: (x) => { x.fillStyle = 'rgba(14,10,16,0.85)'; ellipse(x, -60, 1760, 300, 420); x.fill(); } },
      ], cam, env.t);
      bluePost(ctx, env, 0.12);
    },
  });

  // the door from the bed: warm hallway light in the gap underneath
  function door(x, env, { feet = 0, handle = 0, lightOn = 1, kn = 0 } = {}) {
    const dx = kn * 7 * Math.sin(env.t * 90);
    x.save(); x.translate(dx, 0);
    rrect(x, 230, 300, 620, 1240, 6); fillStroke(x, '#5a3820', OUT, 8);
    for (const [px, py, pw, ph] of [[290, 370, 220, 460], [570, 370, 220, 460], [290, 900, 220, 560], [570, 900, 220, 560]]) { rrect(x, px, py, pw, ph, 6); fillStroke(x, '#4a2c16', OUT, 5); x.fillStyle = 'rgba(255,220,160,0.06)'; x.fillRect(px + 6, py + 6, 10, ph - 12); }
    x.save(); x.translate(790, 960); x.rotate(handle);
    ellipse(x, 0, 0, 26, 26); fillStroke(x, '#c8a040', OUT, 5); rrect(x, -8, -10, 90, 22, 10); fillStroke(x, '#d8b050', OUT, 4); x.restore();
    x.restore();
    // light gap
    if (lightOn > 0) {
      const g = linear(x, 0, 1528, 0, 1700, [[0, `rgba(255,200,120,${0.9 * lightOn})`], [1, 'rgba(255,200,120,0)']]);
      x.fillStyle = `rgba(255,214,140,${lightOn})`; x.fillRect(236, 1528, 608, 12);
      x.fillStyle = g; poly(x, [[236, 1540], [844, 1540], [980, 1720], [100, 1720]]); x.fill();
      if (feet > 0) { x.fillStyle = `rgba(16,8,4,${feet})`; for (const fx of [450, 590]) { rrect(x, fx, 1527, 80, 14, 6); x.fill(); x.save(); x.globalAlpha = 0.55; poly(x, [[fx + 8, 1540], [fx + 72, 1540], [fx + 96, 1640], [fx - 16, 1640]]); x.fill(); x.restore(); } }
    }
  }

  const shots = [
    { // S1 the house at 2 am; someone stands at the front door under the porch bulb
      start: 0, capY: 1680, grade: ['#2a48a0', 0.12], vig: 0.8,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.28, 0, 0, 60, 140);
        composeLayers(ctx, [
          { z: 4, ...extFar },
          { z: 2.2, ...extHouse },
          { z: 2.0, draw: (x) => { hangingBulb(x, 540, 1040, env.t, { on: 0.75 + 0.25 * noise1(env.t * 7, 3) }); glow(x, 540, 1080, 260, '255,200,120', 0.35); drawSilhouette(x, 540, 1340, 0.34, { rim: 'rgba(255,200,140,0.7)' }); } },
          { z: 0.7, blur: 7, draw: (x) => { x.fillStyle = '#080c1c'; poly(x, [[-300, 1700], [300, 1560], [520, 2300], [-300, 2300]]); x.fill(); for (let k = 0; k < 7; k++) { ellipse(x, 900 + k * 40, 1650 - k * 90, 120, 60, 0.4); x.fill(); } } },
        ], cam, env.t);
        bluePost(ctx, env, 0.3);
      },
    },
    { // S2 bedroom: she sits up with her phone; mummy sleeps beside her, back turned
      start: 1.99, lead: 0.08, grade: ['#c07040', 0.06], vig: 0.84,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.1, -20, 20, 0, -30);
        const br = Math.sin(env.t * 1.6) * 6;
        composeLayers(ctx, [
          { z: 2.6, ...bedroom },
          { z: 1.6, draw: (x) => { rrect(x, 40, 900, 1000, 300, 30); fillStroke(x, '#4a2a14', OUT, 7); pillow(x, 300, 1180, 0.8); pillow(x, 780, 1160, 0.8); } },
          { z: 1.3, draw: (x) => { drawCharacter(x, girl({ eyes: { lookY: 0.6, lookX: -0.1 }, lightDir: 1 }), 770, 900, 1.3); x.save(); x.translate(720, 1380); x.rotate(-0.15); lockScreen(x, 0, 0, 0.2, {}); x.restore(); drawHand(x, 660, 1460, 0.8, { skin: SKIN.light, rot: 0.4, pose: 'fist' }); drawHand(x, 800, 1470, 0.8, { skin: SKIN.light, rot: -0.3, pose: 'fist' }); glow(x, 730, 1200, 280, '140,170,255', 0.3); } },
          { z: 1.25, draw: (x) => { backOfHead(x, 300, 1150, 1.0); quilt(x, [[-300, 1240], [200, 1210], [480, 1290], [600, 1520], [1300, 1540], [1300, 2300], [-300, 2300]], br); } },
          { z: 0.6, blur: 9, draw: (x) => { x.fillStyle = '#100a08'; rrect(x, -200, 1700, 1500, 600, 40); x.fill(); } },
        ], cam, env.t);
        roomPost(ctx, env);
      },
    },
    phoneShot(4.46, (env) => ({ time: '2:00', banner: { title: 'फ़ैमिली • मम्मी', body: 'बेटा, दरवाज़ा खोल... मैं बाहर खड़ी हूँ।' }, slide: popAt(env.t, EV.notif, 0.35) }), { lock: true, z0: 1.05, z1: 1.18 }),
    { // S3b her face lit by the phone: "mummy's?"
      start: 6.80, lead: 0.1, grade: ['#3050b0', 0.12],
      draw(ctx, env) {
        const cam = camPush(env, 1.04, 1.16, 0, 0, 0, -30);
        const sq = smooth((env.t - 6.95) / 0.4);
        composeLayers(ctx, [
          { z: 3, blur: 14, ...bedroom },
          { z: 1, draw: (x) => { drawCharacter(x, girl({ eyes: { lookY: 0.5, size: 1 + 0.08 * sq, iris: 16 - 3 * sq }, brows: sq > 0.5 ? 'worried' : 'neutral', lightDir: 1 }), 540, 760, 3.0); glow(x, 540, 1000, 460, '120,160,255', 0.22); } },
          { z: 0.6, blur: 8, draw: (x) => { x.save(); x.translate(560, 1800); x.rotate(0.12); lockScreen(x, 0, 0, 0.9, { banner: { title: 'फ़ैमिली • मम्मी', body: '...' }, slide: 1 }); x.restore(); } },
        ], cam, env.t);
        roomPost(ctx, env);
      },
    },
    phoneShot(7.86, (env) => ({ items: [...hist, c1], pop: popAt(env.t, EV.msg1) }), { lead: 0, z0: 1.0, z1: 1.14, y1: -60 }),
    { // S5 her eyes slide sideways
      start: 11.71, grade: ['#3050b0', 0.12],
      draw(ctx, env) {
        const cam = camPush(env, 1.06, 1.2, 0, 0, 0, -30);
        const sl = smooth((env.t - 11.95) / 0.6);
        composeLayers(ctx, [
          { z: 3, blur: 14, ...bedroom },
          { z: 1, draw: (x) => { drawCharacter(x, girl({ headRot: -0.08 * sl, eyes: { lookX: -0.95 * sl, lookY: 0.15, fixed: sl > 0.05, open: 1, size: 1.06 }, brows: 'worried', lightDir: 1 }), 560, 760, 3.0); glow(x, 540, 1100, 420, '120,160,255', 0.18); } },
          { z: 0.6, blur: 10, draw: (x) => { x.save(); x.translate(-120, 1400); backOfHead(x, 0, 0, 2.6); x.restore(); } },
        ], cam, env.t);
        roomPost(ctx, env);
      },
    },
    { // S6 mummy asleep on the pillow: eyes shut, breathing under the quilt
      start: 13.36, grade: ['#b06a40', 0.08], vig: 0.86,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.16, 0, 0, 0, -20);
        const br = Math.sin((env.t - 13.36) * 1.9) * 8;
        composeLayers(ctx, [
          { z: 2.6, blur: 8, ...roomDark },
          { z: 1, draw: (x) => { lyingFace(x, 470, 900, 2.4, mummy({ life: 0.5 }), { breathe: br, cover: 1 }); glow(x, 480, 820, 520, '255,180,110', 0.12); } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = 'rgba(30,14,18,0.9)'; ellipse(x, -60, 1820, 420, 300); x.fill(); } },
        ], cam, env.t);
        roomPost(ctx, env);
      },
    },
    phoneShot(17.78, (env) => {
      const full = mine.text; const tp = clamp((env.t - 19.0) / 2.1);
      const sent = env.t >= 21.32;
      return { items: sent ? [...hist, c1, mine] : [...hist, c1], pop: sent ? popAt(env.t, 21.32, 0.25) : 1, input: sent ? '' : full.slice(0, Math.round(full.length * tp)), caret: !sent && Math.floor(env.t * 3) % 2 === 0 };
    }, { lead: 0, z0: 1.08, z1: 1.16, y0: -40, y1: -60 }),
    phoneShot(21.96, (env) => {
      const arrived = env.t >= EV.reply;
      return { items: arrived ? [...hist, c1, mine, { ...c2, hi: smooth((env.t - EV.sting) / 0.3) }] : [...hist, c1, mine], pop: arrived ? popAt(env.t, EV.reply) : 1, typing: arrived ? null : 'मम्मी टाइप कर रही हैं...' };
    }, { lead: 0, z0: 1.05, z1: 1.3, y1: -140, grade: ['#3a40b0', 0.14] }),
    { // S8b the sleeping face again, red cast pulses on the sting
      start: 24.40, lead: 0.05, grade: ['#a02020', 0.1], vig: 0.92, flash: '#ff3020',
      draw(ctx, env) {
        const cam = camPush(env, 1.15, 1.4, 0, 0, -20, -60);
        composeLayers(ctx, [
          { z: 2.6, blur: 10, ...roomDark },
          { z: 1, draw: (x) => { lyingFace(x, 450, 900, 3.0, mummy({ life: 0.3 }), { breathe: Math.sin(env.t * 1.9) * 6, cover: 1 }); } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = 'rgba(20,6,8,0.92)'; ellipse(x, 1120, 300, 300, 420); x.fill(); } },
        ], cam, env.t);
        const red = Math.max(0, 1 - Math.abs(env.t - EV.sting - 0.15) / 0.6);
        ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(255,${Math.round(120 - 60 * red)},${Math.round(120 - 60 * red)},${0.35 + 0.3 * red})`; ctx.fillRect(0, 0, W, H); ctx.restore();
        dust(ctx, env.t, { n: 24, seed: 4, color: '255,160,140', alpha: 0.3 });
      },
    },
    { // S9 the bedroom door; three knocks shake it
      start: EV.door, lead: 0.03, grade: ['#c07040', 0.06], vig: 0.86,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.14, 0, 0, 0, -30);
        const kn = knockEnv(env.t);
        composeLayers(ctx, [
          { z: 2.0, ...doorWall },
          { z: 1.9, draw: (x) => door(x, env, { kn, lightOn: 1 - 0.3 * kn }) },
          { z: 0.7, blur: 8, draw: (x) => { quilt(x, [[-300, 1600], [500, 1640], [1300, 1580], [1300, 2300], [-300, 2300]]); } },
          { z: 0.55, blur: 12, draw: (x) => { x.save(); x.translate(980, 1250); x.scale(-1, 1); drawCharacter(x, girl({ life: 0 }), 0, 0, 2.4); x.restore(); } },
        ], { ...cam, shakeX: cam.shakeX + kn * 10 * noise1(env.t * 40, 2), shakeY: cam.shakeY + kn * 8 }, env.t);
        lightShaft(ctx, { x0: 540, y0: 1540, x1a: 100, x1b: 980, y1: 1900, color: '255,200,120', alpha: 0.1, t: env.t });
        dust(ctx, env.t, { n: 30, seed: 7, color: '255,214,150', alpha: 0.35, bokeh: true });
      },
    },
    phoneShot(30.88, (env) => ({ time: '2:02', banner: { title: 'फ़ैमिली • पापा', body: 'बेटा, मम्मी आज मौसी के घर रुकी है।' }, slide: popAt(env.t, EV.papaNotif, 0.35) }), { lock: true, lead: 0.05, z0: 1.04, z1: 1.12 }),
    phoneShot(32.37, (env) => ({ items: env.t >= EV.papa2 ? [c1, mine, c2, p1, p2] : [c1, mine, c2, p1], pop: env.t >= EV.papa2 ? popAt(env.t, EV.papa2) : popAt(env.t, EV.papa1) }), { lead: 0, z0: 1.0, z1: 1.22, y1: -120, grade: ['#3050b0', 0.14] }),
    { // S11 she turns her head, slowly
      start: 37.74, lead: 0.1, grade: ['#3050b0', 0.14], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.05, 1.22, 0, -60, 0, -30);
        const turn = smooth((env.t - 38.2) / 1.8);
        composeLayers(ctx, [
          { z: 3, blur: 14, ...bedroom },
          { z: 1, draw: (x) => { drawCharacter(x, girl({ headRot: -0.22 * turn, headX: -30 * turn, sweat: [[-80, -50, 1]], eyes: { lookX: -1 * turn, lookY: 0.1, fixed: true, open: 1, size: 1.1, iris: 13 }, brows: 'worried', mouth: 'open', mouthOpen: 0.1, lightDir: 1 }), 560, 760, 3.0); glow(x, 540, 1100, 420, '120,160,255', 0.16); } },
          { z: 0.6, blur: 10, draw: (x) => { x.save(); x.translate(40, 1560); backOfHead(x, 0, 0, 2.8); x.restore(); quilt(x, [[-300, 1750], [600, 1820], [1400, 1700], [1400, 2400], [-300, 2400]]); } },
        ], cam, env.t);
        roomPost(ctx, env);
      },
    },
    { // S12 she is awake: eyes open on us; the quilt slides off a grin
      start: EV.reveal, lead: 0.05, grade: ['#3050b0', 0.12], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.32, 0, 0, 0, -40);
        const unc = smooth((env.t - EV.grin) / 0.35);
        composeLayers(ctx, [
          { z: 2.6, blur: 10, ...roomDark },
          { z: 1, draw: (x) => { lyingFace(x, 470, 900, 2.5, mummy({ life: 0, mouth: unc > 0.3 ? 'grin' : 'neutral', brows: 'neutral', eyes: { lids: 0.05, iris: 11, size: 1.12, lookX: 0, lookY: 0, fixed: true, open: 1, sclera: '#eef0f2' } }), { breathe: 0, cover: 1 - unc }); glow(x, 480, 900, 520, '130,160,255', 0.12); } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = 'rgba(10,8,14,0.9)'; ellipse(x, -100, 1800, 420, 320); x.fill(); } },
        ], cam, env.t);
        bluePost(ctx, env, 0.12);
      },
    },
    { // S13 under the quilt: her phone's glow on the grinning face, thumb tapping
      start: 45.35, lead: 0.08, grade: ['#3050b0', 0.12], vig: 0.94,
      draw(ctx, env) {
        const cam = camPush(env, 1.04, 1.18, 0, 0, 0, -30);
        let tap = 0; for (const k of EV.taps) { const d = env.t - k; if (d > 0 && d < 0.16) tap = Math.max(tap, 1 - Math.abs(d - 0.05) / 0.08); }
        composeLayers(ctx, [
          { z: 2.4, blur: 12, draw: (x) => { x.fillStyle = '#0a0608'; x.fillRect(-300, -300, W + 600, H + 600); quilt(x, [[-300, -300], [1380, -300], [1380, 500], [-300, 420]]); } },
          { z: 1.2, draw: (x) => { drawCharacter(x, mummy({ life: 0, mouth: 'grin', eyes: { lids: 0.1, iris: 11, lookX: 0, lookY: -0.2, fixed: true, open: 1, size: 1.1 }, lightDir: 0 }), 520, 720, 2.5); glow(x, 520, 900, 480, '140,180,255', 0.35); } },
          { z: 1.0, draw: (x) => { // back of her phone + her hand
            x.save(); x.translate(560, 1440); x.rotate(-0.08);
            rrect(x, -200, -380, 400, 760, 50); fillStroke(x, '#1a1a22', OUT, 7);
            rrect(x, -150, -330, 110, 150, 24); fillStroke(x, '#0c0c12', OUT, 4); ellipse(x, -95, -290, 26, 26); x.fillStyle = '#26262e'; x.fill(); ellipse(x, -95, -220, 22, 22); x.fill();
            x.strokeStyle = 'rgba(160,200,255,0.8)'; x.lineWidth = 6; rrect(x, -200, -380, 400, 760, 50); x.stroke();
            x.restore();
            x.save(); x.translate(560, 1440); x.rotate(-0.08);
            for (const sd of [-1, 1]) { for (let i = 0; i < 4; i++) { rrect(x, sd * 200 - (sd > 0 ? 70 : 0), -40 + i * 78, 70, 64, 30); fillStroke(x, SKIN.brown, OUT, 5); } poly(x, [[sd * 170, 120], [sd * 270, 120], [sd * 420, 700], [sd * 200, 700]]); fillStroke(x, SKIN.brown, OUT, 6); poly(x, [[sd * 190, 460], [sd * 330, 430], [sd * 460, 760], [sd * 180, 760]]); fillStroke(x, '#a84050', OUT, 6); }
            x.restore();
            // thumb over the top edge, dipping on each tap
            x.save(); x.translate(620, 1090 + 26 * tap); x.rotate(-0.3); ellipse(x, 0, 0, 34, 70); fillStroke(x, SKIN.brown, OUT, 5); x.restore();
            if (tap > 0) glow(x, 560, 1080, 220, '170,210,255', 0.25 * tap);
          } },
          { z: 0.6, blur: 10, draw: (x) => { quilt(x, [[-300, 1750], [500, 1700], [1380, 1780], [1380, 2400], [-300, 2400]]); } },
        ], cam, env.t);
        dust(ctx, env.t, { n: 20, seed: 8, color: '200,220,255', alpha: 0.25 });
      },
    },
    phoneShot(49.36, (env) => ({ items: env.t >= EV.msg3 ? [mine, c2, p1, p2, c3] : [mine, c2, p1, p2], pop: env.t >= EV.msg3 ? popAt(env.t, EV.msg3) : 1, typing: env.t < EV.msg3 ? 'मम्मी टाइप कर रही हैं...' : null }), { lead: 0, z0: 1.0, z1: 1.2, y1: -110, grade: ['#3a40b0', 0.14] }),
    { // S15 the door again: two feet stand in the light under it; the handle dips on "khol na"
      start: EV.outside, lead: 0.05, grade: ['#c07040', 0.07], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.06, 1.3, 0, 0, 40, 120);
        const feet = smooth((env.t - 55.3) / 0.8);
        const h = env.t > EV.khol ? 0.22 * Math.sin(Math.min(1, (env.t - EV.khol) / 0.5) * Math.PI) + 0.04 * noise1(env.t * 30, 4) * smooth((env.t - 58.2) / 0.2) : 0;
        composeLayers(ctx, [
          { z: 2.0, ...doorWall },
          { z: 1.9, draw: (x) => door(x, env, { feet, handle: h, lightOn: 1 }) },
          { z: 0.6, blur: 9, draw: (x) => { quilt(x, [[-300, 1650], [500, 1700], [1300, 1640], [1300, 2300], [-300, 2300]]); } },
        ], cam, env.t);
        lightShaft(ctx, { x0: 540, y0: 1540, x1a: 100, x1b: 980, y1: 1900, color: '255,200,120', alpha: 0.12, t: env.t });
        dust(ctx, env.t, { n: 26, seed: 7, color: '255,214,150', alpha: 0.35, bokeh: true });
      },
    },
    { // S16 caught between them: the door on one side, the grinning face on the other; she looks at us
      start: EV.ask, lead: 0.08, grade: ['#3a40a0', 0.12], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.12, 0, 0, 0, -30);
        composeLayers(ctx, [
          { z: 3, blur: 12, draw: (x) => { x.drawImage(doorWall.canvas, doorWall.ox, doorWall.oy); x.save(); x.translate(-430, 0); door(x, env, {}); x.restore(); } },
          { z: 1, draw: (x) => { drawCharacter(x, girl({ eyes: { lookX: 0, lookY: 0, fixed: true, open: 1, size: 1.1, iris: 13 }, brows: 'worried', sweat: [[70, -40, 1]], mouth: 'frown', lightDir: 1 }), 520, 800, 2.7); glow(x, 520, 1100, 420, '120,160,255', 0.14); } },
          { z: 0.6, blur: 9, draw: (x) => { x.save(); x.translate(960, 1330); lyingFace(x, 0, 0, 2.4, mummy({ life: 0, mouth: 'grin', eyes: { lids: 0.05, iris: 11, fixed: true, open: 1 } }), { cover: 0.15, sheet: false }); x.restore(); } },
        ], cam, env.t);
        bluePost(ctx, env, 0.14);
      },
    },
    { // S17 the handle in close-up rattles; the light under the door goes out
      start: EV.final, lead: 0.03, grade: ['#c07040', 0.07], vig: 0.95,
      draw(ctx, env) {
        const cam = camPush(env, 2.5, 2.8, 475, 475, 0, 20);
        const rat = Math.max(0, 1 - (env.t - EV.final) / 1.2);
        const off = 1 - smooth((env.t - 64.2) / 0.5);
        composeLayers(ctx, [
          { z: 2.0, ...doorWall },
          { z: 1.9, draw: (x) => door(x, env, { handle: 0.18 * rat * Math.sin(env.t * 45) + 0.4 * smooth((env.t - 65.0) / 1.3), lightOn: off }) },
          { z: 0.7, blur: 12, draw: (x) => { x.fillStyle = '#0c0705'; x.fillRect(1350, -300, 600, H + 600); x.fillStyle = '#2a180c'; x.fillRect(1310, -300, 50, H + 600); } },
        ], cam, env.t);
        ctx.save(); ctx.fillStyle = `rgba(0,0,0,${0.3 * (1 - off)})`; ctx.fillRect(0, 0, W, H); ctx.restore();
        dust(ctx, env.t, { n: 18, seed: 7, color: '255,214,150', alpha: 0.3 * off });
      },
    },
  ];

  // ---------- light rigs per shot (index order of `shots`) ----------
  const PH = { lights: [{ rect: [190, 70, 700, 1380], c: 'white', i: 1.0, steady: true }, { x: 540, y: 760, r: 1250, c: 'phone', i: 0.8, steady: true }], amb: 0.06 };
  const RIGS = [
    { lights: [{ x: 820, y: 300, r: 1300, c: 'moon', i: 0.75 }, { x: 540, y: 1100, r: 620, c: 'warm', i: 0.95 }], amb: 0.12 },                 // S1 exterior
    { lights: [{ x: 930, y: 420, r: 1000, c: 'moon', i: 0.7 }, { x: 740, y: 1230, r: 620, c: 'phone', i: 0.95 }], amb: 0.07 },                  // S2 bedroom
    PH,                                                                                                                                          // lock 1
    { lights: [{ x: 330, y: 1450, r: 1150, c: 'phone', i: 1.0 }, { x: 1100, y: 600, r: 650, c: 'moon', i: 0.5 }], amb: 0.05 },                  // S3b face
    PH,                                                                                                                                          // chat 1
    { lights: [{ x: 340, y: 1420, r: 1100, c: 'phone', i: 1.0 }, { x: 1100, y: 600, r: 620, c: 'moon', i: 0.45 }], amb: 0.05 },                 // S5 eyes
    { lights: [{ x: 880, y: 560, r: 1050, c: 'moon', i: 0.95 }], amb: 0.05 },                                                                   // S6 mummy asleep (side-lit)
    PH, PH,                                                                                                                                      // typing, reply
    { lights: [{ x: 820, y: 620, r: 1050, c: 'moon', i: 0.9 }], amb: 0.05 },                                                                    // S8b red face
    { lights: [{ x: 540, y: 1600, r: 1250, c: 'warm', i: 1.0 }, { x: 540, y: 1600, r: 500, c: 'warm', i: 0.4 }], amb: 0.05 },                   // S9 door knocks
    PH, PH,                                                                                                                                      // papa lock, papa chat
    { lights: [{ x: 340, y: 1420, r: 1100, c: 'phone', i: 1.0 }, { x: 1100, y: 600, r: 620, c: 'moon', i: 0.4 }], amb: 0.05 },                  // S11 head turn
    { lights: [{ x: 650, y: 870, r: 780, c: 'moon', i: 1.0 }], amb: 0.03 },                                                                     // S12 reveal: a slice of moonlight on the eyes
    { lights: [{ x: 560, y: 1150, r: 1000, c: 'phone', i: 1.05 }], amb: 0.02 },                                                                 // S13 phone glow under the quilt
    PH,                                                                                                                                          // chat 3
    { lights: [{ x: 540, y: 1620, r: 1250, c: 'warm', i: 1.0 }, { x: 540, y: 1600, r: 500, c: 'warm', i: 0.4 }], amb: 0.05 },                   // S15 door feet
    { lights: [{ x: 330, y: 1380, r: 1050, c: 'phone', i: 1.0 }, { x: 110, y: 1580, r: 520, c: 'warm', i: 0.7 }, { x: 960, y: 1150, r: 520, c: 'moon', i: 0.35 }], amb: 0.04 }, // S16
    (env) => { const off2 = 1 - smooth((env.t - 64.2) / 0.5); return { lights: [{ x: 540, y: 1500, r: 1300, c: 'warm', i: 1.0 * off2 + 0.0 }, { x: 510, y: 945, r: 620, c: 'moon', i: 0.65, steady: true }], amb: 0.04 }; }, // S17 handle
  ];
  shots.forEach((s, i) => { const d0 = s.draw; const rig = RIGS[i]; s.flash = s.flash || '#40507a'; s.draw = (ctx, env) => { d0(ctx, env); lightsOff(ctx, env, rig); }; });

  return {
    duration: 67.033,
    shots,
    capY: 1270,
    fadeIn: 0.3,
    noCaptions: [],
    keywords: { a1: ['दो'], a2: ['सो'], a3: ['मैसेज'], a4: ['मम्मी'], m1: ['दरवाज़ा', 'बाहर'], a5: ['बगल'], a6: ['सो'], a7: ['बंद'], a8: ['पास'], a9: ['जवाब'], m2: ['नहीं'], a10: ['दस्तक'], k1: ['ठक'], a11: ['पापा'], p1: ['मौसी', 'किसके'], a12: ['धीरे'], a13: ['नहीं'], a14: ['देख'], a15: ['मुस्कुराते'], a16: ['फ़ोन'], a17: ['टाइप'], a18: ['मम्मी'], m3: ['मत'], a19: ['बाहर'], v1: ['खोल'], a20: ['आप'], a21: ['खोलोगे', 'नहीं'] },
    hits: [
      { at: EV.notif, amt: 0.25, len: 0.4 },
      { at: EV.msg1, amt: 0.35, len: 0.5 },
      { at: EV.sting, amt: 1, len: 0.9 },
      ...EV.knocks.map((k) => ({ at: k, amt: 0.5, len: 0.3 })),
      { at: EV.papaNotif, amt: 0.25, len: 0.4 },
      { at: EV.papa2, amt: 0.45, len: 0.6 },
      { at: EV.reveal, amt: 0.6, len: 0.7 },
      { at: EV.msg3, amt: 0.6, len: 0.6 },
      { at: EV.sting2, amt: 0.6, len: 0.6 },
      { at: EV.final, amt: 1, len: 1.0 },
    ],
  };
}
