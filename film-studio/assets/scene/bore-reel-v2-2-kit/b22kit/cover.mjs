// cover.mjs <frame.png> <out.jpg> [hi]: a film frame + "reel POORI dekhna" (Hinglish; "hi" = the Devanagari v2.1 text), "POORI" yellow, big, outlined, top third
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { FONT, W, H } from '../kit/core.mjs';
import fs from 'node:fs';
const [src, out] = process.argv.slice(2);
const img = await loadImage(fs.readFileSync(src));
const c = createCanvas(W, H), x = c.getContext('2d');
x.drawImage(img, 0, 0, W, H);
const g = x.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 640);
const parts = (process.argv[4] === 'hi') ? [['रील ', '#ffffff'], ['पूरी', '#ffd21f'], [' देखना', '#ffffff']] : [['reel ', '#ffffff'], ['POORI', '#ffd21f'], [' dekhna', '#ffffff']];
x.font = `bold ${process.argv[4] === 'hi' ? 150 : 128}px ${FONT}`; x.textBaseline = 'middle';
let fsz = process.argv[4] === 'hi' ? 150 : 128, tw = parts.reduce((s, [t]) => s + x.measureText(t).width, 0);
while (tw > W - 90) { fsz -= 4; x.font = `bold ${fsz}px ${FONT}`; tw = parts.reduce((s, [t]) => s + x.measureText(t).width, 0); }
let px = (W - tw) / 2; const py = process.argv[4] === 'hi' ? 300 : 120;
x.save(); x.translate(W / 2, py); x.rotate(-0.03); x.translate(-W / 2, -py);
for (const [t, col] of parts) {
  x.lineJoin = 'round'; x.lineWidth = 22; x.strokeStyle = '#0a0608'; x.strokeText(t, px, py);
  x.fillStyle = col; x.fillText(t, px, py); px += x.measureText(t).width;
}
x.restore();
fs.writeFileSync(out, c.toBuffer('image/jpeg', 90));
console.log('cover', out);
