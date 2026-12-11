// One lane: frames [A,B) in chunks of C, each chunk a fresh node process, all piped into one ffmpeg. Usage: node render_lane.mjs scene A B out.mp4 [W H C]
import { spawn } from 'node:child_process';
const [,, scene, A, B, out, W = '1080', H = '1920', C = '8'] = process.argv;
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
for (let f = +A; f < +B; f += +C) {
  const e = Math.min(+B, f + +C);
  await new Promise((res, rej) => {
    const ch = spawn('/opt/node24/bin/node', ['/root/work/qa/render_seg.mjs', scene, String(f), String(e), W, H], { stdio: ['ignore', 'pipe', 'inherit'] });
    ch.stdout.on('data', (d) => { if (!ff.stdin.write(d)) { ch.stdout.pause(); ff.stdin.once('drain', () => ch.stdout.resume()); } });
    ch.on('close', (code) => (code === 0 ? res() : rej(new Error(`chunk ${f}-${e} exit ${code}`))));
  });
  if ((f - +A) % 64 === 0) console.error(`[${A}-${B}] ${e}`);
}
ff.stdin.end(); await new Promise((r) => ff.on('close', r));
console.error(`[${A}-${B}] done`);
