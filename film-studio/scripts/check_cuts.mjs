#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

// Usage: node check_cuts.mjs --project films/<name>
const pi = process.argv.indexOf('--project');
if (pi < 0 || !process.argv[pi + 1]) { console.error('Usage: check_cuts.mjs --project <film dir>'); process.exit(2); }
const projectDir = path.resolve(process.argv[pi + 1]);

const beatsPath = path.join(projectDir, 'beats.json');
const timelinePath = path.join(projectDir, 'timeline.json');

if (!fs.existsSync(beatsPath)) {
  console.error(`CUTS CHECK FAILED: missing ${beatsPath}`);
  process.exit(1);
}
if (!fs.existsSync(timelinePath)) {
  console.error(`CUTS CHECK FAILED: missing ${timelinePath}`);
  process.exit(1);
}

const beats = JSON.parse(fs.readFileSync(beatsPath, 'utf8'));
const timeline = JSON.parse(fs.readFileSync(timelinePath, 'utf8'));

const errs = [];
const beatsArr = Array.isArray(beats.beats_s) ? beats.beats_s : [];
const hitsArr = Array.isArray(beats.hits_s) ? beats.hits_s : [];
if (beatsArr.length < 60) {
  errs.push(`beats.json has ${beatsArr.length} beats (< 60 required)`);
}

const cuts = Array.isArray(timeline.cuts) ? timeline.cuts : [];
if (cuts.length < 30 || cuts.length > 45) {
  errs.push(`timeline.cuts has ${cuts.length} entries (expected 30-45)`);
}

const validTimes = new Set([
  ...beatsArr.map((t) => Number(t).toFixed(3)),
  ...hitsArr.map((t) => Number(t).toFixed(3)),
]);
const hitsSet = new Set(hitsArr.map((t) => Number(t).toFixed(3)));
const allowedTransitions = new Set(['hard', 'black_wipe', 'match_cut', 'whip_pan', 'cut_to_freeze']);

let onHits = 0;
let prevT = -1;
for (let i = 0; i < cuts.length; i++) {
  const c = cuts[i];
  const key = Number(c.t_s).toFixed(3);
  if (!Number.isFinite(c.t_s)) {
    errs.push(`cut[${i}] (${c.id}): invalid t_s`);
    continue;
  }
  if (c.t_s <= prevT) {
    errs.push(`cut[${i}] (${c.id}): t_s=${key} not strictly increasing after ${prevT}`);
  }
  prevT = c.t_s;
  if (!validTimes.has(key)) {
    errs.push(`cut[${i}] (${c.id}): t_s=${key} not in beats_s U hits_s`);
  } else if (hitsSet.has(key)) {
    onHits++;
  }
  if (c.frame30 !== Math.round(c.t_s * 30)) {
    errs.push(`cut[${i}] (${c.id}): frame30=${c.frame30} != round(${c.t_s}*30)=${Math.round(c.t_s * 30)}`);
  }
  if (!allowedTransitions.has(c.transition)) {
    errs.push(`cut[${i}] (${c.id}): invalid transition '${c.transition}'`);
  }
}

if (errs.length > 0) {
  console.error('CUTS CHECK FAILED:\n- ' + errs.join('\n- '));
  process.exit(1);
}

console.log(
  `CUTS OK: ${cuts.length} cuts (${onHits}/${cuts.length} on hits_s), ${beatsArr.length} beats @ ${beats.bpm} BPM, ${hitsArr.length} hits`
);
