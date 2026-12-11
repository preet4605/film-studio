// Cover/thumbnail maker: node tools/cover.mjs <proj> <t> <out.jpg> "<line1>|<line2>" [--y 1300] [--size 118]
// Words wrapped in *stars* are yellow. Key art + text stay inside the centre 1:1 crop (y 420-1500) for the profile grid.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { createCanvas } from '@napi-rs/canvas';
import '../kit/core.mjs';
import { makeFilm } from '../kit/film.mjs';
const [proj, tS, out, text] = process.argv.slice(2);
const opt = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };
const tl = JSON.parse(fs.readFileSync(path.join(proj, 'timeline.json')));
const spec = await (await import(pathToFileURL(path.resolve(proj, 'shots.mjs')))).default(tl);
const film = makeFilm({ ...tl, captions: [] }, spec);
const W = 1080, H = 1920, c = createCanvas(W, H), x = c.getContext('2d');
film.draw(x, parseFloat(tS), c);
// lift contrast a touch so it reads at thumbnail size
const id = x.getImageData(0, 0, W, H), d = id.data, k = parseFloat(opt('--contrast', '1.12'));
for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) d[i + j] = Math.max(0, Math.min(255, (d[i + j] - 128) * k + 128 + 6));
x.putImageData(id, 0, 0);
const size = parseInt(opt('--size', '118')), y0 = parseInt(opt('--y', '1300'));
const lines = text.split('|');
// soft dark band behind the text
const g = x.createLinearGradient(0, y0 - size * 1.3, 0, y0 + size * lines.length + 40);
g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.35, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0.0)');
x.fillStyle = g; x.fillRect(0, y0 - size * 1.3, W, size * (lines.length + 1.6));
x.font = `${size}px "Noto Sans Devanagari Bold", "Noto Sans Devanagari"`; x.textBaseline = 'alphabetic'; x.lineJoin = 'round';
lines.forEach((ln, li) => {
  const parts = ln.split(/(\*[^*]+\*)/).filter(Boolean).map((p) => ({ s: p.replace(/\*/g, ''), y: p.startsWith('*') }));
  const tw = parts.reduce((a, p) => a + x.measureText(p.s).width, 0);
  let cx = (W - tw) / 2; const cy = y0 + li * size * 1.18;
  for (const p of parts) {
    x.lineWidth = size * 0.16; x.strokeStyle = '#000'; x.strokeText(p.s, cx, cy);
    x.fillStyle = p.y ? '#ffd21f' : '#ffffff'; x.fillText(p.s, cx, cy); cx += x.measureText(p.s).width;
  }
});
fs.writeFileSync(out, await c.encode('jpeg', 92));
console.log('wrote', out, 'maxwidth', Math.max(...lines.map((l) => x.measureText(l.replace(/\*/g, '')).width)).toFixed(0));
