// node stills.mjs out_dir scale t1 t2 ... (times in s)  -> PNGs
import { writeFileSync, mkdirSync } from 'node:fs';
const FS = new URL('../../..', import.meta.url).pathname.replace(/\/$/, '');
const { createCanvas } = await import(FS + '/engine/lib/canvas.mjs');
const { registerBundledFonts } = await import(FS + '/engine/scripts/render_and_lint.mjs');
registerBundledFonts();
const { drawFrame, FPS } = await import('./scene.mjs');
const [,, out, sc, ...ts] = process.argv; mkdirSync(out, { recursive: true });
const W = Math.round(1080 * +sc), H = Math.round(1920 * +sc);
const cv = createCanvas(W, H); const ctx = cv.getContext('2d');
for (const tt of ts) { const f = Math.round(+tt * FPS); const t0 = Date.now(); drawFrame(ctx, W, H, f); writeFileSync(`${out}/f${String(f).padStart(4, '0')}.png`, await cv.encode('png')); console.log(tt, f, Date.now() - t0, 'ms'); }
