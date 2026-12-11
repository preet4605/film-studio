// Rule card, Love's board look: a beige wooden tag with a red pin, "पहला नियम" etc. in big bold Hindi and the rule under it.
// Smash-zooms in on the hit with a short red pulse and a 0.3 s shake (no white flash), holds, then shrinks to a small tag
// at the top of the frame and stays there while that rule plays out. Card 3 is the biggest and holds longest.
// Draw after the light pass (spec.post / shot.over). o: { t: seconds since the slam, n: 1|2|3, title, text, keys, hold, until, canvas, wave }
import { W, H, clamp, smooth, noise1, chroma, rrect, ellipse, mulberry32, FONT } from '../../kit/core.mjs';

const easeOut = (p) => 1 - Math.pow(1 - p, 3);
const easeIO = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

function wrap(ctx, words, maxW) {
  const lines = [[]]; let w = 0; const sp = ctx.measureText(' ').width;
  for (const wd of words) { const ww = ctx.measureText(wd).width; if (w + ww > maxW && lines[lines.length - 1].length) { lines.push([]); w = 0; } lines[lines.length - 1].push(wd); w += ww + sp; }
  return lines;
}

// the board itself, drawn at origin (centre), size bw x bh
function board(ctx, bw, bh, seed) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
  rrect(ctx, -bw / 2, -bh / 2, bw, bh, 18); ctx.fillStyle = '#d9c39a'; ctx.fill(); ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.save(); rrect(ctx, -bw / 2, -bh / 2, bw, bh, 18); ctx.clip();
  const g = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2); g.addColorStop(0, '#e6d2a8'); g.addColorStop(1, '#c4a876'); ctx.fillStyle = g; ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
  const r = mulberry32(seed); // wood grain + plank seam + knots + edge burn
  ctx.strokeStyle = 'rgba(120,85,45,0.22)'; ctx.lineWidth = 2;
  for (let i = 0; i < 22; i++) { const y = -bh / 2 + r() * bh; ctx.beginPath(); ctx.moveTo(-bw / 2, y); ctx.bezierCurveTo(-bw / 6, y + (r() - 0.5) * 24, bw / 6, y + (r() - 0.5) * 24, bw / 2, y + (r() - 0.5) * 10); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(90,60,30,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-bw / 2, bh * 0.08); ctx.lineTo(bw / 2, bh * 0.1); ctx.stroke();
  ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { ellipse(ctx, -bw / 2 + r() * bw, -bh / 2 + r() * bh, 14 + r() * 10, 6 + r() * 4); ctx.strokeStyle = 'rgba(110,75,40,0.3)'; ctx.stroke(); }
  const eb = ctx.createRadialGradient(0, 0, Math.min(bw, bh) * 0.35, 0, 0, Math.max(bw, bh) * 0.62); eb.addColorStop(0, 'rgba(60,35,15,0)'); eb.addColorStop(1, 'rgba(60,35,15,0.45)'); ctx.fillStyle = eb; ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
  ctx.restore();
  rrect(ctx, -bw / 2, -bh / 2, bw, bh, 18); ctx.lineWidth = 7; ctx.strokeStyle = '#3b2814'; ctx.stroke();
  ellipse(ctx, 0, -bh / 2 + 8, 26, 26); ctx.fillStyle = '#b5120d'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#4a0604'; ctx.stroke(); // red pin
  ellipse(ctx, -8, -bh / 2, 8, 6); ctx.fillStyle = 'rgba(255,190,180,0.8)'; ctx.fill();
  ctx.restore();
}

export function ruleCard(ctx, o) {
  const t = o.t; if (t < 0) return;
  const n = o.n || 1, big = n === 3 ? 1.1 : 1, TF = n === 3 ? 76 : 62;
  const hold = o.hold ?? (n === 3 ? 3.0 : 2.5), until = o.until ?? hold + 4;
  if (t > until + 0.3) return;
  const title = o.title || ['पहला नियम', 'दूसरा नियम', 'आख़िरी, तीसरा नियम'][n - 1];
  ctx.save(); ctx.font = `bold ${TF}px ${FONT}`;
  const words = (o.text || '').split(/\s+/).filter(Boolean), keys = o.keys || [];
  const lines = (o.text || '').includes('|') ? o.text.split('|').map((l) => l.trim().split(/\s+/)) : wrap(ctx, words, n === 3 ? 760 : 800); ctx.restore();
  const only = !words.length; if (only) lines.length = 0;
  const bw = n === 3 ? 880 : 940, bh = only ? 330 : 250 + lines.length * (n === 3 ? 96 : 84);
  // phases: slam (0..0.12) -> hold -> shrink to the top tag (0.45 s) -> stays -> fades at `until`
  const SL = 0.12, sh = clamp((t - hold) / 0.45), shE = easeIO(sh);
  let sc = t < SL ? 1 + 1.6 * big * (1 - easeOut(t / SL)) : 1 + 0.05 * big * Math.exp(-(t - SL) * 11) * Math.sin((t - SL) * 44);
  sc *= big * (1 - shE) + 0.34 * shE;
  const SD = n === 3 ? 0.42 : 0.3, shake = t < SD ? (n === 3 ? 16 : 8) * (1 - t / SD) : 0;
  const cx = W / 2 + noise1(t * 40, 61) * shake, cy = (1 - shE) * (o.y ?? 860) + shE * 230 + noise1(t * 37, 62) * shake;
  const alpha = clamp(t / 0.03) * (1 - smooth((t - until) / 0.3));
  if (t < 0.35) { const a = (n === 3 ? 0.42 : 0.3) * (1 - t / 0.35); const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75); g.addColorStop(0, 'rgba(200,10,8,0)'); g.addColorStop(1, `rgba(200,10,8,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  if (sh < 1 && t > SL) { ctx.fillStyle = `rgba(0,0,0,${0.3 * (1 - shE) * clamp((t - SL) / 0.1)})`; ctx.fillRect(0, 0, W, H); }
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.rotate(n === 2 ? 0.015 : -0.012);
  board(ctx, bw, bh, 11 + n * 7);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const ty = only ? 50 : -bh / 2 + 95;
  if (o.pre) { ctx.font = `900 74px ${FONT}`; ctx.fillStyle = '#2a1608'; ctx.fillText(o.pre, 0, ty - 112); }
  ctx.font = `900 ${only ? 112 : n === 3 ? 98 : 104}px ${FONT}`;
  ctx.fillStyle = n === 3 ? '#b5120d' : '#2a1608'; ctx.fillText(title, 0, ty);
  const tw = Math.min(ctx.measureText(title).width, bw - 80);
  ctx.fillStyle = '#b5120d'; ctx.fillRect(-tw / 2, ty + (only ? 72 : 56), tw * clamp((t - 0.04) / 0.14), 9);
  ctx.font = `bold ${TF}px ${FONT}`; ctx.textAlign = 'left';
  lines.forEach((ln, i) => {
    const lw = ctx.measureText(ln.join(' ')).width; let xx = -lw / 2; const yy = ty + 150 + i * (n === 3 ? 96 : 84);
    for (const wd of ln) { ctx.fillStyle = keys.includes(wd) ? '#b5120d' : '#1d1208'; ctx.fillText(wd, xx, yy); xx += ctx.measureText(wd + ' ').width; }
  });
  if (o.wave && sh < 1) { ctx.strokeStyle = 'rgba(60,30,10,0.7)'; ctx.lineWidth = 4; ctx.beginPath(); for (let i = 0; i <= 60; i++) { const xx = -300 + i * 10, a = o.wave(i / 60) * 22; ctx.lineTo(xx, bh / 2 - 30 + (i % 2 ? a : -a)); } ctx.stroke(); }
  ctx.restore();
  if (o.canvas && t < 0.25) chroma(ctx, o.canvas, 12 * big * (1 - t / 0.25));
}
