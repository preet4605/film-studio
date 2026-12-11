#!/usr/bin/env node
// Usage: node render.mjs <project> [--stills t1,t2,...] [--sheet out.png] [--from s --to s] [--workers 4] [--scale 1] [--out file]
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { createCanvas } from '@napi-rs/canvas';

const args = process.argv.slice(2);
const proj = path.resolve(args[0]);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const timeline = JSON.parse(fs.readFileSync(path.join(proj, 'timeline.json'), 'utf8'));
const { makeFilm } = await import(new URL('./film.mjs', import.meta.url));
const specMod = await import(pathToFileURL(path.join(proj, 'shots.mjs')) + `?v=${Date.now()}`);
const film = makeFilm(timeline, await specMod.default(timeline));
const FPS = 30;
const scale = parseFloat(opt('--scale', '1'));
const Wd = Math.round(1080 * scale), Hd = Math.round(1920 * scale);

function frameCanvas() { const c = createCanvas(1080, 1920); return c; }

if (opt('--stills')) {
  const ts = opt('--stills').split(',').map(Number);
  const out = opt('--sheet', path.join(proj, 'stills.png'));
  const cols = Math.min(ts.length, parseInt(opt('--cols', '4'))), rows = Math.ceil(ts.length / cols);
  const tw = 360, th = 640;
  const sheet = createCanvas(cols * tw, rows * th); const sx = sheet.getContext('2d');
  sx.fillStyle = '#000'; sx.fillRect(0, 0, sheet.width, sheet.height);
  const c = frameCanvas(); const x = c.getContext('2d');
  ts.forEach((t, i) => {
    x.clearRect(0, 0, 1080, 1920); film.draw(x, t, c);
    const snap = createCanvas(1080, 1920); snap.getContext('2d').putImageData(x.getImageData(0, 0, 1080, 1920), 0, 0); // real snapshot (drawImage of a live canvas can be deferred)
    sx.drawImage(snap, (i % cols) * tw, Math.floor(i / cols) * th, tw, th);
    sx.fillStyle = '#ff0'; sx.font = 'bold 22px sans-serif'; sx.fillText(t.toFixed(2), (i % cols) * tw + 8, Math.floor(i / cols) * th + 26);
  });
  fs.writeFileSync(out, sheet.toBuffer('image/png'));
  if (args.includes('--full')) { const t = ts[0]; x.clearRect(0, 0, 1080, 1920); film.draw(x, t, c); fs.writeFileSync(out.replace('.png', '_full.png'), c.toBuffer('image/png')); }
  console.log('wrote', out); process.exit(0);
}

// worker mode: render frame range to a segment
const from = parseInt(opt('--f0', '-1')), to = parseInt(opt('--f1', '-1'));
if (from >= 0) {
  const seg = opt('--seg');
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${Wd}x${Hd}`, '-r', `${FPS}`, '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', seg], { stdio: ['pipe', 'inherit', 'inherit'] });
  const c = frameCanvas(); const x = c.getContext('2d');
  const small = scale !== 1 ? createCanvas(Wd, Hd) : null;
  for (let f = from; f < to; f++) {
    x.clearRect(0, 0, 1080, 1920); film.draw(x, f / FPS, c);
    let buf;
    if (small) { const sx = small.getContext('2d'); sx.drawImage(c, 0, 0, Wd, Hd); buf = sx.getImageData(0, 0, Wd, Hd).data; }
    else buf = x.getImageData(0, 0, 1080, 1920).data;
    if (!ff.stdin.write(Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength))) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % 150 === 0) console.error(`[${path.basename(seg)}] frame ${f}/${to}`);
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  process.exit(0);
}

// master: split into workers
const total = Math.round(film.duration * FPS);
const nW = parseInt(opt('--workers', '4'));
const outDir = path.join(proj, 'out'); fs.mkdirSync(outDir, { recursive: true });
const per = Math.ceil(total / nW);
const t0 = Date.now();
await Promise.all(Array.from({ length: nW }, (_, i) => new Promise((res, rej) => {
  const seg = path.join(outDir, `seg${i}.mp4`);
  const p = spawn(process.execPath, [process.argv[1], proj, '--f0', `${i * per}`, '--f1', `${Math.min(total, (i + 1) * per)}`, '--seg', seg, '--scale', `${scale}`], { stdio: 'inherit' });
  p.on('close', (code) => code === 0 ? res() : rej(new Error('worker ' + i)));
})));
fs.writeFileSync(path.join(outDir, 'segs.txt'), Array.from({ length: nW }, (_, i) => `file 'seg${i}.mp4'`).join('\n'));
const outFile = opt('--out', path.join(outDir, 'picture.mp4'));
await new Promise((r) => spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(outDir, 'segs.txt'), '-c', 'copy', outFile], { stdio: 'inherit' }).on('close', r));
console.log('rendered', outFile, total, 'frames in', ((Date.now() - t0) / 1000).toFixed(1), 's');
