// Reusable set painters for the Kispe look (desi interiors / village exteriors).
import { W, H, ellipse, rrect, poly, fillStroke, radial, linear, mulberry32, glow, noise1 } from './core.mjs';
import { FONT } from './core.mjs';

const OUT = '#24150c';

// ---------- night exterior ----------
export function nightSky(ctx, { moonX = 760, moonY = 330, moonR = 95, top = '#1b2a5c', bottom = '#5576b8' } = {}) {
  ctx.fillStyle = linear(ctx, 0, 0, 0, H, [[0, top], [0.55, bottom], [1, '#7f95c4']]);
  ctx.fillRect(-400, -400, W + 800, H + 800);
  ctx.fillStyle = radial(ctx, moonX, moonY, moonR * 5, [[0, 'rgba(230,240,255,0.55)'], [1, 'rgba(230,240,255,0)']]);
  ctx.fillRect(moonX - moonR * 5, moonY - moonR * 5, moonR * 10, moonR * 10);
  ellipse(ctx, moonX, moonY, moonR, moonR); ctx.fillStyle = '#f1f3f6'; ctx.fill();
  ctx.fillStyle = 'rgba(170,180,200,0.45)';
  for (const [dx, dy, r] of [[-30, -20, 18], [25, 30, 14], [40, -35, 9], [-10, 45, 8]]) { ellipse(ctx, moonX + dx, moonY + dy, r, r); ctx.fill(); }
  // clouds
  const r = mulberry32(12);
  for (let i = 0; i < 5; i++) {
    const cx = r() * W, cy = 200 + r() * 500;
    ctx.fillStyle = 'rgba(30,45,90,0.55)';
    for (let k = 0; k < 4; k++) { ellipse(ctx, cx + k * 70 - 100, cy + (k % 2) * 12, 90, 34); ctx.fill(); }
  }
}

export function rooftops(ctx, { y = 1050, color = '#22325f', seed = 4, lit = 0.3, n = 7 } = {}) {
  const r = mulberry32(seed);
  let x = -200;
  while (x < W + 200) {
    const w = 180 + r() * 200, h = 200 + r() * 260;
    ctx.fillStyle = color;
    rrect(ctx, x, y - h, w, h + 900, 4); ctx.fill();
    if (r() < 0.5) { ctx.fillRect(x + w * 0.2, y - h - 40, 40, 40); } // water tank / parapet
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x + w - 30, y - h, 30, h + 900);
    if (r() < lit) { rrect(ctx, x + w * 0.35, y - h * 0.6, 46, 56, 4); ctx.fillStyle = '#f2b04a'; ctx.fill(); glow(ctx, x + w * 0.35 + 23, y - h * 0.6 + 28, 90, '255,180,80', 0.35); }
    x += w + 10;
  }
}

export function road(ctx, { y = 1350, color = '#3a4d7e', puddle = true } = {}) {
  ctx.fillStyle = linear(ctx, 0, y, 0, H + 300, [[0, color], [1, '#1a2444']]);
  ctx.fillRect(-400, y, W + 800, H);
  if (puddle) { ellipse(ctx, 720, y + 300, 220, 30); ctx.fillStyle = 'rgba(200,220,255,0.18)'; ctx.fill(); }
  ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(-200 + i * 220, H + 300); ctx.lineTo(W / 2 + (i - 3.5) * 40, y); ctx.stroke(); }
}

export function pole(ctx, x, { color = '#0c1022' } = {}) {
  ctx.fillStyle = color;
  rrect(ctx, x - 26, -200, 52, H + 600, 10); ctx.fill();
  rrect(ctx, x - 140, 260, 280, 26, 6); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 6;
  for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(x + k * 110, 270); ctx.quadraticCurveTo(x + k * 110 - 500, 420, x + k * 110 - 1300, 330); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + k * 110, 270); ctx.quadraticCurveTo(x + k * 110 + 400, 400, x + k * 110 + 1200, 300); ctx.stroke(); }
}

// ---------- interior (warm amber Kispe wall) ----------
export function amberWall(ctx, { top = '#b47a40', bottom = '#7c4b22', band = 520, dark = 0 } = {}) {
  ctx.fillStyle = linear(ctx, 0, -300, 0, H, [[0, top], [1, bottom]]);
  ctx.fillRect(-400, -400, W + 800, H + 800);
  // plaster texture
  const r = mulberry32(21);
  for (let i = 0; i < 140; i++) { ctx.fillStyle = `rgba(${r() < 0.5 ? '255,230,190' : '60,30,10'},${0.03 + r() * 0.04})`; ellipse(ctx, r() * (W + 400) - 200, r() * (H + 200) - 100, 30 + r() * 120, 10 + r() * 50); ctx.fill(); }
  // decorative band
  ctx.fillStyle = '#9c3f22'; ctx.fillRect(-400, band, W + 800, 46);
  ctx.fillStyle = '#e8b04c'; for (let x = -400; x < W + 400; x += 38) { ellipse(ctx, x, band + 23, 7, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-400, band + 46, W + 800, 8);
  // ceiling beams
  ctx.fillStyle = '#3b2414'; ctx.fillRect(-400, -400, W + 800, 520);
  for (let x = -380; x < W + 400; x += 150) { ctx.fillStyle = '#4c301b'; ctx.fillRect(x, -400, 110, 520); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 100, -400, 10, 520); }
  ctx.fillStyle = '#2b190d'; ctx.fillRect(-400, 100, W + 800, 30);
  if (dark > 0) { ctx.fillStyle = `rgba(10,6,20,${dark})`; ctx.fillRect(-400, -400, W + 800, H + 800); }
}

export function tileFloor(ctx, { y = 1380, c1 = '#6d4425', c2 = '#4e2e17' } = {}) {
  ctx.fillStyle = c2; ctx.fillRect(-400, y, W + 800, H);
  const vx = W / 2, rows = 10;
  for (let rI = 0; rI < rows; rI++) {
    const y0 = y + Math.pow(rI / rows, 1.8) * (H + 300 - y), y1 = y + Math.pow((rI + 1) / rows, 1.8) * (H + 300 - y);
    for (let cI = -12; cI < 12; cI++) {
      if ((rI + cI) % 2) continue;
      const k0 = (y0 - y) / (H - y) * 2.2 + 0.4, k1 = (y1 - y) / (H - y) * 2.2 + 0.4;
      poly(ctx, [[vx + cI * 90 * k0, y0], [vx + (cI + 1) * 90 * k0, y0], [vx + (cI + 1) * 90 * k1, y1], [vx + cI * 90 * k1, y1]]);
      ctx.fillStyle = c1; ctx.fill();
    }
  }
  ctx.fillStyle = linear(ctx, 0, y, 0, y + 200, [[0, 'rgba(0,0,0,0.45)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(-400, y, W + 800, 200);
}

export function hangingBulb(ctx, x, y, t = 0, { on = 1, sway = 1, color = '255,200,120' } = {}) {
  const a = Math.sin(t * 0.9) * 0.03 * sway;
  ctx.save(); ctx.translate(x, -200); ctx.rotate(a);
  ctx.strokeStyle = '#1a0f08'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, y + 200 - 40); ctx.stroke();
  rrect(ctx, -16, y + 200 - 50, 32, 26, 4); ctx.fillStyle = '#2a1a10'; ctx.fill();
  ellipse(ctx, 0, y + 200, 30, 36); ctx.fillStyle = on > 0.2 ? '#fff2c8' : '#6a5a40'; ctx.fill();
  ctx.restore();
  if (on > 0) { const gx = x + Math.sin(a) * (y + 200); glow(ctx, gx, y, 380, color, 0.45 * on); glow(ctx, gx, y, 90, '255,245,220', 0.8 * on); }
}

export function lantern(ctx, x, y, s = 1, on = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rrect(ctx, -40, -10, 80, 20, 6); fillStroke(ctx, '#2a2a2a', OUT, 4);
  ellipse(ctx, 0, 50, 42, 52); ctx.fillStyle = on ? 'rgba(255,220,140,0.9)' : 'rgba(120,120,120,0.5)'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#2a2a2a'; ctx.stroke();
  ellipse(ctx, 0, 62, 10, 22); ctx.fillStyle = '#ff9a2a'; ctx.fill();
  rrect(ctx, -46, 100, 92, 22, 6); fillStroke(ctx, '#2a2a2a', OUT, 4);
  ctx.beginPath(); ctx.arc(0, -10, 40, Math.PI, 0); ctx.lineWidth = 5; ctx.strokeStyle = '#2a2a2a'; ctx.stroke();
  ctx.restore();
  if (on) glow(ctx, x, y + 60 * s, 420 * s, '255,180,90', 0.5 * on);
}

export function wallClock(ctx, x, y, r, hours, minutes, { seconds = null } = {}) {
  ellipse(ctx, x, y, r + 18, r + 18); fillStroke(ctx, '#5a3218', OUT, 6);
  ellipse(ctx, x, y, r, r); fillStroke(ctx, '#f3e6c6', OUT, 5);
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#2a1a10';
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.save(); ctx.rotate(a); ctx.fillRect(-3, -r + 10, 6, i % 3 ? 16 : 28); ctx.restore(); }
  const ha = ((hours % 12) + minutes / 60) / 12 * Math.PI * 2, ma = minutes / 60 * Math.PI * 2;
  ctx.save(); ctx.rotate(ha); rrect(ctx, -7, -r * 0.5, 14, r * 0.58, 6); ctx.fill(); ctx.restore();
  ctx.save(); ctx.rotate(ma); rrect(ctx, -5, -r * 0.8, 10, r * 0.88, 5); ctx.fill(); ctx.restore();
  if (seconds !== null) { ctx.save(); ctx.rotate(seconds / 60 * Math.PI * 2); ctx.fillStyle = '#b0201a'; ctx.fillRect(-2, -r * 0.85, 4, r); ctx.restore(); }
  ellipse(ctx, 0, 0, 10, 10); ctx.fillStyle = '#b0201a'; ctx.fill();
  ctx.restore();
}

export function framedPicture(ctx, x, y, w, h, { inner = '#c8803a', tilt = 0 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  rrect(ctx, -w / 2, -h / 2, w, h, 6); fillStroke(ctx, '#3a2414', OUT, 4);
  rrect(ctx, -w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 4); ctx.fillStyle = inner; ctx.fill();
  ellipse(ctx, 0, -h * 0.05, w * 0.18, w * 0.18); ctx.fillStyle = 'rgba(80,30,10,0.55)'; ctx.fill();
  ctx.fillRect(-w * 0.22, h * 0.08, w * 0.44, h * 0.28);
  ctx.restore();
}

export function devText(ctx, text, x, y, size, color = '#f6e2b0', { stroke = '#3a1a0a', align = 'center', lw = 6 } = {}) {
  ctx.save(); ctx.font = `bold ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.restore();
}

export function marigoldGarland(ctx, pts, size = 16, seed = 3) {
  const r = mulberry32(seed);
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (size * 1.4));
    for (let k = 0; k < n; k++) {
      const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n;
      ellipse(ctx, x, y, size, size); ctx.fillStyle = r() < 0.5 ? '#f29a12' : '#f6b51e'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#8a4a08'; ctx.stroke();
      ellipse(ctx, x - 3, y - 3, size * 0.35, size * 0.35); ctx.fillStyle = 'rgba(255,240,180,0.6)'; ctx.fill();
    }
  }
}

export function diya(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-60, 0); ctx.quadraticCurveTo(0, 50, 60, 0); ctx.quadraticCurveTo(70, -8, 80, -14); ctx.lineTo(-60, -6); ctx.closePath(); fillStroke(ctx, '#b0582a', OUT, 4);
  const f = 1 + noise1(t * 6, 3) * 0.15;
  ctx.beginPath(); ctx.moveTo(62, -12); ctx.quadraticCurveTo(80, -40 * f, 66, -70 * f); ctx.quadraticCurveTo(52, -40 * f, 62, -12); ctx.fillStyle = '#ffd25a'; ctx.fill();
  ctx.restore();
  glow(ctx, x + 66 * s, y - 40 * s, 260 * s, '255,170,70', 0.55);
}
