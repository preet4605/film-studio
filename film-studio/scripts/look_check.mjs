#!/usr/bin/env node
// Look-variety checker for horror Reels.
// Builds a palette/lighting signature from sampled frames and compares it
// against the recent-film registry, so a new render never looks like the last few.
//
// Usage:
//   node scripts/look_check.mjs --video film.mp4 --slug my-film [--env railway-platform] [--account handle] [--registry path] [--record] [--json]
//   node scripts/look_check.mjs --frames stills/ --slug my-film [--account handle] [--record] [--json]
//
// Distance formula (implemented by distance() below):
//   sqrt( sum_channels((a.bright - b.bright)^2) + (a.lum - b.lum)^2 )
//     + 60 * ( L1(a.hue, b.hue) / 2 ) * min(1, min(a.chroma, b.chroma) / 0.04)
//     + 0.35 * |a.sat - b.sat|
// The first term is the Euclidean distance between the mean colour of the
// brightest pixels and the mean Rec.709 luminance. The second is the
// total-variation distance between the 12-bin (30 degree) hue histograms,
// scaled so two completely disjoint palettes add 60 to the score. Hue weight
// is split linearly between the two nearest 30-degree bin centres, so there
// is no jump at a bin edge. Chroma is the mean sat*value weight over all
// sampled pixels; near-grey films get their hue term suppressed so a tiny
// coloured light cannot make two dark films look different. The last term
// compares mean saturation on a 0-255 scale.
// --account limits the verdict to that account's recent films; nearestAny
// reports the closest film across every account but never changes the verdict.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createCanvas, loadImage } from '../engine/lib/canvas.mjs';

const HUE_BINS = 12;
const SAMPLE_STEP = 4;
const BRIGHT_FRACTION = 0.15;
const TOO_SIMILAR = 18;
const WARN = 28;
const DARK_LUM = 16;
const MAX_VIDEO_FRAMES = 60;
const MAX_DIR_FRAMES = 48;

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

// Pick up to k entries evenly across the whole (already sorted) list.
export function pickStrided(files, k) {
  const list = Array.isArray(files) ? files : [];
  const n = Math.max(0, Math.min(list.length, Math.floor(Number(k) || 0)));
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push(list[Math.floor((i + 0.5) * list.length / n)]);
  }
  return out;
}
const DEFAULT_REGISTRY = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'references',
  'look_registry.json'
);

function emptySignature() {
  return { lum: 0, sat: 0, bright: [0, 0, 0], hue: new Array(HUE_BINS).fill(0), chroma: 0 };
}

// Signature of one frame. Sampling every 4th pixel in x and y keeps this cheap
// even on a phone; all statistics are over those sampled pixels.
function frameSignature(data, width, height) {
  const pixels = [];
  for (let y = 0; y < height; y += SAMPLE_STEP) {
    for (let x = 0; x < width; x += SAMPLE_STEP) {
      const i = (y * width + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const d = max - min;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const sat = max === 0 ? 0 : d / max;
      let h = 0;
      if (d !== 0) {
        if (max === r) h = ((g - b) / d) % 6;
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h *= 60;
        if (h < 0) h += 360;
      }
      // Achromatic pixels (sat = 0) carry no hue information.
      pixels.push({ r, g, b, lum, sat, h, w: sat * (max / 255) });
    }
  }
  const n = pixels.length;
  if (n === 0) return emptySignature();

  let lumSum = 0;
  let satSum = 0;
  let weightSum = 0;
  const hue = new Array(HUE_BINS).fill(0);
  for (const p of pixels) {
    lumSum += p.lum;
    satSum += p.sat;
    weightSum += p.w;
    if (p.w > 0) {
      // Bin i has its centre at i*30 + 15 degrees. Split this pixel's
      // weight linearly between the two nearest centres, wrapping around
      // 360 -> 0, so crossing a bin edge does not jump a whole bin.
      const c = p.h / 30;
      const lower = Math.floor(c - 0.5);
      const frac = c - 0.5 - lower; // 0..1 towards the next centre
      const b0 = ((lower % HUE_BINS) + HUE_BINS) % HUE_BINS;
      const b1 = (b0 + 1) % HUE_BINS;
      hue[b0] += p.w * (1 - frac);
      hue[b1] += p.w * frac;
    }
  }

  const order = pixels.map((_, i) => i);
  order.sort((a, b) => pixels[b].lum - pixels[a].lum);
  const k = Math.max(1, Math.round(n * BRIGHT_FRACTION));
  let br = 0;
  let bg = 0;
  let bb = 0;
  for (let j = 0; j < k; j++) {
    const p = pixels[order[j]];
    br += p.r;
    bg += p.g;
    bb += p.b;
  }

  return {
    lum: lumSum / n,
    sat: (satSum / n) * 255,
    bright: [br / k, bg / k, bb / k],
    hue: weightSum > 0 ? hue.map((v) => v / weightSum) : new Array(HUE_BINS).fill(0),
    chroma: weightSum / n,
  };
}

// images: [{ data: Uint8ClampedArray (RGBA), width, height }, ...]
export function signatureFromImages(images) {
  const acc = emptySignature();
  const list = Array.isArray(images) ? images : [];
  let frames = 0;
  for (const img of list) {
    if (!img || !img.data || !img.width || !img.height) continue;
    const sig = frameSignature(img.data, img.width, img.height);
    acc.lum += sig.lum;
    acc.sat += sig.sat;
    acc.chroma += sig.chroma;
    for (let c = 0; c < 3; c++) acc.bright[c] += sig.bright[c];
    for (let i = 0; i < HUE_BINS; i++) acc.hue[i] += sig.hue[i];
    frames++;
  }
  if (frames === 0) return acc;
  acc.lum /= frames;
  acc.sat /= frames;
  acc.chroma /= frames;
  for (let c = 0; c < 3; c++) acc.bright[c] /= frames;
  for (let i = 0; i < HUE_BINS; i++) acc.hue[i] /= frames;
  return acc;
}

// See the formula in the header comment.
export function distance(a, b) {
  let sq = (a.lum - b.lum) ** 2;
  for (let c = 0; c < 3; c++) sq += (a.bright[c] - b.bright[c]) ** 2;
  let l1 = 0;
  for (let i = 0; i < HUE_BINS; i++) l1 += Math.abs(a.hue[i] - b.hue[i]);
  // Near-grey films carry almost no hue information: suppress the hue term
  // when either side has little coloured weight, so one small light cannot
  // dominate the comparison.
  const chroma = Math.min(1, Math.min(a.chroma ?? 1, b.chroma ?? 1) / 0.04);
  return Math.sqrt(sq) + 60 * (l1 / 2) * chroma + 0.35 * Math.abs(a.sat - b.sat);
}

function nearestOf(sig, films) {
  let nearest = null;
  for (const entry of films) {
    if (!entry || !entry.signature) continue;
    const d = distance(sig, entry.signature);
    if (nearest === null || d < nearest.distance) nearest = { slug: entry.slug, distance: d };
  }
  return nearest;
}

// Registry films are ordered oldest first; only the last `last` films of the
// selected account count towards the verdict. nearestAny scans every account
// and is informational only.
export function compareToRegistry(sig, registry, { last = 5, account = null } = {}) {
  const films = registry && Array.isArray(registry.films) ? registry.films : [];
  const pool = account == null ? films : films.filter((e) => e && e.account === account);
  const count = Math.max(0, Math.min(pool.length, Number(last) || 0));
  const recent = pool.slice(pool.length - count);
  const nearest = nearestOf(sig, recent);
  const nearestAny = nearestOf(sig, films);
  let verdict = 'ok';
  if (nearest !== null) {
    if (nearest.distance < TOO_SIMILAR) verdict = 'too-similar';
    else if (nearest.distance < WARN) verdict = 'warn';
  }
  return { nearest, nearestAny, verdict, darkWarning: sig.lum < DARK_LUM };
}

export function loadRegistry(p) {
  const file = p || DEFAULT_REGISTRY;
  if (!fs.existsSync(file)) return { version: 1, films: [] };
  const reg = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!reg || typeof reg !== 'object' || !Array.isArray(reg.films)) {
    throw new Error(`Invalid look registry: ${file}`);
  }
  return reg;
}

export function saveRegistry(p, reg) {
  const file = p || DEFAULT_REGISTRY;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(reg, null, 2) + '\n');
  return reg;
}

async function loadImages(files) {
  const images = [];
  for (const file of files) {
    const img = await loadImage(file);
    const canvas = createCanvas(img.width, img.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    images.push(ctx.getImageData(0, 0, img.width, img.height));
  }
  return images;
}

async function imagesFromFrames(dir) {
  const isImage = (name) => /\.(png|jpe?g)$/i.test(name);
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  let files = entries
    .filter((e) => e.isFile() && isImage(e.name))
    .map((e) => path.join(dir, e.name))
    .sort();
  // A render cache dir holds scene_<hash>/ subfolders instead of loose stills.
  if (files.length === 0) {
    const subdirs = entries.filter((e) => e.isDirectory()).map((e) => e.name).sort();
    for (const sub of subdirs) {
      const subPath = path.join(dir, sub);
      const inner = fs.readdirSync(subPath, { withFileTypes: true })
        .filter((e) => e.isFile() && isImage(e.name))
        .map((e) => path.join(subPath, e.name))
        .sort();
      files.push(...inner);
    }
  }
  if (files.length === 0) throw new Error(`No .png/.jpg frames in ${dir}`);
  return loadImages(pickStrided(files, MAX_DIR_FRAMES));
}

async function imagesFromVideo(video, tmpDir) {
  const ffmpeg = process.env.FFMPEG || 'ffmpeg';
  const ffprobe = process.env.FFPROBE || 'ffprobe';
  const raw = execFileSync(
    ffprobe,
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video],
    { encoding: 'utf8' }
  ).trim();
  const duration = Number(raw);
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error(`Bad duration from ffprobe: ${raw}`);
  }
  const n = clamp(Math.ceil(duration * 1.5), 24, MAX_VIDEO_FRAMES);
  const files = [];
  for (let i = 0; i < n; i++) {
    const t = (duration * (i + 0.5)) / n;
    const out = path.join(tmpDir, `frame_${String(i).padStart(2, '0')}.png`);
    execFileSync(
      ffmpeg,
      ['-y', '-hide_banner', '-loglevel', 'error', '-ss', t.toFixed(3), '-i', video,
        '-frames:v', '1', '-vf', 'scale=270:-1', out],
      { stdio: 'ignore' }
    );
    files.push(out);
  }
  return loadImages(files);
}

function parseArgs(argv) {
  const opts = {
    video: null,
    frames: null,
    slug: null,
    env: [],
    account: null,
    registry: DEFAULT_REGISTRY,
    record: false,
    json: false,
    date: undefined,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--video') opts.video = argv[++i];
    else if (a === '--frames') opts.frames = argv[++i];
    else if (a === '--slug') opts.slug = argv[++i];
    else if (a === '--env') {
      opts.env = String(argv[++i] ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    } else if (a === '--account') opts.account = argv[++i];
    else if (a === '--registry') opts.registry = argv[++i];
    else if (a === '--record') opts.record = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--date') opts.date = argv[++i];
    else throw new Error(`Unknown argument: ${a}`);
  }
  if ((opts.video ? 1 : 0) + (opts.frames ? 1 : 0) !== 1) {
    throw new Error('Need exactly one of --video <file.mp4> or --frames <dir>');
  }
  if (!opts.slug) throw new Error('Missing --slug <name>');
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  let tmpDir = null;
  let images;
  try {
    if (opts.video) {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'look-check-'));
      images = await imagesFromVideo(opts.video, tmpDir);
    } else {
      images = await imagesFromFrames(opts.frames);
    }
  } finally {
    if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const signature = signatureFromImages(images);
  const registry = loadRegistry(opts.registry);
  // Compare before recording, otherwise a --record run would match itself.
  const comparison = compareToRegistry(signature, registry, { account: opts.account });
  let recorded = false;
  if (opts.record) {
    const entry = { slug: opts.slug, env: opts.env, account: opts.account, signature };
    if (opts.date !== undefined) entry.date = opts.date;
    const idx = registry.films.findIndex((e) => e && e.slug === opts.slug);
    if (idx >= 0) registry.films[idx] = entry;
    else registry.films.push(entry);
    saveRegistry(opts.registry, registry);
    recorded = true;
  }

  if (opts.json) {
    console.log(JSON.stringify({
      slug: opts.slug,
      env: opts.env,
      account: opts.account,
      signature,
      comparison,
      recorded,
    }, null, 2));
  } else {
    const trip = (v) => v.map((x) => x.toFixed(1)).join(', ');
    console.log(`Film: ${opts.slug}`);
    console.log(`Signature: lum ${signature.lum.toFixed(1)}  sat ${signature.sat.toFixed(1)}  chroma ${signature.chroma.toFixed(3)}  bright [${trip(signature.bright)}]`);
    console.log(`  hue bins (30 deg): ${signature.hue.map((v) => v.toFixed(2)).join(' ')}`);
    console.log(`Nearest${opts.account ? ` (${opts.account})` : ''}: ${comparison.nearest ? `${comparison.nearest.slug} @ ${comparison.nearest.distance.toFixed(1)}` : 'none'}`);
    console.log(`Nearest any account: ${comparison.nearestAny ? `${comparison.nearestAny.slug} @ ${comparison.nearestAny.distance.toFixed(1)}` : 'none'}`);
    console.log(`Verdict: ${comparison.verdict}`);
    console.log(`Dark warning: ${comparison.darkWarning ? `yes (lum < ${DARK_LUM}, mush on phone screens)` : 'no'}`);
    if (recorded) console.log(`Recorded: ${opts.slug} -> ${opts.registry}`);
  }
  process.exitCode = comparison.verdict === 'too-similar' ? 2 : 0;
}

const invoked = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invoked && pathToFileURL(invoked).href === import.meta.url) {
  main().catch((err) => {
    console.error(`look_check: ${err && err.message ? err.message : err}`);
    process.exit(1);
  });
}
