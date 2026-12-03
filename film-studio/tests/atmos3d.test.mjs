import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createCanvas } from '../engine/lib/canvas.mjs';
import {
  createCamera,
  lookAt,
  project,
  createScene3D,
  addPlane,
  addBox,
  addLine,
  renderScene3D,
} from '../lib/scene3d.mjs';
import {
  drawLightCone,
  drawGlow,
  drawDust,
  drawRain,
  drawMist,
  bloomPass,
  drawLetterbox,
  drawIris,
  drawVignette3D,
  drawCounterHUD,
  drawFearMeter,
} from '../lib/atmos3d.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ATMOS3D_PATH = path.resolve(__dirname, '../lib/atmos3d.mjs');
const OUT_DIR = path.resolve(__dirname, 'out');
const OUT_PNG = path.join(OUT_DIR, 'atmos3d_demo.png');

function makeDarkCanvas(w = 270, h = 480, bg = '#0b0e14') {
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  return { canvas, ctx };
}

function getData(ctx, w, h) {
  return ctx.getImageData(0, 0, w, h).data;
}

function totalBrightness(data) {
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    sum += data[i] + data[i + 1] + data[i + 2];
  }
  return sum;
}

function pixelAt(ctx, x, y) {
  const d = ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
  return [d[0], d[1], d[2], d[3]];
}

function buffersEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

test('1. drawLightCone brightens in front of camera and skips gracefully behind camera', () => {
  const w = 270;
  const h = 480;
  const cam = createCamera({ x: 0, y: 1.5, z: 0, fov: 60 });

  const base = makeDarkCanvas(w, h, '#080a0e');
  const baseData = getData(base.ctx, w, h);
  const baseBright = totalBrightness(baseData);

  const front = makeDarkCanvas(w, h, '#080a0e');
  drawLightCone(front.ctx, cam, w, h, {
    origin: { x: 0, y: 2.3, z: 4 },
    dir: { x: 0, y: -1, z: 0.2 },
    length: 4,
    spread: 28,
    color: '#ffd28a',
    intensity: 0.65,
    t: 1.2,
    flicker: 0.15,
  });
  const frontBright = totalBrightness(getData(front.ctx, w, h));
  assert.ok(frontBright > baseBright, `expected front light cone to brighten canvas (${frontBright} > ${baseBright})`);
  assert.equal(front.ctx.globalCompositeOperation, 'source-over');
  assert.equal(front.ctx.globalAlpha, 1);

  const behind = makeDarkCanvas(w, h, '#080a0e');
  drawLightCone(behind.ctx, cam, w, h, {
    origin: { x: 0, y: 2.0, z: -3 },
    dir: { x: 0, y: -1, z: 0 },
    length: 5,
    spread: 25,
    color: '#ffd28a',
    intensity: 0.8,
  });
  const behindData = getData(behind.ctx, w, h);
  assert.ok(buffersEqual(baseData, behindData), 'behind-camera origin should leave canvas unchanged');
});

test('2. drawGlow brightens projected pixel and is deterministic', () => {
  const w = 270;
  const h = 480;
  const cam = createCamera({ x: 0, y: 1.5, z: 0, fov: 60 });
  const pos = { x: 0.4, y: 1.8, z: 5 };
  const p = project(cam, pos, w, h);
  assert.ok(p !== null);

  const base = makeDarkCanvas(w, h, '#0a0c10');
  const basePx = pixelAt(base.ctx, p.x, p.y);

  const a = makeDarkCanvas(w, h, '#0a0c10');
  drawGlow(a.ctx, cam, w, h, { pos, radius: 0.45, color: '#ffbe76', intensity: 0.85, t: 2.5, flicker: 0.2 });
  const pxA = pixelAt(a.ctx, p.x, p.y);
  assert.ok(
    pxA[0] + pxA[1] + pxA[2] > basePx[0] + basePx[1] + basePx[2],
    'expected projected center pixel to brighten'
  );

  const b = makeDarkCanvas(w, h, '#0a0c10');
  drawGlow(b.ctx, cam, w, h, { pos, radius: 0.45, color: '#ffbe76', intensity: 0.85, t: 2.5, flicker: 0.2 });
  assert.ok(buffersEqual(getData(a.ctx, w, h), getData(b.ctx, w, h)), 'drawGlow must be deterministic');
  assert.equal(a.ctx.globalCompositeOperation, 'source-over');
});

test('3. drawDust deterministic for same seed+t, changes with t, unchanged when count=0', () => {
  const w = 270;
  const h = 480;
  const cam = createCamera({ x: 0, y: 1.5, z: 0, fov: 60 });
  const opts = {
    seed: 17,
    count: 90,
    box: { min: { x: -2, y: 0.2, z: 1.5 }, max: { x: 2, y: 2.8, z: 10 } },
    color: '#ffffff',
    size: 0.018,
    drift: { x: 0.08, y: 0.12, z: 0.02 },
    alpha: 0.65,
    lights: [{ pos: { x: 0, y: 2.0, z: 4 }, range: 3.5, intensity: 1.2, color: '#ffd28a' }],
  };

  const base = makeDarkCanvas(w, h, '#06080c');
  const baseData = getData(base.ctx, w, h);

  const c1 = makeDarkCanvas(w, h, '#06080c');
  drawDust(c1.ctx, cam, w, h, 1.0, opts);
  const d1 = getData(c1.ctx, w, h);

  const c2 = makeDarkCanvas(w, h, '#06080c');
  drawDust(c2.ctx, cam, w, h, 1.0, opts);
  const d2 = getData(c2.ctx, w, h);
  assert.ok(buffersEqual(d1, d2), 'same seed + t must produce identical pixels');
  assert.ok(!buffersEqual(d1, baseData), 'dust should render visible motes');

  const c3 = makeDarkCanvas(w, h, '#06080c');
  drawDust(c3.ctx, cam, w, h, 4.5, opts);
  const d3 = getData(c3.ctx, w, h);
  assert.ok(!buffersEqual(d1, d3), 'different t must move dust motes');

  const cZero = makeDarkCanvas(w, h, '#06080c');
  drawDust(cZero.ctx, cam, w, h, 1.0, { ...opts, count: 0 });
  assert.ok(buffersEqual(baseData, getData(cZero.ctx, w, h)), 'count=0 must leave canvas unchanged');
});

test('4. drawMist is deterministic and non-blank', () => {
  const w = 270;
  const h = 480;
  const base = makeDarkCanvas(w, h, '#07090d');
  const baseData = getData(base.ctx, w, h);

  const a = makeDarkCanvas(w, h, '#07090d');
  drawMist(a.ctx, w, h, 2.0, { color: '#9fb7c0', y: 0.72, height: 0.25, alpha: 0.35, layers: 3, seed: 9 });
  const da = getData(a.ctx, w, h);

  const b = makeDarkCanvas(w, h, '#07090d');
  drawMist(b.ctx, w, h, 2.0, { color: '#9fb7c0', y: 0.72, height: 0.25, alpha: 0.35, layers: 3, seed: 9 });
  const db = getData(b.ctx, w, h);

  assert.ok(!buffersEqual(da, baseData), 'drawMist should change canvas');
  assert.ok(buffersEqual(da, db), 'drawMist must be deterministic');
});

test('5. bloomPass spreads light outside a bright square and restores filter/composite', () => {
  const w = 270;
  const h = 480;
  const { ctx } = makeDarkCanvas(w, h, '#000000');

  // Small white square in center
  const sqX = 125;
  const sqY = 230;
  const sqSize = 20;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sqX, sqY, sqSize, sqSize);

  const outsideBefore = pixelAt(ctx, sqX - 4, sqY + 10);
  assert.deepEqual(outsideBefore, [0, 0, 0, 255]);

  bloomPass(ctx, w, h, { strength: 0.65, radius: 0.03 });

  const outsideAfter = pixelAt(ctx, sqX - 4, sqY + 10);
  assert.ok(
    outsideAfter[0] > 0 || outsideAfter[1] > 0 || outsideAfter[2] > 0,
    `expected bloom to spread light outside square, got ${outsideAfter}`
  );
  assert.equal(ctx.filter, 'none');
  assert.equal(ctx.globalCompositeOperation, 'source-over');
  assert.equal(ctx.globalAlpha, 1);
});

test('6. drawLetterbox draws black bars at top/bottom, leaves center untouched, progress=0 is noop', () => {
  const w = 270;
  const h = 480;
  const centerColor = '#284466';

  const base = makeDarkCanvas(w, h, centerColor);
  const baseCenter = pixelAt(base.ctx, w / 2, h / 2);
  const baseData = getData(base.ctx, w, h);

  const a = makeDarkCanvas(w, h, centerColor);
  drawLetterbox(a.ctx, w, h, { visible: 0.62, color: '#000000', progress: 1 });
  const topPx = pixelAt(a.ctx, w / 2, 2);
  const centerPx = pixelAt(a.ctx, w / 2, h / 2);
  assert.deepEqual(topPx, [0, 0, 0, 255], 'y=2 should be black');
  assert.deepEqual(centerPx, baseCenter, 'center pixel should remain unchanged');

  const p0 = makeDarkCanvas(w, h, centerColor);
  drawLetterbox(p0.ctx, w, h, { visible: 0.62, color: '#000000', progress: 0 });
  assert.ok(buffersEqual(baseData, getData(p0.ctx, w, h)), 'progress=0 must leave canvas unchanged');
});

test('7. drawIris darkens corners relative to center', () => {
  const w = 270;
  const h = 480;
  const { ctx } = makeDarkCanvas(w, h, '#6b7d8f');

  drawIris(ctx, w, h, { cx: 0.5, cy: 0.45, r: 0.28, feather: 0.05, color: '#000000', ring: '#9fb7c0' });

  const centerPx = pixelAt(ctx, w * 0.5, h * 0.45);
  const cornerPx = pixelAt(ctx, 2, 2);
  const centerSum = centerPx[0] + centerPx[1] + centerPx[2];
  const cornerSum = cornerPx[0] + cornerPx[1] + cornerPx[2];

  assert.ok(cornerSum < centerSum, `expected corner (${cornerSum}) darker than center (${centerSum})`);
  assert.ok(cornerSum < 20, `expected near-black corner, got ${cornerPx}`);
});

test('8. drawCounterHUD handles alert vs normal red pixels and stays within canvas', () => {
  const w = 540;
  const h = 960;

  const hasRedDominant = (ctx, box) => {
    const x0 = Math.max(0, Math.floor(box.x));
    const y0 = Math.max(0, Math.floor(box.y));
    const bw = Math.min(w - x0, Math.ceil(box.w));
    const bh = Math.min(h - y0, Math.ceil(box.h));
    const data = ctx.getImageData(x0, y0, bw, bh).data;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > 150 && data[i + 1] < 90) return true;
    }
    return false;
  };

  const hasBrightInteriorPixel = (ctx, box) => {
    const x0 = Math.floor(box.x + 6);
    const y0 = Math.floor(box.y + 6);
    const bw = Math.max(1, Math.floor(box.w - 12));
    const bh = Math.max(1, Math.floor(box.h - 12));
    const data = ctx.getImageData(x0, y0, bw, bh).data;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > 180 || data[i + 1] > 180 || data[i + 2] > 180) return true;
    }
    return false;
  };

  const norm = makeDarkCanvas(w, h, '#0e1117');
  const normBox = drawCounterHUD(norm.ctx, w, h, { label: 'BENCH', value: 4, alert: false, glitch: 0 });
  assert.ok(normBox.x >= 0 && normBox.y >= 0 && normBox.x + normBox.w <= w && normBox.y + normBox.h <= h);
  assert.equal(hasRedDominant(norm.ctx, normBox), false, 'alert=false should have no red-dominant pixels');
  assert.equal(hasBrightInteriorPixel(norm.ctx, normBox), true, 'HUD should render legible text pixels inside box');

  const alert = makeDarkCanvas(w, h, '#0e1117');
  const alertBox = drawCounterHUD(alert.ctx, w, h, { label: 'BENCH', value: 5, alert: true, glitch: 0.5, t: 1.3 });
  assert.ok(alertBox.x >= 0 && alertBox.y >= 0 && alertBox.x + alertBox.w <= w && alertBox.y + alertBox.h <= h);
  assert.equal(hasRedDominant(alert.ctx, alertBox), true, 'alert=true should render red-dominant pixels');
  assert.equal(hasBrightInteriorPixel(alert.ctx, alertBox), true, 'alert HUD should render legible text pixels inside box');
});

test('9. drawFearMeter returns a box within canvas and renders non-blank', () => {
  const w = 540;
  const h = 960;
  const base = makeDarkCanvas(w, h, '#0c0f14');
  const baseData = getData(base.ctx, w, h);

  const meter = makeDarkCanvas(w, h, '#0c0f14');
  const box = drawFearMeter(meter.ctx, w, h, { x: 0.9, y: 0.32, height: 0.28, value: 0.72, label: 'KHAUF', t: 2.1 });

  assert.ok(box.x >= 0 && box.y >= 0, 'box origin must be >= 0');
  assert.ok(box.x + box.w <= w && box.y + box.h <= h, 'box must fit within canvas');
  assert.ok(box.w > 10 && box.h > 40, 'box should have positive size');
  assert.ok(!buffersEqual(baseData, getData(meter.ctx, w, h)), 'drawFearMeter must render visibly');
});

test('10. atmos3d.mjs contains none of the banned non-deterministic APIs', () => {
  const src = fs.readFileSync(ATMOS3D_PATH, 'utf8');
  for (const forbidden of ['Math.random', 'Date.now', 'performance.now', 'requestAnimationFrame']) {
    assert.equal(src.includes(forbidden), false, `atmos3d.mjs must not contain ${forbidden}`);
  }
});

test('11. visual demo PNG: atmospheric corridor with lantern, dust, mist, bloom, letterbox, BENCH 5 alert', () => {
  const w = 540;
  const h = 960;
  const t = 2.4;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const scene = createScene3D({
    background: '#05070b',
    fog: { color: '#0b1017', near: 2.5, far: 18 },
    ambient: 0.14,
    lights: [
      { type: 'point', x: 0, y: 2.35, z: 5.5, color: '#ffb974', intensity: 1.6, range: 7.5 },
      { type: 'point', x: 0, y: 2.35, z: 13.5, color: '#6b94b8', intensity: 0.45, range: 7.0 },
    ],
  });

  // Floor, ceiling, and side walls
  addPlane(scene, {
    x: 0, y: 0, z: 10, w: 3.4, d: 20, axis: 'y',
    color: '#2d2b2b',
    stripes: { count: 16, color: '#1a191b', width: 0.14 },
  });
  addPlane(scene, {
    x: 0, y: 2.8, z: 10, w: 3.4, d: 20, axis: 'y',
    color: '#171920',
    stripes: { count: 10, color: '#0f1116', width: 0.1 },
  });
  addPlane(scene, {
    x: -1.7, y: 1.4, z: 10, w: 2.8, d: 20, axis: 'x',
    color: '#3a3738',
    stripes: { count: 10, color: '#222023', width: 0.14 },
  });
  addPlane(scene, {
    x: 1.7, y: 1.4, z: 10, w: 2.8, d: 20, axis: 'x',
    color: '#3a3738',
    stripes: { count: 10, color: '#222023', width: 0.14 },
  });

  // Overhead lantern fixture + distant doorway/pillar
  addBox(scene, {
    x: 0, y: 2.48, z: 5.5, w: 0.34, h: 0.22, d: 0.34,
    color: '#ffdba8', emissive: 0.9,
  });
  addBox(scene, {
    x: 0.1, y: 0, z: 14.2, w: 0.75, h: 1.85, d: 0.45, rotY: -8,
    color: '#181a22',
    faceColors: { front: '#1b1d26', left: '#12141b', right: '#12141b', top: '#20232e' },
  });
  addLine(scene, { a: { x: -1.55, y: 0.95, z: 0.5 }, b: { x: -1.55, y: 0.95, z: 19 }, color: '#646872', width: 5 });
  addLine(scene, { a: { x: 1.55, y: 0.95, z: 0.5 }, b: { x: 1.55, y: 0.95, z: 19 }, color: '#646872', width: 5 });

  const cam = lookAt(createCamera({ x: -0.1, y: 1.45, z: 0.4, fov: 62 }), { x: 0, y: 1.35, z: 13.5 });
  renderScene3D(ctx, scene, cam, w, h, t);

  // Volumetric lantern cone + glow
  const lanternPos = { x: 0, y: 2.38, z: 5.5 };
  drawLightCone(ctx, cam, w, h, {
    origin: lanternPos,
    dir: { x: 0, y: -1, z: 0.18 },
    length: 3.1,
    spread: 32,
    color: '#ffc67a',
    intensity: 0.48,
    t,
    flicker: 0.18,
  });
  drawGlow(ctx, cam, w, h, {
    pos: lanternPos,
    radius: 0.65,
    color: '#ffd28a',
    intensity: 0.9,
    t,
    flicker: 0.15,
  });

  // Floating dust motes lit by the lantern
  drawDust(ctx, cam, w, h, t, {
    seed: 42,
    count: 140,
    box: { min: { x: -1.6, y: 0.15, z: 1.5 }, max: { x: 1.6, y: 2.6, z: 14 } },
    color: '#dce6f2',
    size: 0.013,
    drift: { x: 0.03, y: 0.05, z: 0 },
    alpha: 0.45,
    lights: [{ pos: lanternPos, range: 4.5, intensity: 1.4, color: '#ffd28a' }],
  });

  // Ground mist + bloom + vignette + letterbox + HUD
  drawMist(ctx, w, h, t, { color: '#8ea8b8', y: 0.68, height: 0.24, alpha: 0.26, speed: 0.03, layers: 3, seed: 7 });
  bloomPass(ctx, w, h, { strength: 0.35, radius: 0.02 });
  drawVignette3D(ctx, w, h, { strength: 0.55 });
  drawLetterbox(ctx, w, h, { visible: 0.72, color: '#000000', progress: 1 });
  drawCounterHUD(ctx, w, h, { x: 0.5, y: 0.075, label: 'BENCH', value: 5, alert: true, t, glitch: 0.65 });

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT_PNG, canvas.toBuffer('image/png'));
  assert.ok(fs.existsSync(OUT_PNG));
  assert.ok(fs.statSync(OUT_PNG).size > 5000);
});

test('12. drawRain is non-blank, deterministic, changes with t, and preserves canvas state', () => {
  const w = 270;
  const h = 480;
  const cam = createCamera({ x: 0, y: 1.5, z: 0, fov: 60 });
  const opts = {
    seed: 13,
    count: 220,
    box: { min: { x: -3, y: 0, z: 1.5 }, max: { x: 3, y: 4.5, z: 16 } },
    color: '#c4dcf0',
    alpha: 0.45,
    speed: 9,
    angle: 0.12,
    length: 0.35,
  };

  const base = makeDarkCanvas(w, h, '#06080c');
  const baseData = getData(base.ctx, w, h);

  const a = makeDarkCanvas(w, h, '#06080c');
  a.ctx.globalAlpha = 0.77;
  a.ctx.globalCompositeOperation = 'screen';
  a.ctx.lineWidth = 4.25;
  const expectedAlpha = a.ctx.globalAlpha;
  const expectedComp = a.ctx.globalCompositeOperation;
  const expectedLineWidth = a.ctx.lineWidth;
  drawRain(a.ctx, cam, w, h, 1.0, opts);

  assert.equal(a.ctx.globalAlpha, expectedAlpha, 'drawRain must not leak globalAlpha');
  assert.equal(a.ctx.globalCompositeOperation, expectedComp, 'drawRain must not leak globalCompositeOperation');
  assert.equal(a.ctx.lineWidth, expectedLineWidth, 'drawRain must not leak lineWidth');

  const b = makeDarkCanvas(w, h, '#06080c');
  b.ctx.globalAlpha = 0.77;
  b.ctx.globalCompositeOperation = 'screen';
  b.ctx.lineWidth = 4.25;
  drawRain(b.ctx, cam, w, h, 1.0, opts);

  const da = getData(a.ctx, w, h);
  const db = getData(b.ctx, w, h);
  assert.ok(!buffersEqual(da, baseData), 'drawRain should draw visible rain streaks');
  assert.ok(buffersEqual(da, db), 'drawRain must be deterministic for same seed + t');

  const c = makeDarkCanvas(w, h, '#06080c');
  c.ctx.globalAlpha = 0.77;
  c.ctx.globalCompositeOperation = 'screen';
  c.ctx.lineWidth = 4.25;
  drawRain(c.ctx, cam, w, h, 2.3, opts);
  assert.ok(!buffersEqual(da, getData(c.ctx, w, h)), 'drawRain streaks must move with t');
});
