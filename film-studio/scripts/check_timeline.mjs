#!/usr/bin/env node
// Validate <project>/timeline.json against engine lint + optional project constraints.
// Usage: node scripts/check_timeline.mjs --project <dir> [--min S --max S] [--knocks N] [--need-audio]

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { lintTimeline } from '../engine/scripts/render_and_lint.mjs';

function parseArgs(argv) {
  const opts = { project: null, min: null, max: null, knocks: null, needAudio: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--project') opts.project = argv[++i];
    else if (a === '--min') opts.min = Number(argv[++i]);
    else if (a === '--max') opts.max = Number(argv[++i]);
    else if (a === '--knocks') opts.knocks = Number(argv[++i]);
    else if (a === '--need-audio') opts.needAudio = true;
    else {
      console.error(`Unknown argument: ${a}`);
      process.exit(1);
    }
  }
  if (!opts.project) {
    console.error('Usage: node check_timeline.mjs --project <dir> [--min S --max S] [--knocks N] [--need-audio]');
    process.exit(1);
  }
  return opts;
}

function probeDuration(filePath) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', filePath],
    { encoding: 'utf8' }
  );
  return Number(out.trim());
}

const opts = parseArgs(process.argv.slice(2));
const projectDir = path.resolve(opts.project);
const tlPath = path.join(projectDir, 'timeline.json');

if (!fs.existsSync(tlPath)) {
  console.error(`CHECK FAILED:\n- timeline.json not found at ${tlPath}`);
  process.exit(1);
}

const errs = [];
const tl = JSON.parse(fs.readFileSync(tlPath, 'utf8'));

const lint = lintTimeline(tl);
if (!lint.ok) errs.push(...lint.errors);

const words = Array.isArray(tl.words) ? tl.words : [];
for (let i = 1; i < words.length; i++) {
  if (words[i].start_s < words[i - 1].start_s - 0.001) {
    errs.push(`words not sorted at index ${i} (${words[i].start_s} < ${words[i - 1].start_s})`);
  }
}

if (!tl.audio_file) {
  errs.push('timeline.audio_file is missing');
} else {
  const audioPath = path.resolve(projectDir, tl.audio_file);
  if (!fs.existsSync(audioPath)) {
    errs.push(`audio_file missing: ${tl.audio_file}`);
  } else {
    const dur = probeDuration(audioPath);
    if (Math.abs(dur - tl.duration_s) > 0.3) {
      errs.push(`${tl.audio_file} duration ${dur.toFixed(3)}s vs timeline duration_s ${tl.duration_s}s (>0.3s diff)`);
    }
  }
}

if (opts.min !== null && tl.duration_s < opts.min) {
  errs.push(`duration_s ${tl.duration_s}s < min ${opts.min}s`);
}
if (opts.max !== null && tl.duration_s > opts.max) {
  errs.push(`duration_s ${tl.duration_s}s > max ${opts.max}s`);
}
if (opts.knocks !== null) {
  const knocks = Array.isArray(tl.knocks) ? tl.knocks : [];
  if (knocks.length !== opts.knocks) {
    errs.push(`knocks: expected ${opts.knocks}, got ${knocks.length}`);
  }
  for (const k of knocks) {
    if (!(k.t_s >= 0 && k.t_s < tl.duration_s)) {
      errs.push(`knock out of range: ${k.t_s}s`);
    }
  }
}

if (errs.length) {
  console.error('CHECK FAILED:\n- ' + errs.slice(0, 40).join('\n- '));
  process.exit(1);
}

const scenesCount = Array.isArray(tl.scenes) ? tl.scenes.length : 0;
const captionsCount = Array.isArray(tl.captions) ? tl.captions.length : 0;
const knocksCount = Array.isArray(tl.knocks) ? tl.knocks.length : 0;
console.log(
  `CHECK OK: ${tl.duration_s}s, ${scenesCount} scenes, ${words.length} words, ${captionsCount} captions, ${knocksCount} knocks`
);
