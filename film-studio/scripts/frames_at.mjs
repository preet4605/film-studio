#!/usr/bin/env node
// Render specific timestamps at WxH into <project>/stills/_t_<time>.png (and optional _sheet.jpg).
// Usage: node scripts/frames_at.mjs --project <dir> [--size 540x960] [--sheet] t1 t2 ...

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { registerBundledFonts } from '../engine/scripts/render_and_lint.mjs';

const require = createRequire(new URL('../engine/package.json', import.meta.url));
const { createCanvas } = require('@napi-rs/canvas');

function parseArgs(argv) {
  const opts = { project: null, width: 540, height: 960, sheet: false, times: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--project') opts.project = argv[++i];
    else if (a === '--size') {
      const m = /^(\d+)x(\d+)$/i.exec(argv[++i] || '');
      if (!m) {
        console.error('Invalid --size (expected WxH, e.g. 540x960)');
        process.exit(1);
      }
      opts.width = Number(m[1]);
      opts.height = Number(m[2]);
    } else if (a === '--sheet') opts.sheet = true;
    else if (a.startsWith('-')) {
      console.error(`Unknown flag: ${a}`);
      process.exit(1);
    } else {
      opts.times.push(a);
    }
  }
  if (!opts.project || opts.times.length === 0) {
    console.error('Usage: node frames_at.mjs --project <dir> [--size 540x960] [--sheet] t1 t2 ...');
    process.exit(1);
  }
  return opts;
}

function buildSheet(framePaths, width, height, outJpg) {
  if (framePaths.length === 1) {
    execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', framePaths[0], '-q:v', '2', outJpg]);
    return;
  }
  const inputs = [];
  for (const fp of framePaths) inputs.push('-i', fp);

  let filter;
  if (framePaths.length <= 4) {
    filter = `hstack=inputs=${framePaths.length}`;
  } else {
    const coords = framePaths.map((_, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      return `${col * width}_${row * height}`;
    });
    filter = `xstack=inputs=${framePaths.length}:layout=${coords.join('|')}:fill=black`;
  }

  execFileSync('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'error',
    ...inputs,
    '-filter_complex', filter,
    '-q:v', '2',
    outJpg,
  ]);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const projectDir = path.resolve(opts.project);
  const tlPath = path.join(projectDir, 'timeline.json');
  const scenePath = path.join(projectDir, 'scene.mjs');
  const stillsDir = path.join(projectDir, 'stills');

  registerBundledFonts();
  const tl = JSON.parse(fs.readFileSync(tlPath, 'utf8'));
  const { VideoClock } = await import(pathToFileURL(scenePath).href);

  fs.mkdirSync(stillsDir, { recursive: true });
  const c = createCanvas(opts.width, opts.height);
  const ctx = c.getContext('2d');

  const written = [];
  for (const tStr of opts.times) {
    VideoClock.setTime(Number(tStr));
    VideoClock.draw(ctx, opts.width, opts.height, tl);
    const outPng = path.join(stillsDir, `_t_${tStr}.png`);
    fs.writeFileSync(outPng, c.toBuffer('image/png'));
    written.push(outPng);
  }

  if (opts.sheet) {
    const outJpg = path.join(stillsDir, '_sheet.jpg');
    buildSheet(written, opts.width, opts.height, outJpg);
    console.log(`Wrote ${written.length} stills + ${outJpg}`);
  } else {
    console.log(`Wrote ${written.length} stills to ${stillsDir}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
