// Hanuman ji impact frame (v2.2): the moment the chalisa first plays. Devotional, not comic: a bold backlit silhouette (no drawn face),
// standing tall, right hand raised in blessing (abhaya), gada resting on the left shoulder, tiered gold mukut, tail rising in an arc,
// a gold halo, and a saffron-gold light burst with impact lines. Drawn in code, in the reel's 2D style.
import { W, H, lerp, clamp, mulberry32, noise1 } from '../../../kit/core.mjs';

const GOLD = '#ffcf4a', GOLD_D = '#c98a10', BODY = '#6a1c04';

function burst(x, t, k) {
  const cx = W / 2, cy = 820;
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, 1250);
  g.addColorStop(0, '#fffbe2'); g.addColorStop(0.14, '#ffe07a'); g.addColorStop(0.36, '#f59a1a'); g.addColorStop(0.68, '#c0420c'); g.addColorStop(1, '#3e0a02');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // slow-turning rays
  x.save(); x.translate(cx, cy); x.rotate(t * 0.35);
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 1700, a, a + 0.07); x.closePath(); x.fillStyle = `rgba(255,236,170,${i % 2 ? 0.16 : 0.09})`; x.fill(); }
  x.restore();
  // impact lines rushing in from the edges, re-drawn every other frame like an anime impact frame
  const r = mulberry32(Math.floor(t * 15) * 31 + 7);
  for (let i = 0; i < 90; i++) {
    const a = r() * Math.PI * 2, r1 = 520 + r() * 380, r2 = 1500, w = 0.004 + r() * 0.012;
    x.beginPath(); x.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    x.lineTo(cx + Math.cos(a + w) * r2, cy + Math.sin(a + w) * r2); x.lineTo(cx + Math.cos(a - w) * r2, cy + Math.sin(a - w) * r2); x.closePath();
    x.fillStyle = `rgba(255,248,215,${0.25 + 0.35 * r()})`; x.fill();
  }
  // shock ring
  const u = clamp(k / 0.5); x.beginPath(); x.arc(cx, cy, 200 + 1100 * u, 0, 6.29); x.lineWidth = 30 * (1 - u) + 3; x.strokeStyle = `rgba(255,240,190,${0.8 * (1 - u)})`; x.stroke();
}

function strokeBoth(x, w, path) { // gold rim under the dark limb
  x.lineCap = 'round'; x.lineJoin = 'round';
  path(); x.lineWidth = w + 14; x.strokeStyle = GOLD; x.stroke();
  path(); x.lineWidth = w; x.strokeStyle = BODY; x.stroke();
}

function figure(x, t) {
  x.save(); x.shadowColor = 'rgba(255,210,90,0.9)'; x.shadowBlur = 40;
  // tail: from behind the hip, out to the viewer's left, rising outside the raised hand and curling at the top
  strokeBoth(x, 40, () => { x.beginPath(); x.moveTo(-90, -560); x.bezierCurveTo(-380, -540, -520, -760, -500, -1020); x.bezierCurveTo(-490, -1190, -390, -1290, -330, -1250); x.quadraticCurveTo(-300, -1215, -345, -1205); });
  // halo behind the head
  x.shadowBlur = 60; x.beginPath(); x.arc(0, -1130, 205, 0, 6.29); x.lineWidth = 16; x.strokeStyle = GOLD; x.stroke();
  x.beginPath(); x.arc(0, -1130, 235, 0, 6.29); x.lineWidth = 5; x.strokeStyle = 'rgba(255,230,150,0.8)'; x.stroke();
  x.shadowBlur = 40;
  const body = (fn) => { fn(); x.lineWidth = 14; x.strokeStyle = GOLD; x.stroke(); fn(); x.fillStyle = BODY; x.fill(); };
  // legs under the dhoti, in a wide, firm stance
  body(() => { x.beginPath(); x.moveTo(-120, -640); x.lineTo(120, -640); x.bezierCurveTo(230, -560, 300, -330, 255, -90); x.quadraticCurveTo(250, -40, 310, -10); x.lineTo(310, 8); x.lineTo(160, 8); x.lineTo(170, -90);
    x.bezierCurveTo(170, -250, 110, -360, 40, -430); x.lineTo(-40, -430); x.bezierCurveTo(-110, -360, -170, -250, -170, -90); x.lineTo(-160, 8); x.lineTo(-310, 8); x.lineTo(-310, -10); x.quadraticCurveTo(-250, -40, -255, -90); x.bezierCurveTo(-300, -330, -230, -560, -120, -640); x.closePath(); });
  // dhoti folds and the pleated front panel with a gold border
  x.save(); x.shadowBlur = 0; x.strokeStyle = 'rgba(255,190,80,0.55)'; x.lineWidth = 5; x.lineCap = 'round';
  for (const [a, b, c, d] of [[-90, -600, -200, -200], [90, -600, 200, -200], [-60, -560, -150, -330], [60, -560, 150, -330]]) { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + c) / 2 + (a < 0 ? -30 : 30), (b + d) / 2, c, d); x.stroke(); }
  x.beginPath(); x.moveTo(-34, -630); x.lineTo(-48, -300); x.quadraticCurveTo(0, -270, 48, -300); x.lineTo(34, -630); x.closePath(); x.fillStyle = '#8a2a06'; x.fill(); x.lineWidth = 7; x.strokeStyle = GOLD; x.stroke();
  x.restore();
  // V-shaped chest: wide shoulders, narrow waist
  body(() => { x.beginPath(); x.moveTo(-118, -640); x.bezierCurveTo(-150, -720, -230, -800, -265, -900); x.quadraticCurveTo(-270, -990, -150, -1015); x.lineTo(150, -1015); x.quadraticCurveTo(270, -990, 265, -900); x.bezierCurveTo(230, -800, 150, -720, 118, -640); x.closePath(); });
  x.save(); x.shadowBlur = 0; x.strokeStyle = 'rgba(255,180,70,0.45)'; x.lineWidth = 5; // chest and stomach lines
  x.beginPath(); x.moveTo(-150, -880); x.quadraticCurveTo(-70, -840, 0, -880); x.quadraticCurveTo(70, -840, 150, -880); x.stroke(); x.beginPath(); x.moveTo(0, -870); x.lineTo(0, -700); x.stroke(); x.restore();
  // sash (uttariya) across the chest
  x.save(); x.shadowBlur = 0; x.beginPath(); x.moveTo(-250, -940); x.quadraticCurveTo(-40, -820, 120, -650); x.lineWidth = 34; x.strokeStyle = '#c8560c'; x.stroke(); x.lineWidth = 6; x.strokeStyle = GOLD; x.stroke(); x.restore();
  // right arm (viewer's left): raised in blessing, palm to the viewer
  strokeBoth(x, 88, () => { x.beginPath(); x.moveTo(-245, -930); x.quadraticCurveTo(-330, -860, -345, -760); });
  strokeBoth(x, 74, () => { x.beginPath(); x.moveTo(-345, -760); x.lineTo(-360, -935); });
  body(() => { x.beginPath(); x.ellipse(-362, -1000, 54, 70, -0.05, 0, 6.29); });
  for (let i = 0; i < 4; i++) strokeBoth(x, 22, () => { x.beginPath(); x.moveTo(-395 + i * 22, -1040); x.lineTo(-399 + i * 24, -1100 + (i === 0 || i === 3 ? 18 : 0)); });
  // left arm (viewer's right) gripping the gada on the shoulder
  strokeBoth(x, 88, () => { x.beginPath(); x.moveTo(245, -930); x.quadraticCurveTo(330, -860, 345, -770); });
  strokeBoth(x, 74, () => { x.beginPath(); x.moveTo(345, -770); x.lineTo(258, -872); });
  // the gada: gold shaft from below the fist up past the shoulder to a ridged gold head
  x.lineCap = 'round'; x.beginPath(); x.moveTo(190, -720); x.lineTo(395, -1150); x.lineWidth = 34; x.strokeStyle = GOLD_D; x.stroke(); x.lineWidth = 20; x.strokeStyle = GOLD; x.stroke();
  body(() => { x.beginPath(); x.ellipse(252, -872, 46, 40, 0.3, 0, 6.29); }); // fist over the shaft
  x.save(); x.translate(425, -1215); x.rotate(0.45);
  const hg = x.createRadialGradient(-30, -30, 10, 0, 0, 115); hg.addColorStop(0, '#fff4c0'); hg.addColorStop(0.5, GOLD); hg.addColorStop(1, GOLD_D);
  x.beginPath(); x.ellipse(0, 0, 100, 112, 0, 0, 6.29); x.fillStyle = hg; x.fill(); x.lineWidth = 6; x.strokeStyle = '#7a4a06'; x.stroke();
  x.shadowBlur = 0; x.strokeStyle = 'rgba(122,74,6,0.8)'; x.lineWidth = 5; for (const s of [-0.6, -0.2, 0.2, 0.6]) { x.beginPath(); x.ellipse(0, 0, 100 * Math.abs(s) + 6, 112, 0, 0, 6.29); x.stroke(); }
  x.beginPath(); x.ellipse(0, -118, 20, 24, 0, 0, 6.29); x.fillStyle = GOLD; x.fill(); x.stroke();
  x.restore(); x.shadowBlur = 40;
  // neck, head and ears (a silhouette: no face drawn)
  body(() => { x.beginPath(); x.rect(-46, -1070, 92, 70); });
  body(() => { x.beginPath(); x.ellipse(-84, -1108, 20, 26, 0, 0, 6.29); x.moveTo(104, -1108); x.ellipse(84, -1108, 20, 26, 0, 0, 6.29); });
  body(() => { x.beginPath(); x.ellipse(0, -1120, 84, 92, 0, 0, 6.29); x.moveTo(72, -1065); x.ellipse(0, -1065, 72, 50, 0, 0, 6.29); });
  x.save(); x.shadowBlur = 12; x.shadowColor = 'rgba(255,120,40,0.9)'; x.beginPath(); x.moveTo(-14, -1150); x.quadraticCurveTo(0, -1105, 14, -1150); x.lineWidth = 7; x.strokeStyle = '#ff8a2a'; x.lineCap = 'round'; x.stroke(); x.beginPath(); x.moveTo(0, -1146); x.lineTo(0, -1118); x.strokeStyle = '#e8201a'; x.lineWidth = 6; x.stroke(); x.restore();
  // the mukut: tiered gold crown with a finial
  x.shadowBlur = 30;
  const crown = (pts) => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) x.lineTo(p[0], p[1]); x.closePath(); x.fillStyle = GOLD; x.fill(); x.lineWidth = 5; x.strokeStyle = '#7a4a06'; x.stroke(); };
  crown([[-86, -1162], [86, -1162], [86, -1192], [-86, -1192]]);
  crown([[-72, -1192], [72, -1192], [48, -1266], [-48, -1266]]);
  crown([[-46, -1266], [46, -1266], [26, -1326], [-26, -1326]]);
  x.beginPath(); x.moveTo(0, -1400); x.quadraticCurveTo(30, -1350, 0, -1326); x.quadraticCurveTo(-30, -1350, 0, -1400); x.fillStyle = GOLD; x.fill(); x.stroke();
  x.fillStyle = '#d4231c'; for (const [cx, cy] of [[0, -1177], [0, -1232], [0, -1296]]) { x.beginPath(); x.arc(cx, cy, 9, 0, 6.29); x.fill(); }
  // jewellery: necklaces, armbands, belt, anklets
  x.shadowBlur = 20; x.lineCap = 'round'; x.strokeStyle = GOLD;
  for (const [d, w] of [[0, 9], [60, 7]]) { x.beginPath(); x.moveTo(-110 - d * 0.4, -1000); x.quadraticCurveTo(0, -900 + d, 110 + d * 0.4, -1000); x.lineWidth = w; x.stroke(); }
  x.lineWidth = 12; x.beginPath(); x.moveTo(-160, -640); x.quadraticCurveTo(0, -610, 160, -640); x.stroke();
  x.lineWidth = 10; for (const [ax, ay, bx, by] of [[-330, -830, -280, -855], [330, -830, 280, -855], [-290, -40, -170, -40], [170, -40, 290, -40]]) { x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); }
  x.restore();
}

// k = seconds since the frame cut in. Held ~0.7 s on the first chalisa line.
export function hanumanImpact(x, { t, k }) {
  burst(x, t, k);
  const punch = 1 + 0.14 * Math.exp(-k * 14), sh = 16 * Math.exp(-k * 9);
  x.save(); x.translate(W / 2 + noise1(t * 40, 11) * sh, 1790 + noise1(t * 37, 12) * sh); x.scale(1.02 * punch, 1.02 * punch);
  // ground glow under the feet
  const gg = x.createRadialGradient(0, 0, 10, 0, 0, 520); gg.addColorStop(0, 'rgba(255,240,180,0.85)'); gg.addColorStop(1, 'rgba(255,200,90,0)');
  x.fillStyle = gg; x.beginPath(); x.ellipse(0, 0, 520, 110, 0, 0, 6.29); x.fill();
  figure(x, t); x.restore();
  // sparks
  const r = mulberry32(5); for (let i = 0; i < 60; i++) { const a = r() * 6.28, sp = 300 + 900 * r(), d = 120 + sp * k; x.beginPath(); x.arc(W / 2 + Math.cos(a) * d, 820 + Math.sin(a) * d, 2 + 4 * r(), 0, 6.29); x.fillStyle = `rgba(255,236,160,${0.9 * (1 - clamp(k / 0.8))})`; x.fill(); }
  // the impact: two frames of white-gold, then it settles
  const f = k < 0.05 ? 1 : Math.exp(-(k - 0.05) * 18); x.fillStyle = `rgba(255,240,190,${0.95 * f})`; x.fillRect(0, 0, W, H);
  // soft vignette that keeps the gold warm
  const v = x.createRadialGradient(W / 2, 900, H * 0.3, W / 2, 900, H * 0.75); v.addColorStop(0, 'rgba(40,6,0,0)'); v.addColorStop(1, 'rgba(40,6,0,0.55)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
}
