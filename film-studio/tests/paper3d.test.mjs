import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createCanvas } from '../engine/lib/canvas.mjs';
import {
  createCamera,
  lookAt,
  createScene3D,
  addBox,
  addPlane,
  addCard,
  renderScene3D,
} from '../lib/scene3d.mjs';
import {
  makePaperArt,
  makeSilhouette,
  hingedCard,
  pageTurnPoints,
  groundShadow,
  popEase,
} from '../lib/paper3d.mjs';
import { drawVignette3D, drawGlow } from '../lib/atmos3d.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PAPER3D_PATH = path.resolve(__dirname, '../lib/paper3d.mjs');
const OUT_DIR = path.resolve(__dirname, 'out');
const DEMO_PNG = path.join(OUT_DIR, 'paper3d_demo.png');

function pixelAt(ctx, x, y) {
  const d = ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
  return [d[0], d[1], d[2], d[3]];
}

test('1. hingedCard at angle 0 gives y~0; at pi/2 top y~height; yaw rotates around y', () => {
  const pts0 = hingedCard({ hinge: { x: 1, y: 0, z: 5 }, width: 2, height: 1.5, yaw: 0, angle: 0 });
  assert.equal(pts0.length, 4);
  for (const p of pts0) {
    assert.ok(Math.abs(p.y) < 1e-9, `expected y~0 at angle 0, got ${p.y}`);
  }
  // Lies toward -z at angle 0
  assert.ok(pts0[0].z < pts0[3].z);

  const pts90 = hingedCard({ hinge: { x: 0, y: 0, z: 4 }, width: 2, height: 1.5, yaw: 0, angle: Math.PI / 2 });
  assert.ok(Math.abs(pts90[0].y - 1.5) < 1e-9);
  assert.ok(Math.abs(pts90[1].y - 1.5) < 1e-9);
  assert.ok(Math.abs(pts90[2].y) < 1e-9);
  assert.ok(Math.abs(pts90[3].y) < 1e-9);

  // yaw = pi/2 rotates bottom edge along z instead of x
  const ptsYaw = hingedCard({ hinge: { x: 0, y: 0, z: 0 }, width: 2, height: 1, yaw: Math.PI / 2, angle: Math.PI / 2 });
  assert.ok(Math.abs(ptsYaw[3].x) < 1e-9 && Math.abs(ptsYaw[3].z - 1) < 1e-9);
  assert.ok(Math.abs(ptsYaw[2].x) < 1e-9 && Math.abs(ptsYaw[2].z + 1) < 1e-9);
});

test('2. pageTurnPoints at 0 and pi are mirrored about the spine and curl bends midpoint', () => {
  const spine = { x: 0.25, y: 0.1, z: 1.0 };
  const [in0, out0] = pageTurnPoints({ spine, pageW: 0.4, pageH: 0.6, angle: 0, curl: 0.4 });
  const [inPi, outPi] = pageTurnPoints({ spine, pageW: 0.4, pageH: 0.6, angle: Math.PI, curl: 0.4 });

  // At 0, outer edge is to the right (+x); at pi, mirrored to the left (-x)
  assert.ok(out0[1].x > spine.x);
  assert.ok(outPi[1].x < spine.x);

  for (const [q0, qPi] of [[in0, inPi], [out0, outPi]]) {
    for (let i = 0; i < 4; i++) {
      const dx0 = q0[i].x - spine.x;
      const dxPi = qPi[i].x - spine.x;
      assert.ok(Math.abs(dx0 + dxPi) < 1e-9, `expected mirrored x at idx ${i}: ${dx0} vs ${dxPi}`);
      assert.ok(Math.abs(q0[i].y - spine.y) < 1e-9);
      assert.ok(Math.abs(qPi[i].y - spine.y) < 1e-9);
      assert.ok(Math.abs(q0[i].z - qPi[i].z) < 1e-9);
    }
  }

  // At pi/2 with curl > 0, outer edge bends away from straight vertical
  const [inMid, outMid] = pageTurnPoints({ spine, pageW: 0.4, pageH: 0.6, angle: Math.PI / 2, curl: 0.4 });
  assert.ok(outMid[1].x > inMid[1].x);
});

test('3. groundShadow points have y~groundY and clamp parallel rays', () => {
  const pts = hingedCard({ hinge: { x: 0, y: 0.5, z: 2 }, width: 1, height: 1, angle: Math.PI / 2 });
  const light = { x: -1, y: 2.5, z: 0 };
  const sh = groundShadow(pts, light, 0.5);
  assert.equal(sh.length, 4);
  for (const p of sh) {
    assert.ok(Math.abs(p.y - 0.5005) < 1e-9, `expected y~0.5005, got ${p.y}`);
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z));
  }

  // Parallel ray (point at same y as light) must stay finite and on ground plane
  const parallelPts = [
    { x: -1, y: 2.5, z: 2 },
    { x: 1, y: 2.5, z: 2 },
    { x: 1, y: 0.5, z: 2 },
    { x: -1, y: 0.5, z: 2 },
  ];
  const shPar = groundShadow(parallelPts, light, 0);
  for (const p of shPar) {
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z));
    assert.ok(Math.abs(p.y - 0.0005) < 1e-9);
  }
});

test('4. makePaperArt puts an opaque, near-white ring just outside a drawn circle; makeSilhouette & popEase work', () => {
  const art = makePaperArt((ctx, w, h) => {
    ctx.fillStyle = '#221814';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 40, 0, Math.PI * 2);
    ctx.fill();
  }, { w: 200, h: 200, borderPx: 10, grainSeed: 7 });

  const actx = art.getContext('2d');
  // Center inside circle is dark and opaque
  const [cr, cg, cb, ca] = pixelAt(actx, 100, 100);
  assert.equal(ca, 255);
  assert.ok(cr < 60 && cg < 60 && cb < 60);

  // Ring 5px outside circle (x = 145, y = 100) is opaque and near-white
  const [rr, rg, rb, ra] = pixelAt(actx, 145, 100);
  assert.equal(ra, 255, `expected opaque border ring, got alpha ${ra}`);
  assert.ok(rr > 220 && rg > 220 && rb > 210, `expected near-white border, got (${rr},${rg},${rb})`);

  // Far corner is transparent
  const [, , , fa] = pixelAt(actx, 5, 5);
  assert.equal(fa, 0);

  // Silhouette preserves alpha shape in dark color
  const sil = makeSilhouette(art, 'rgba(10,6,4,0.55)');
  const sctx = sil.getContext('2d');
  const [sr, sg, sb, sa] = pixelAt(sctx, 100, 100);
  assert.ok(sr <= 15 && sg <= 12 && sb <= 10);
  assert.ok(sa > 100 && sa < 180);
  assert.equal(pixelAt(sctx, 5, 5)[3], 0);

  // popEase: 0 before t0, overshoots > 1, 1 after t0+dur
  assert.equal(popEase(0.5, 1.0, 0.8), 0);
  assert.equal(popEase(1.0, 1.0, 0.8), 0);
  assert.ok(popEase(1.5, 1.0, 0.8) > 1.0, 'expected back-out overshoot > 1');
  assert.equal(popEase(2.0, 1.0, 0.8), 1);
});

test('5. paper3d.mjs contains no forbidden non-deterministic globals', () => {
  const src = fs.readFileSync(PAPER3D_PATH, 'utf8');
  for (const forbidden of ['Math.random', 'Date.now', 'performance.now', 'requestAnimationFrame']) {
    assert.equal(src.includes(forbidden), false, `paper3d.mjs must not contain ${forbidden}`);
  }
});

function buildPageTexture(w, h, side = 'left') {
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e7dac2';
  ctx.fillRect(0, 0, w, h);

  // Aged parchment edge shading
  const grad = ctx.createLinearGradient(side === 'left' ? w : 0, 0, side === 'left' ? 0 : w, 0);
  grad.addColorStop(0, 'rgba(70,48,32,0.28)');
  grad.addColorStop(0.18, 'rgba(70,48,32,0.03)');
  grad.addColorStop(0.85, 'rgba(70,48,32,0.0)');
  grad.addColorStop(1, 'rgba(55,36,22,0.18)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Printed frame border & storybook ground hints
  ctx.strokeStyle = 'rgba(78,55,40,0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 16, w - 32, h - 32);

  ctx.strokeStyle = 'rgba(78,55,40,0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(22, 22, w - 44, h - 44);

  // Subtle printed hill path & grass tufts on the page
  ctx.fillStyle = 'rgba(92,76,56,0.22)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.55, w * 0.32, h * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  return c;
}

function makeHouseArt() {
  return makePaperArt((ctx, w, h) => {
    const baseY = h - 18;
    // Main cabin walls
    ctx.fillStyle = '#6b5040';
    ctx.fillRect(48, 96, w - 96, baseY - 96);

    // Timber vertical planks
    ctx.strokeStyle = '#33221a';
    ctx.lineWidth = 2.2;
    for (let x = 62; x < w - 52; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 98);
      ctx.lineTo(x, baseY);
      ctx.stroke();
    }

    // Crooked chimney
    ctx.fillStyle = '#47362e';
    ctx.beginPath();
    ctx.moveTo(w - 84, 52);
    ctx.lineTo(w - 60, 48);
    ctx.lineTo(w - 58, 96);
    ctx.lineTo(w - 82, 96);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Steep pitched roof
    ctx.fillStyle = '#2d2528';
    ctx.beginPath();
    ctx.moveTo(30, 102);
    ctx.lineTo(w * 0.5, 28);
    ctx.lineTo(w - 30, 102);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Warm lit window on left
    ctx.fillStyle = '#e89d45';
    ctx.fillRect(68, 126, 30, 36);
    ctx.strokeRect(68, 126, 30, 36);
    ctx.beginPath();
    ctx.moveTo(83, 126);
    ctx.lineTo(83, 162);
    ctx.moveTo(68, 144);
    ctx.lineTo(98, 144);
    ctx.stroke();

    // Dark shuttered attic window
    ctx.fillStyle = '#1b1416';
    ctx.beginPath();
    ctx.arc(w * 0.5, 76, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Arched door
    ctx.fillStyle = '#2f1e17';
    ctx.beginPath();
    ctx.moveTo(w * 0.58, baseY);
    ctx.lineTo(w * 0.58, 142);
    ctx.arc(w * 0.58 + 18, 142, 18, Math.PI, 0);
    ctx.lineTo(w * 0.58 + 36, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }, { w: 220, h: 240, borderPx: 9, grainSeed: 11 });
}

function makeTreeArt() {
  return makePaperArt((ctx, w, h) => {
    const baseY = h - 18;
    const cx = w * 0.5;

    // Dark foliage patches behind branches
    ctx.fillStyle = '#333b28';
    for (const [fx, fy, fr] of [
      [cx - 34, 88, 30],
      [cx + 38, 96, 28],
      [cx, 62, 34],
      [cx - 16, 114, 24],
    ]) {
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gnarled trunk and roots
    ctx.fillStyle = '#38251c';
    ctx.beginPath();
    ctx.moveTo(cx - 24, baseY);
    ctx.quadraticCurveTo(cx - 10, baseY - 30, cx - 12, 115);
    ctx.lineTo(cx + 12, 115);
    ctx.quadraticCurveTo(cx + 10, baseY - 30, cx + 26, baseY);
    ctx.closePath();
    ctx.fill();

    // Jagged branches
    ctx.strokeStyle = '#261812';
    ctx.lineCap = 'round';
    const branches = [
      [[cx - 4, 130], [cx - 42, 92], [cx - 72, 72], 8],
      [[cx + 4, 125], [cx + 46, 98], [cx + 78, 76], 7],
      [[cx - 2, 116], [cx - 18, 70], [cx - 34, 38], 6],
      [[cx + 2, 112], [cx + 22, 68], [cx + 36, 36], 6],
      [[cx - 42, 92], [cx - 60, 112], [cx - 76, 108], 4],
      [[cx + 46, 98], [cx + 68, 120], [cx + 80, 116], 4],
    ];
    for (const [p0, p1, p2, lw] of branches) {
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
      ctx.stroke();
    }
  }, { w: 220, h: 260, borderPx: 9, grainSeed: 23 });
}

function makeTallFigureArt() {
  return makePaperArt((ctx, w, h) => {
    const cx = w * 0.5;
    const baseY = h - 18;

    // Long coat silhouette
    ctx.fillStyle = '#1b1619';
    ctx.beginPath();
    ctx.moveTo(cx - 20, baseY);
    ctx.lineTo(cx - 14, 116);
    ctx.lineTo(cx - 26, 98);
    ctx.lineTo(cx - 10, 86);
    ctx.lineTo(cx + 10, 86);
    ctx.lineTo(cx + 26, 98);
    ctx.lineTo(cx + 14, 116);
    ctx.lineTo(cx + 20, baseY);
    ctx.closePath();
    ctx.fill();

    // Spindly arms & fingers
    ctx.strokeStyle = '#1b1619';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 22, 98);
    ctx.lineTo(cx - 34, 170);
    ctx.lineTo(cx - 38, 198);
    ctx.moveTo(cx + 22, 98);
    ctx.lineTo(cx + 33, 168);
    ctx.lineTo(cx + 37, 196);
    ctx.stroke();

    // Slightly tilted pale head
    ctx.save();
    ctx.translate(cx + 2, 62);
    ctx.rotate(0.14);
    ctx.fillStyle = '#251e21';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pale mask-like face highlight & pinpoint eyes
    ctx.fillStyle = '#9b8d80';
    ctx.beginPath();
    ctx.ellipse(0, 2, 11, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#120d0e';
    ctx.beginPath();
    ctx.ellipse(-4, -1, 2.6, 3.4, 0, 0, Math.PI * 2);
    ctx.ellipse(4, 0, 2.6, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pinpoint eye glints
    ctx.fillStyle = '#f5ebd6';
    ctx.fillRect(-4.5, -2, 1.5, 1.5);
    ctx.fillRect(3.5, -1, 1.5, 1.5);
    ctx.restore();
  }, { w: 160, h: 300, borderPx: 8, grainSeed: 37 });
}

test('6. visual: render pop-up book demo PNG at 540x960', async () => {
  const lampLight = {
    type: 'point',
    x: -0.42,
    y: 0.48,
    z: -0.14,
    color: '#ffba6b',
    intensity: 1.5,
    range: 2.4,
  };
  const sceneOpts = {
    fog: { color: '#050408', near: 1.6, far: 4.0 },
    ambient: 0.16,
    lights: [
      lampLight,
      { type: 'dir', dir: [-0.35, -0.75, -0.5], color: '#45648a', intensity: 0.34 },
    ],
  };

  // Pass 1: Desk + book cover box + thick page blocks + open page quads
  const baseScene = createScene3D({ background: '#050408', ...sceneOpts });

  // Dark walnut desk planks
  addPlane(baseScene, {
    x: 0,
    y: 0,
    z: 0.35,
    w: 3.0,
    d: 3.0,
    axis: 'y',
    color: '#3c2113',
    stripes: { count: 22, color: '#24120a', width: 0.14 },
    id: 'walnut-desk',
  });

  // Leather book cover box
  addBox(baseScene, {
    x: 0, y: 0, z: 0.08, w: 0.74, h: 0.015, d: 0.50,
    color: '#3f1e16',
    faceColors: { top: '#2b130e', front: '#562b20', left: '#472219', right: '#472219' },
    id: 'book-cover',
  });

  // Thick cream page stack resting on cover
  addBox(baseScene, {
    x: 0, y: 0.015, z: 0.08, w: 0.68, h: 0.010, d: 0.45,
    color: '#c9b99e',
    faceColors: { top: '#dfd2bc', front: '#bfb096', left: '#b2a28a', right: '#b2a28a' },
    id: 'book-pages-block',
  });

  const pageY = 0.026;
  const spine = { x: 0, y: pageY, z: 0.08 };
  const pageW = 0.335;
  const pageH = 0.445;

  // Two open page quads (rendered in a 2nd sub-overlay or directly on baseScene after box)
  const pagesScene = createScene3D({ background: null, ...sceneOpts });
  const leftTex = buildPageTexture(256, 340, 'left');
  const rightTex = buildPageTexture(256, 340, 'right');

  addCard(pagesScene, {
    points: [
      { x: spine.x - pageW, y: pageY, z: spine.z + pageH * 0.5 },
      { x: spine.x, y: pageY, z: spine.z + pageH * 0.5 },
      { x: spine.x, y: pageY, z: spine.z - pageH * 0.5 },
      { x: spine.x - pageW, y: pageY, z: spine.z - pageH * 0.5 },
    ],
    image: leftTex,
    subdiv: 4,
    id: 'open-left-page',
  });
  addCard(pagesScene, {
    points: [
      { x: spine.x, y: pageY, z: spine.z + pageH * 0.5 },
      { x: spine.x + pageW, y: pageY, z: spine.z + pageH * 0.5 },
      { x: spine.x + pageW, y: pageY, z: spine.z - pageH * 0.5 },
      { x: spine.x, y: pageY, z: spine.z - pageH * 0.5 },
    ],
    image: rightTex,
    subdiv: 4,
    id: 'open-right-page',
  });

  // Pass 3: Ground shadows, mid-turn page, and 3 hinged pop-up cards
  const popupScene = createScene3D({ background: null, ...sceneOpts });

  // Mid-turn page rising flush from spine crease
  const turnFull = buildPageTexture(256, 340, 'right');
  const turnInnerCanvas = createCanvas(128, 340);
  turnInnerCanvas.getContext('2d').drawImage(turnFull, 0, 0, 128, 340, 0, 0, 128, 340);
  const turnOuterCanvas = createCanvas(128, 340);
  turnOuterCanvas.getContext('2d').drawImage(turnFull, 128, 0, 128, 340, 0, 0, 128, 340);

  const [turnInnerPts, turnOuterPts] = pageTurnPoints({
    spine: { x: 0.002, y: pageY + 0.001, z: 0.08 },
    pageW: 0.31,
    pageH: 0.43,
    angle: Math.PI * 0.44,
    curl: 0.48,
  });
  addCard(popupScene, { points: turnInnerPts, image: turnInnerCanvas, back: '#e2d4bc', subdiv: 4, id: 'turn-inner' });
  addCard(popupScene, { points: turnOuterPts, image: turnOuterCanvas, back: '#e2d4bc', subdiv: 4, id: 'turn-outer' });

  // Three pop-up paper cutouts + their ground shadows
  const houseArt = makeHouseArt();
  const treeArt = makeTreeArt();
  const figureArt = makeTallFigureArt();

  const housePts = hingedCard({
    hinge: { x: -0.19, y: pageY, z: 0.14 },
    width: 0.21,
    height: 0.23,
    yaw: 0.26,
    angle: Math.PI * 0.47,
  });
  const treePts = hingedCard({
    hinge: { x: 0.23, y: pageY, z: 0.17 },
    width: 0.20,
    height: 0.25,
    yaw: 0.14,
    angle: Math.PI * 0.45,
  });
  const figurePts = hingedCard({
    hinge: { x: -0.09, y: pageY, z: -0.03 },
    width: 0.125,
    height: 0.25,
    yaw: 0.16,
    angle: Math.PI * 0.50,
  });

  const houseSil = makeSilhouette(houseArt, 'rgba(10,6,4,0.58)');
  const treeSil = makeSilhouette(treeArt, 'rgba(10,6,4,0.58)');
  const figureSil = makeSilhouette(figureArt, 'rgba(10,6,4,0.62)');

  addCard(popupScene, {
    points: groundShadow(housePts, lampLight, pageY),
    image: houseSil,
    back: houseSil,
    lit: false,
    subdiv: 3,
    id: 'house-shadow',
  });
  addCard(popupScene, {
    points: groundShadow(treePts, lampLight, pageY),
    image: treeSil,
    back: treeSil,
    lit: false,
    subdiv: 3,
    id: 'tree-shadow',
  });
  addCard(popupScene, {
    points: groundShadow(figurePts, lampLight, pageY),
    image: figureSil,
    back: figureSil,
    lit: false,
    subdiv: 3,
    id: 'figure-shadow',
  });

  addCard(popupScene, { points: housePts, image: houseArt, subdiv: 4, id: 'popup-house' });
  addCard(popupScene, { points: treePts, image: treeArt, subdiv: 4, id: 'popup-tree' });
  addCard(popupScene, { points: figurePts, image: figureArt, subdiv: 4, id: 'popup-figure' });

  const w = 540;
  const h = 960;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const cam = lookAt(
    createCamera({ x: 0.03, y: 0.82, z: -1.12, fov: 46 }),
    { x: 0.0, y: 0.06, z: 0.06 }
  );

  const s1 = renderScene3D(ctx, baseScene, cam, w, h, 0);
  const s2 = renderScene3D(ctx, pagesScene, cam, w, h, 0);
  const s3 = renderScene3D(ctx, popupScene, cam, w, h, 0);
  assert.ok(s1.drawn + s2.drawn + s3.drawn > 40);

  // Soft warm desk lamp bloom in the upper-left corner + night vignette
  drawGlow(ctx, { x: w * 0.08, y: h * 0.14, r: w * 0.45, color: '#ffad52', alpha: 0.22 });
  drawVignette3D(ctx, w, h, { strength: 0.58 });

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const pngBuf = typeof canvas.toBuffer === 'function'
    ? canvas.toBuffer('image/png')
    : await canvas.encode('png');
  fs.writeFileSync(DEMO_PNG, pngBuf);
  assert.ok(fs.statSync(DEMO_PNG).size > 5000);
});
