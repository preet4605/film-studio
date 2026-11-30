import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { registerBundledFonts } from '../../engine/scripts/render_and_lint.mjs';
import { VideoClock } from './scene.mjs';

const require = createRequire(new URL('../../engine/package.json', import.meta.url));
const { createCanvas } = require('@napi-rs/canvas');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const timelinePath = path.join(__dirname, 'timeline.json');
const stillsDir = path.join(__dirname, 'stills');

registerBundledFonts();

const timeline = JSON.parse(fs.readFileSync(timelinePath, 'utf8'));
fs.mkdirSync(stillsDir, { recursive: true });

const width = 1080;
const height = 1920;
const canvas = createCanvas(width, height);
const ctx = canvas.getContext('2d');

const times = [1.0, 3.6, 4.1];

for (const t of times) {
  const t0 = performance.now();
  VideoClock.setTime(t);
  VideoClock.draw(ctx, width, height, timeline);
  const dt = performance.now() - t0;
  const outPath = path.join(stillsDir, `t_${t}.png`);
  fs.writeFileSync(outPath, canvas.toBuffer('image/png'));
  console.log(`Rendered ${outPath} (t=${t}s) in ${dt.toFixed(1)} ms`);
}
