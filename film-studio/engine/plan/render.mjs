#!/usr/bin/env node
// Plan renderer: build/spec.json (every time already resolved from the heard voice by build.py) + a library shot pack -> frames.
// The reel itself holds no drawing code: shots come from assets/shotpacks/<name>/index.mjs by id; the plan gives order, timing, light,
// cards, hits and captions.
// usage: node render.mjs <build_dir> [--stills t1,t2,... --sheet out.png [--cols 4] [--full frame.png]] [--workers 4] [--out file]
//        --check              draw one frame of every shot (plan stage gate: catches a missing shot, light or a crash) and exit
//        --only S9a,S10       re-render just these shots, keep every other shot file as it is, then join
//        (default)            render shot by shot into build/shots/<id>.mp4; a shot whose inputs are unchanged is reused
import crypto from 'node:crypto';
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
const packFile = S.shotpack.includes('/') ? path.resolve(build, S.shotpack) : path.join(ROOT, 'assets/shotpacks', S.shotpack, 'index.mjs');  // a path = a pack still being made, outside the library
const packMod = await import(pathToFileURL(packFile));
const pack = packMod.shotpack(timeline, S.times, S.params || {});

const shots = S.shots.map((p) => {
  const base = pack.shots[p.id];
  if (!base) throw new Error(`plan names shot ${p.id}, which ${S.shotpack} does not have`);
  const s = { ...base, ...(p.override || {}), id: p.id, start: p.t0, lead: 0 };
  if (!p.light) throw new Error(`shot ${p.id} has no light in the plan (every night shot names its light)`);
  s.light = pack.light(s, p.light);
  return s;
});
const spec = { post: pack.post, duration: S.duration, shots, capY: S.cap_y, fadeIn: S.fade_in, fadeOut: S.fade_out, noCaptions: S.no_captions, keywords: S.keywords, hits: S.hits, grain: (S.params || {}).grain, grainFine: (S.params || {}).grain_fine };
const film = makeFilm(timeline, spec);
const FPS = S.fps || 30;
const snapshot = (x) => { const c = createCanvas(1080, 1920); c.getContext('2d').putImageData(x.getImageData(0, 0, 1080, 1920), 0, 0); return c; };

if (args.includes('--check')) {
  const c = createCanvas(1080, 1920); const x = c.getContext('2d'); const ends = [...shots.slice(1).map((s) => s.start), film.duration];
  for (const [i, s] of shots.entries()) {
    try { x.clearRect(0, 0, 1080, 1920); film.draw(x, (s.start + ends[i]) / 2, c); } catch (e) { console.log(`shot ${s.id} at ${((s.start + ends[i]) / 2).toFixed(2)} s: ${e.message}`); process.exit(1); }
  }
  console.log(`${shots.length} shots from ${S.shotpack} draw, every one names its light`); process.exit(0);
}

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
  // one generation only: each shot is encoded once, at delivery size, so build.py's mux copies it. A second capped re-encode of crf-17
  // shots turned fine grain in dark flat walls into 8x8 blocks (Jinn S6: block 1.44 -> 1.98).
  // Size (Love, Dec 16: "Why video size is near 80MB ? Make it smaller without sacrificing quality"): crf 17 with a cap that filled the
  // 95 MB hosting budget gave 73-91 MB reels. Measured on Neend ka jhatka (night) and Pair mat hilao (grainy day) masters: crf 20 slow
  // aq-mode 3 capped at 3.5 Mbps = 34-37 MB for ~90 s, sharp_check PASS on both, encode ~25% faster. A 2.6 Mbps cap (26 MB) made a dark
  // shot blocky (Neend S4 block 1.35 > 1.25), so 3.5 is the floor. ENCODE_CRF / ENCODE_MBPS override for a test.
  const cap = Math.min(parseFloat(process.env.ENCODE_MBPS || '3.5'), 95 * 8 / Math.max(1, S.duration) - 0.25);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '1080x1920', '-r', `${FPS}`, '-i', '-', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', process.env.ENCODE_CRF || '20', '-x264-params', 'aq-mode=3',
    '-maxrate', `${cap.toFixed(2)}M`, '-bufsize', `${(2 * cap).toFixed(2)}M`, '-pix_fmt', 'yuv420p', seg], { stdio: ['pipe', 'inherit', 'inherit'] });
  const c = createCanvas(1080, 1920); const x = c.getContext('2d');
  for (let f = f0; f < f1; f++) {
    x.clearRect(0, 0, 1080, 1920); film.draw(x, f / FPS, c);
    const buf = x.getImageData(0, 0, 1080, 1920).data;
    if (!ff.stdin.write(Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength))) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r));
  process.exit(0);
}

// master: one file per shot, so fixing one shot re-renders one shot
const total = Math.round(film.duration * FPS);
const bounds = [...S.shots.map((p, i) => (i === 0 ? 0 : Math.round(p.t0 * FPS))), total];
const shotDir = path.join(build, 'shots'); fs.mkdirSync(shotDir, { recursive: true });
// a shot's key: everything that can change its pixels. Code (pack, kit) and reel-wide inputs, then what falls inside its frames.
const sha = (x) => crypto.createHash('sha1').update(x).digest('hex');
const codeFiles = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? codeFiles(path.join(d, e.name)) : /\.(mjs|js)$/.test(e.name) ? [path.join(d, e.name)] : []));
const code = sha([path.join(ROOT, 'assets/kit'), path.dirname(packFile)].flatMap(codeFiles).sort().map((f) => fs.readFileSync(f)).join('\n'));
const global = sha(JSON.stringify([code, S.params, S.times, S.duration, FPS, S.cap_y, S.keywords, S.no_captions, S.fade_in, S.fade_out, pack.post ? String(pack.post) : '', process.env.NOCAP || '']));
const inRange = (t0, t1) => (o) => (o.start_s ?? o.at) < t1 + 0.6 && (o.end_s ?? (o.at + (o.len || 0))) > t0 - 0.6;
const keyOf = (i) => {
  const t0 = bounds[i] / FPS, t1 = bounds[i + 1] / FPS, f = inRange(t0, t1);
  return sha(JSON.stringify([global, bounds[i], bounds[i + 1], S.shots[i], (timeline.captions || []).filter(f), (timeline.words || []).filter(f), (S.hits || []).filter(f)])).slice(0, 16);
};
const only = opt('--only') ? new Set(opt('--only').split(',')) : null;
if (only) for (const id of only) if (!S.shots.some((p) => p.id === id)) throw new Error(`--only names ${id}, which the plan does not have`);
const files = S.shots.map((p, i) => path.join(shotDir, `${String(i).padStart(2, '0')}-${p.id}.mp4`));
const keysP = path.join(shotDir, 'keys.json'); const keys = fs.existsSync(keysP) ? JSON.parse(fs.readFileSync(keysP, 'utf8')) : {};
const jobs = S.shots.map((p, i) => i).filter((i) => {
  if (bounds[i + 1] <= bounds[i]) return false;
  if (only) return only.has(S.shots[i].id) || !fs.existsSync(files[i]);
  return keys[files[i]] !== keyOf(i) || !fs.existsSync(files[i]);
});
const t0 = Date.now(); const nW = Math.max(1, Math.min(parseInt(opt('--workers', '4')), jobs.length)); let next = 0;
await Promise.all(Array.from({ length: nW }, () => (async () => {
  while (next < jobs.length) {
    const i = jobs[next++];
    await new Promise((res, rej) => spawn(process.execPath, [process.argv[1], build, '--f0', `${bounds[i]}`, '--f1', `${bounds[i + 1]}`, '--seg', files[i]], { stdio: 'inherit' })
      .on('close', (code) => (code === 0 ? res() : rej(new Error(`shot ${S.shots[i].id}`)))));
    keys[files[i]] = keyOf(i);
  }
})()));
fs.writeFileSync(keysP, JSON.stringify(keys, null, 1));
const list = files.filter((f, i) => bounds[i + 1] > bounds[i]);
fs.writeFileSync(path.join(shotDir, 'shots.txt'), list.map((f) => `file '${path.basename(f)}'`).join('\n'));
const outFile = opt('--out', path.join(build, 'picture.mp4'));
await new Promise((r) => spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(shotDir, 'shots.txt'), '-c', 'copy', outFile], { stdio: 'inherit' }).on('close', r));
const fr = jobs.reduce((n, i) => n + bounds[i + 1] - bounds[i], 0);
console.log(`rendered ${jobs.length}/${S.shots.length} shots (${jobs.map((i) => S.shots[i].id).join(',') || 'none changed'}), ${fr} frames in ${((Date.now() - t0) / 1000).toFixed(1)} s -> ${outFile}`);
