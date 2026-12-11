// cover2.mjs <frame> <out.jpg> <y> <line> [line...]: hook-only cover. Each line is text with *word* in yellow.
// Text sits inside the centre square (y 420-1500) so the grid crop keeps it. Same look as cover.mjs: bold, black outline, slight tilt.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { FONT, W, H } from '../../assets/kit/core.mjs';
import fs from 'node:fs';
const [src, out, yS, ...lines] = process.argv.slice(2);
const img = await loadImage(fs.readFileSync(src));
const c = createCanvas(W, H), x = c.getContext('2d');
x.drawImage(img, 0, 0, W, H);
const y0 = +yS, lh = 150, band0 = y0 - 160, band1 = y0 + lh * (lines.length - 1) + 160;
const g = x.createLinearGradient(0, band0, 0, band1), bo = +(process.env.BAND || 0.5);
g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, `rgba(0,0,0,${bo})`); g.addColorStop(0.7, `rgba(0,0,0,${bo})`); g.addColorStop(1, 'rgba(0,0,0,0)');
x.fillStyle = g; x.fillRect(0, band0, W, band1 - band0);
x.textBaseline = 'middle'; x.lineJoin = 'round';
lines.forEach((ln, i) => {
  const parts = ln.split('*').map((t, k) => [t, k % 2 ? '#ffd21f' : '#ffffff']).filter(([t]) => t);
  let fsz = 130; const meas = () => { x.font = `bold ${fsz}px ${FONT}`; return parts.reduce((s, [t]) => s + x.measureText(t).width, 0); };
  let tw = meas(); while (tw > W - 100) { fsz -= 4; tw = meas(); }
  const py = y0 + i * lh; let px = (W - tw) / 2;
  x.save(); x.translate(W / 2, py); x.rotate(-0.03); x.translate(-W / 2, -py);
  for (const [t, col] of parts) { x.lineWidth = 22; x.strokeStyle = '#0a0608'; x.strokeText(t, px, py); x.fillStyle = col; x.fillText(t, px, py); px += x.measureText(t).width; }
  x.restore();
});
fs.writeFileSync(out, c.toBuffer('image/jpeg', { quality: 90 }) ?? c.toBuffer('image/jpeg', 90));
console.log('cover', out);
