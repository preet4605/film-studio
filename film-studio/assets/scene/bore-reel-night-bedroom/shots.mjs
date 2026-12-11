// Boring reel (बोरिंग रील): NIGHT. Aashu's room at 2 AM. Her phone screen is the main light; half-dead fairy
// lights are faint warm dots; moonlight through the curtain gap is the cold rim. Every shot names its light.
// Rule: inside a reel = phone UI frame (border, progress bar, icons, cooler + grainier); the real room = full frame.
import { createCanvas } from '@napi-rs/canvas';
import { W, H, composeLayers, fog, glow, ellipse, rrect, poly, fillStroke, radial, linear, lerp, smooth, easeInOut, clamp, noise1, mulberry32, talkAmt, FONT, blink } from '../kit/core.mjs';
import { lamp, keep, lightPost } from '../kit/light.mjs';
import { aashuHead, aashuUpper, aashuLying, aashuBack, bow, gingham, AASHU_SKIN, PINK, HAIR } from './chars_aashu.mjs';

const OUT = '#05070c';
const ease = easeInOut;
const cam = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => { const p = ease(env.p); return { x: lerp(x0, x1, p), y: lerp(y0, y1, p), zoom: lerp(z0, z1, p), shakeX: env.shakeX, shakeY: env.shakeY }; };
const PHONE_C = '205,222,255';

// ---------------- set pieces (new library assets) ----------------
export function wall(x, { col = '#5a5f80' } = {}) { x.fillStyle = col; x.fillRect(-500, -500, W + 1000, H + 1000); }
export function fairyLights(x, pts, t, { on = 1, seed = 4, dead = 0.5, r = 9 } = {}) {
  // string of small bulbs; about half are dead, two stutter. Light: the bulbs themselves (warm)
  x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; x.quadraticCurveTo((ax + bx) / 2, Math.max(ay, by) + 60, bx, by); }
  x.lineWidth = 3; x.strokeStyle = '#1a1a22'; x.stroke();
  const rnd = mulberry32(seed); const n = 22;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), f = u - k;
    const [ax, ay] = pts[k], [bx, by] = pts[k + 1]; const cx = (ax + bx) / 2, cy = Math.max(ay, by) + 60;
    const px = (1 - f) * (1 - f) * ax + 2 * (1 - f) * f * cx + f * f * bx, py = (1 - f) * (1 - f) * ay + 2 * (1 - f) * f * cy + f * f * by + 12;
    const isDead = rnd() < dead; const stutter = rnd() < 0.12 ? (noise1(t * 7 + i, 3) > 0.2 ? 1 : 0.15) : 1;
    ellipse(x, px, py, r * 0.8, r);
    if (isDead || on <= 0) { x.fillStyle = '#2a2420'; x.fill(); continue; }
    const a = on * stutter; x.fillStyle = `rgba(255,${190 + 30 * rnd()},120,${0.5 + 0.5 * a})`; x.fill();
    keep(x, 'ellipse', px, py, r * 1.6, r * 1.6, '255,190,110'); lamp(x, px, py + 20, 90, '255,175,100', 0.35 * a);
  }
}
export function curtainWindow(x, wx, wy, ww, wh, { gap = 60, moon = 1, dawn = 0, noSky = false } = {}) {
  // window with heavy curtains and one gap. Light: moon (cold blue) or dawn (grey-blue) through the gap
  const sky = dawn > 0 ? `rgb(${lerp(40, 150, dawn)},${lerp(52, 165, dawn)},${lerp(90, 190, dawn)})` : '#2a3a70';
  if (!noSky) { x.fillStyle = sky; x.fillRect(wx, wy, ww, wh); }
  if (!dawn && !noSky) glow(x, wx + ww * 0.55, wy + wh * 0.3, 120, '200,215,255', 0.5 * moon);
  for (const sd of [0, 1]) { // curtains
    const cx0 = sd ? wx + ww / 2 + gap / 2 : wx - 40, cx1 = sd ? wx + ww + 40 : wx + ww / 2 - gap / 2;
    x.fillStyle = '#3a3048'; x.fillRect(cx0, wy - 40, cx1 - cx0, wh + 120);
    x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 6; for (let k = cx0 + 20; k < cx1; k += 34) { x.beginPath(); x.moveTo(k, wy - 40); x.lineTo(k + 6, wy + wh + 80); x.stroke(); }
  }
  if (noSky) return;
  keep(x, 'rect', wx + ww / 2 - gap / 2, wy, gap, wh);
  lamp(x, wx + ww / 2, wy + wh * 0.5, wh * 1.1, dawn ? '175,190,220' : '130,155,225', (dawn ? 0.9 : 0.55) * (moon || 1), 'moon');
}
export function poster(x, px, py, w, h, c1, c2) { rrect(x, px, py, w, h, 4); x.fillStyle = c1; x.fill(); x.fillStyle = c2; ellipse(x, px + w * 0.5, py + h * 0.42, w * 0.28, h * 0.22); x.fill(); x.fillRect(px + w * 0.15, py + h * 0.75, w * 0.7, 10); }
export function roomWall(x, t, o = {}) {
  wall(x);
  curtainWindow(x, o.winX ?? 720, o.winY ?? 260, 300, 520, { gap: o.gap ?? 50, dawn: o.dawn || 0 });
  poster(x, 120, 300, 200, 270, '#4a5a7a', '#7a6a8a'); poster(x, 380, 380, 150, 200, '#6a4a5a', '#8a7a6a');
  fairyLights(x, [[40, 220], [360, 250], [700, 210], [1060, 240]], t, { on: o.fairy ?? 1, dead: 0.5 });
}
export function bedBack(x, y = 1080) { // headboard + pillow + mattress top
  rrect(x, -60, y - 380, W + 120, 420, 30); fillStroke(x, '#4a3a34', OUT, 6);
  rrect(x, -60, y - 30, W + 120, 900, 20); x.fillStyle = '#6b5a78'; x.fill();
  x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 8; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(-60 + i * 230, y + 20); x.quadraticCurveTo(i * 230 + 60, y + 200, -40 + i * 250, y + 600); x.stroke(); }
}
export function pillow(x, px, py, s = 1) { ellipse(x, px, py, 230 * s, 80 * s); fillStroke(x, '#7e7a96', OUT, 5); }
// phone screen content (drawn at origin, w x h)
export function screenUI(x, w, h, o = {}) {
  x.save(); rrect(x, 0, 0, w, h, 14); x.clip();
  x.fillStyle = o.bg || '#0c0f18'; x.fillRect(0, 0, w, h);
  if (o.content) o.content(x, w, h);
  if (o.icons !== false) { // right rail icons + progress bar
    const ix = w - 0.12 * w; x.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i++) { ellipse(x, ix, h * (0.55 + i * 0.1), w * 0.035, w * 0.035); x.fill(); }
    x.fillStyle = 'rgba(255,255,255,0.3)'; x.fillRect(w * 0.04, h - h * 0.025, w * 0.92, h * 0.008);
    x.fillStyle = '#fff'; x.fillRect(w * 0.04, h - h * 0.025, w * 0.92 * clamp(o.progress ?? 0.4), h * 0.008);
  }
  if (o.battery != null) { x.font = `bold ${Math.round(w * 0.06)}px ${FONT}`; x.fillStyle = o.battery <= 4 ? '#ff5a4a' : '#ffd27a'; x.textAlign = 'right'; x.fillText(`${o.battery}%`, w * 0.94, h * 0.05); x.textAlign = 'left'; }
  x.restore();
}
export function phoneFront(x, px, py, s, o = {}) { // phone held up facing camera
  x.save(); x.translate(px, py); x.scale(s, s);
  rrect(x, -110, -200, 220, 400, 28); fillStroke(x, '#14161c', OUT, 6);
  x.save(); x.translate(-98, -186); screenUI(x, 196, 372, o); x.restore();
  keep(x, 'rect', -98, -186, 196, 372);
  if ((o.light ?? 1) > 0) lamp(x, 0, 0, 900, PHONE_C, 0.9 * (o.light ?? 1));
  x.restore();
}
// the creature: grey-white, screen-glare sheen, four too-long fingers with an extra knuckle, dark cracked nails
export function creatureHand(x, px, py, s, rot = 0, o = {}) {
  // one consistent design: a long grey-pale human arm with skin, a narrow palm, four too-long fingers with one joint too many,
  // dirty cracked nails. Always mostly in shadow: dark body, only a thin rim catches the light (o.light = direction to the light, radians)
  const OX = 320, OY = 420, CW = 640, CH = 960;
  const curl = o.curl ?? 0.2, la = o.light ?? -2.4, rimA = (o.rimA ?? 0.85) * 0.7;
  const fingers = [];
  for (let i = 0; i < 4; i++) {
    const L = [46, 40, 36, 30].map((v) => v * (i === 1 || i === 2 ? 1.18 : 1)); let fx = -31 + i * 21, fy = 0, ang = -Math.PI / 2 + (-0.5 + i * 0.33) * 0.5; const pts = [[fx, fy]];
    for (const l of L) { fx += Math.cos(ang) * l; fy += Math.sin(ang) * l; pts.push([fx, fy]); ang += curl + (i % 2 ? 0.05 : -0.03); }
    fingers.push({ pts, ang });
  }
  const W = [31, 27, 24, 20];
  const shape = (c) => { c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(0, 30); c.bezierCurveTo(-10, 160, 14, 280, 4, 470); c.lineWidth = 60; c.stroke(); c.beginPath(); c.moveTo(0, 40); c.lineTo(0, 110); c.lineWidth = 70; c.stroke();
    c.beginPath(); c.moveTo(-42, -4); c.quadraticCurveTo(-48, 50, -30, 100); c.lineTo(30, 100); c.quadraticCurveTo(46, 50, 40, -6); c.quadraticCurveTo(0, -20, -42, -4); c.fill();
    for (const { pts } of fingers) { for (let k = 0; k < pts.length - 1; k++) { c.beginPath(); c.moveTo(pts[k][0], pts[k][1]); c.lineTo(pts[k + 1][0], pts[k + 1][1]); c.lineWidth = W[k]; c.stroke(); }
      for (let k = 1; k < pts.length - 1; k++) { c.beginPath(); c.arc(pts[k][0], pts[k][1], W[k] * 0.56, 0, 6.29); c.fill(); } } };
  const mk = () => { const cv = createCanvas(CW, CH), c = cv.getContext('2d'); c.translate(OX, OY); c.fillStyle = '#fff'; c.strokeStyle = '#fff'; return [cv, c]; };
  const [M, mc] = mk(); shape(mc);
  // body: grey-pale skin that falls into black along the arm and away from the light
  const [B, bc] = mk(); bc.setTransform(1, 0, 0, 1, 0, 0); bc.drawImage(M, 0, 0); bc.globalCompositeOperation = 'source-in';
  const g = bc.createLinearGradient(OX, OY - 200, OX, OY + 470); g.addColorStop(0, '#4a4b52'); g.addColorStop(0.3, '#2f3036'); g.addColorStop(0.6, '#141519'); g.addColorStop(1, '#060608');
  bc.fillStyle = g; bc.fillRect(0, 0, CW, CH);
  const dx = Math.cos(la), dy = Math.sin(la);
  const sh = bc.createLinearGradient(OX + dx * 60, OY + dy * 60, OX - dx * 60, OY - dy * 60); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.55)');
  bc.globalCompositeOperation = 'source-atop'; bc.fillStyle = sh; bc.fillRect(0, 0, CW, CH);
  // skin detail: wrinkles over every joint, tendons on the back of the hand
  bc.setTransform(1, 0, 0, 1, OX, OY); bc.strokeStyle = 'rgba(0,0,0,0.32)'; bc.lineWidth = 1.2;
  for (const { pts } of fingers) for (let k = 1; k < pts.length - 1; k++) { const [jx, jy] = pts[k]; for (const o2 of [-4, 0, 4]) { bc.beginPath(); bc.moveTo(jx - 7, jy + o2); bc.quadraticCurveTo(jx, jy + o2 - 3, jx + 7, jy + o2); bc.stroke(); } }
  bc.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 90; i++) { const r = mulberry32(i * 7 + 3), qx = (r() - 0.5) * 90, qy = -150 + r() * 330; bc.fillStyle = r() > 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(120,125,135,0.10)'; bc.beginPath(); bc.arc(qx, qy, 2 + r() * 5, 0, 6.29); bc.fill(); }
  // rim: the edge of the shape that faces the light
  const [R, rc] = mk(); rc.setTransform(1, 0, 0, 1, 0, 0); rc.drawImage(M, 0, 0); rc.globalCompositeOperation = 'destination-out'; rc.drawImage(M, -dx * 9, -dy * 9);
  rc.globalCompositeOperation = 'source-in'; rc.fillStyle = 'rgba(185,195,220,1)'; rc.fillRect(0, 0, CW, CH);
  rc.globalCompositeOperation = 'destination-in'; const fadeR = rc.createLinearGradient(OX, OY - 240, OX, OY + 300); fadeR.addColorStop(0, 'rgba(0,0,0,1)'); fadeR.addColorStop(0.6, 'rgba(0,0,0,0.5)'); fadeR.addColorStop(1, 'rgba(0,0,0,0)'); rc.fillStyle = fadeR; rc.fillRect(0, 0, CW, CH);
  x.save(); x.translate(px, py); x.rotate(rot); x.scale(s, s);
  x.drawImage(B, -OX, -OY); x.globalAlpha = rimA; x.drawImage(R, -OX, -OY); x.globalAlpha = 1;
  // nails: long, dirty, cracked, ragged tips
  for (const { pts, ang } of fingers) { const [fx, fy] = pts[pts.length - 1]; x.save(); x.translate(fx, fy); x.rotate(ang + Math.PI / 2);
    poly(x, [[-6.5, 4], [6.5, 4], [5, -14], [3, -24], [1, -20], [-1, -27], [-4, -17]]); x.fillStyle = '#2a2219'; x.fill();
    x.strokeStyle = 'rgba(120,105,70,0.55)'; x.lineWidth = 1.2; x.stroke();
    x.strokeStyle = 'rgba(10,8,6,0.9)'; x.beginPath(); x.moveTo(-2, 2); x.lineTo(1, -9); x.lineTo(-1, -15); x.stroke(); x.restore(); }
  x.restore();
}
export function creatureEyes(x, px, py, s, open = 1, turn = 1) { // small wet glints: dark iris, one sharp highlight, a thin wet rim
  if (open <= 0.02) return;
  for (const sd of [-1, 1]) {
    const ex = px + sd * 34 * s * turn, r = 6.5 * s, hh = r * 0.62 * open;
    x.save(); x.beginPath(); x.ellipse(ex, py, r * turn, hh, sd * 0.08, 0, Math.PI * 2); x.fillStyle = 'rgba(150,165,150,0.85)'; x.fill();
    x.beginPath(); x.ellipse(ex, py, r * 0.42 * turn, hh * 0.9, 0, 0, Math.PI * 2); x.fillStyle = '#050505'; x.fill();
    x.beginPath(); x.ellipse(ex - r * 0.3, py - hh * 0.35, r * 0.22, r * 0.16, 0, 0, Math.PI * 2); x.fillStyle = '#ffffff'; x.fill();
    x.restore();
    keep(x, 'ellipse', ex, py, r * 1.3, hh * 1.5);
    glow(x, ex, py, 16 * s, '170,190,170', 0.2 * open);
  }
}
export function breathPuff(x, px, py, t, period = 2.6, a = 0.35) {
  const ph = (t % period) / period; if (ph > 0.7) return; const u = ph / 0.7;
  x.save(); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) { const r = 30 + 90 * u + i * 16; x.fillStyle = radial(x, px + i * 10 * u, py - 60 * u - i * 18, r, [[0, `rgba(210,225,255,${a * (1 - u) * 0.5})`], [1, 'rgba(210,225,255,0)']]); x.fillRect(px - r * 2, py - 200, r * 4, 400); }
  x.restore();
}
// full-frame phone UI around an in-reel picture (drawn after the picture, before the light pass)
export function reelFrame(ctx, env, progress) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(40,90,140,0.16)'; ctx.globalCompositeOperation = 'screen'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  for (let y = 0; y < H; y += 6) { ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, y, W, 2); }
  ctx.restore();
}
export function reelUI(ctx, env, progress) { // drawn after the light pass so it stays readable
  ctx.save();
  ctx.lineWidth = 26; ctx.strokeStyle = '#05060a'; rrect(ctx, 13, 13, W - 26, H - 26, 60); ctx.stroke();
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(200,215,240,0.35)'; rrect(ctx, 30, 30, W - 60, H - 60, 48); ctx.stroke();
  const ix = 970;
  const icon = (y, k) => { ctx.save(); ctx.translate(ix, y); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 3;
    if (k === 0) { ctx.beginPath(); ctx.moveTo(0, 18); ctx.bezierCurveTo(-40, -10, -22, -36, 0, -16); ctx.bezierCurveTo(22, -36, 40, -10, 0, 18); ctx.fill(); ctx.stroke(); }
    else if (k === 1) { ellipse(ctx, 0, 0, 28, 24); ctx.fill(); poly(ctx, [[-14, 18], [-24, 34], [2, 22]]); ctx.fill(); }
    else { poly(ctx, [[-26, -6], [26, -26], [10, 26], [2, 6]]); ctx.fill(); }
    ctx.restore(); };
  [1180, 1300, 1420].forEach((y, i) => icon(y, i));
  ctx.font = `bold 34px ${FONT}`; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText('2.1K', 940, 1240); ctx.fillText('418', 948, 1360);
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(60, 1820, W - 120, 8);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(60, 1820, (W - 120) * clamp(progress), 8);
  ctx.restore();
}
// Instagram-style comment-reply sticker (fictional handle)
export function sticker(ctx, a) {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a;
  const x0 = 150, y0 = 300, w = 780, h = 190;
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 24; rrect(ctx, x0, y0, w, h, 34); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.shadowBlur = 0;
  ellipse(ctx, x0 + 60, y0 + 62, 30, 30); ctx.fillStyle = PINK; ctx.fill();
  ctx.save(); ctx.translate(x0 + 60, y0 + 78); ctx.scale(0.22, 0.22); bow(ctx, 0, -110, 1, 0.2); ctx.restore();
  ctx.font = `600 32px ${FONT}`; ctx.fillStyle = '#7a7a82'; ctx.fillText('Reply to aashu.raat_ko\'s comment', x0 + 110, y0 + 72);
  ctx.font = `bold 50px ${FONT}, "Noto Color Emoji"`; ctx.fillStyle = '#111'; ctx.fillText('ye kya bore reel 😴', x0 + 50, y0 + 148);
  ctx.restore();
}

export default function spec(tl) {
  const L = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
  const word = (id, i) => { const ws = tl.words.filter((w) => w.line_id === id); return ws[Math.max(0, Math.min(i, ws.length - 1))].start_s; };
  const talk = (id, t) => talkAmt(tl, id, t);
  const END = L.a3.end_s;
  const OFF = word('n20', 1); // the screen dies on "बुझ"
  const LAST = END + 0.3, CUT = LAST + 1.0; // last frame, hit + cut to black

  // reusable: the real room behind her (lying), light = phone + fairy + moon gap
  const bedroom = (env, o = {}) => [
    { z: 4, draw: (x) => roomWall(x, env.t, { fairy: o.fairy ?? 1 }) },
    { z: 2.2, draw: (x) => { bedBack(x, 1150); pillow(x, 300, 1120, 1); } },
    { z: 1.05, draw: (x) => { lamp(x, 900, 520, 560, '130,155,225', 0.32, 'moon'); } }, // window rim on her right side
    ...(o.fg === false ? [] : [{ z: 0.7, blur: 9, draw: (x) => { // foreground occluders, out of focus: quilt mound bottom-left, bed post on the left
      x.beginPath(); x.moveTo(-300, H + 300); x.lineTo(-300, 1760); x.quadraticCurveTo(120, 1660, 380, 1790); x.quadraticCurveTo(520, 1860, 640, H + 300); x.closePath(); x.fillStyle = '#3a2a3c'; x.fill();
      x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 8; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(-200 + i * 160, 1800 + i * 10); x.quadraticCurveTo(-120 + i * 160, 1880, -60 + i * 170, H + 100); x.stroke(); }
      rrect(x, -60, 900, 70, H, 14); x.fillStyle = '#120d10'; x.fill(); } }]),
  ];
  const lyingAashu = (env, o) => ({ z: 1.2, draw: (x) => {
    x.save(); x.translate(o.x ?? 540, o.y ?? 1000); x.scale(o.s ?? 1.6, o.s ?? 1.6);
    const br = Math.sin(env.t * 1.6) * 3; x.translate(0, br);
    aashuLying(x, { t: env.t, ...o.face });
    lamp(x, 0, 170, 520, PHONE_C, o.ph ?? 1.0); // phone screen, under her chin
    glow(x, 0, 200, 260, PHONE_C, 0.22 * (o.ph ?? 1));
    x.restore();
  } });

  const shots = [
    { // S1 0:00 hook. Lying on her stomach, phone-lit from below. Light: phone (cold white), fairy dots, moon gap
      start: 0, vig: 0.9, over: (ctx, env) => sticker(ctx, smooth(env.t / 0.25) * (1 - smooth((env.t - 2.9) / 0.3))),
      draw(ctx, env) {
        composeLayers(ctx, [...bedroom(env), lyingAashu(env, { y: 1060, s: 1.55, face: { eyes: { lids: 0.42, lidColor: '#c99070', lookY: 0.55, open: blink(env.t, 2) }, mouth: 'neutral' } }),
          { z: 0.6, blur: 8, draw: (x) => { x.fillStyle = '#0b0a12'; ellipse(x, 540, 2050, 900, 260); x.fill(); } }], cam(env, 1.0, 1.1, 0, 0, 30, -20), env.t);
      },
    },
    { // S2 0:05 her POV to the window: across the lane, other windows with phone glows. Light: moon + their phones
      start: 'n3', vig: 0.9,
      draw(ctx, env) {
        const flash = word('n3', 9) <= env.t && env.t < word('n3', 9) + 0.12 ? 1 : 0;
        composeLayers(ctx, [
          { z: 5, draw: (x) => { x.fillStyle = '#1c2546'; x.fillRect(-400, -400, W + 800, H + 800); glow(x, 760, 380, 160, '200,215,255', 0.4); } },
          { z: 3, draw: (x) => { x.fillStyle = '#3a3e54'; x.fillRect(80, 520, 920, 1500); lamp(x, 700, 700, 1100, '130,155,225', 0.6, 'moon');
            [[220, 700, 1], [620, 700, 0], [220, 1080, 0], [620, 1080, 1], [420, 1460, 1]].forEach(([wx, wy, on], i) => {
              rrect(x, wx, wy, 240, 280, 6); x.fillStyle = '#10131e'; x.fill();
              if (on) { const px = wx + 120 + Math.sin(env.t + i) * 6, py = wy + 190; rrect(x, px - 14, py - 24, 28, 46, 5); x.fillStyle = (i === 3 && flash) ? '#ffffff' : '#cfe0ff'; x.fill(); keep(x, 'rect', px - 14, py - 24, 28, 46); lamp(x, px, py - 30, 200, PHONE_C, 0.8); }
            }); } },
          { z: 1.5, draw: (x) => curtainWindow(x, -40, -60, 1160, 1900, { gap: 820, noSky: true }) },
        ], cam(env, 1.0, 1.06, 20, -20), env.t);
      },
    },
    { // S3 0:08 over her shoulder, thumb flicking reels. Light: the phone on her cheek and bow
      start: 'n4', vig: 0.9,
      draw(ctx, env) {
        const flick = Math.floor(env.lt / 0.55);
        composeLayers(ctx, [...bedroom(env),
          { z: 1.3, draw: (x) => { phoneFront(x, 600, 1050, 1.7, { progress: (env.lt % 0.55) / 0.55 * 0.4, content: (c, w, h) => { const rr = mulberry32(flick + 3); c.fillStyle = `hsl(${220 + rr() * 60},30%,${14 + rr() * 10}%)`; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,0.12)'; ellipse(c, w * (0.3 + rr() * 0.4), h * 0.45, w * 0.2, w * 0.24); c.fill(); const sw = (env.lt % 0.55) < 0.12 ? (env.lt % 0.55) / 0.12 : 1; c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(0, h * sw, w, h); } }); } },
          { z: 0.85, draw: (x) => { x.save(); x.translate(300, 1180); x.scale(1.9, 1.9); aashuBack(x, { t: env.t }); x.restore(); lamp(x, 470, 1050, 380, PHONE_C, 0.6); } },
          { z: 0.7, draw: (x) => { const th = Math.sin(env.lt / 0.55 * Math.PI * 2) * 40; x.save(); x.translate(720, 1420 - th); x.rotate(-0.4); rrect(x, -24, -80, 48, 140, 22); fillStroke(x, AASHU_SKIN, '#2a1810', 5); x.restore(); } },
        ], cam(env, 1.0, 1.08, 0, 30, 0, -20), env.t);
      },
    },
    { // S4 0:13 screen insert: she types the comment, then her smirk. Light: screen
      start: 'n5', vig: 0.9,
      draw(ctx, env) {
        const typeT = clamp((env.t - word('n5', 7)) / 0.9); const txt = 'ye kya bore reel'.slice(0, Math.round(typeT * 16));
        const face = env.t > L.n5.end_s - 0.6;
        if (!face) {
          composeLayers(ctx, [{ z: 1, draw: (x) => { x.fillStyle = '#04050a'; x.fillRect(-300, -300, W + 600, H + 600); phoneFront(x, 540, 960, 4.2, { icons: false, content: (c, w, h) => {
            c.fillStyle = '#121620'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c2230'; c.fillRect(0, h * 0.55, w, h);
            c.font = `bold 13px ${FONT}`; c.fillStyle = '#9aa3b8'; c.fillText('Comments', w * 0.36, h * 0.6);
            for (let i = 0; i < 3; i++) { ellipse(c, 18, h * (0.67 + i * 0.07), 8, 8); c.fillStyle = '#3a4258'; c.fill(); c.fillStyle = '#5a6278'; c.fillRect(32, h * (0.66 + i * 0.07), 80 + i * 20, 5); }
            rrect(c, 8, h * 0.88, w - 16, 26, 13); c.fillStyle = '#2a3142'; c.fill(); c.font = `12px ${FONT}`; c.fillStyle = '#fff'; c.fillText(txt + (Math.floor(env.t * 3) % 2 ? '|' : ''), 18, h * 0.88 + 17);
          } }); } }], cam(env, 1.0, 1.04), env.t);
        } else {
          composeLayers(ctx, [...bedroom(env), lyingAashu(env, { y: 1080, s: 2.3, face: { eyes: { lids: 0.35, lidColor: '#c99070', lookY: 0.5, lookX: 0.2 }, mouth: 'smile', brows: 'raised' } })], cam(env, 1.0, 1.04, 0, 0, -60, -60), env.t);
        }
      },
    },
    { // S5 0:17 flashback, same room, earlier night: scowling, she watches one reel to the end. Light: phone; desaturated grade
      start: 'n6', vig: 0.95, grade: ['#3a4250', 0.35],
      draw(ctx, env) {
        const typing = env.t > word('n6', 9);
        composeLayers(ctx, [...bedroom(env),
          { z: 1.2, draw: (x) => { x.save(); x.translate(540, 900); x.scale(1.25, 1.25); aashuUpper(x, { arms: 'phone' }); aashuHead(x, { eyes: { lids: 0.25, lidColor: '#c99070', lookY: 0.6 }, brows: 'angry', mouth: 'frown' });
            x.save(); x.translate(0, 470); rrect(x, -60, -96, 120, 190, 16); fillStroke(x, '#1a1c24', '#2a1810', 5); x.restore();
            for (const sd of [-1, 1]) { ellipse(x, sd * 60, 470, 24, 30); fillStroke(x, AASHU_SKIN, '#2a1810', 4); }
            lamp(x, 0, 380, 560, PHONE_C, 1.0); glow(x, 0, 380, 240, PHONE_C, 0.2); x.restore(); } },
        ], cam(env, 1.02, 1.1, 0, 0, 0, -30), env.t);
        // the reel's progress bar filling to the end (unreadable title), as a small floating phone-UI strip
        ctx.save(); ctx.globalAlpha = 0.85; rrect(ctx, 300, 380, 480, 10, 5); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill(); rrect(ctx, 300, 380, 480 * clamp(env.lt / (env.dur * 0.7)), 10, 5); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
        if (typing) { ctx.save(); rrect(ctx, 300, 420, 480, 80, 40); ctx.fillStyle = 'rgba(30,34,46,0.92)'; ctx.fill(); ctx.font = `bold 40px ${FONT}`; ctx.fillStyle = '#fff'; ctx.fillText('sabse bore'.slice(0, Math.round(clamp((env.t - word('n6', 9)) / 0.7) * 10)), 330, 474); ctx.restore(); }
      },
    },
    { // S6 0:22 lock screen: Thu 2:04, battery 9%. Light: the screen
      start: 'n7', vig: 0.85,
      draw(ctx, env) {
        composeLayers(ctx, [{ z: 1, draw: (x) => { x.fillStyle = '#030408'; x.fillRect(-300, -300, W + 600, H + 600);
          phoneFront(x, 540, 980, 4.4, { icons: false, battery: 9, content: (c, w, h) => { c.fillStyle = linear(c, 0, 0, 0, h, [[0, '#1a2140'], [1, '#07080f']]); c.fillRect(0, 0, w, h);
            c.textAlign = 'center'; c.fillStyle = '#e8eeff'; c.font = `600 15px ${FONT}`; c.fillText('Thursday, 11 December', w / 2, h * 0.17); c.font = `bold 64px ${FONT}`; c.fillText('2:04', w / 2, h * 0.34); c.textAlign = 'left'; } }); } }], cam(env, 1.0, 1.06), env.t);
      },
    },
    { // S7 0:25 IN REEL: her own room from the ceiling corner. Light: moon (blue) through the gap, fairy lights half on
      start: 'n8', vig: 0.9, reel: 0.55,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 3, draw: (x) => { x.fillStyle = '#3e4462'; x.fillRect(-400, -400, W + 800, 900); fairyLights(x, [[-20, 260], [400, 300], [800, 250], [1100, 290]], env.t, { dead: 0.5, seed: 4 }); curtainWindow(x, 760, -40, 260, 380, { gap: 40 }); } },
          { z: 2.4, draw: (x) => { poly(x, [[-400, 500], [W + 400, 500], [W + 600, H + 400], [-600, H + 400]]); x.fillStyle = '#3a3040'; x.fill(); x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = 4; for (let i = -6; i < 12; i++) { x.beginPath(); x.moveTo(i * 120, 500); x.lineTo(i * 220 - 300, H + 400); x.stroke(); } } },
          { z: 1.8, draw: (x) => { poly(x, [[200, 760], [900, 720], [1000, 1500], [120, 1560]]); fillStroke(x, '#5d4f6c', OUT, 6); poly(x, [[200, 760], [900, 720], [905, 780], [205, 820]]); x.fillStyle = '#4a3a34'; x.fill();
            x.save(); x.translate(520, 1050); x.rotate(-0.08); ellipse(x, 0, 120, 70, 150); x.save(); x.clip(); gingham(x, -80, -40, 80, 280, 12); x.restore(); ellipse(x, 0, 0, 52, 54); x.fillStyle = HAIR; x.fill(); bow(x, 18, -40, 0.4, 0.2); x.restore();
            glow(x, 520, 1130, 120, PHONE_C, 0.6); lamp(x, 520, 1120, 260, PHONE_C, 0.6);
            lamp(x, 560, 900, 900, '130,155,225', 0.55, 'moon'); } },
        ], cam(env, 1.0, 1.12, 0, 0, -20, 20), env.t);
        reelFrame(ctx, env);
      },
    },
    { // S8a 0:28 she looks up from the phone. Light: phone from below
      start: 'n8@end', lead: 0.0, vig: 0.92,
      draw(ctx, env) {
        const up = smooth((env.t - L.n8.end_s - 0.05) / 0.35);
        composeLayers(ctx, [...bedroom(env), lyingAashu(env, { y: 1180, s: 2.6, face: { eyes: { lookY: lerp(0.55, -0.6, up), size: 1.05 + 0.1 * up, open: 1 }, mouth: 'neutral', brows: up > 0.5 ? 'worried' : 'neutral', rot: -0.04 * up } })], cam(env, 1.0, 1.14, 0, 0, -120, -170), env.t);
      },
    },
    { // S8b 0:29 reverse: her wall, the same half-dead fairy lights; her head in the foreground. Light: fairy dots + moon gap
      start: 'n9b', lead: 0.0, vig: 0.92, flash: '#9fb4ff',
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 3, draw: (x) => roomWall(x, env.t, { fairy: 1 }) },
          { z: 0.8, draw: (x) => { x.save(); x.translate(540, 1750); x.scale(2.6, 2.6); aashuBack(x, { t: env.t, bowShake: 0.4 }); x.restore(); lamp(x, 540, 1950, 500, PHONE_C, 0.6); } },
        ], cam(env, 1.0, 1.1, 0, 0, -60, -100), env.t);
      },
    },
    { // S9a 0:31 IN REEL: under the bed, a long pale arm slides out. Light: moon edge only
      start: 'n10', vig: 0.92, reel: 0.7,
      draw(ctx, env) {
        const slide = ease(clamp(env.lt / (env.dur * 0.9)));
        composeLayers(ctx, [
          { z: 3, draw: (x) => { x.fillStyle = '#2c2a3c'; x.fillRect(-400, -400, W + 800, H + 800); } },
          { z: 2, draw: (x) => { x.fillStyle = '#05060a'; x.fillRect(-400, 500, W + 800, 520); x.fillStyle = '#3d3348'; x.fillRect(-400, 420, W + 800, 100); // bed underside + frame
            poly(x, [[-400, 1020], [W + 400, 1020], [W + 600, H + 400], [-600, H + 400]]); x.fillStyle = '#3a3a52'; x.fill(); lamp(x, 900, 1500, 900, '130,155,225', 0.8, 'moon'); } },
          { z: 1.4, draw: (x) => creatureHand(x, lerp(380, 520, slide), lerp(900, 1320, slide), 1.25, lerp(-1.35, -1.0, slide), { curl: 0.35 }) },
          { z: 1.39, draw: (x) => { x.fillStyle = '#05060a'; x.fillRect(-400, 500, 520, 520); } },
        ], cam(env, 1.0, 1.08, 0, 0, 0, 30), env.t);
        reelFrame(ctx, env);
      },
    },
    { // S9b 0:33 the REAL floor at the edge of her phone glow; nails glint once. Light: phone glow pool fading to black
      start: 'n11', vig: 0.94,
      draw(ctx, env) {
        const g = smooth((env.t - word('n11', 3)) / 0.3) * (1 - smooth((env.t - word('n11', 3) - 0.7) / 0.4));
        composeLayers(ctx, [
          { z: 2, draw: (x) => { x.fillStyle = '#4a3c3a'; x.fillRect(-400, -400, W + 800, H + 800); x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 5; for (let i = -10; i < 30; i++) { x.beginPath(); x.moveTo(-400, i * 110); x.lineTo(W + 400, i * 110 + 140); x.stroke(); }
            x.fillStyle = '#6b5a78'; x.fillRect(-400, -400, W + 800, 560); rrect(x, -400, 120, W + 800, 60, 10); x.fillStyle = '#5a4a64'; x.fill();
            lamp(x, 540, 0, 900, PHONE_C, 0.9); } },
          { z: 1.3, draw: (x) => { x.save(); x.globalAlpha = g; for (let i = 0; i < 4; i++) { ellipse(x, 840 + i * 26, 1500 - i * 8, 6, 14, 0.3); x.fillStyle = '#e9eef8'; x.fill(); keep(x, 'ellipse', 840 + i * 26, 1500 - i * 8, 10, 18, '200,220,255'); } x.restore(); } },
        ], cam(env, 1.0, 1.0, 0, 0, -40, 60), env.t);
      },
    },
    { // S10 0:36 big close-up from below: eyes shut, slow breath, vapour. Light: phone from below
      start: 'n12', vig: 0.92,
      draw(ctx, env) {
        const shut = env.t > word('n12', 4) ? 1 : 0;
        composeLayers(ctx, [...bedroom(env),
          { z: 1.0, draw: (x) => { x.save(); x.translate(540, 1000); x.scale(3.4, 3.4); aashuHead(x, { t: env.t, eyes: shut ? { mode: 'closed' } : { lookY: -0.4, size: 1.1 }, brows: 'worried', mouth: shut ? 'neutral' : 'open', mouthOpen: 0.2 }); x.restore();
            lamp(x, 540, 1500, 700, PHONE_C, 1.0); if (shut) breathPuff(x, 560, 1240, env.t - word('n12', 4), 2.8, 0.9); } },
        ], cam(env, 1.0, 1.06, 0, 0, 0, -30), env.t);
      },
    },
    { // S11 0:42 IN REEL: under the bed, two rectangular glints turn to camera. Light: none but the glints
      start: 'n14', vig: 0.95, reel: 0.85,
      draw(ctx, env) {
        const turn = smooth((env.t - word('n14', 4)) / 0.8); const fl = Math.abs(env.t - (word('n14', 4) + 0.8)) < 0.034;
        composeLayers(ctx, [
          { z: 2, draw: (x) => { x.fillStyle = '#05060a'; x.fillRect(-400, -400, W + 800, H + 800); x.fillStyle = '#1e1e2c'; x.fillRect(-400, 1260, W + 800, 900); lamp(x, 900, 1700, 600, '130,155,225', 0.5, 'moon'); } },
          { z: 1.2, draw: (x) => creatureEyes(x, 540 + (1 - turn) * 80, 1000, 2.6, 1, lerp(0.25, 1, turn)) },
        ], cam(env, 1.0, 1.12), env.t);
        reelFrame(ctx, env);
        if (fl) { ctx.fillStyle = 'rgba(230,240,255,0.5)'; ctx.fillRect(0, 0, W, H); }
      },
    },
    { // S12 0:45 over the phone onto her face; startled at her name. Light: screen
      start: 'n15', vig: 0.92,
      draw(ctx, env) {
        const jolt = smooth((env.t - L.p1.start_s) / 0.2);
        composeLayers(ctx, [...bedroom(env), lyingAashu(env, { y: 1100 + 40 * jolt, s: 2.3, face: { eyes: { lookY: lerp(0.5, 0.1, jolt), size: 1 + 0.18 * jolt, mode: jolt > 0.5 ? 'scared' : undefined }, mouth: jolt > 0.5 ? 'open' : 'neutral', mouthOpen: 0.3, brows: jolt > 0.5 ? 'worried' : 'neutral' }, ph: 1.0 })], cam(env, 1.0, 1.08 - 0.05 * jolt, 0, 0, -60, -80), env.t);
      },
    },
    { // S13a 0:48 tight on lips pressed, bow trembling, tears starting. Light: phone from below
      start: 'n16', vig: 0.93,
      draw(ctx, env) {
        composeLayers(ctx, [...bedroom(env),
          { z: 1.0, draw: (x) => { x.save(); x.translate(560, 760); x.scale(4.4, 4.4); aashuHead(x, { t: env.t, eyes: { lookY: 0.2, size: 1.08, open: 0.9 }, brows: 'worried', pressed: env.t > word('n16', 6), bowShake: 1, tears: smooth((env.t - L.n16.start_s) / 3) * 0.7 }); x.restore();
            lamp(x, 560, 1400, 700, PHONE_C, 0.95); } },
        ], cam(env, 1.0, 1.05, 0, 0, 40, 0), env.t);
      },
    },
    { // S13b 0:52 the phone in the foreground at 4%, her pressed lips behind it; the screen dims a step. Light: dimmer phone
      start: 'n17', vig: 0.94,
      draw(ctx, env) {
        const dim = env.t > word('n17', 4) ? 0.62 : 1;
        composeLayers(ctx, [...bedroom(env, { fairy: 0.8 }),
          { z: 1.6, draw: (x) => { x.save(); x.translate(540, 640); x.scale(2.2, 2.2); aashuHead(x, { t: env.t, eyes: { lookY: 0.7, open: 0.85 }, brows: 'worried', pressed: true, bowShake: 1, tears: 0.7 }); x.restore(); } },
          { z: 0.8, draw: (x) => { phoneFront(x, 540, 1330, 1.6, { light: dim, icons: false, content: (c, w, h) => { c.fillStyle = '#0a0d16'; c.fillRect(0, 0, w, h); const lv = dim < 1 ? 4 : 9; const col = dim < 1 ? '#ff7a3a' : '#ffd27a'; c.strokeStyle = col; c.lineWidth = 4; rrect(c, w * 0.25, h * 0.4, w * 0.46, h * 0.14, 8); c.stroke(); c.fillStyle = col; c.fillRect(w * 0.71, h * 0.445, w * 0.04, h * 0.05); c.fillRect(w * 0.26, h * 0.41, w * 0.44 * lv / 100 + 3, h * 0.12); c.font = `bold 34px ${FONT}`; c.textAlign = 'center'; c.fillText(lv + '%', w / 2, h * 0.68); c.textAlign = 'left'; c.fillStyle = `rgba(0,0,0,${(1 - dim) * 0.6})`; c.fillRect(0, 0, w, h); } }); } },
        ], cam(env, 1.0, 1.04), env.t);
      },
    },
    { // S14 0:55 we are under the bed, at floor level, looking out: mattress slats and frame rail overhead, the sheet edge hanging,
      // her hand dangling over the edge in the phone glow, black gap around us. Her own voice speaks from here. Light: phone glow over the edge
      start: 'n18', vig: 0.95,
      draw(ctx, env) {
        const sw = Math.sin(env.t * 0.7);
        const DY = 230, sh = (L2) => L2.map((l) => ({ ...l, draw: (x) => { x.save(); x.translate(0, DY); l.draw(x); x.restore(); } }));
        composeLayers(ctx, sh([
          { z: 3.2, draw: (x) => { // the room beyond the bed: far floor and wall, barely there
            x.fillStyle = '#15131c'; x.fillRect(-400, -400, W + 800, H + 800); x.fillStyle = '#1d1a24'; x.fillRect(-400, 900, W + 800, 700);
            lamp(x, 560, 760, 700, PHONE_C, 0.55); lamp(x, 900, 1000, 500, '130,155,225', 0.3, 'moon'); } },
          { z: 2.4, draw: (x) => { // mattress underside, slats, frame rail
            x.fillStyle = '#0e0c10'; x.fillRect(-400, -400, W + 800, 980);
            for (let i = 0; i < 9; i++) { const y = -300 + i * 92; rrect(x, -400, y, W + 800, 58, 4); x.fillStyle = i % 2 ? '#2a211b' : '#31261f'; x.fill(); }
            lamp(x, 420, 470, 520, PHONE_C, 0.35);
            x.fillStyle = '#2b2119'; x.fillRect(-400, 520, W + 800, 64); x.fillStyle = 'rgba(205,222,255,0.35)'; x.fillRect(-400, 578, W + 800, 6); } },
          { z: 2.1, draw: (x) => { // the sheet edge hanging from the rail, glow on its lower hem
            x.beginPath(); x.moveTo(330, 584); x.lineTo(W + 400, 584); x.lineTo(W + 400, 820);
            for (let i = 10; i >= 0; i--) x.lineTo(330 + i * 90, 800 + Math.sin(i * 1.9 + env.t * 0.5) * 18 + (i === 0 ? -60 : 0));
            x.closePath(); x.fillStyle = '#4a3b52'; x.fill();
            x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 5; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(370 + i * 95, 590); x.lineTo(380 + i * 95, 800); x.stroke(); }
            lamp(x, 640, 760, 420, PHONE_C, 0.6); } },
          { z: 2.6, draw: (x) => { // her arm hanging over the edge, beyond the rail, phone slipping from her fingers; its screen is the light
            x.save(); x.translate(250, 440); x.rotate(0.05 * sw); x.scale(2.1, 2.1);
            const arm = () => { x.beginPath(); x.moveTo(-26, 0); x.bezierCurveTo(-24, 60, -20, 110, -15, 160); x.lineTo(15, 160); x.bezierCurveTo(20, 110, 24, 60, 26, 0); x.closePath(); };
            arm(); x.fillStyle = AASHU_SKIN; x.fill();
            x.save(); arm(); x.clip(); // shade: dark near the rail, lit from the phone below, darker on the far side
            let g = x.createLinearGradient(0, 0, 0, 165); g.addColorStop(0, 'rgba(8,6,12,0.85)'); g.addColorStop(0.55, 'rgba(8,6,12,0.35)'); g.addColorStop(1, 'rgba(8,6,12,0.05)'); x.fillStyle = g; x.fillRect(-40, -5, 80, 175);
            g = x.createLinearGradient(-26, 0, 26, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.65, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.45)'); x.fillStyle = g; x.fillRect(-40, -5, 80, 175); x.restore();
            arm(); x.strokeStyle = '#16121a'; x.lineWidth = 3.5; x.stroke();
            // hand: relaxed, fingers curled loosely around the slipping phone
            x.beginPath(); x.moveTo(-16, 156); x.quadraticCurveTo(-26, 186, -16, 206); x.lineTo(15, 208); x.quadraticCurveTo(26, 184, 16, 156); x.closePath(); fillStroke(x, AASHU_SKIN, '#16121a', 3);
            x.save(); x.translate(4, 222); x.rotate(0.22); rrect(x, -15, -14, 30, 54, 5); x.fillStyle = '#0d0f16'; x.fill(); x.strokeStyle = '#2a2f3c'; x.lineWidth = 2; x.stroke();
            rrect(x, -12, -11, 24, 48, 3); x.fillStyle = 'rgba(205,222,255,0.9)'; x.fill(); x.restore();
            for (let k = 0; k < 4; k++) { x.save(); x.translate(-12 + k * 8.5, 204); x.rotate(0.25 - k * 0.1); rrect(x, -4, -3, 8, 22 - Math.abs(k - 1.5) * 3, 4); fillStroke(x, AASHU_SKIN, '#16121a', 2); x.restore(); }
            x.save(); x.translate(-17, 190); x.rotate(0.5); rrect(x, -4, -3, 8, 18, 4); fillStroke(x, AASHU_SKIN, '#16121a', 2); x.restore();
            x.restore();
            lamp(x, 268, 920, 330, PHONE_C, 0.9); lamp(x, 280, 1160, 560, PHONE_C, 0.5); } },
          { z: 1.5, draw: (x) => { // floor right in front of us + dust in the glow
            poly(x, [[-400, 1180], [W + 400, 1180], [W + 700, H + 400], [-700, H + 400]]); x.fillStyle = '#1b1720'; x.fill();
            x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 4; for (let i = -6; i < 14; i++) { x.beginPath(); x.moveTo(i * 90, 1180); x.lineTo(i * 200 - 500, H + 400); x.stroke(); }
            x.save(); x.translate(285, 1290); x.scale(1, 0.32); const pg = x.createRadialGradient(0, 0, 10, 0, 0, 420); pg.addColorStop(0, 'rgba(190,210,255,0.4)'); pg.addColorStop(1, 'rgba(190,210,255,0)'); x.fillStyle = pg; x.beginPath(); x.arc(0, 0, 420, 0, 6.29); x.fill(); x.restore();
            x.fillStyle = 'rgba(200,210,255,0.45)'; for (let i = 0; i < 22; i++) { const qx = (i * 97 + env.t * 12 * (1 + (i % 3))) % (W + 200) - 100, qy = 620 + ((i * 53 + env.t * 8) % 520); x.beginPath(); x.arc(qx, qy, 1.5 + (i % 3), 0, 6.28); x.fill(); } } },
          { z: 0.7, blur: 10, draw: (x) => { // foreground: a bed leg on the right, her slipper on the left, both out of focus
            rrect(x, W - 150, 400, 140, H, 10); x.fillStyle = '#0a0809'; x.fill();
            x.save(); x.translate(160, 1640); x.rotate(-0.2); ellipse(x, 0, 0, 190, 70); x.fillStyle = '#6e3a55'; x.fill(); x.restore(); } },
          { z: 0.6, draw: (x) => { x.fillStyle = '#020306'; x.fillRect(-400, -400, W + 800, 160); } },
        ]), cam(env, 1.0, 1.16, 0, 20, 60, 20), env.t);
      },
    },
    { // S15 1:02 1% insert, then the sheet edge: a pale hand slides into the glow toward her bow. Light: dimmest phone glow
      start: 'n19', vig: 0.95,
      draw(ctx, env) {
        const insert = env.t < word('n19', 3);
        if (insert) {
          composeLayers(ctx, [{ z: 1, draw: (x) => { x.fillStyle = '#020306'; x.fillRect(-300, -300, W + 600, H + 600); phoneFront(x, 540, 960, 4.2, { icons: false, battery: 1, light: 0.4, content: (c, w, h) => { c.fillStyle = '#05070c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ff5a4a'; c.lineWidth = 3; rrect(c, w * 0.32, h * 0.42, w * 0.36, h * 0.12, 6); c.stroke(); c.fillStyle = '#ff5a4a'; c.fillRect(w * 0.33, h * 0.43, w * 0.02, h * 0.1); c.font = `bold 20px ${FONT}`; c.textAlign = 'center'; c.fillText('1%', w / 2, h * 0.64); c.textAlign = 'left'; } }); } }], cam(env, 1.0, 1.05), env.t);
          return;
        }
        const reach = ease(clamp((env.t - word('n19', 3)) / 2.2));
        composeLayers(ctx, [
          { z: 3, draw: (x) => { x.fillStyle = '#05060a'; x.fillRect(-400, -400, W + 800, H + 800); } },
          { z: 2, draw: (x) => { rrect(x, -400, 300, W + 800, 700, 30); x.fillStyle = '#6b5a78'; x.fill(); // mattress top with sheet
            x.beginPath(); x.moveTo(-400, 1000); for (let i = 0; i < 14; i++) x.lineTo(i * 110 - 300, 1000 + Math.sin(i * 1.3) * 18); x.lineTo(W + 400, 1000); x.lineTo(W + 400, 1500); x.lineTo(-400, 1500); x.closePath(); x.fillStyle = '#5a4866'; x.fill();
            x.save(); x.translate(560, 420); x.scale(2.4, 2.4); x.beginPath(); x.ellipse(0, -10, 120, 90, 0, 0, Math.PI * 2); x.fillStyle = HAIR; x.fill();
            x.save(); x.clip(); x.strokeStyle = 'rgba(120,130,170,0.1)'; x.lineWidth = 1.6; for (let i = -6; i <= 6; i += 1.5) { x.beginPath(); x.moveTo(i * 5, -95); x.quadraticCurveTo(i * 16 + 8, -20, i * 18 + 14, 80); x.stroke(); }
            const hs = x.createRadialGradient(-20, 40, 5, -20, 40, 90); hs.addColorStop(0, 'rgba(170,190,240,0.28)'); hs.addColorStop(1, 'rgba(170,190,240,0)'); x.fillStyle = hs; x.fillRect(-130, -110, 260, 200); x.restore();
            bow(x, 30, -60, 1, 0.3); x.restore();
            glow(x, 560, 560, 380, PHONE_C, 0.18); lamp(x, 600, 700, 900, PHONE_C, 0.6); } },
          { z: 1.5, draw: (x) => creatureHand(x, lerp(820, 690, reach), lerp(1650, 1080, reach), 1.15, lerp(-0.2, -0.45, reach), { curl: lerp(0.3, 0.15, reach) }) },
          { z: 1.45, draw: (x) => { x.fillStyle = '#05060a'; x.fillRect(-400, 1500, W + 800, 800); } },
        ], cam(env, 1.0, 1.06, 0, 0, 0, -30), env.t);
      },
    },
    { // S16 the screen dies: full black, 1.2 s of silence. Light: none
      start: OFF, lead: 0, vig: 0,
      draw(ctx) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); },
    },
    { // S17 1:07 in the dark: her face with a faint blue rim from the curtain gap; eyes shut, tears, lips moving. Light: moon rim only
      start: 'n21', lead: -0.05, vig: 0.96,
      draw(ctx, env) {
        const m = talk('a1', env.t) * 0.6; const fade = smooth((env.t - L.n21.start_s) / 1.4);
        composeLayers(ctx, [
          { z: 3, draw: (x) => { x.fillStyle = '#05060a'; x.fillRect(-400, -400, W + 800, H + 800); } },
          { z: 1.0, draw: (x) => { x.save(); x.translate(540, 900); x.scale(3.6, 3.6); aashuHead(x, { t: env.t, eyes: { mode: 'closed' }, brows: 'worried', mouth: m > 0.05 ? 'talk' : 'neutral', mouthOpen: m, tears: 1, ld: -1 }); x.restore();
            lamp(x, 980, 700, 560, '130,155,225', 0.55 * fade, 'moon'); } },
        ], cam(env, 1.0, 1.08, 0, 0, 0, -20), env.t);
      },
    },
    { // S18 1:16 the hand slides back off the sheet into the dark under the bed. Light: moon rim
      start: 'n23', vig: 0.95,
      draw(ctx, env) {
        const back = ease(clamp(env.lt / (env.dur * 0.8)));
        composeLayers(ctx, [
          { z: 3, draw: (x) => { x.fillStyle = '#05060a'; x.fillRect(-400, -400, W + 800, H + 800); } },
          { z: 2, draw: (x) => { rrect(x, -400, 300, W + 800, 700, 30); x.fillStyle = '#6b5a78'; x.fill(); x.fillStyle = '#5a4866'; x.fillRect(-400, 1000, W + 800, 500); lamp(x, 1000, 500, 800, '130,155,225', 0.6, 'moon'); } },
          { z: 1.5, draw: (x) => creatureHand(x, lerp(690, 860, back), lerp(1080, 1800, back), 1.15, lerp(-0.45, -0.1, back), { curl: lerp(0.15, 0.5, back) }) },
          { z: 1.45, draw: (x) => { x.fillStyle = '#05060a'; x.fillRect(-400, 1500, W + 800, 800); } },
        ], cam(env, 1.0, 1.03), env.t);
      },
    },
    { // S19 1 s bridge: the window going grey, the phone charging (green dot). Light: first daylight + charging LED
      start: L.a2.start_s - 1.0, lead: 0, vig: 0.9,
      draw(ctx, env) {
        const d = smooth(env.lt / env.dur);
        composeLayers(ctx, [
          { z: 3, draw: (x) => { wall(x, { col: '#5a6078' }); curtainWindow(x, 300, 200, 480, 800, { gap: 120, dawn: 0.3 + 0.5 * d }); } },
          { z: 1.4, draw: (x) => { rrect(x, 150, 1300, 780, 700, 10); fillStroke(x, '#3a2e2a', OUT, 6); rrect(x, 420, 1240, 120, 60, 12); fillStroke(x, '#14161c', OUT, 5); x.beginPath(); x.moveTo(480, 1300); x.quadraticCurveTo(520, 1420, 700, 1440); x.lineWidth = 6; x.strokeStyle = '#ddd'; x.stroke();
            const pulse = 0.5 + 0.5 * Math.sin(env.t * 4); ellipse(x, 525, 1262, 6, 6); x.fillStyle = `rgba(80,255,120,${0.6 + 0.4 * pulse})`; x.fill(); keep(x, 'ellipse', 525, 1262, 8, 8, '80,255,120'); } },
        ], cam(env, 1.0, 1.04), env.t);
      },
    },
    { // S20 1:21 dawn: sitting against the headboard, bow askew, drained; looks into the lens. Light: dawn grey-blue window
      start: 'a2', lead: 0.1, vig: 0.88,
      draw(ctx, env) {
        const m = Math.max(talk('a2', env.t), talk('a3', env.t)) * 0.7;
        composeLayers(ctx, [
          { z: 4, draw: (x) => { wall(x, { col: '#5e6480' }); curtainWindow(x, 760, 200, 300, 520, { gap: 140, dawn: 0.85 }); fairyLights(x, [[40, 220], [360, 250], [700, 210], [1060, 240]], env.t, { on: 0 }); } },
          { z: 2.2, draw: (x) => { bedBack(x, 1250); pillow(x, 540, 1060, 1.2); } },
          { z: 1.2, draw: (x) => { x.save(); x.translate(540, 860); x.scale(2.0, 2.0); aashuUpper(x, { arms: 'down' }); aashuHead(x, { t: env.t, eyes: { lids: 0.3, lidColor: '#c99070', open: blink(env.t, 5) }, brows: 'worried', mouth: m > 0.05 ? 'talk' : 'neutral', mouthOpen: m, bowRot: 0.75, tears: 0.3 }); x.restore(); } },
          { z: 0.7, blur: 6, draw: (x) => { x.fillStyle = '#6b5a78'; x.fillRect(-300, 1650, W + 600, 600); } },
        ], cam(env, 1.0, 1.1, 0, 0, -20, -80), env.t);
      },
    },
    { // S21 last frame: under the bed in dawn shadow, two eyes open; cut to black on the loudest hit. Light: grey dawn on the floor; black under the bed
      start: LAST, lead: 0, vig: 0.9, flash: '#000000', over: (ctx, env) => { sticker(ctx, smooth((env.t - (CUT - 1.0)) / 0.15)); if (env.t >= CUT) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); } },
      draw(ctx, env) {
        const open = smooth((env.t - (LAST + 0.5)) / 0.35);
        composeLayers(ctx, [
          { z: 3, draw: (x) => { x.fillStyle = '#4a4c5e'; x.fillRect(-400, -400, W + 800, H + 800); lamp(x, 540, 1700, 1100, '175,190,220', 0.8, 'moon'); } },
          { z: 2, draw: (x) => { x.fillStyle = '#6b5a78'; x.fillRect(-400, -400, W + 800, 640); x.fillStyle = '#05060a'; x.fillRect(-400, 240, W + 800, 980); poly(x, [[-400, 1220], [W + 400, 1220], [W + 600, H + 400], [-600, H + 400]]); x.fillStyle = '#5a5262'; x.fill(); } },
          { z: 1.6, draw: (x) => creatureEyes(x, 560, 760, 3.4, open, 1) },
        ], cam(env, 1.0, 1.06), env.t);
      },
    },
  ];

  // ---------- lights off: per-shot light map (kit/light.mjs); gain falls with the battery ----------
  const NIGHT = 'saturate(0.6) contrast(1.22) brightness(1.0)';
  const LIGHT = {
    0: { gain: 2.6, ambient: '#151a2c' }, n3: { gain: 2.4, ambient: '#141a30' }, n4: { gain: 2.6, ambient: '#141a2c' },
    n5: { gain: 2.6, ambient: '#121626' }, n6: { gain: 2.2, ambient: '#121520' }, n7: { gain: 2.0, ambient: '#0c0e16' },
    n8: { gain: 2.6, ambient: '#161c34' }, 'n8@end': { gain: 2.5, ambient: '#121626' }, n9b: { gain: 2.6, ambient: '#121628' },
    n10: { gain: 2.6, ambient: '#121630' }, n11: { gain: 2.4, ambient: '#100e14' }, n12: { gain: 2.4, ambient: '#0f1220' },
    n14: { gain: 2.4, ambient: '#08090f' }, n15: { gain: 2.2, ambient: '#0e1120' }, n16: { gain: 2.1, ambient: '#0d101c' },
    n17: { gain: 1.8, ambient: '#0b0d16' }, n18: { gain: 2.5, ambient: '#0b0c16' }, n19: { gain: 2.0, ambient: '#08090f' },
    n21: { gain: 2.2, ambient: '#050609' }, n23: { gain: 2.0, ambient: '#06070c' },
    [String(L.a2.start_s - 1.0)]: { gain: 1.8, ambient: '#2a2e3c' }, a2: { gain: 1.6, ambient: '#30344a' }, [String(LAST)]: { gain: 1.4, ambient: '#2a2c38' },
  };
  for (const [k, v] of Object.entries(LIGHT)) {
    const sh = shots.find((x) => String(x.start) === k); if (!sh) throw new Error('light: no shot ' + k);
    sh.light = { filter: NIGHT, ...v };
  }
  if (globalThis.BORE_COVER) { // cover only: scared Aashu lit by a 1% phone, the pale hand on the sheet edge reaching for her bow
    const batt1 = (x, w, h) => { x.strokeStyle = '#ff5a4a'; x.lineWidth = 8; rrect(x, w * 0.22, h * 0.36, w * 0.5, h * 0.16, 10); x.stroke(); x.fillStyle = '#ff5a4a'; x.fillRect(w * 0.72, h * 0.41, w * 0.06, h * 0.06); x.fillRect(w * 0.25, h * 0.38, w * 0.04, h * 0.12);
      x.font = `bold ${Math.round(w * 0.22)}px ${FONT}`; x.textAlign = 'center'; x.fillText('1%', w * 0.5, h * 0.7); };
    const c = { start: 0, vig: 0.97, draw(ctx, env) {
      composeLayers(ctx, [...bedroom(env, { fg: false }),
        { z: 1.0, draw: (x) => { x.save(); x.translate(540, 1000); x.scale(2.35, 2.35); aashuUpper(x, { arms: 'none' }); aashuHead(x, { t: 1.2, eyes: { lookY: 0.15, lookX: 0.5, size: 1.12, open: 1 }, brows: 'worried', pressed: true, bowShake: 0.3, tears: 0.7 }); x.restore();
          lamp(x, 470, 1560, 820, PHONE_C, 1.0); } },
        { z: 0.9, draw: (x) => { phoneFront(x, 380, 1560, 0.9, { battery: 1, icons: false, light: 0.9, bg: '#1a2030', content: batt1 }); } },
        { z: 0.8, draw: (x) => { creatureHand(x, 880, 1790, 1.75, -0.5, { curl: 0.28, light: Math.PI + 0.35, rimA: 1 }); lamp(x, 760, 1500, 300, PHONE_C, 0.5); } },
        { z: 0.75, draw: (x) => { // the sheet edge in front: hides the arm, only the fingers come over it
          x.beginPath(); x.moveTo(-300, H + 300); x.lineTo(-300, 1700); for (let i = 0; i <= 10; i++) x.lineTo(-300 + i * 170, 1700 + Math.sin(i * 1.7) * 16 + (i > 6 ? 40 : 0)); x.lineTo(W + 300, H + 300); x.closePath();
          x.fillStyle = '#3b2e44'; x.fill(); x.strokeStyle = 'rgba(205,222,255,0.25)'; x.lineWidth = 4; x.stroke(); } },
      ], { x: 0, y: 0, zoom: 1.0, shakeX: 0, shakeY: 0 }, env.t);
    }, light: { filter: NIGHT, gain: 2.0, ambient: '#06070c' } };
    shots.splice(0, shots.length, c);
  }
  return {
    post(ctx, env, shot, canvas) { lightPost(ctx, env, shot, canvas); if (shot.reel) reelUI(ctx, env, shot.reel); if (shot.over) shot.over(ctx, env); },
    duration: CUT + 0.15,
    shots,
    capY: 1590,
    fadeIn: 0.15,
    noCaptions: [[OFF, L.n21.start_s - 0.05], [LAST, 999]],
    keywords: { n1: ['नियम', 'सच'], n2: ['एक', 'रात'], n3: ['स्किप'], n4: ['दो', 'बजे'], n5: ['आधी', 'बोर'], n6: ['पूरी', 'बोर।"'], n7: ['नौ', 'परसेंट'], n8: ['आधी', 'फ़ेयरी'], n9b: ['भी'], n10: ['रेंग'], n11: ['नाख़ूनों'], n12: ['साँस', 'धीमी'], n13: ['रुक'], n14: ['कैमरे'], n15: ['नाम'], p1: ['आशु?'], n16: ['आवाज़', 'मत'], n17: ['चार', 'परसेंट।'], n18: ['अपनी', 'आवाज़'], b1: ['तीसरा', 'बोर।'], n19: ['एक', 'हाथ।'], n20: ['बुझ'], n21: ['बोर'], n22: ['तीसरा', 'हनुमान', 'चालीसा।'], a1: ['हनुमान'], n23: ['हट'], a2: ['बोरिंग', 'बचती।'], a3: ['पूरी'] },
    hits: [
      { at: L.n9b.start_s, amt: 0.6, len: 0.7 },
      { at: L.b1.start_s, amt: 0.7, len: 0.8 },
      { at: CUT - 0.02, amt: 1.0, len: 0.4 },
    ],
  };
}
