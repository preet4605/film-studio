import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createCanvas } from '../engine/lib/canvas.mjs';
import {
  createCamera,
  lookAt,
  cameraPath,
  handheld,
  worldToCamera,
  project,
  createScene3D,
  addBox,
  addQuad,
  addPlane,
  addLine,
  addBillboard,
  addCard,
  renderScene3D,
  mixHex,
  shadeHex,
} from '../lib/scene3d.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCENE3D_PATH = path.resolve(__dirname, '../lib/scene3d.mjs');
const OUT_DIR = path.resolve(__dirname, 'out');
const OUT_PNG = path.join(OUT_DIR, 'scene3d_corridor.png');

function pixelAt(ctx, x, y) {
  const d = ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
  return [d[0], d[1], d[2], d[3]];
}

function rgbVariance(data) {
  let sum = 0;
  let sumSq = 0;
  let count = 0;
  for (let i = 0; i < data.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const v = data[i + c];
      sum += v;
      sumSq += v * v;
      count++;
    }
  }
  const mean = sum / count;
  return sumSq / count - mean * mean;
}

function buildCorridorScene() {
  const scene = createScene3D({
    background: '#050608',
    fog: { color: '#050608', near: 2.5, far: 19 },
    ambient: 0.14,
    lights: [
      { type: 'point', x: 0, y: 2.35, z: 5.5, color: '#ffb36b', intensity: 1.5, range: 7.5 },
      { type: 'point', x: 0, y: 2.35, z: 13.0, color: '#8ab4d6', intensity: 0.55, range: 6.5 },
    ],
  });

  // Floor with sleepers/floorboards
  addPlane(scene, {
    x: 0, y: 0, z: 10, w: 3.2, d: 20, axis: 'y',
    color: '#34302d',
    stripes: { count: 16, color: '#1d1a18', width: 0.16 },
    id: 'floor',
  });
  // Ceiling
  addPlane(scene, {
    x: 0, y: 2.7, z: 10, w: 3.2, d: 20, axis: 'y',
    color: '#1b1d22',
    stripes: { count: 10, color: '#111216', width: 0.1 },
    id: 'ceiling',
  });
  // Left & Right walls
  addPlane(scene, {
    x: -1.6, y: 1.35, z: 10, w: 2.7, d: 20, axis: 'x',
    color: '#463f3a',
    stripes: { count: 10, color: '#272320', width: 0.14 },
    id: 'left-wall',
  });
  addPlane(scene, {
    x: 1.6, y: 1.35, z: 10, w: 2.7, d: 20, axis: 'x',
    color: '#463f3a',
    stripes: { count: 10, color: '#272320', width: 0.14 },
    id: 'right-wall',
  });

  // Warm overhead lamp fixture box
  addBox(scene, {
    x: 0, y: 2.52, z: 5.5, w: 0.45, h: 0.16, d: 0.45,
    color: '#ffd6a3', emissive: 0.85, id: 'lamp',
  });

  // Crate / obstacle at the far end
  addBox(scene, {
    x: 0, y: 0, z: 15.5, w: 1.1, h: 2.0, d: 0.7, rotY: 12,
    color: '#7a2c2c',
    faceColors: { top: '#5a2020', front: '#8c3333', left: '#692424', right: '#692424' },
    id: 'end-box',
  });

  // Side guide rails
  addLine(scene, { a: { x: -1.45, y: 0.9, z: 0.5 }, b: { x: -1.45, y: 0.9, z: 19 }, color: '#78726d', width: 6 });
  addLine(scene, { a: { x: 1.45, y: 0.9, z: 0.5 }, b: { x: 1.45, y: 0.9, z: 19 }, color: '#78726d', width: 6 });

  return scene;
}

test('1. project() center, behind-camera null, right (+x), and up (+y)', () => {
  const cam = createCamera();
  const w = 540;
  const h = 960;

  const center = project(cam, { x: 0, y: cam.y, z: 5 }, w, h);
  assert.ok(center !== null);
  assert.ok(Math.abs(center.x - w / 2) <= 0.5, `expected x~${w / 2}, got ${center.x}`);
  assert.ok(Math.abs(center.y - h / 2) <= 0.5, `expected y~${h / 2}, got ${center.y}`);
  assert.ok(center.depth === 5);
  assert.ok(center.scale > 0);

  const behind = project(cam, { x: 0, y: cam.y, z: -1 }, w, h);
  assert.equal(behind, null);

  const right = project(cam, { x: 1.5, y: cam.y, z: 5 }, w, h);
  assert.ok(right.x > w / 2);

  const above = project(cam, { x: 0, y: cam.y + 1.5, z: 5 }, w, h);
  assert.ok(above.y < h / 2);

  const wtc = worldToCamera(cam, { x: 1, y: cam.y + 2, z: 4 });
  assert.deepEqual(wtc, { x: 1, y: 2, z: 4 });
});

test('2. lookAt + yaw puts target at screen center', () => {
  const w = 540;
  const h = 960;
  const target = { x: 5, y: 1.6, z: 0 };

  const camFromEye = lookAt(createCamera({ x: 0, y: 1.6, z: 0 }), target);
  assert.ok(Math.abs(camFromEye.yaw - 90) < 1e-6);
  const p1 = project(camFromEye, target, w, h);
  assert.ok(p1 !== null);
  assert.ok(Math.abs(p1.x - w / 2) <= 0.5);
  assert.ok(Math.abs(p1.y - h / 2) <= 0.5);

  const camFromOrigin = lookAt(createCamera({ x: 0, y: 0, z: 0 }), target);
  const p2 = project(camFromOrigin, target, w, h);
  assert.ok(p2 !== null);
  assert.ok(Math.abs(p2.x - w / 2) <= 0.5);
  assert.ok(Math.abs(p2.y - h / 2) <= 0.5);
});

test('3. cameraPath key values, linear midpoint, clamping, and field inheritance', () => {
  const keys = [
    { t: 1, x: 0, y: 1.6, z: 0, yaw: 0, pitch: 0, roll: 0, fov: 60 },
    { t: 3, z: 10, yaw: 20, ease: 'linear' },
    { t: 5, y: 2.6, ease: 'inOut' },
  ];

  // Clamp before first
  const before = cameraPath(keys, -2);
  assert.equal(before.z, 0);
  assert.equal(before.y, 1.6);

  // Exact key time
  const atK1 = cameraPath(keys, 3);
  assert.equal(atK1.z, 10);
  assert.equal(atK1.yaw, 20);
  assert.equal(atK1.y, 1.6); // inherited from key 0

  // Linear midpoint
  const mid = cameraPath(keys, 2);
  assert.ok(Math.abs(mid.z - 5) < 1e-9);
  assert.ok(Math.abs(mid.yaw - 10) < 1e-9);
  assert.ok(Math.abs(mid.x - 0) < 1e-9);

  // Clamp after last + inherited z/yaw from key 1
  const after = cameraPath(keys, 99);
  assert.equal(after.z, 10);
  assert.equal(after.yaw, 20);
  assert.equal(after.y, 2.6);
});

test('4. corridor render: non-blank, deterministic, camera movement changes image, and save visual PNG', async () => {
  const scene = buildCorridorScene();
  const w = 270;
  const h = 480;
  const c1 = createCanvas(w, h);
  const ctx1 = c1.getContext('2d');
  const c2 = createCanvas(w, h);
  const ctx2 = c2.getContext('2d');

  const camA = createCamera({ x: 0, y: 1.45, z: 0.5, fov: 62 });
  const stats1 = renderScene3D(ctx1, scene, camA, w, h, 0);
  const stats2 = renderScene3D(ctx2, scene, camA, w, h, 0);

  assert.ok(stats1.drawn > 10);
  const img1 = ctx1.getImageData(0, 0, w, h).data;
  const img2 = ctx2.getImageData(0, 0, w, h).data;

  assert.ok(rgbVariance(img1) > 20, 'corridor render should have non-trivial RGB variance');
  assert.equal(Buffer.compare(Buffer.from(img1), Buffer.from(img2)), 0, 'two renders must be identical');

  const camB = createCamera({ x: 0, y: 1.45, z: 1.5, fov: 62 });
  renderScene3D(ctx2, scene, camB, w, h, 0);
  const imgMoved = ctx2.getImageData(0, 0, w, h).data;
  assert.notEqual(Buffer.compare(Buffer.from(img1), Buffer.from(imgMoved)), 0, 'moving 1m should change pixels');

  // Save 540x960 visual check PNG
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const vc = createCanvas(540, 960);
  const vctx = vc.getContext('2d');
  renderScene3D(vctx, scene, camA, 540, 960, 0);
  const pngBuf = typeof vc.toBuffer === 'function'
    ? vc.toBuffer('image/png')
    : await vc.encode('png');
  fs.writeFileSync(OUT_PNG, pngBuf);
  assert.ok(fs.statSync(OUT_PNG).size > 1000);
});

test('5. painter order: near red box occludes far blue box', () => {
  const scene = createScene3D({ background: '#000000', ambient: 1.0 });
  addBox(scene, { x: 0, y: 0, z: 8, w: 3, h: 3, d: 1, color: '#0000ff' });
  addBox(scene, { x: 0, y: 0, z: 3, w: 1.5, h: 1.5, d: 1, color: '#ff0000' });

  const w = 160;
  const h = 240;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const cam = createCamera({ x: 0, y: 0.75, z: 0 });
  renderScene3D(ctx, scene, cam, w, h, 0);

  const [r, g, b] = pixelAt(ctx, w / 2, h / 2);
  assert.ok(r > 200 && r > b * 4, `expected red-dominant center pixel, got (${r},${g},${b})`);
});

test('6. fog: far white box is darker than near white box with black fog', () => {
  const fog = { color: '#000000', near: 2, far: 25 };
  const w = 160;
  const h = 240;
  const cam = createCamera({ x: 0, y: 1.0, z: 0 });

  const nearScene = createScene3D({ background: '#000000', fog, ambient: 1.0 });
  addBox(nearScene, { x: 0, y: 0, z: 3, w: 2, h: 2, d: 1, color: '#ffffff' });
  const cNear = createCanvas(w, h);
  const ctxNear = cNear.getContext('2d');
  renderScene3D(ctxNear, nearScene, cam, w, h, 0);
  const [rn, gn, bn] = pixelAt(ctxNear, w / 2, h / 2);

  const farScene = createScene3D({ background: '#000000', fog, ambient: 1.0 });
  addBox(farScene, { x: 0, y: 0, z: 30, w: 16, h: 16, d: 1, color: '#ffffff' });
  const cFar = createCanvas(w, h);
  const ctxFar = cFar.getContext('2d');
  renderScene3D(ctxFar, farScene, cam, w, h, 0);
  const [rf, gf, bf] = pixelAt(ctxFar, w / 2, h / 2);

  assert.ok(rn + gn + bn > rf + gf + bf, `expected near (${rn},${gn},${bn}) brighter than far (${rf},${gf},${bf})`);
  assert.ok(rf < 40, `expected far box heavily fogged, got (${rf},${gf},${bf})`);
});

test('7. near clipping: 0.02m in front of large quad and inside box does not throw', () => {
  const w = 180;
  const h = 320;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  // Quad clipping across near plane
  const quadScene = createScene3D({ background: '#111111', ambient: 0.8 });
  addQuad(quadScene, {
    points: [
      { x: -3, y: 0, z: 0.02 },
      { x: -3, y: 3, z: 0.02 },
      { x: 3, y: 3, z: 2.0 },
      { x: 3, y: 0, z: 2.0 },
    ],
    color: '#cc5544',
  });
  const cam = createCamera({ x: 0, y: 1.5, z: 0, near: 0.05 });
  const s1 = renderScene3D(ctx, quadScene, cam, w, h, 0);
  assert.ok(Number.isFinite(s1.drawn) && Number.isFinite(s1.culled) && Number.isFinite(s1.clipped));
  assert.ok(s1.clipped >= 1);

  // Camera inside a box
  const boxScene = createScene3D({ background: '#111111', ambient: 0.8 });
  addBox(boxScene, { x: 0, y: 0, z: 0, w: 4, h: 4, d: 4, color: '#336699' });
  const s2 = renderScene3D(ctx, boxScene, cam, w, h, 0);
  assert.ok(Number.isFinite(s2.drawn) && Number.isFinite(s2.culled) && Number.isFinite(s2.clipped));
});

test('8. billboard: called with positive pxW/pxH & depth>0 when visible; skipped behind camera', () => {
  const scene = createScene3D({
    background: '#000000',
    fog: { color: '#000000', near: 2, far: 12 },
    ambient: 0.3,
    lights: [{ type: 'point', x: 0, y: 1.5, z: 4, color: '#ffffff', intensity: 1, range: 6 }],
  });

  let frontCall = null;
  let behindCalled = false;

  addBillboard(scene, {
    x: 0, y: 0.5, z: 5, w: 1.0, h: 2.0,
    draw: (ctx, pxW, pxH, info) => {
      frontCall = { pxW, pxH, info };
      ctx.fillStyle = '#00ff88';
      ctx.fillRect(0, 0, pxW, pxH);
    },
  });

  addBillboard(scene, {
    x: 0, y: 0.5, z: -2, w: 1.0, h: 2.0,
    draw: () => {
      behindCalled = true;
    },
  });

  const canvas = createCanvas(270, 480);
  const ctx = canvas.getContext('2d');
  renderScene3D(ctx, scene, createCamera({ x: 0, y: 1.5, z: 0 }), 270, 480, 1.25);

  assert.ok(frontCall !== null);
  assert.ok(frontCall.pxW > 0 && frontCall.pxH > 0);
  assert.ok(frontCall.info.depth > 0);
  assert.ok(frontCall.info.fog >= 0 && frontCall.info.fog <= 1);
  assert.ok(frontCall.info.light >= 0 && frontCall.info.light <= 1);
  assert.equal(frontCall.info.t, 1.25);
  assert.equal(behindCalled, false);
});

test('9. handheld() is deterministic and stays within stated bounds', () => {
  const base = createCamera({ x: 1, y: 1.6, z: 2, yaw: 15, pitch: -5, roll: 2 });
  const amount = 2;

  for (let i = 0; i < 40; i++) {
    const t = i * 0.37;
    const a = handheld(base, t, { amount, seed: 42 });
    const b = handheld(base, t, { amount, seed: 42 });
    assert.deepEqual(a, b);

    assert.ok(Math.abs(a.x - base.x) <= 0.02 * amount + 1e-12);
    assert.ok(Math.abs(a.y - base.y) <= 0.02 * amount + 1e-12);
    assert.ok(Math.abs(a.z - base.z) <= 0.02 * amount + 1e-12);
    assert.ok(Math.abs(a.yaw - base.yaw) <= 0.6 * amount + 1e-12);
    assert.ok(Math.abs(a.pitch - base.pitch) <= 0.6 * amount + 1e-12);
    assert.ok(Math.abs(a.roll - base.roll) <= 0.6 * amount + 1e-12);
  }
});

test('10. scene3d.mjs contains no forbidden non-deterministic globals', () => {
  const src = fs.readFileSync(SCENE3D_PATH, 'utf8');
  for (const forbidden of ['Math.random', 'Date.now', 'performance.now', 'requestAnimationFrame']) {
    assert.equal(src.includes(forbidden), false, `scene3d.mjs must not contain ${forbidden}`);
  }
  assert.equal(mixHex('#000000', '#ffffff', 0.5), '#808080');
  assert.equal(shadeHex('#804020', 2), '#ff8040');
});

test('11. perf: 300 boxes in a grid at 540x960 averages < 300 ms/frame', (t) => {
  const scene = createScene3D({
    background: '#050507',
    fog: { color: '#050507', near: 4, far: 45 },
    ambient: 0.2,
    lights: [{ type: 'dir', dir: [0.3, -1, 0.4], color: '#fff0dd', intensity: 0.9 }],
  });

  for (let gx = 0; gx < 15; gx++) {
    for (let gz = 0; gz < 20; gz++) {
      addBox(scene, {
        x: (gx - 7) * 2.2,
        y: 0,
        z: 4 + gz * 2.2,
        w: 1.0,
        h: 1.5 + ((gx + gz) % 3) * 0.6,
        d: 1.0,
        color: '#4a5568',
      });
    }
  }

  const w = 540;
  const h = 960;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const cam = createCamera({ x: 0, y: 2.5, z: 0, pitch: -8, fov: 62 });

  // Warmup 1 frame
  renderScene3D(ctx, scene, cam, w, h, 0);

  const frames = 5;
  const start = process.hrtime.bigint();
  for (let f = 0; f < frames; f++) {
    renderScene3D(ctx, scene, cam, w, h, f * 0.033);
  }
  const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
  const avgMs = elapsedMs / frames;
  t.diagnostic(`300-box grid @ 540x960 avg: ${avgMs.toFixed(2)} ms/frame`);
  assert.ok(avgMs < 300, `expected < 300 ms/frame, got ${avgMs.toFixed(2)} ms/frame`);
});

test('12. card renders non-blank, deterministically, supports mutation, and preserves canvas state', () => {
  const art = createCanvas(128, 128);
  const actx = art.getContext('2d');
  actx.fillStyle = '#33aaee';
  actx.fillRect(16, 16, 96, 96);
  actx.fillStyle = '#ffee44';
  actx.beginPath();
  actx.arc(64, 64, 30, 0, Math.PI * 2);
  actx.fill();

  const scene = createScene3D({ background: '#101216', ambient: 0.9 });
  const card = addCard(scene, {
    points: [
      { x: -1, y: 2, z: 4 },
      { x: 1, y: 2, z: 4 },
      { x: 1, y: 0, z: 4 },
      { x: -1, y: 0, z: 4 },
    ],
    image: art,
  });

  const w = 180;
  const h = 320;
  const c1 = createCanvas(w, h);
  const ctx1 = c1.getContext('2d');
  const c2 = createCanvas(w, h);
  const ctx2 = c2.getContext('2d');

  // Set non-default canvas state before render
  ctx1.fillStyle = '#123456';
  ctx1.strokeStyle = '#654321';
  ctx1.globalAlpha = 0.75;
  ctx1.globalCompositeOperation = 'source-over';
  ctx1.filter = 'contrast(1.1)';
  ctx1.lineWidth = 5.5;
  ctx1.translate(0.25, 0.5);
  const expectedState = {
    fillStyle: ctx1.fillStyle,
    strokeStyle: ctx1.strokeStyle,
    globalAlpha: ctx1.globalAlpha,
    globalCompositeOperation: ctx1.globalCompositeOperation,
    filter: ctx1.filter,
    lineWidth: ctx1.lineWidth,
    transform: ctx1.getTransform(),
  };

  ctx2.globalAlpha = 0.75;
  ctx2.filter = 'contrast(1.1)';
  ctx2.translate(0.25, 0.5);

  const cam = createCamera({ x: 0, y: 1, z: 0 });
  const s1 = renderScene3D(ctx1, scene, cam, w, h, 0);
  renderScene3D(ctx2, scene, cam, w, h, 0);

  assert.ok(s1.drawn > 0);
  assert.equal(ctx1.fillStyle, expectedState.fillStyle);
  assert.equal(ctx1.strokeStyle, expectedState.strokeStyle);
  assert.equal(ctx1.globalAlpha, expectedState.globalAlpha);
  assert.equal(ctx1.globalCompositeOperation, expectedState.globalCompositeOperation);
  assert.equal(ctx1.filter, expectedState.filter);
  assert.equal(ctx1.lineWidth, expectedState.lineWidth);
  const gotT = ctx1.getTransform();
  assert.equal(gotT.a, expectedState.transform.a);
  assert.equal(gotT.b, expectedState.transform.b);
  assert.equal(gotT.c, expectedState.transform.c);
  assert.equal(gotT.d, expectedState.transform.d);
  assert.equal(gotT.e, expectedState.transform.e);
  assert.equal(gotT.f, expectedState.transform.f);

  const img1 = ctx1.getImageData(0, 0, w, h).data;
  const img2 = ctx2.getImageData(0, 0, w, h).data;
  assert.ok(rgbVariance(img1) > 20, 'card render should be non-blank');
  assert.equal(Buffer.compare(Buffer.from(img1), Buffer.from(img2)), 0, 'card render must be deterministic');

  // Mutate alpha and visible
  card.visible = false;
  ctx2.globalAlpha = 1;
  ctx2.filter = 'none';
  ctx2.setTransform(1, 0, 0, 1, 0, 0);
  renderScene3D(ctx2, scene, cam, w, h, 0);
  const [hr, hg, hb] = pixelAt(ctx2, w / 2, h / 2);
  assert.ok(hr < 30 && hg < 30 && hb < 30, 'hidden card should show background');

  card.visible = true;
  card.alpha = 0.25;
  card.points = [
    { x: -1, y: 2, z: 3 },
    { x: 1, y: 2, z: 3 },
    { x: 1, y: 0, z: 3 },
    { x: -1, y: 0, z: 3 },
  ];
  renderScene3D(ctx2, scene, cam, w, h, 0);
  const [ar, ag, ab] = pixelAt(ctx2, w / 2, h / 2);
  assert.ok(ar > hr && ag > hg, 'visible card with alpha should blend over background');
});

test('13. circle-on-transparency card over red background leaves corner pixels red', () => {
  const art = createCanvas(128, 128);
  const actx = art.getContext('2d');
  actx.fillStyle = '#00aa44';
  actx.beginPath();
  actx.arc(64, 64, 34, 0, Math.PI * 2);
  actx.fill();

  const scene = createScene3D({ background: '#dd1111', ambient: 1.0 });
  addCard(scene, {
    points: [
      { x: -1, y: 2, z: 3 },
      { x: 1, y: 2, z: 3 },
      { x: 1, y: 0, z: 3 },
      { x: -1, y: 0, z: 3 },
    ],
    image: art,
    lit: false,
  });

  const w = 180;
  const h = 320;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const cam = createCamera({ x: 0, y: 1, z: 0 });
  renderScene3D(ctx, scene, cam, w, h, 0);

  // Center is green circle
  const [cr, cg, cb] = pixelAt(ctx, w / 2, h / 2);
  assert.ok(cg > 120 && cg > cr * 2, `expected green center, got (${cr},${cg},${cb})`);

  // Inside card quad corner (projected near top-left of card: (-0.85, 1.85, 3))
  const tl = project(cam, { x: -0.85, y: 1.85, z: 3 }, w, h);
  const [kr, kg, kb] = pixelAt(ctx, tl.x, tl.y);
  assert.ok(kr > 190 && kg < 40 && kb < 40, `expected red transparent corner, got (${kr},${kg},${kb})`);
});

test('14. card behind nearer box is hidden; card in front of box is visible', () => {
  const art = createCanvas(64, 64);
  const actx = art.getContext('2d');
  actx.fillStyle = '#22cc44';
  actx.fillRect(0, 0, 64, 64);

  const w = 160;
  const h = 240;
  const cam = createCamera({ x: 0, y: 1, z: 0 });

  // Card behind blue box
  const sBehind = createScene3D({ background: '#000000', ambient: 1.0 });
  addBox(sBehind, { x: 0, y: 0, z: 3, w: 2, h: 2, d: 0.6, color: '#2244dd' });
  addCard(sBehind, {
    points: [
      { x: -0.6, y: 1.6, z: 6 },
      { x: 0.6, y: 1.6, z: 6 },
      { x: 0.6, y: 0.4, z: 6 },
      { x: -0.6, y: 0.4, z: 6 },
    ],
    image: art,
    lit: false,
  });
  const c1 = createCanvas(w, h);
  renderScene3D(c1.getContext('2d'), sBehind, cam, w, h, 0);
  const [r1, g1, b1] = pixelAt(c1.getContext('2d'), w / 2, h / 2);
  assert.ok(b1 > 180 && b1 > g1 * 2, `expected blue occluding box, got (${r1},${g1},${b1})`);

  // Card in front of blue box
  const sFront = createScene3D({ background: '#000000', ambient: 1.0 });
  addBox(sFront, { x: 0, y: 0, z: 6, w: 3, h: 3, d: 0.6, color: '#2244dd' });
  addCard(sFront, {
    points: [
      { x: -0.6, y: 1.6, z: 3 },
      { x: 0.6, y: 1.6, z: 3 },
      { x: 0.6, y: 0.4, z: 3 },
      { x: -0.6, y: 0.4, z: 3 },
    ],
    image: art,
    lit: false,
  });
  const c2 = createCanvas(w, h);
  renderScene3D(c2.getContext('2d'), sFront, cam, w, h, 0);
  const [r2, g2, b2] = pixelAt(c2.getContext('2d'), w / 2, h / 2);
  assert.ok(g2 > 160 && g2 > b2 * 2, `expected green front card, got (${r2},${g2},${b2})`);
});

test('15. card facing away shows the back colour', () => {
  const art = createCanvas(64, 64);
  const actx = art.getContext('2d');
  actx.fillStyle = '#ff0000';
  actx.fillRect(0, 0, 64, 64);

  const scene = createScene3D({ background: '#000000', ambient: 1.0 });
  // Swapped TL/TR so normal faces +z (away from camera at z=0)
  addCard(scene, {
    points: [
      { x: 1, y: 2, z: 4 },
      { x: -1, y: 2, z: 4 },
      { x: -1, y: 0, z: 4 },
      { x: 1, y: 0, z: 4 },
    ],
    image: art,
    back: '#2266dd',
    lit: false,
  });

  const w = 160;
  const h = 240;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  renderScene3D(ctx, scene, createCamera({ x: 0, y: 1, z: 0 }), w, h, 0);
  const [r, g, b] = pixelAt(ctx, w / 2, h / 2);
  assert.ok(b > 180 && r < 60, `expected back blue colour, got (${r},${g},${b})`);
});

test('16. perf: 40 cards (subdiv 4, 512x512) + 20 boxes < 120 ms/frame at 540x960 (best of 3)', (t) => {
  const scene = createScene3D({
    background: '#08090c',
    fog: { color: '#08090c', near: 2, far: 24 },
    ambient: 0.22,
    lights: [{ type: 'point', x: 0, y: 2.5, z: 4, color: '#ffcc88', intensity: 1.2, range: 9 }],
  });

  const imgs = [];
  for (let k = 0; k < 4; k++) {
    const ic = createCanvas(512, 512);
    const ictx = ic.getContext('2d');
    ictx.fillStyle = k % 2 === 0 ? '#d9c8b4' : '#8b5e3c';
    ictx.beginPath();
    ictx.roundRect(40, 40, 432, 432, 48);
    ictx.fill();
    ictx.fillStyle = '#2a1c15';
    ictx.beginPath();
    ictx.arc(256, 256, 130, 0, Math.PI * 2);
    ictx.fill();
    imgs.push(ic);
  }

  for (let i = 0; i < 20; i++) {
    addBox(scene, {
      x: ((i % 5) - 2) * 1.4,
      y: 0,
      z: 3.5 + Math.floor(i / 5) * 2.2,
      w: 0.5,
      h: 0.8,
      d: 0.5,
      color: '#4a3528',
    });
  }

  for (let i = 0; i < 40; i++) {
    const gx = (i % 8) - 3.5;
    const gz = 3 + Math.floor(i / 8) * 1.8;
    addCard(scene, {
      points: [
        { x: gx * 0.65 - 0.35, y: 1.3, z: gz },
        { x: gx * 0.65 + 0.35, y: 1.3, z: gz },
        { x: gx * 0.65 + 0.35, y: 0.2, z: gz },
        { x: gx * 0.65 - 0.35, y: 0.2, z: gz },
      ],
      image: imgs[i % imgs.length],
      subdiv: 4,
    });
  }

  const w = 540;
  const h = 960;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const cam = createCamera({ x: 0, y: 1.4, z: 0, pitch: -5, fov: 60 });

  let bestMs = Infinity;
  const timings = [];
  for (let run = 0; run < 3; run++) {
    const start = process.hrtime.bigint();
    renderScene3D(ctx, scene, cam, w, h, run * 0.033);
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    timings.push(ms);
    if (ms < bestMs) bestMs = ms;
  }

  const msg = `40 cards (subdiv 4, 512x512) + 20 boxes @ 540x960 best of 3: ${bestMs.toFixed(2)} ms (runs: ${timings.map((v) => v.toFixed(2)).join(', ')} ms)`;
  console.log(msg);
  t.diagnostic(msg);
  assert.ok(bestMs < 120, `expected best of 3 < 120 ms, got ${bestMs.toFixed(2)} ms`);
});
