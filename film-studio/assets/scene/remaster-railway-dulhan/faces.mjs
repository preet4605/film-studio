// faces.mjs: silhouette/side-lit close-ups of the cyclist, matching the silhouette world.
import { rgba, glowAt, clamp, lerp, hash } from './lib.mjs';
const MUFF = [176, 128, 40];
// profile head facing right (facing=-1 mirrors). x,y = head centre, s = px per head unit (~ head height 1.1)
export function headProfile(ctx, x, y, s, { facing = 1, open = 0, key = [255, 40, 30], keyA = 0.8, fill = [90, 140, 170], fillA = 0.35, look = 0, sweat = 0, t = 0, breath = 0, eyeWide = 1 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(facing * s, s);
  const o = open * 0.12;
  const pts = [[-0.47, 0.02], [-0.42, -0.32], [-0.2, -0.56], [0.12, -0.56], [0.3, -0.42], [0.37, -0.2], [0.36, -0.1], [0.42, -0.02], [0.52, 0.1], [0.43, 0.15], [0.44, 0.22], [0.4, 0.27], [0.4, 0.28 + o], [0.43, 0.34 + o], [0.38, 0.47 + o * 0.6], [0.22, 0.56 + o * 0.4], [0.08, 0.6], [0.13, 1.1], [-0.3, 1.1], [-0.28, 0.5], [-0.42, 0.3]];
  const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i]; ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } ctx.closePath(); };
  // rim glow halo
  ctx.save(); ctx.shadowColor = rgba(key, keyA); ctx.shadowBlur = 0.08 * s; ctx.fillStyle = '#05070a'; path(); ctx.fill(); ctx.restore();
  // light on the face: key from the front edge, soft fill from behind (clip to head)
  ctx.save(); path(); ctx.clip();
  let g = ctx.createLinearGradient(0.55, 0, 0.0, 0); g.addColorStop(0, rgba(key, 0.55 * keyA)); g.addColorStop(0.35, rgba(key, 0.12 * keyA)); g.addColorStop(1, rgba(key, 0));
  ctx.fillStyle = g; ctx.fillRect(-0.6, -0.7, 1.3, 1.9);
  g = ctx.createLinearGradient(-0.5, 0, -0.1, 0); g.addColorStop(0, rgba(fill, fillA)); g.addColorStop(1, rgba(fill, 0)); ctx.fillStyle = g; ctx.fillRect(-0.6, -0.7, 1.3, 1.9);
  ctx.restore();
  // rim stroke on the profile edge (forehead to chin)
  ctx.save(); ctx.strokeStyle = rgba(key, Math.min(1, keyA * 1.1)); ctx.lineWidth = 0.012; ctx.lineJoin = 'round'; ctx.shadowColor = rgba(key, keyA); ctx.shadowBlur = 0.04 * s;
  ctx.beginPath(); ctx.moveTo(pts[3][0], pts[3][1]); for (let i = 4; i <= 16; i++) { const p = pts[i - 1], q = pts[i]; ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } ctx.stroke(); ctx.restore();
  // back rim (cool)
  ctx.save(); ctx.strokeStyle = rgba(fill, fillA * 1.4); ctx.lineWidth = 0.008; ctx.beginPath(); ctx.moveTo(-0.3, 1.0); ctx.quadraticCurveTo(-0.28, 0.5, -0.42, 0.3); ctx.quadraticCurveTo(-0.5, 0.0, -0.4, -0.35); ctx.stroke(); ctx.restore();
  // eye: wet sclera catching the key, dark iris looking (look -1 back .. 1 forward)
  const ex = 0.27, ey = -0.06, ew = 0.075, eh = 0.032 * eyeWide;
  ctx.save(); ctx.beginPath(); ctx.moveTo(ex - ew, ey); ctx.quadraticCurveTo(ex, ey - eh * 2, ex + ew * 0.7, ey); ctx.quadraticCurveTo(ex, ey + eh * 1.4, ex - ew, ey); ctx.closePath(); ctx.clip();
  ctx.fillStyle = rgba([210, 200, 196], 0.55 * keyA + 0.15); ctx.fillRect(ex - 0.1, ey - 0.06, 0.2, 0.12);
  const ix = ex + look * 0.035; ctx.fillStyle = '#120806'; ctx.beginPath(); ctx.arc(ix, ey, 0.028, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,230,0.9)'; ctx.beginPath(); ctx.arc(ix + 0.01, ey - 0.01, 0.007, 0, 7); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#020203'; ctx.lineWidth = 0.012; ctx.beginPath(); ctx.moveTo(ex - ew, ey); ctx.quadraticCurveTo(ex, ey - eh * 2.1, ex + ew * 0.75, ey - 0.004); ctx.stroke();
  // brow
  ctx.lineWidth = 0.022; ctx.beginPath(); ctx.moveTo(0.18, -0.15 - 0.01 * eyeWide); ctx.quadraticCurveTo(0.27, -0.2 - 0.02 * eyeWide, 0.35, -0.16); ctx.stroke();
  // open mouth darkness
  if (open > 0.05) { ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(0.39, 0.28 + o / 2, 0.035, 0.01 + o / 2, 0, 0, 7); ctx.fill(); }
  // sweat bead on the temple catching the light
  if (sweat) { const sy = 0.0 + ((t * 0.12) % 0.25); ctx.fillStyle = rgba(key, 0.35); ctx.beginPath(); ctx.ellipse(0.16, -0.3 + sy, 0.012, 0.018, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,245,235,0.9)'; ctx.beginPath(); ctx.arc(0.163, -0.305 + sy, 0.004, 0, 7); ctx.fill(); }
  // woollen topi pulled low: dome, ribbed fold band catching the key, pom-pom
  ctx.fillStyle = '#06080b'; ctx.beginPath(); ctx.moveTo(-0.52, -0.12); ctx.quadraticCurveTo(-0.55, -0.72, 0.0, -0.74); ctx.quadraticCurveTo(0.36, -0.72, 0.4, -0.3); ctx.lineTo(0.36, -0.25); ctx.quadraticCurveTo(-0.05, -0.33, -0.52, -0.12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rgba(key, 0.55 * keyA); ctx.lineWidth = 0.012; ctx.beginPath(); ctx.moveTo(0.0, -0.74); ctx.quadraticCurveTo(0.36, -0.72, 0.4, -0.3); ctx.stroke();
  ctx.fillStyle = '#0a0d11'; ctx.beginPath(); ctx.moveTo(-0.53, -0.1); ctx.quadraticCurveTo(-0.05, -0.33, 0.37, -0.24); ctx.lineTo(0.38, -0.34); ctx.quadraticCurveTo(-0.05, -0.43, -0.54, -0.22); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 0.006; for (let i = 0; i < 26; i++) { const u = i / 25, bx = lerp(-0.52, 0.37, u), by = lerp(-0.11, -0.245, u) - 0.06 * Math.sin(u * Math.PI); ctx.strokeStyle = rgba(key, (0.12 + 0.35 * u) * keyA); ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 0.005, by - 0.1); ctx.stroke(); }
  ctx.fillStyle = '#07090c'; ctx.beginPath(); ctx.arc(-0.12, -0.8, 0.09, 0, 7); ctx.fill(); ctx.strokeStyle = rgba(fill, fillA * 1.2); ctx.lineWidth = 0.01; ctx.beginPath(); ctx.arc(-0.12, -0.8, 0.09, 2.6, 4.6); ctx.stroke();
  // shirt collar under the muffler
  ctx.fillStyle = '#0c1014'; ctx.beginPath(); ctx.moveTo(-0.34, 0.88); ctx.lineTo(0.2, 0.86); ctx.lineTo(0.3, 1.02); ctx.lineTo(0.08, 0.98); ctx.lineTo(-0.05, 1.1); ctx.lineTo(-0.38, 1.1); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rgba(key, 0.4 * keyA); ctx.lineWidth = 0.008; ctx.beginPath(); ctx.moveTo(0.2, 0.86); ctx.lineTo(0.3, 1.02); ctx.lineTo(0.08, 0.98); ctx.stroke();
  // mustard muffler wrapped twice round the neck, knit texture, key-lit front edge, tail streaming back
  const sw = Math.sin(t * 9) * 0.03;
  for (const [cy, rx, ry] of [[0.72, 0.4, 0.12], [0.84, 0.38, 0.1]]) {
    ctx.fillStyle = rgba(MUFF.map((c) => c * 0.55), 1); ctx.beginPath(); ctx.ellipse(-0.06, cy, rx, ry, -0.04, 0, 7); ctx.fill();
    const mg = ctx.createLinearGradient(0.35, 0, -0.45, 0); mg.addColorStop(0, rgba(MUFF, 0.9)); mg.addColorStop(0.5, rgba(MUFF, 0.35)); mg.addColorStop(1, rgba(MUFF, 0.08));
    ctx.fillStyle = mg; ctx.beginPath(); ctx.ellipse(-0.06, cy, rx, ry, -0.04, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 0.006; for (let k = 0; k < 18; k++) { const xx = -0.42 + k * 0.045; ctx.beginPath(); ctx.moveTo(xx, cy - ry * 0.8); ctx.lineTo(xx + 0.02, cy + ry * 0.8); ctx.stroke(); }
    ctx.strokeStyle = rgba(key, 0.6 * keyA); ctx.lineWidth = 0.01; ctx.beginPath(); ctx.ellipse(-0.06, cy, rx, ry, -0.04, -0.9, 0.9); ctx.stroke();
  }
  ctx.strokeStyle = rgba(MUFF.map((c) => c * 0.6), 1); ctx.lineCap = 'round'; ctx.lineWidth = 0.13; ctx.beginPath(); ctx.moveTo(-0.38, 0.8); ctx.quadraticCurveTo(-0.62, 0.78 + sw, -0.85, 0.66 - sw * 2); ctx.stroke();
  ctx.strokeStyle = rgba(fill, 0.4 * fillA + 0.1); ctx.lineWidth = 0.01; ctx.beginPath(); ctx.moveTo(-0.4, 0.74); ctx.quadraticCurveTo(-0.62, 0.72 + sw, -0.86, 0.6 - sw * 2); ctx.stroke();
  // breath vapour
  if (breath > 0) { for (let i = 0; i < 6; i++) { const u = ((t * 0.9 + i / 6) % 1); ctx.fillStyle = rgba([170, 200, 210], 0.07 * breath * (1 - u)); ctx.beginPath(); ctx.arc(0.5 + u * 0.4, 0.28 - u * 0.1, 0.03 + u * 0.12, 0, 7); ctx.fill(); } }
  ctx.restore();
}
// extreme close-up of one eye, side-lit
export function eyeECU(ctx, x, y, s, { key = [255, 40, 30], keyA = 0.8, look = -0.8, t = 0, sweat = 1, pupil = 0.35, reflect = null } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // skin, side light falloff
  let g = ctx.createLinearGradient(-1.2, 0, 1.2, 0); g.addColorStop(0, rgba(key, 0.32 * keyA)); g.addColorStop(0.45, 'rgba(18,10,9,1)'); g.addColorStop(1, 'rgba(4,5,8,1)');
  ctx.fillStyle = g; ctx.fillRect(-2, -2, 4, 4);
  // his topi's ribbed band at the top of frame
  ctx.fillStyle = '#07090c'; ctx.beginPath(); ctx.moveTo(-2, -1.25); ctx.quadraticCurveTo(0, -1.05, 2, -1.3); ctx.lineTo(2, -2); ctx.lineTo(-2, -2); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 0.02; for (let i = 0; i < 40; i++) { const bx = -2 + i * 0.1; ctx.strokeStyle = rgba(key, 0.25 * keyA * clamp(1 - (bx + 2) / 3.5)); ctx.beginPath(); ctx.moveTo(bx, -1.2 + 0.05 * Math.abs(bx) * 0.3); ctx.lineTo(bx, -1.6); ctx.stroke(); }
  // brow ridge + brow hair
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.ellipse(0, -0.48, 1.1, 0.22, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#050304'; ctx.lineWidth = 0.025; for (let i = 0; i < 40; i++) { const u = i / 40; const bx = -0.85 + u * 1.7, by = -0.62 + Math.sin(u * 3) * -0.08; ctx.beginPath(); ctx.moveTo(bx, by + 0.05); ctx.lineTo(bx + 0.08, by - 0.04 - 0.05 * Math.sin(u * 3)); ctx.stroke(); }
  // eyelid fold
  ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 0.03; ctx.beginPath(); ctx.moveTo(-0.85, -0.12); ctx.quadraticCurveTo(0, -0.62, 0.9, -0.08); ctx.stroke();
  // eye shape
  const shape = () => { ctx.beginPath(); ctx.moveTo(-0.8, 0.02); ctx.quadraticCurveTo(-0.05, -0.55, 0.82, 0.0); ctx.quadraticCurveTo(0.05, 0.42, -0.8, 0.02); ctx.closePath(); };
  ctx.save(); shape(); ctx.clip();
  g = ctx.createRadialGradient(-0.3, -0.05, 0.05, 0, 0, 0.9); g.addColorStop(0, rgba([235, 222, 215], 0.55 + 0.25 * keyA)); g.addColorStop(1, 'rgba(60,40,40,0.9)'); ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2);
  ctx.strokeStyle = 'rgba(150,30,30,0.35)'; ctx.lineWidth = 0.006; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(-0.78 + (i % 2) * 1.55, -0.05 + i * 0.015); ctx.quadraticCurveTo(-0.5 + (i % 2) * 0.9, 0.04 * i - 0.1, (i % 2 ? 0.35 : -0.35), 0); ctx.stroke(); }
  const ix = look * 0.32; g = ctx.createRadialGradient(ix, -0.04, 0.02, ix, -0.04, 0.27); g.addColorStop(0, '#3a2414'); g.addColorStop(0.7, '#1c0f08'); g.addColorStop(1, '#090403'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ix, -0.04, 0.27, 0, 7); ctx.fill();
  ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(ix, -0.04, 0.27 * pupil, 0, 7); ctx.fill();
  if (reflect) { ctx.fillStyle = rgba(reflect, 0.9); ctx.beginPath(); ctx.arc(ix - 0.07, -0.1, 0.03, 0, 7); ctx.fill(); glowAt(ctx, ix - 0.07, -0.1, 0.12, reflect, 0.5); }
  ctx.fillStyle = 'rgba(255,248,240,0.95)'; ctx.beginPath(); ctx.ellipse(ix + 0.08, -0.13, 0.05, 0.035, -0.4, 0, 7); ctx.fill();
  // upper lid shadow
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.moveTo(-0.85, 0.02); ctx.quadraticCurveTo(-0.05, -0.55, 0.85, 0); ctx.quadraticCurveTo(0, -0.3, -0.85, 0.02); ctx.fill();
  ctx.restore();
  // lashes
  ctx.strokeStyle = '#020102'; ctx.lineWidth = 0.035; shape(); ctx.stroke();
  ctx.lineWidth = 0.012; for (let i = 0; i < 22; i++) { const u = i / 21; const lx = lerp(-0.78, 0.8, u), ly = -0.27 * Math.sin(u * Math.PI) + 0.0; ctx.beginPath(); ctx.moveTo(lx, ly - 0.01); ctx.quadraticCurveTo(lx + 0.03, ly - 0.09, lx + 0.07 - u * 0.04, ly - 0.14); ctx.stroke(); }
  // sweat beads
  if (sweat) for (let k = 0; k < 3; k++) { const sx = -0.6 + k * 0.55, sy = -0.85 + ((t * 0.18 + k * 0.3) % 0.5); ctx.fillStyle = rgba(key, 0.3); ctx.beginPath(); ctx.ellipse(sx, sy, 0.035, 0.05, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,245,235,0.85)'; ctx.beginPath(); ctx.arc(sx + 0.01, sy - 0.015, 0.01, 0, 7); ctx.fill(); }
  ctx.restore();
}
