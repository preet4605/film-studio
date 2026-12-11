// The thing under the bed: a too-thin pale girl-shape, long wet hair over the face, one visible eye, jointed hands.
// Drawn in the house cartoon style (dark outlines, flat fills) so it sits with Aashu, but always mostly in shadow.
import { ellipse, poly, fillStroke, mulberry32, noise1 } from '../../kit/core.mjs';

const OUT = '#08070a', SKIN = '#a9b2b0', SKIN_D = '#6f7978', HAIR = '#050407';

// head centre (0,0), ~210 px wide at scale 1. o: { t, eye (0..1 open), look:[x,y], mouth (0..1), part (how far the hair
// parts on the right, 0..1), sway, glow (eye glow 0..1), tilt }
export function ghoulHead(x, o = {}) {
  const t = o.t || 0, eye = o.eye ?? 1, mouth = o.mouth ?? 0.15, part = o.part ?? 0.6, sway = o.sway ?? 1;
  const [lx, ly] = o.look || [0, 0];
  x.save(); x.rotate(o.tilt ?? 0.12);
  const HL = o.hairLen ?? 430;
  // hair behind: two side curtains hugging the face, hanging to HL
  x.beginPath(); x.moveTo(-104, -70); x.bezierCurveTo(-150, 60, -170, HL * 0.6, -150, HL); x.lineTo(-60, HL - 30); x.lineTo(-70, 120);
  x.lineTo(70, 120); x.lineTo(70, HL - 20); x.lineTo(150, HL); x.bezierCurveTo(170, HL * 0.6, 150, 60, 104, -70);
  x.bezierCurveTo(80, -150, -80, -150, -104, -70); x.closePath(); x.fillStyle = HAIR; x.fill();
  x.strokeStyle = 'rgba(150,170,215,0.22)'; x.lineWidth = 3; x.stroke();
  // face: long, hollow-cheeked
  x.beginPath(); x.moveTo(-92, -40); x.bezierCurveTo(-100, 70, -66, 170, 0, 196); x.bezierCurveTo(66, 170, 100, 70, 92, -40);
  x.bezierCurveTo(84, -120, -84, -120, -92, -40); x.closePath(); fillStroke(x, SKIN, OUT, 6);
  x.save(); x.clip();
  let g = x.createLinearGradient(-100, 0, 100, 0); g.addColorStop(0, 'rgba(20,24,30,0.75)'); g.addColorStop(0.55, 'rgba(20,24,30,0.1)'); g.addColorStop(1, 'rgba(20,24,30,0.35)');
  x.fillStyle = g; x.fillRect(-120, -140, 240, 360);
  // sunken cheeks and grey veins
  for (const sd of [-1, 1]) { ellipse(x, sd * 52, 92, 26, 48, sd * 0.2); x.fillStyle = 'rgba(40,48,56,0.35)'; x.fill(); }
  x.strokeStyle = 'rgba(70,90,110,0.45)'; x.lineWidth = 2;
  const r = mulberry32(5); for (let i = 0; i < 7; i++) { const sx = 30 + r() * 50, sy = -20 + r() * 120; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx + 14, sy + 18, sx + 6 + r() * 20, sy + 40); x.stroke(); }
  x.restore();
  // the visible eye (right side of the face): big, white, tiny pupil, dark socket
  const ex = 40, ey = 10;
  ellipse(x, ex, ey, 50, 44); x.fillStyle = 'rgba(15,18,24,0.85)'; x.fill();
  if (eye > 0.03) {
    x.save(); ellipse(x, ex, ey, 34, 30 * eye); x.fillStyle = '#eef2ea'; x.fill(); x.clip();
    for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(ex - 30, ey - 10 + i * 6); x.quadraticCurveTo(ex - 16, ey - 4 + i * 5, ex - 6, ey); x.strokeStyle = 'rgba(160,40,40,0.5)'; x.lineWidth = 1.4; x.stroke(); }
    ellipse(x, ex + lx * 12, ey + ly * 8, 5.5, 6); x.fillStyle = '#050505'; x.fill();
    x.restore(); ellipse(x, ex, ey, 34, 30 * eye); fillStroke(x, null, OUT, 4);
    if (o.glow) { const gg = x.createRadialGradient(ex, ey, 4, ex, ey, 70); gg.addColorStop(0, `rgba(225,235,225,${0.35 * o.glow})`); gg.addColorStop(1, 'rgba(225,235,225,0)'); x.fillStyle = gg; ellipse(x, ex, ey, 70, 70); x.fill(); }
  } else { x.beginPath(); x.moveTo(ex - 30, ey); x.quadraticCurveTo(ex, ey + 8, ex + 30, ey); fillStroke(x, null, OUT, 4); }
  // mouth: a dark crooked slit that can hang open
  x.beginPath(); x.moveTo(-26, 132); x.quadraticCurveTo(0, 128 + mouth * 10, 30, 138);
  x.quadraticCurveTo(4, 140 + mouth * 70, -26, 132); x.closePath(); fillStroke(x, '#120a0c', OUT, 4);
  // front hair: a curtain over the left half, thin wet strands across the middle, the right eye clear
  const r2 = mulberry32(11);
  for (let i = 0; i < 22; i++) {
    const u = i / 21; let sx; if (u < 0.6) sx = -105 + u / 0.6 * 95; else if (u < 0.85) sx = -10 + (u - 0.6) / 0.25 * 25 + 60 * (1 - part) * r2(); else sx = 96 + (u - 0.85) * 60;
    const len = (u < 0.6 ? 260 : 200) + r2() * (HL - 230); const sw = noise1(t * 0.7 + i, 3) * 12 * sway;
    x.beginPath(); x.moveTo(sx * 0.55, -118); x.bezierCurveTo(sx * 0.9, -50, sx + sw, 90, sx * 1.02 + sw * 1.6, len);
    x.lineWidth = u < 0.6 ? 13 : (u < 0.85 ? 4 + r2() * 3 : 10); x.strokeStyle = HAIR; x.lineCap = 'round'; x.stroke();
  }
  x.strokeStyle = 'rgba(150,165,205,0.2)'; x.lineWidth = 2; // wet sheen
  for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(-92 + i * 13, -100); x.quadraticCurveTo(-96 + i * 14, 40, -100 + i * 15, 240); x.stroke(); }
  x.restore();
}

// crawling flat, head raised toward the camera. origin = head centre. o: { t, reach (arm phase), eye, mouth, s }
export function ghoulCrawl(x, o = {}) {
  const t = o.t || 0, ph = o.reach ?? 0;
  // body behind the head, foreshortened: thin back, ribs, a grey shift
  x.save();
  x.beginPath(); x.moveTo(-90, 120); x.bezierCurveTo(-140, 260, -80, 380, 0, 400); x.bezierCurveTo(80, 380, 140, 260, 90, 120); x.closePath(); fillStroke(x, '#4f5458', OUT, 6);
  x.strokeStyle = 'rgba(10,10,14,0.5)'; x.lineWidth = 4; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(-70 + i * 4, 170 + i * 40); x.quadraticCurveTo(0, 160 + i * 42, 70 - i * 4, 170 + i * 40); x.stroke(); }
  // arms: bent the wrong way, elbows high, long hands flat on the floor in front
  for (const sd of [-1, 1]) {
    const a = Math.sin(t * 9 + (sd > 0 ? 0 : Math.PI)) * 0.5 * ph;
    const sh = [sd * 80, 140], el = [sd * (230 + 30 * a), -40 - 60 * Math.abs(a)], hd = [sd * (190 + 40 * a), 210 - 50 * a];
    for (const [p0, p1, w0, w1] of [[sh, el, 26, 16], [el, hd, 16, 11]]) {
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
      x.beginPath(); x.moveTo(p0[0] + nx * w0, p0[1] + ny * w0); x.lineTo(p1[0] + nx * w1, p1[1] + ny * w1); x.lineTo(p1[0] - nx * w1, p1[1] - ny * w1); x.lineTo(p0[0] - nx * w0, p0[1] - ny * w0); x.closePath();
      const lg = x.createLinearGradient(p0[0] + nx * w0, p0[1] + ny * w0, p0[0] - nx * w0, p0[1] - ny * w0); lg.addColorStop(0, '#8a9492'); lg.addColorStop(0.5, SKIN_D); lg.addColorStop(1, '#262b2c');
      fillStroke(x, lg, OUT, 5);
    }
    ellipse(x, el[0], el[1], 16, 16); fillStroke(x, SKIN_D, OUT, 4);
    // hand: palm + four long fingers splayed on the floor
    x.save(); x.translate(...hd); x.rotate(sd * 0.3);
    ellipse(x, 0, 0, 36, 26); fillStroke(x, SKIN_D, OUT, 4);
    for (let k = 0; k < 4; k++) { const fa = -Math.PI / 2 + (k - 1.5) * 0.32 * sd + sd * 0.4; let px = Math.cos(fa) * 20, py = Math.sin(fa) * 14 + 6;
      x.beginPath(); x.moveTo(px, py); for (const l of [44, 38, 32]) { px += Math.cos(fa) * l; py += Math.sin(fa) * l * 0.35 + 6; x.lineTo(px, py); }
      x.lineWidth = 15; x.strokeStyle = OUT; x.stroke(); x.lineWidth = 9; x.strokeStyle = SKIN_D; x.stroke();
      ellipse(x, px, py, 4, 6); x.fillStyle = '#20180f'; x.fill(); }
    x.restore();
  }
  x.restore();
  ghoulHead(x, { t, eye: o.eye ?? 1, mouth: o.mouth ?? 0.4, part: 0.7, look: [0, 0.2], glow: o.glow ?? 0.6, tilt: o.tilt ?? 0.18 });
}
