#!/usr/bin/env node
// Plan renderer: build/spec.json (every time already resolved from the heard voice by build.py) + a library shot pack -> frames.
// The reel itself holds no drawing code: shots come from assets/shotpacks/<name>/index.mjs by id; the plan gives order, timing, light,
// cards, hits and captions.
// usage: node render.mjs <build_dir> [--stills t1,t2,... --sheet out.png [--cols 4] [--full frame.png]] [--workers 4] [--out file]
//        [--from s --to s]   (render only that time range to --out; used for per-shot re-renders)
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createCanvas } from '@napi-rs/canvas';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const args = process.argv.slice(2);
const build = path.resolve(args[0]);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const S = JSON.parse(fs.readFileSync(path.join(build, 'spec.json'), 'utf8'));
const timeline = JSON.parse(fs.readFileSync(path.join(build, 'timeline.json'), 'utf8'));
const { makeFilm } = await import(pathToFileURL(path.join(ROOT, 'assets/kit/film.mjs')));
const packMod = await import(pathToFileURL(path.join(ROOT, 'assets/shotpacks', S.shotpack, 'index.mjs')));
const pack = packMod.shotpack(timeline, S.times, S.params || {});

const shots = S.shots.map((p) => {
  const base = pack.shots[p.id];
  if (!base) throw new Error(`plan names shot ${p.id}, which ${S.shotpack} does not have`);
  const s = { ...base, ...(p.override || {}), id: p.id, start: p.t0, lead: 0 };
  if (!p.light) throw new Error(`shot ${p.id} has no light in the plan (every night shot names its light)`);
  s.light = pack.light(s, p.light);
  return s;
});
const spec = { post: pack.post, duration: S.duration, shots, capY: S.cap_y, fadeIn: S.fade_in, fadeOut: S.fade_out, noCaptions: S.no_captions, keywords: S.keywords, hits: S.hits };
const film = makeFilm(timeline, spec);
const FPS = S.fps || 30;
const snapshot = (x) => { const c = createCanvas(1080, 1920); c.getContext('2d').putImageData(x.getImageData(0, 0, 1080, 1920), 0, 0); return c; };

if (opt('--stills')) {
  const ts = opt('--stills').split(',').map(Number);
  const out = opt('--sheet', path.join(build, 'stills.png'));
  const cols = Math.min(ts.length, parseInt(opt('--cols', '4'))), rows = Math.ceil(ts.length / cols);
  const tw = 360, th = 640;
  const sheet = createCanvas(cols * tw, rows * th); const sx = sheet.getContext('2d');
  sx.fillStyle = '#000'; sx.fillRect(0, 0, sheet.width, sheet.height);
  const c = createCanvas(1080, 1920); const x = c.getContext('2d');
  ts.forEach((t, i) => {
    x.clearRect(0, 0, 1080, 1920); film.draw(x, t, c); const snap = snapshot(x);
    if (i === 0 && opt('--full')) fs.writeFileSync(opt('--full'), snap.toBuffer('image/png'));
    sx.drawImage(snap, (i % cols) * tw, Math.floor(i / cols) * th, tw, th);
    sx.fillStyle = '#ff0'; sx.font = 'bold 22px sans-serif'; sx.fillText(t.toFixed(2), (i % cols) * tw + 8, Math.floor(i / cols) * th + 26);
  });
  fs.writeFileSync(out, sheet.toBuffer('image/png'));
  console.log('wrote', out); process.exit(0);
}

// worker: a frame range to one segment
const f0 = parseInt(opt('--f0', '-1')), f1 = parseInt(opt('--f1', '-1'));
if (f0 >= 0) {
  const seg = opt('--seg');
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '1080x1920', '-r', `${FPS}`, '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', seg], { stdio: ['pipe', 'inherit', 'inherit'] });
  const c = createCanvas(1080, 1920); const x = c.getContext('2d');
  for (let f = f0; f < f1; f++) {
    x.clearRect(0, 0, 1080, 1920); film.draw(x, f / FPS, c);
    const buf = x.getImageData(0, 0, 1080, 1920).data;
    if (!ff.stdin.write(Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength))) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  process.exit(0);
}

// master: split the range across workers, then join
const total = Math.round(film.duration * FPS);
const a = Math.max(0, Math.round(parseFloat(opt('--from', '0')) * FPS)), b = Math.min(total, Math.round(parseFloat(opt('--to', `${film.duration}`)) * FPS));
const nW = Math.max(1, Math.min(parseInt(opt('--workers', '4')), Math.ceil((b - a) / 30)));
const outDir = path.join(build, 'frames'); fs.mkdirSync(outDir, { recursive: true });
const per = Math.ceil((b - a) / nW); const t0 = Date.now();
await Promise.all(Array.from({ length: nW }, (_, i) => new Promise((res, rej) => {
  const seg = path.join(outDir, `seg${i}.mp4`);
  const p = spawn(process.execPath, [process.argv[1], build, '--f0', `${a + i * per}`, '--f1', `${Math.min(b, a + (i + 1) * per)}`, '--seg', seg], { stdio: 'inherit' });
  p.on('close', (code) => code === 0 ? res() : rej(new Error('worker ' + i)));
})));
fs.writeFileSync(path.join(outDir, 'segs.txt'), Array.from({ length: nW }, (_, i) => `file 'seg${i}.mp4'`).join('\n'));
const outFile = opt('--out', path.join(build, 'picture.mp4'));
await new Promise((r) => spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(outDir, 'segs.txt'), '-c', 'copy', outFile], { stdio: 'inherit' }).on('close', r));
console.log('rendered', outFile, b - a, 'frames in', ((Date.now() - t0) / 1000).toFixed(1), 's');
