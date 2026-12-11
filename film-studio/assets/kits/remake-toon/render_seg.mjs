// Write raw RGBA frames [f0,f1) of a scene to stdout. Usage: node render_seg.mjs scene.mjs f0 f1 [W H]
import { pathToFileURL } from 'node:url';
const FS = '/root/film-studio/film-studio';
const { createCanvas } = await import(FS + '/engine/lib/canvas.mjs');
const { registerBundledFonts } = await import(FS + '/engine/scripts/render_and_lint.mjs');
registerBundledFonts();
const [,, scene, a, b, w = '1080', h = '1920'] = process.argv;
const W = +w, H = +h, FPS = 30;
const { VideoClock } = await import(pathToFileURL(scene).href);
const cv = createCanvas(W, H); const ctx = cv.getContext('2d');
for (let f = +a; f < +b; f++) {
  VideoClock.setTime(f / FPS);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  VideoClock.draw(ctx, W, H);
  const buf = Buffer.from(ctx.getImageData(0, 0, W, H).data.buffer);
  if (!process.stdout.write(buf)) await new Promise((r) => process.stdout.once('drain', r));
}
