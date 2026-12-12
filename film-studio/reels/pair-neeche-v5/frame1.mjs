// node frame1.mjs scene.mjs t out.png : one full frame
import { pathToFileURL } from 'node:url'; import fs from 'node:fs';
const FS = '/root/film-studio/film-studio';
const { createCanvas } = await import(FS + '/engine/lib/canvas.mjs');
const { registerBundledFonts } = await import(FS + '/engine/scripts/render_and_lint.mjs'); registerBundledFonts();
const [,, scene, t, out] = process.argv; const { VideoClock } = await import(pathToFileURL(scene).href);
const cv = createCanvas(1080, 1920), ctx = cv.getContext('2d'); VideoClock.setTime(+t);
ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1080, 1920); VideoClock.draw(ctx, 1080, 1920);
fs.writeFileSync(out, await cv.encode('png'));
