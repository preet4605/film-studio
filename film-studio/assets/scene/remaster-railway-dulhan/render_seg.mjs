// raw RGBA frames [f0,f1) to stdout
const FS = new URL('../../..', import.meta.url).pathname.replace(/\/$/, '');
const { createCanvas } = await import(FS + '/engine/lib/canvas.mjs');
const { registerBundledFonts } = await import(FS + '/engine/scripts/render_and_lint.mjs');
registerBundledFonts();
const { drawFrame } = await import('./scene.mjs');
const [,, a, b, w = '1080', h = '1920'] = process.argv; const W = +w, H = +h;
const cv = createCanvas(W, H); const ctx = cv.getContext('2d');
for (let f = +a; f < +b; f++) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  drawFrame(ctx, W, H, f);
  const buf = Buffer.from(ctx.getImageData(0, 0, W, H).data.buffer);
  if (!process.stdout.write(buf)) await new Promise((r) => process.stdout.once('drain', r));
}
