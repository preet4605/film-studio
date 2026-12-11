// Boring reel (बोरिंग रील): NIGHT. Aashu's room at 2 AM. Her phone screen is the main light; half-dead fairy
// lights are faint warm dots; moonlight through the curtain gap is the cold rim. Every shot names its light.
// Rule: inside a reel = phone UI frame (border, progress bar, icons, cooler + grainier); the real room = full frame.
import { createCanvas } from '@napi-rs/canvas';
import { W, H, composeLayers, fog, glow, ellipse, rrect, poly, fillStroke, radial, linear, lerp, smooth, easeInOut, clamp, noise1, mulberry32, talkAmt, FONT, blink, vignette, grain, chroma } from '../../kit/core.mjs';
import { ghoulHead, ghoulCrawl } from '../../characters/ghoul-under-bed/ghoul.mjs';
import { lamp, keep, lightPost } from '../../kit/light.mjs';
import { aashuHead, aashuUpper, aashuLying, aashuBack, terrorEyes, bow, gingham, AASHU_SKIN, PINK, HAIR } from '../../characters/aashu/chars_aashu.mjs';

export const OUT = '#05070c';
export const ease = easeInOut;
export const cam = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => { const p = ease(env.p); return { x: lerp(x0, x1, p), y: lerp(y0, y1, p), zoom: lerp(z0, z1, p) * (1 + 0.05 * (env.hit || 0)), shakeX: env.shakeX, shakeY: env.shakeY }; };
export const PHONE_C = '205,222,255';
// RGB-slice glitch: horizontal bands of the finished frame shoved sideways + a chroma split
const gbuf = createCanvas(W, H), gx = gbuf.getContext('2d');
export function glitch(ctx, canvas, amt, t) {
  if (!canvas) return; gx.clearRect(0, 0, W, H); gx.drawImage(canvas, 0, 0);
  const r = mulberry32(Math.floor(t * 30) * 7 + 1);
  for (let i = 0; i < 16; i++) { const y = r() * H, h = 16 + r() * 140, dx = (r() - 0.5) * 220 * amt; ctx.drawImage(gbuf, 0, y, W, h, dx, y, W, h); }
  chroma(ctx, canvas, 18 * amt);
  ctx.save(); ctx.globalAlpha = 0.12 * amt; ctx.fillStyle = '#fff'; for (let i = 0; i < 40; i++) ctx.fillRect(0, r() * H, W, 1 + r() * 2); ctx.restore();
}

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
  ctx.font = `bold 50px ${FONT}, "Noto Color Emoji"`; ctx.fillStyle = '#111'; ctx.fillText('ye kya boring reel 😴', x0 + 50, y0 + 148);
  ctx.restore();
}
