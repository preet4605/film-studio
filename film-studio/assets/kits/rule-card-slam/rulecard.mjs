// "Smacked" rule title card: big bold Hindi "पहला नियम" / "दूसरा नियम" / "आख़िरी, तीसरा नियम" with the rule under it.
// Slams in with a scale punch, shake, flash and chromatic split, then holds over the horror shot. Card 3 hits hardest.
// Draw it as an overlay after the light pass (shot.over / spec.post). Pair each slam with a heavy hit sound and a spec.hits entry.
// o: { t: seconds since the slam, n: 1|2|3, title, text, keys: [words in yellow], y: centre line, dur: hold before fade (s), canvas }
import { W, H, clamp, smooth, noise1, chroma, FONT } from '../../kit/core.mjs';

const easeOut = (p) => 1 - Math.pow(1 - p, 3);

function wrap(ctx, words, maxW) {
  const lines = [[]]; let w = 0; const sp = ctx.measureText(' ').width;
  for (const wd of words) { const ww = ctx.measureText(wd).width; if (w + ww > maxW && lines[lines.length - 1].length) { lines.push([]); w = 0; } lines[lines.length - 1].push(wd); w += ww + sp; }
  return lines;
}

export function ruleCard(ctx, o) {
  const t = o.t; if (t < 0) return;
  const n = o.n || 1, pow = n === 3 ? 1.45 : 1, y = o.y ?? 760, dur = o.dur ?? 2.2;
  const alpha = 1 - smooth((t - dur) / 0.25); if (alpha <= 0) return;
  const SL = 0.13; // slam time
  const sc = t < SL ? 1 + 2.0 * pow * (1 - easeOut(t / SL)) : 1 + 0.06 * pow * Math.exp(-(t - SL) * 12) * Math.sin((t - SL) * 46);
  const sk = 34 * pow * Math.exp(-t * 7);
  const dx = noise1(t * 40, 61) * sk, dy = noise1(t * 37, 62) * sk;
  const title = o.title || ['पहला नियम', 'दूसरा नियम', 'आख़िरी, तीसरा नियम'][n - 1];
  ctx.save(); ctx.globalAlpha = alpha * clamp(t / 0.03);
  // dark band so it reads over any frame
  const bh = n === 3 ? 470 : 420;
  const bg = ctx.createLinearGradient(0, y - bh / 2, 0, y + bh / 2); bg.addColorStop(0, 'rgba(0,0,0,0)'); bg.addColorStop(0.18, 'rgba(0,0,0,0.62)'); bg.addColorStop(0.82, 'rgba(0,0,0,0.62)'); bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg; ctx.fillRect(0, y - bh / 2, W, bh);
  ctx.translate(W / 2 + dx, y + dy); ctx.scale(sc, sc);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  // title
  const ts = n === 3 ? 104 : 124;
  ctx.font = `900 ${ts}px ${FONT}`;
  ctx.lineWidth = 20; ctx.strokeStyle = '#000'; ctx.strokeText(title, 0, -95);
  ctx.fillStyle = n === 3 ? '#ff3b2f' : '#ffffff'; ctx.fillText(title, 0, -95);
  // red slash under the title
  const tw = Math.min(ctx.measureText(title).width, W - 80);
  ctx.save(); ctx.rotate(-0.02); ctx.fillStyle = '#d4201a'; ctx.fillRect(-tw / 2, -28, tw * clamp((t - 0.05) / 0.12), 14); ctx.restore();
  if (n === 3) { // cracks out from the title on the hardest card
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
    for (const [ax, ay, d] of [[-tw / 2 - 10, -120, -1], [tw / 2 + 10, -70, 1]]) { ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + d * 40, ay - 30); ctx.lineTo(ax + d * 70, ay - 10); ctx.lineTo(ax + d * 110, ay - 50); ctx.moveTo(ax + d * 40, ay - 30); ctx.lineTo(ax + d * 52, ay - 70); ctx.stroke(); }
  }
  // rule text, keywords yellow
  ctx.font = `bold 64px ${FONT}`;
  const words = (o.text || '').split(/\s+/).filter(Boolean), keys = o.keys || [];
  const lines = wrap(ctx, words, W - 140); ctx.textAlign = 'left';
  lines.forEach((ln, i) => {
    const full = ln.join(' '), lw = ctx.measureText(full).width; let xx = -lw / 2; const yy = 62 + i * 82;
    for (const wd of ln) { ctx.lineWidth = 12; ctx.strokeStyle = '#000'; ctx.strokeText(wd, xx, yy); ctx.fillStyle = keys.includes(wd) ? '#ffd23a' : '#ffffff'; ctx.fillText(wd, xx, yy); xx += ctx.measureText(wd + ' ').width; }
  });
  ctx.restore();
  // flash + chromatic split on the slam
  if (t < 0.07) { ctx.save(); ctx.globalAlpha = (n === 3 ? 0.75 : 0.5) * (1 - t / 0.07); ctx.fillStyle = n === 3 ? '#ffe2dc' : '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (o.canvas && t < 0.3) chroma(ctx, o.canvas, 16 * pow * (1 - t / 0.3));
}
