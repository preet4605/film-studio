#!/usr/bin/env node
/**
 * test_physics.mjs — Unit tests & visual contact sheet for films/root-access/kit/physics.mjs.
 *
 * Usage:
 *   node films/root-access/kit/test_physics.mjs
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '../../lib/canvas.mjs';
import { ensureFontsLoaded } from '../core.mjs';
import { PALETTE } from '../palette.mjs';
import {
  chainPose,
  cloth,
  debris,
  drawCloth,
  drawRainOnBody,
  drawStrand,
  dustFall,
  rainDeflect,
  ripples,
  splash,
  wind,
} from '../physics.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(os.tmpdir(), 'film-studio-anime-tests');
const SHEET_PATH = path.join(OUT_DIR, 'physics_sheet.png');

function pixelHash(ctx, w, h) {
  const { data } = ctx.getImageData(0, 0, w, h);
  return crypto.createHash('sha256').update(data).digest('hex');
}

function drawDarkBackdrop(ctx, w, h) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, PALETTE.RAIN_LIGHT);
  grad.addColorStop(1, PALETTE.RAIN_BG);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

// ---------------------------------------------------------------------------
// 1. Determinism tests
// ---------------------------------------------------------------------------
function testDeterminism() {
  const W = 270;
  const H = 480;

  const hashSplash = () => {
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d');
    drawDarkBackdrop(ctx, W, H);
    splash(ctx, { x: 135, y: 360, frame: 15, at: 10, size: 1.2, seed: 42 });
    return pixelHash(ctx, W, H);
  };
  assert.equal(hashSplash(), hashSplash(), 'splash must be deterministic');

  const hashDust = () => {
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d');
    drawDarkBackdrop(ctx, W, H);
    dustFall(ctx, W, H, { frame: 25, at: 5, intensity: 1.3, seed: 99, sourceY: 10 });
    return pixelHash(ctx, W, H);
  };
  assert.equal(hashDust(), hashDust(), 'dustFall must be deterministic');

  const hashDebris = () => {
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d');
    drawDarkBackdrop(ctx, W, H);
    debris(ctx, { x: 135, y: 240, frame: 20, at: 10, count: 14, speed: 1.1, seed: 77, floorY: 400 });
    return pixelHash(ctx, W, H);
  };
  assert.equal(hashDebris(), hashDebris(), 'debris must be deterministic');

  const hashCloth = () => {
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d');
    drawDarkBackdrop(ctx, W, H);
    const grid = cloth(1.25, {
      topLeft: { x: 75, y: 80 },
      width: 120,
      height: 220,
      cols: 6,
      rows: 8,
      wind: { dir: 0.1, strength: 1.4, gustSeed: 12 },
      seed: 12,
    });
    drawCloth(ctx, grid, { fill: PALETTE.VAL_DUSTER, shade: PALETTE.VAL_DUSTER_SHADOW });
    return pixelHash(ctx, W, H);
  };
  assert.equal(hashCloth(), hashCloth(), 'drawCloth must be deterministic');
}

// ---------------------------------------------------------------------------
// 2. chainPose geometry & physics tests
// ---------------------------------------------------------------------------
function testChainPose() {
  const segLen = 20;
  const segments = 8;

  // Still anchor, no wind -> hangs straight down below anchor.
  const rest = chainPose(1.0, {
    anchor: { x: 200, y: 100 },
    segments,
    segLen,
    gravity: 1,
    seed: 5,
  });
  assert.equal(rest.length, segments + 1);
  for (let i = 1; i < rest.length; i++) {
    const d = Math.hypot(rest[i].x - rest[i - 1].x, rest[i].y - rest[i - 1].y);
    assert.ok(
      Math.abs(d - segLen) <= segLen * 0.1,
      `Segment ${i} length ${d} must be within 10% of ${segLen}`,
    );
  }
  const restTip = rest[rest.length - 1];
  assert.ok(restTip.y > 100, 'Tip must settle below anchor under gravity');
  assert.ok(Math.abs(restTip.x - 200) < 1e-3, 'Still tip must align vertically with anchor');

  // Anchor moving right -> tip lags left of anchor.
  const moveRight = (t) => ({ x: 100 + 360 * t, y: 100 });
  const moving = chainPose(0.5, {
    anchorMotion: moveRight,
    segments,
    segLen,
    stiffness: 0.5,
    damping: 0.35,
    gravity: 1,
    seed: 5,
  });
  for (let i = 1; i < moving.length; i++) {
    const d = Math.hypot(moving[i].x - moving[i - 1].x, moving[i].y - moving[i - 1].y);
    assert.ok(
      Math.abs(d - segLen) <= segLen * 0.1,
      `Moving segment ${i} length ${d} must be within 10% of ${segLen}`,
    );
  }
  const anchorAtHalf = moveRight(0.5);
  const movingTip = moving[moving.length - 1];
  assert.ok(
    movingTip.x < anchorAtHalf.x,
    `Moving right: tip.x (${movingTip.x}) must lag left of anchor.x (${anchorAtHalf.x})`,
  );
}

// ---------------------------------------------------------------------------
// 3. Order independence test
// ---------------------------------------------------------------------------
function testOrderIndependence() {
  const W = 270;
  const H = 480;
  const motion = (t) => ({ x: 135 + Math.sin(t * 4) * 55, y: 100 });

  const renderAtFrame = (f) => {
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d');
    drawDarkBackdrop(ctx, W, H);
    const pts = chainPose(f / 30, {
      anchorMotion: motion,
      segments: 8,
      segLen: 22,
      wind: { dir: 0.2, strength: 1.1, gustSeed: 3 },
      seed: 3,
    });
    drawStrand(ctx, pts, { widthStart: 16, widthEnd: 3, color: PALETTE.HAIR_BLACK });
    splash(ctx, { x: 135, y: 400, frame: f, at: 32, size: 1, seed: 8 });
    debris(ctx, { x: 135, y: 260, frame: f, at: 30, count: 12, seed: 9, floorY: 420 });
    return pixelHash(ctx, W, H);
  };

  const direct40 = renderAtFrame(40);
  for (let f = 0; f <= 40; f++) {
    renderAtFrame(f);
  }
  const sequential40 = renderAtFrame(40);
  assert.equal(direct40, sequential40, 'Frame 40 direct must equal frame 40 after sequential 0..40');
}

// ---------------------------------------------------------------------------
// 4. Before-`at` and after-end no-op tests
// ---------------------------------------------------------------------------
function testTemporalBounds() {
  const W = 180;
  const H = 240;

  const blankHash = () => {
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d');
    drawDarkBackdrop(ctx, W, H);
    return { c, ctx, h: pixelHash(ctx, W, H) };
  };

  // Before `at`
  {
    const { ctx, h } = blankHash();
    splash(ctx, { x: 90, y: 180, frame: 9, at: 10, seed: 1 });
    assert.equal(pixelHash(ctx, W, H), h, 'splash must draw nothing before at');
  }
  {
    const { ctx, h } = blankHash();
    debris(ctx, { x: 90, y: 120, frame: 9, at: 10, seed: 1 });
    assert.equal(pixelHash(ctx, W, H), h, 'debris must draw nothing before at');
  }
  {
    const { ctx, h } = blankHash();
    dustFall(ctx, W, H, { frame: 9, at: 10, seed: 1 });
    assert.equal(pixelHash(ctx, W, H), h, 'dustFall must draw nothing before at');
  }

  // Splash after end (18 frames)
  {
    const { ctx, h } = blankHash();
    splash(ctx, { x: 90, y: 180, frame: 28, at: 10, seed: 1 });
    assert.equal(pixelHash(ctx, W, H), h, 'splash must draw nothing after it ends (at + 18)');
  }
}

// ---------------------------------------------------------------------------
// 5. Performance tests
// ---------------------------------------------------------------------------
function testPerformance() {
  const motion = (t) => ({ x: 540 + Math.sin(t * 5) * 90, y: 400 });
  const iters = 200;
  const t0 = performance.now();
  for (let i = 0; i < iters; i++) {
    chainPose(i * 0.033, {
      anchorMotion: motion,
      segments: 8,
      segLen: 22,
      wind: { dir: 0.2, strength: 1.2, gustSeed: 7 },
      seed: 7,
    });
  }
  const avgChainMs = (performance.now() - t0) / iters;
  assert.ok(avgChainMs < 2, `chainPose(8 segs) avg ${avgChainMs.toFixed(3)} ms must be < 2 ms`);

  const c = createCanvas(1080, 1920);
  const ctx = c.getContext('2d');
  // Warm up JIT once
  dustFall(ctx, 1080, 1920, { frame: 20, at: 0, intensity: 1, seed: 11 });
  const t1 = performance.now();
  dustFall(ctx, 1080, 1920, { frame: 25, at: 0, intensity: 1, seed: 11 });
  const dustMs = performance.now() - t1;
  assert.ok(dustMs < 30, `1080x1920 dustFall took ${dustMs.toFixed(2)} ms, must be < 30 ms`);
}

// ---------------------------------------------------------------------------
// 6. Bonus sanity check for wind & rainDeflect
// ---------------------------------------------------------------------------
function testWindAndRain() {
  assert.deepEqual(wind(1.0, { strength: 0 }), { x: 0, y: 0 });
  const body = { x: 100, y: 200, rx: 40, ry: 30 };
  const miss = rainDeflect(200, 200, body);
  assert.equal(miss.hit, false);
  const hit = rainDeflect(100, 190, body);
  assert.equal(hit.hit, true);
  assert.ok(hit.splashY <= body.y, 'splashY must lie on top edge of body ellipse');
}

// ---------------------------------------------------------------------------
// 7. Contact sheet (6 labelled panels)
// ---------------------------------------------------------------------------
function renderContactSheet(outPath) {
  ensureFontsLoaded();
  const pw = 360;
  const ph = 640;
  const cols = 3;
  const rows = 2;
  const pad = 16;
  const headerH = 56;
  const labelH = 34;

  const sheetW = cols * pw + (cols + 1) * pad;
  const sheetH = headerH + rows * (ph + labelH) + (rows + 1) * pad;

  const sheet = createCanvas(sheetW, sheetH);
  const sctx = sheet.getContext('2d');
  sctx.fillStyle = PALETTE.INK_BLACK;
  sctx.fillRect(0, 0, sheetW, sheetH);

  sctx.fillStyle = PALETTE.SYSTEM_WHITE;
  sctx.font = 'bold 24px "Noto Sans"';
  sctx.fillText('ROOT ACCESS — PHYSICS Kit Contact Sheet (physics.mjs)', pad, 38);

  const panels = [
    {
      label: '1. Hair strand (5-frame head turn)',
      draw: (ctx, w, h) => {
        drawDarkBackdrop(ctx, w, h);
        const headTurn = (t) => {
          const u = Math.min(1, Math.max(0, (t - 0.1) / 0.45));
          const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          return { x: w * 0.25 + ease * w * 0.48, y: h * 0.34 };
        };
        const frames = [4, 7, 10, 13, 17];
        frames.forEach((f, idx) => {
          const t = f / 30;
          const anc = headTurn(t);
          const pts = chainPose(t, {
            anchorMotion: headTurn,
            segments: 8,
            segLen: 26,
            stiffness: 0.45,
            damping: 0.3,
            seed: 4,
          });
          ctx.save();
          ctx.globalAlpha = 0.28 + (idx / (frames.length - 1)) * 0.72;
          ctx.fillStyle = PALETTE.SKIN_VAL;
          ctx.beginPath();
          ctx.arc(anc.x, anc.y, 14, 0, Math.PI * 2);
          ctx.fill();
          drawStrand(ctx, pts, {
            widthStart: 20,
            widthEnd: 3,
            color: PALETTE.HAIR_BLACK,
            outline: PALETTE.ROOT_CYAN_PALE,
          });
          ctx.restore();
        });
      },
    },
    {
      label: '2. Cloth panel in wind',
      draw: (ctx, w, h) => {
        drawDarkBackdrop(ctx, w, h);
        const grid = cloth(1.4, {
          topLeft: { x: w * 0.16, y: h * 0.16 },
          width: 170,
          height: 360,
          cols: 7,
          rows: 10,
          wind: { dir: 0.12, strength: 1.7, gustSeed: 19 },
          seed: 19,
        });
        drawCloth(ctx, grid);
      },
    },
    {
      label: '3. Splash sequence (dt=2,6,11)',
      draw: (ctx, w, h) => {
        drawDarkBackdrop(ctx, w, h);
        ctx.fillStyle = PALETTE.RAIN_MID;
        ctx.fillRect(0, h * 0.72, w, h * 0.28);
        splash(ctx, { x: w * 0.22, y: h * 0.8, frame: 12, at: 10, size: 0.85, seed: 3 });
        splash(ctx, { x: w * 0.5, y: h * 0.78, frame: 16, at: 10, size: 1.05, seed: 3 });
        splash(ctx, { x: w * 0.78, y: h * 0.82, frame: 21, at: 10, size: 0.9, seed: 3 });
        drawRainOnBody(ctx, { x: w * 0.5, y: h * 0.42, rx: 65, ry: 45 }, { frame: 16, seed: 5, rate: 1.5 });
      },
    },
    {
      label: '4. Puddle ripples',
      draw: (ctx, w, h) => {
        drawDarkBackdrop(ctx, w, h);
        ripples(ctx, { x: w * 0.35, y: h * 0.42, frame: 14, at: 6, count: 3, seed: 11, size: 1.1 });
        ripples(ctx, { x: w * 0.65, y: h * 0.65, frame: 18, at: 8, count: 4, seed: 22, size: 1.4 });
        ripples(ctx, { x: w * 0.45, y: h * 0.78, frame: 12, at: 10, count: 3, seed: 33, size: 0.8 });
      },
    },
    {
      label: '5. Ceiling dust & chips',
      draw: (ctx, w, h) => {
        drawDarkBackdrop(ctx, w, h);
        ctx.fillStyle = PALETTE.SHOP_STEEL;
        ctx.fillRect(0, 0, w, 34);
        dustFall(ctx, w, h, { frame: 38, at: 0, intensity: 1.5, seed: 44, sourceY: 34 });
      },
    },
    {
      label: '6. Debris burst + bounce',
      draw: (ctx, w, h) => {
        drawDarkBackdrop(ctx, w, h);
        const floorY = h * 0.78;
        ctx.strokeStyle = PALETTE.SHOP_STEEL_LIGHT;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, floorY);
        ctx.lineTo(w, floorY);
        ctx.stroke();
        debris(ctx, {
          x: w * 0.5,
          y: h * 0.44,
          frame: 22,
          at: 8,
          count: 18,
          speed: 1.05,
          seed: 55,
          colors: [PALETTE.SHOP_STEEL_LIGHT, PALETTE.COPPER_BRIGHT, PALETTE.HEAT_AMBER, PALETTE.SHOP_STEEL],
          floorY,
        });
      },
    },
  ];

  panels.forEach((p, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = pad + col * (pw + pad);
    const y = headerH + pad + row * (ph + labelH + pad);

    const panelCanvas = createCanvas(pw, ph);
    const pctx = panelCanvas.getContext('2d');
    p.draw(pctx, pw, ph);

    sctx.drawImage(panelCanvas, x, y);
    sctx.strokeStyle = PALETTE.SHOP_STEEL_LIGHT;
    sctx.lineWidth = 2;
    sctx.strokeRect(x, y, pw, ph);

    sctx.fillStyle = PALETTE.ROOT_CYAN_PALE;
    sctx.font = 'bold 16px "Noto Sans"';
    sctx.fillText(p.label, x + 4, y + ph + 23);
  });

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, sheet.toBuffer('image/png'));
}

// ---------------------------------------------------------------------------
// Run all tests
// ---------------------------------------------------------------------------
testDeterminism();
testChainPose();
testOrderIndependence();
testTemporalBounds();
testPerformance();
testWindAndRain();
renderContactSheet(SHEET_PATH);

console.log('test_physics: ALL TESTS PASSED');
console.log(`Contact sheet saved to: ${SHEET_PATH}`);
