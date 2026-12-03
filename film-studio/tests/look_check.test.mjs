import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '../engine/lib/canvas.mjs';
import {
  signatureFromImages,
  distance,
  compareToRegistry,
  loadRegistry,
  saveRegistry,
} from '../scripts/look_check.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function setImage(fill, rect) {
  const canvas = createCanvas(120, 200);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 120, 200);
  if (rect) {
    ctx.fillStyle = rect;
    ctx.fillRect(10, 20, 100, 40);
  }
  return ctx.getImageData(0, 0, 120, 200);
}

function teal() {
  return signatureFromImages([setImage('#041a1e', '#14dce6')]);
}

function amber() {
  return signatureFromImages([setImage('#1e1006', '#f0780a')]);
}

function dominantBin(sig) {
  return sig.hue.indexOf(Math.max(...sig.hue));
}

// A solid saturated colour at a given hue (no CSS hsl parser needed).
function solidHue(h) {
  const x = 255 * (1 - Math.abs((h / 60) % 2 - 1));
  return `#${[255, x, 0].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}

function patchImage(baseFill, patchFill, x, y, w, h) {
  const canvas = createCanvas(120, 200);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseFill;
  ctx.fillRect(0, 0, 120, 200);
  ctx.fillStyle = patchFill;
  ctx.fillRect(x, y, w, h);
  return ctx.getImageData(0, 0, 120, 200);
}

test('signatures: hue sums to 1, teal and amber differ', () => {
  const t = teal();
  const a = amber();
  for (const sig of [t, a]) {
    assert.equal(sig.hue.length, 12);
    assert.equal(sig.bright.length, 3);
    assert.ok(Number.isFinite(sig.lum) && Number.isFinite(sig.sat));
    const sum = sig.hue.reduce((x, y) => x + y, 0);
    assert.ok(Math.abs(sum - 1) < 1e-6, `hue sum was ${sum}`);
  }
  assert.notEqual(dominantBin(t), dominantBin(a));
  assert.ok(distance(t, a) >= 28, `teal/amber distance was ${distance(t, a)}`);
});

test('distance: identity is zero and the metric is symmetric', () => {
  const t = teal();
  const a = amber();
  assert.equal(distance(t, t), 0);
  assert.equal(distance(a, a), 0);
  assert.equal(distance(t, a), distance(a, t));
});

test('compareToRegistry: verdicts and the last-N window', () => {
  const t = teal();
  const a = amber();
  const reg = {
    version: 1,
    films: [
      { slug: 'old-teal', signature: t },
      { slug: 'recent-amber-1', signature: a },
      { slug: 'recent-amber-2', signature: a },
    ],
  };
  assert.equal(compareToRegistry(t, reg).verdict, 'too-similar');
  const one = compareToRegistry(t, reg, { last: 1 });
  assert.equal(one.verdict, 'ok');
  assert.equal(one.nearest.slug, 'recent-amber-2');

  const empty = compareToRegistry(t, { version: 1, films: [] });
  assert.equal(empty.verdict, 'ok');
  assert.equal(empty.nearest, null);

  const onlyTeal = { version: 1, films: [{ slug: 't', signature: t }] };
  assert.equal(compareToRegistry(t, onlyTeal).verdict, 'too-similar');
  assert.equal(compareToRegistry(a, onlyTeal).verdict, 'ok');
});

test('compareToRegistry: --account limits the verdict, nearestAny spans all accounts', () => {
  const t = teal();
  const reg = {
    version: 1,
    films: [
      { slug: 'a-twin', account: 'a', signature: t },
      { slug: 'b-amber', account: 'b', signature: amber() },
    ],
  };
  const asB = compareToRegistry(t, reg, { account: 'b' });
  assert.equal(asB.verdict, 'ok');
  assert.equal(asB.nearest.slug, 'b-amber');
  assert.equal(asB.nearestAny.slug, 'a-twin');

  const asA = compareToRegistry(t, reg, { account: 'a' });
  assert.equal(asA.verdict, 'too-similar');
  assert.equal(asA.nearest.slug, 'a-twin');
  assert.equal(asA.nearestAny.slug, 'a-twin');
});

test('soft hue bins: 44 and 46 degrees barely differ across the 45 degree edge', () => {
  const s44 = signatureFromImages([setImage(solidHue(44))]);
  const s46 = signatureFromImages([setImage(solidHue(46))]);
  // Keep everything except hue identical, isolating the hue term.
  const onlyHue = { ...s44, hue: s46.hue };
  const d = distance(s44, onlyHue);
  assert.ok(d < 3, `hue-term distance was ${d}`);
});

test('chroma guard: a 1% red patch does not break a near-grey match', () => {
  const grey = signatureFromImages([setImage('#202020')]);
  const patched = signatureFromImages([patchImage('#202020', '#ff0000', 10, 20, 12, 20)]);
  const d = distance(grey, patched);
  assert.ok(d < 18, `grey/red-patch distance was ${d}`);
});

test('--frames strides across all files, not just the first 24', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'look-stride-test-'));
  try {
    for (let i = 0; i < 100; i++) {
      const canvas = createCanvas(8, 8);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = i < 50 ? '#000000' : '#ffffff';
      ctx.fillRect(0, 0, 8, 8);
      fs.writeFileSync(path.join(dir, `frame_${String(i).padStart(3, '0')}.png`), canvas.toBuffer('image/png'));
    }
    const out = execFileSync(process.execPath, [
      path.join(ROOT, 'scripts', 'look_check.mjs'),
      '--frames', dir,
      '--slug', 'stride-test',
      '--registry', path.join(dir, 'empty_registry.json'),
      '--json',
    ], { encoding: 'utf8' });
    const sig = JSON.parse(out).signature;
    assert.ok(sig.lum > 100 && sig.lum < 160, `sampled lum was ${sig.lum}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('near-black set raises the dark warning', () => {
  const dark = signatureFromImages([setImage('#020202')]);
  assert.ok(dark.lum < 16);
  const res = compareToRegistry(dark, { version: 1, films: [] });
  assert.equal(res.darkWarning, true);
});

test('loadRegistry/saveRegistry round-trip in a temp dir', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'look-registry-test-'));
  try {
    const file = path.join(dir, 'look_registry.json');
    const reg = {
      version: 1,
      films: [{
        slug: 'x',
        env: ['railway-platform'],
        account: 'horrorbypreet',
        signature: { lum: 12.5, sat: 33.25, chroma: 0.125, bright: [10, 20, 30], hue: new Array(12).fill(1 / 12) },
      }],
    };
    saveRegistry(file, reg);
    assert.deepEqual(loadRegistry(file), reg);
    assert.deepEqual(loadRegistry(path.join(dir, 'missing.json')), { version: 1, films: [] });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('committed registry has the three seeded films with finite signatures', () => {
  const reg = loadRegistry(path.join(ROOT, 'references', 'look_registry.json'));
  const slugs = reg.films.map((f) => f.slug);
  for (const slug of ['paanch-niyam', 'saajan-crossing', 'bhulganj-bench']) {
    assert.ok(slugs.includes(slug), `missing seeded slug ${slug}`);
  }
  for (const film of reg.films) {
    const s = film.signature;
    assert.ok(Number.isFinite(s.lum), `${film.slug}: bad lum`);
    assert.ok(Number.isFinite(s.sat), `${film.slug}: bad sat`);
    assert.ok(Number.isFinite(s.chroma), `${film.slug}: bad chroma`);
    assert.deepEqual(s.bright.map(Number.isFinite), [true, true, true]);
    assert.equal(s.hue.length, 12);
    assert.ok(s.hue.every((v) => Number.isFinite(v)), `${film.slug}: bad hue`);
  }
});

test('look_check source has no nondeterministic calls', () => {
  const src = fs.readFileSync(path.join(ROOT, 'scripts', 'look_check.mjs'), 'utf8');
  assert.ok(!src.includes('Math.random'));
  assert.ok(!src.includes('Date.now'));
  assert.ok(!src.includes('performance.now'));
});
