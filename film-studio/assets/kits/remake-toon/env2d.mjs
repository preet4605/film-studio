// env2d.mjs — cartoon set pieces for the multiplane camera (mp.mjs).
// Flat colours + dark outlines like the account's reels, but built in true perspective
// (projected quads) so dolly / truck moves give real parallax.
import { projectPt, planeTransform, REF } from './mp.mjs';
import { clamp, hash, rgba, mix, INK, glow, noise1 } from './toon.mjs';

export const G = 300; // ground height (y down)

function clipNear(pts, zn) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const ain = a[2] >= zn, bin = b[2] >= zn;
    if (ain) out.push(a);
    if (ain !== bin) { const u = (zn - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, zn]); }
  }
  return out;
}
export function quad(ctx, W, H, c, pts, fill, stroke = INK, lw = 4) {
  const P = clipNear(pts, c.z + 4).map((p) => projectPt(W, H, c, p[0], p[1], p[2]));
  if (P.length < 3 || P.some((p) => !p)) return null;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i].x, P[i].y); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke && lw) { ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.lineWidth = lw * (W / 1080); ctx.stroke(); }
  ctx.restore();
  return P;
}
export function line3(ctx, W, H, c, a, b, color, lw) {
  const A = projectPt(W, H, c, ...a), B = projectPt(W, H, c, ...b); if (!A || !B) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineWidth = lw * (A.s + B.s) / 2;
  ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); ctx.restore();
}
// ellipse lying on the ground (light pool, shadow) — sampled polygon
export function groundEllipse(ctx, W, H, c, x, z, rx, rz, fill, y = G) {
  const P = [];
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; const p = projectPt(W, H, c, x + Math.cos(a) * rx, y, z + Math.sin(a) * rz); if (!p) return; P.push(p); }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); for (const p of P) ctx.lineTo(p.x, p.y); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.restore();
}
export function groundPoly(ctx, W, H, c, pts, fill, y = G) {
  const P = pts.map(([x, z]) => projectPt(W, H, c, x, y, z)); if (P.some((p) => !p)) return;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); for (const p of P) ctx.lineTo(p.x, p.y); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.restore();
}

// ------------------------------------------------------------- sky --
export function sky(ctx, W, H, { top = '#0b1530', bottom = '#2c4a7a', horizonGlow = null, stars = 60, t = 0 } = {}) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(0.75, bottom); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (horizonGlow) { const h = ctx.createLinearGradient(0, H * 0.35, 0, H * 0.75); h.addColorStop(0, rgba(horizonGlow, 0)); h.addColorStop(1, rgba(horizonGlow, 0.55)); ctx.fillStyle = h; ctx.fillRect(0, 0, W, H); }
  for (let i = 0; i < stars; i++) { const a = 0.3 + 0.5 * hash(i + 4) * (0.7 + 0.3 * Math.sin(t * 2 + i)); ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fillRect(hash(i) * W, hash(i + 99) * H * 0.55, 2.2 * W / 1080, 2.2 * W / 1080); }
  ctx.restore();
}
// moon drawn on a far plane (world coords)
export function moon(ctx, x, y, r, t = 0) {
  glow(ctx, x, y, r * 4.2, '#a9c4ff', 0.35);
  ctx.save();
  ctx.fillStyle = '#eef3ff'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(150,168,210,0.55)';
  for (const [dx, dy, rr] of [[-0.3, -0.2, 0.22], [0.25, 0.1, 0.17], [0.05, 0.42, 0.12], [-0.38, 0.32, 0.1], [0.4, -0.35, 0.09]]) { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, rr * r, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
export function cloudBand(ctx, x, y, w, h, color, a = 0.6) {
  ctx.save(); ctx.fillStyle = rgba(color, a); ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
// tree line silhouette on a plane
export function treeLine(ctx, x0, x1, y, color, seed = 1, scale = 1) {
  ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x0, y + 6);
  for (let x = x0; x <= x1; x += 40 * scale) { const n = hash(seed + Math.floor(x / 40)); ctx.lineTo(x, y - (60 + n * 160) * scale); }
  ctx.lineTo(x1, y + 6); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 9; i++) { const cx = x0 + (x1 - x0) * hash(seed * 3 + i); const r = (70 + hash(seed + i * 5) * 90) * scale; ctx.beginPath(); ctx.arc(cx, y - 120 * scale - r * 0.6, r, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
export function temple(ctx, x, y, s, color) {
  ctx.save(); ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x - 90 * s, y); ctx.lineTo(x - 90 * s, y - 120 * s); ctx.lineTo(x - 60 * s, y - 130 * s); ctx.bezierCurveTo(x - 50 * s, y - 260 * s, x - 10 * s, y - 330 * s, x, y - 360 * s); ctx.bezierCurveTo(x + 10 * s, y - 330 * s, x + 50 * s, y - 260 * s, x + 60 * s, y - 130 * s); ctx.lineTo(x + 90 * s, y - 120 * s); ctx.lineTo(x + 90 * s, y); ctx.closePath(); ctx.fill();
  ctx.fillRect(x - 3 * s, y - 420 * s, 6 * s, 64 * s); ctx.beginPath(); ctx.moveTo(x, y - 420 * s); ctx.lineTo(x + 40 * s, y - 405 * s); ctx.lineTo(x, y - 392 * s); ctx.fill();
  ctx.restore();
}

// ----------------------------------------------------------- house box --
// box with front face at z0, extending back to z1; x from xa to xb; height hgt; returns nothing
export function houseBox(ctx, W, H, c, { xa, xb, z0, z1, hgt = 560, wall = '#4a5f8c', side = '#33456c', roof = '#26324f', win = '#ffcf6a', winLit = true, seed = 1, t = 0, door = true, lw = 4 }) {
  const y0 = G, y1 = G - hgt;
  const inner = Math.abs(xa) < Math.abs(xb) ? xa : xb; // side facing the road
  // side wall facing the road
  quad(ctx, W, H, c, [[inner, y0, z0], [inner, y1, z0], [inner, y1, z1], [inner, y0, z1]], side, INK, lw);
  // windows on side wall
  const n = Math.max(1, Math.floor((z1 - z0) / 420));
  for (let i = 0; i < n; i++) {
    const za = z0 + (i + 0.3) * (z1 - z0) / n, zb = za + (z1 - z0) / n * 0.38;
    const lit = winLit && hash(seed * 11 + i) > 0.35;
    const flick = lit ? 0.85 + 0.15 * Math.sin(t * 3 + i) : 1;
    quad(ctx, W, H, c, [[inner, y1 + hgt * 0.3, za], [inner, y1 + hgt * 0.3 + 150, za], [inner, y1 + hgt * 0.3 + 150, zb], [inner, y1 + hgt * 0.3, zb]], lit ? mix('#3a2a10', win, flick) : '#1a2234', INK, lw * 0.8);
  }
  // front face
  quad(ctx, W, H, c, [[xa, y0, z0], [xa, y1, z0], [xb, y1, z0], [xb, y0, z0]], wall, INK, lw);
  // roof slab
  quad(ctx, W, H, c, [[xa - 20, y1, z0 - 20], [xb + 20, y1, z0 - 20], [xb + 20, y1 - 40, z0 - 20], [xa - 20, y1 - 40, z0 - 20]], roof, INK, lw);
  // front window
  const wx = (xa + xb) / 2; const lit = winLit && hash(seed * 7) > 0.25;
  const fw = Math.min(150, Math.abs(xb - xa) * 0.25);
  const P = quad(ctx, W, H, c, [[wx - fw, y1 + 160, z0 - 1], [wx - fw, y1 + 320, z0 - 1], [wx + fw, y1 + 320, z0 - 1], [wx + fw, y1 + 160, z0 - 1]], lit ? win : '#1a2234', INK, lw);
  if (P && lit) { // window bars like the account's lit grid windows
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.strokeStyle = rgba('#6a4512', 0.9); ctx.lineWidth = 3 * W / 1080;
    for (let k = 1; k < 4; k++) { const a = P[0].x + (P[3].x - P[0].x) * k / 4; ctx.beginPath(); ctx.moveTo(a, P[0].y); ctx.lineTo(a, P[1].y); ctx.stroke(); }
    const m = (P[0].y + P[1].y) / 2; ctx.beginPath(); ctx.moveTo(P[0].x, m); ctx.lineTo(P[3].x, m); ctx.stroke();
    ctx.restore();
    const ctr = projectPt(W, H, c, wx, y1 + 240, z0); if (ctr) glow(ctx, ctr.x, ctr.y, 260 * ctr.s, '#ffb84a', 0.25);
  }
}

// street light: pole + arm + lamp; returns lamp head world position
export function streetLight(ctx, W, H, c, x, z, side = 1, { color = '#2a3346', on = 1 } = {}) {
  const top = G - 720;
  quad(ctx, W, H, c, [[x - 8, G, z], [x - 8, top, z], [x + 8, top, z], [x + 8, G, z]], color, INK, 3);
  quad(ctx, W, H, c, [[x, top, z], [x, top - 14, z], [x - side * 170, top - 14, z], [x - side * 170, top, z]], color, INK, 3);
  quad(ctx, W, H, c, [[x - side * 140, top, z], [x - side * 200, top, z], [x - side * 190, top + 24, z], [x - side * 150, top + 24, z]], on > 0.3 ? '#fff1c8' : '#555', INK, 3);
  return [x - side * 170, top + 20, z];
}

// --------------------------------------------------------------- fire --
export function flames(ctx, x, y, w, h, t, { seed = 1, level = 1, alpha = 1 } = {}) {
  if (level <= 0.02) return;
  ctx.save(); ctx.globalAlpha *= alpha;
  const layers = [['#c8321a', 1.0, 9], ['#f26b1d', 0.78, 8], ['#ffb733', 0.55, 7], ['#fff0a8', 0.3, 5]];
  for (const [col, hk, n] of layers) {
    ctx.fillStyle = col; ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    for (let i = 0; i <= n; i++) {
      const fx = x - w / 2 * hk + (w * hk) * i / n;
      const tip = h * level * hk * (0.55 + 0.45 * noise1(t * 3.2 + i * 1.7 + seed)) * (i === 0 || i === n ? 0.4 : 1);
      const sway = Math.sin(t * 5 + i * 1.3 + seed) * w * 0.03;
      ctx.quadraticCurveTo(fx - w / n * 0.4 * hk + sway, y - tip * 0.5, fx + sway * 2, y - tip);
      ctx.quadraticCurveTo(fx + w / n * 0.4 * hk, y - tip * 0.4, fx + w / n * 0.5 * hk, y - tip * 0.15);
    }
    ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
// cremation pyre on a plane (world coords): logs + shroud with marigolds
export function pyre(ctx, x, y, t, { burn = 1, shroud = true } = {}) {
  ctx.save();
  const logC = ['#5a3820', '#6b4428', '#4a2e1a'];
  for (let r = 0; r < 5; r++) {
    for (let k = 0; k < 4; k++) {
      const lx = x - 230 + k * 120 + (r % 2) * 50, ly = y - 26 - r * 34;
      ctx.fillStyle = logC[(r + k) % 3]; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(lx, ly, 150, 30, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c99a62'; ctx.beginPath(); ctx.ellipse(lx + 150, ly + 15, 9, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  if (shroud) {
    ctx.fillStyle = '#eee6d4'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - 210, y - 190); ctx.bezierCurveTo(x - 200, y - 250, x - 120, y - 262, x - 60, y - 236); ctx.bezierCurveTo(x + 20, y - 262, x + 140, y - 252, x + 210, y - 214); ctx.lineTo(x + 210, y - 190); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 2 ? '#f39c1f' : '#ffc23a'; ctx.beginPath(); ctx.arc(x - 180 + i * 27, y - 226 + Math.sin(i * 1.3) * 10, 9, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}
export function smoke(ctx, x, y, t, { color = '#8a8f9a', alpha = 0.35, seed = 1, height = 1200, width = 260 } = {}) {
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const u = ((t * 0.12 + hash(seed + i)) % 1);
    const yy = y - u * height; const xx = x + Math.sin(u * 5 + i) * width * 0.4 + u * width * 0.6;
    const r = (60 + u * 220) * (0.7 + 0.5 * hash(i + seed));
    ctx.fillStyle = rgba(color, alpha * (1 - u) * 0.8);
    ctx.beginPath(); ctx.arc(xx, yy, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
export function sparks(ctx, x, y, t0, t, { n = 40, color = '#ffd27a', speed = 520, seed = 2 } = {}) {
  const k = t - t0; if (k < 0 || k > 1.6) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (hash(i + seed) - 0.5) * 2.2, sp = speed * (0.4 + hash(i * 3 + seed));
    const px = x + Math.cos(a) * sp * k, py = y + Math.sin(a) * sp * k + 260 * k * k;
    ctx.fillStyle = rgba(color, clamp(1 - k / 1.6)); ctx.beginPath(); ctx.arc(px, py, 5 + 4 * hash(i), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------ interior --
// back wall plane with the decorative band the account uses, framed photo with garland, window
export function backWall(ctx, x0, x1, yTop, yBot, t, { wall = '#7a4f2e', band = '#8e2f22', photo = null, win = true, lamp = true } = {}) {
  ctx.save();
  const g = ctx.createLinearGradient(0, yTop, 0, yBot); g.addColorStop(0, mix(wall, '#000', 0.35)); g.addColorStop(0.5, wall); g.addColorStop(1, mix(wall, '#000', 0.25));
  ctx.fillStyle = g; ctx.fillRect(x0, yTop, x1 - x0, yBot - yTop);
  // plaster patches
  for (let i = 0; i < 18; i++) { ctx.fillStyle = rgba('#000000', 0.06 + 0.05 * hash(i)); ctx.beginPath(); ctx.ellipse(x0 + hash(i + 1) * (x1 - x0), yTop + hash(i + 2) * (yBot - yTop), 40 + hash(i + 3) * 90, 20 + hash(i + 4) * 40, 0, 0, Math.PI * 2); ctx.fill(); }
  // decorative band
  const by = yTop + (yBot - yTop) * 0.36;
  ctx.fillStyle = band; ctx.fillRect(x0, by, x1 - x0, 46);
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(x0, by, x1 - x0, 46);
  ctx.fillStyle = '#f0c060'; for (let x = x0 + 20; x < x1; x += 34) { ctx.beginPath(); ctx.arc(x, by + 23, 6, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#e8e0c8'; for (let x = x0 + 37; x < x1; x += 34) { ctx.beginPath(); ctx.arc(x, by + 10, 3, 0, Math.PI * 2); ctx.arc(x, by + 36, 3, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
export function photoFrame(ctx, x, y, w, h, drawInside, { garland = true } = {}) {
  ctx.save();
  ctx.fillStyle = '#3a2412'; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(x - w / 2 - 16, y - h / 2 - 16, w + 32, h + 32, 6); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.rect(x - w / 2, y - h / 2, w, h); ctx.clip(); ctx.fillStyle = '#8a7a66'; ctx.fillRect(x - w / 2, y - h / 2, w, h); drawInside && drawInside(ctx); ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(x - w / 2, y - h / 2, w, h);
  if (garland) for (let i = 0; i <= 18; i++) { const u = i / 18; const gx = x - w / 2 - 10 + (w + 20) * u; const gy = y - h / 2 - 10 + Math.sin(u * Math.PI) * (h * 0.55); ctx.fillStyle = i % 2 ? '#f39c1f' : '#ffc23a'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(gx, gy, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
export function lantern(ctx, x, y, s, t, { on = 1 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -400); ctx.lineTo(0, -70); ctx.stroke();
  ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.moveTo(-40, -60); ctx.lineTo(40, -60); ctx.lineTo(28, -80); ctx.lineTo(-28, -80); ctx.closePath(); ctx.fill(); ctx.stroke();
  const f = on * (0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 3.7));
  ctx.fillStyle = mix('#5a4020', '#ffe08a', f); ctx.beginPath(); ctx.ellipse(0, 0, 38, 58, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = mix('#5a3010', '#fff6d0', f); ctx.beginPath(); ctx.ellipse(0, 6, 10, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a1a'; ctx.fillRect(-44, 56, 88, 14); ctx.strokeRect(-44, 56, 88, 14);
  ctx.restore();
  if (on > 0.05) glow(ctx, x, y, 420 * s, '#ffb04a', 0.55 * f);
}
export function sofa(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  const wood = '#5a3018', cush = '#7d2a2a', cush2 = '#6a2222';
  ctx.fillStyle = cush2; ctx.beginPath(); ctx.roundRect(-300, -330, 600, 200, 30); ctx.fill(); ctx.stroke(); // backrest
  ctx.fillStyle = cush; ctx.beginPath(); ctx.roundRect(-290, -160, 580, 90, 24); ctx.fill(); ctx.stroke(); // seat
  ctx.fillStyle = wood; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.roundRect(sd * 300 - 40, -240, 80, 210, 20); ctx.fill(); ctx.stroke(); }
  ctx.fillRect(-300, -70, 600, 40); ctx.strokeRect(-300, -70, 600, 40);
  for (const sd of [-1, 1]) { ctx.fillRect(sd * 270 - 14, -30, 28, 30); ctx.strokeRect(sd * 270 - 14, -30, 28, 30); }
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.roundRect(-270, -310, 540, 40, 20); ctx.fill();
  ctx.restore();
}
// footprint on a plane (top-down) — bare foot
export function footprintFlat(ctx, x, y, s, left, fill, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(left ? -s : s, s); ctx.fillStyle = fill;
  ctx.beginPath(); ctx.ellipse(0, 0, 26, 44, 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-4, 52, 18, 22, 0, 0, Math.PI * 2); ctx.fill();
  const toes = [[-20, -50, 9], [-4, -58, 8], [10, -56, 7], [22, -50, 6], [30, -40, 5]];
  for (const [tx, ty, r] of toes) { ctx.beginPath(); ctx.arc(tx, ty, r, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
