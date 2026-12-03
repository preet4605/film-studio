import test from 'node:test';
import assert from 'node:assert/strict';

import { createCanvas } from '../engine/lib/canvas.mjs';
import {
  createCamera,
  project,
  createScene3D,
  addBox,
  addQuad,
  addLine,
  addBillboard,
  renderScene3D,
} from '../lib/scene3d.mjs';
import { drawLightCone, bloomPass } from '../lib/atmos3d.mjs';
import { ENV_NAMES, buildEnvironment, renderEnvironment } from '../lib/envs3d.mjs';

test('a. renderScene3D preserves canvas state (fillStyle, strokeStyle, globalAlpha, globalCompositeOperation, filter, lineWidth)', () => {
  const w = 160;
  const h = 240;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#123456';
  ctx.strokeStyle = '#654321';
  ctx.globalAlpha = 0.42;
  ctx.globalCompositeOperation = 'multiply';
  ctx.filter = 'blur(2px)';
  ctx.lineWidth = 7.5;

  const expected = {
    fillStyle: ctx.fillStyle,
    strokeStyle: ctx.strokeStyle,
    globalAlpha: ctx.globalAlpha,
    globalCompositeOperation: ctx.globalCompositeOperation,
    filter: ctx.filter,
    lineWidth: ctx.lineWidth,
  };

  const sceneStr = createScene3D({ background: '#050608', ambient: 0.4 });
  addBox(sceneStr, { x: 0, y: 0, z: 4, w: 1, h: 1, d: 1, color: '#aa3333' });
  addLine(sceneStr, { a: { x: -1, y: 0, z: 3 }, b: { x: 1, y: 1, z: 5 }, color: '#ffffff', width: 3 });
  addBillboard(sceneStr, {
    x: 0.5, y: 0, z: 3.5, w: 0.6, h: 1.0,
    draw: (bctx, bw, bh) => {
      bctx.fillStyle = '#abcdef';
      bctx.fillRect(0, 0, bw, bh);
    },
  });

  const cam = createCamera({ x: 0, y: 1, z: 0 });
  renderScene3D(ctx, sceneStr, cam, w, h, 0);

  assert.equal(ctx.fillStyle, expected.fillStyle);
  assert.equal(ctx.strokeStyle, expected.strokeStyle);
  assert.equal(ctx.globalAlpha, expected.globalAlpha);
  assert.equal(ctx.globalCompositeOperation, expected.globalCompositeOperation);
  assert.equal(ctx.filter, expected.filter);
  assert.equal(ctx.lineWidth, expected.lineWidth);

  const sceneFn = createScene3D({
    background: (bctx, bw, bh) => {
      bctx.fillStyle = '#fedcba';
      bctx.globalAlpha = 0.2;
      bctx.fillRect(0, 0, bw, bh);
    },
    ambient: 0.4,
  });
  addBox(sceneFn, { x: 0, y: 0, z: 4, w: 1, h: 1, d: 1, color: '#33aa33' });
  renderScene3D(ctx, sceneFn, cam, w, h, 0);

  assert.equal(ctx.fillStyle, expected.fillStyle);
  assert.equal(ctx.strokeStyle, expected.strokeStyle);
  assert.equal(ctx.globalAlpha, expected.globalAlpha);
  assert.equal(ctx.globalCompositeOperation, expected.globalCompositeOperation);
  assert.equal(ctx.filter, expected.filter);
  assert.equal(ctx.lineWidth, expected.lineWidth);
});

test('b. every env and camera preset returns finite fields at u = NaN, -1, 2', () => {
  const fields = ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'fov'];
  for (const name of ENV_NAMES) {
    const env = buildEnvironment(name, { seed: 1 });
    for (const [presetName, fn] of Object.entries(env.cameras)) {
      for (const u of [NaN, -1, 2]) {
        const cam = fn(u);
        for (const f of fields) {
          assert.ok(
            Number.isFinite(cam[f]),
            `${name}.cameras.${presetName}(${u}).${f} is not finite: ${cam[f]}`
          );
        }
      }
    }
  }
});

test('c. project and renderScene3D with fov 0 and 180 do not throw and return finite values or null; >16-vertex face renders', () => {
  const w = 180;
  const h = 320;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const scene = createScene3D({ background: '#050608', ambient: 0.5 });
  addBox(scene, { x: 0, y: 0, z: 4, w: 1, h: 1, d: 1, color: '#cc4444' });

  // 24-vertex polygon straddling near plane to exercise dynamic scratch buffer growth
  const pts24 = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    pts24.push({ x: Math.cos(a) * 0.8, y: 1.0 + Math.sin(a) * 0.4, z: 0.5 + Math.sin(a) * 1.0 });
  }
  addQuad(scene, { points: pts24, color: '#44aa88' });

  for (const fov of [0, 180]) {
    const cam = createCamera({ x: 0, y: 1, z: 0, fov });
    const pFront = project(cam, { x: 0.2, y: 1.1, z: 4 }, w, h);
    assert.ok(pFront !== null);
    for (const k of ['x', 'y', 'depth', 'scale']) {
      assert.ok(Number.isFinite(pFront[k]), `fov=${fov} project.${k} not finite: ${pFront[k]}`);
    }
    const pBehind = project(cam, { x: 0, y: 1, z: -2 }, w, h);
    assert.equal(pBehind, null);

    const stats = renderScene3D(ctx, scene, cam, w, h, 0);
    assert.ok(Number.isFinite(stats.drawn) && stats.drawn >= 1);
  }
});

test('d. drawLightCone with origin 0.5 m behind camera pointing forward draws non-zero pixels', () => {
  const w = 270;
  const h = 480;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);

  const cam = createCamera({ x: 0, y: 1.5, z: 0, fov: 60 });
  drawLightCone(ctx, cam, w, h, {
    origin: { x: 0, y: 1.5, z: -0.5 },
    dir: { x: 0, y: 0, z: 1 },
    length: 6,
    spread: 25,
    color: '#ffd28a',
    intensity: 0.85,
    t: 0.5,
    flicker: 0,
  });

  const data = ctx.getImageData(0, 0, w, h).data;
  let nonZero = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] > 0 || data[i + 1] > 0 || data[i + 2] > 0) nonZero++;
  }
  assert.ok(nonZero > 0, `expected non-zero pixels from clipped light cone, got ${nonZero}`);
});

test('e. resolution consistency: 1080x1920 downscaled to 540x960 matches 540x960 (mean abs diff <= 6)', () => {
  const w1 = 540;
  const h1 = 960;
  const w2 = 1080;
  const h2 = 1920;

  const c1 = createCanvas(w1, h1);
  const ctx1 = c1.getContext('2d');
  const c2 = createCanvas(w2, h2);
  const ctx2 = c2.getContext('2d');
  const cDown = createCanvas(w1, h1);
  const ctxDown = cDown.getContext('2d');

  for (const name of ENV_NAMES) {
    const env = buildEnvironment(name, { seed: 1, labels: { station: 'BHULGANJ' } });
    const cam = env.cameras.establish(0.5);

    renderEnvironment(ctx1, env, cam, w1, h1, 1.0);
    renderEnvironment(ctx2, env, cam, w2, h2, 1.0);

    ctxDown.clearRect(0, 0, w1, h1);
    ctxDown.drawImage(c2, 0, 0, w2, h2, 0, 0, w1, h1);

    const d1 = ctx1.getImageData(0, 0, w1, h1).data;
    const d2 = ctxDown.getImageData(0, 0, w1, h1).data;

    let sum = 0;
    const n = (d1.length / 4) * 3;
    for (let i = 0; i < d1.length; i += 4) {
      sum += Math.abs(d1[i] - d2[i]) + Math.abs(d1[i + 1] - d2[i + 1]) + Math.abs(d1[i + 2] - d2[i + 2]);
    }
    const mad = sum / n;
    console.log(`Resolution consistency ${name}: meanAbsDiff=${mad.toFixed(3)}`);
    assert.ok(mad <= 6, `${name} resolution meanAbsDiff=${mad.toFixed(3)} > 6`);
  }
});

test('f. 1080x1920 speed (best of 3 after 1 warm-up): bloomPass < 25 ms, each env < 75 ms', () => {
  const w = 1080;
  const h = 1920;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const bestOf3 = (fn) => {
    fn();
    let best = Infinity;
    for (let i = 0; i < 3; i++) {
      const t0 = process.hrtime.bigint();
      fn();
      const ms = Number(process.hrtime.bigint() - t0) / 1e6;
      if (ms < best) best = ms;
    }
    return best;
  };

  ctx.fillStyle = '#111111';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(400, 800, 200, 200);

  const bloomMs = bestOf3(() => bloomPass(ctx, w, h, { strength: 0.25, radius: 0.015 }));
  console.log(`Speed 1080x1920 bloomPass: ${bloomMs.toFixed(2)} ms`);
  assert.ok(bloomMs < 25, `bloomPass ${bloomMs.toFixed(2)} ms >= 25 ms`);

  for (const name of ENV_NAMES) {
    const env = buildEnvironment(name, { seed: 1, labels: { station: 'BHULGANJ' } });
    const cam = env.cameras.establish(0.5);
    const ms = bestOf3(() => renderEnvironment(ctx, env, cam, w, h, 1.0));
    console.log(`Speed 1080x1920 ${name}: ${ms.toFixed(2)} ms`);
    assert.ok(ms < 75, `${name} ${ms.toFixed(2)} ms >= 75 ms`);
  }
});
