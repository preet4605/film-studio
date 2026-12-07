#!/usr/bin/env node
/**
 * test_impact.mjs — Unit tests & visual contact sheet for films/root-access/kit/impact.mjs.
 *
 * Usage:
 *   node films/root-access/kit/test_impact.mjs
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '../../lib/canvas.mjs';
import { ensureFontsLoaded, parseHexRgb } from '../core.mjs';
import { PALETTE } from '../palette.mjs';
import {
  IMPACT_MAX_PER_SEC,
  afterimages,
  hitStop,
  impactAllowed,
  impactBurst,
  impactFrame,
  impactShake,
  smear,
  speedLines,
} from '../impact.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(os.tmpdir(), 'film-studio-anime-tests');
const SHEET_PATH = path.join(OUT_DIR, 'impact_sheet.png');

function pixelHash(ctx, w, h) {
  const { data } = ctx.getImageData(0, 0, w, h);
  return crypto.createHash('sha256').update(data).digest('hex');
}

/**
 * Draw a simple Val-inspired test silhouette (hoodie/duster + spiky hair + cyan visor accent)
 * centered around (cx, cy) scaled by `s`.
 */
function drawTestSilhouette(ctx, cx, cy, s = 1, tOffset = 0) {
  const dx = tOffset * 480;
  const x = cx + dx;
  const y = cy;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // Coat / duster trapezoid
  ctx.fillStyle = PALETTE.VAL_DUSTER;
  ctx.beginPath();
  ctx.moveTo(-58, -40);
  ctx.lineTo(58, -40);
  ctx.lineTo(95, 220);
  ctx.lineTo(-95, 220);
  ctx.closePath();
  ctx.fill();

  // Hoodie torso
  ctx.fillStyle = PALETTE.VAL_HOODIE;
  ctx.fillRect(-46, -50, 92, 130);

  // Head
  ctx.fillStyle = PALETTE.SKIN_VAL;
  ctx.beginPath();
  ctx.arc(0, -95, 42, 0, Math.PI * 2);
  ctx.fill();

  // Spiky hair triangles
  ctx.fillStyle = PALETTE.HAIR_BLACK;
  ctx.beginPath();
  ctx.moveTo(-46, -98);
  ctx.lineTo(-56, -155);
  ctx.lineTo(-14, -135);
  ctx.lineTo(4, -172);
  ctx.lineTo(24, -135);
  ctx.lineTo(58, -152);
  ctx.lineTo(44, -95);
  ctx.closePath();
  ctx.fill();

  // Cyan visor / root-code rim
  ctx.fillStyle = PALETTE.ROOT_CYAN;
  ctx.fillRect(-26, -104, 52, 10);

  ctx.restore();
}

function drawTestSubject(w, h) {
  const sub = createCanvas(w, h);
  const sctx = sub.getContext('2d');
  drawTestSilhouette(sctx, w * 0.5, h * 0.52, Math.min(w, h) / 460);
  return sub;
}

function drawTestScene(ctx, w, h) {
  // Atmospheric dark background + bright rim spotlight so ink/invert contrast is clear
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, PALETTE.RAIN_LIGHT);
  grad.addColorStop(0.55, PALETTE.RAIN_MID);
  grad.addColorStop(1, PALETTE.RAIN_BG);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Bright backdrop glow behind silhouette
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.45, w * 0.48);
  glow.addColorStop(0, PALETTE.SYSTEM_WHITE);
  glow.addColorStop(0.55, PALETTE.ROOT_CYAN_DIM);
  glow.addColorStop(1, 'rgba(14, 22, 38, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  drawTestSilhouette(ctx, w * 0.5, h * 0.52, Math.min(w, h) / 460);
}

// ---------------------------------------------------------------------------
// 1. Determinism tests
// ---------------------------------------------------------------------------
function testDeterminism() {
  const W = 270;
  const H = 480;

  const renderComposite = () => {
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d');
    drawTestScene(ctx, W, H);
    speedLines(ctx, W, H, {
      mode: 'focus',
      focus: { x: W * 0.5, y: H * 0.45 },
      innerRadius: 70,
      count: 36,
      frame: 5,
      seed: 42,
    });
    afterimages(ctx, (octx, tOff) => drawTestSilhouette(octx, W * 0.5, H * 0.52, 0.6, tOff), {
      count: 3,
      spacingFrames: 2,
      rainbow: true,
    });
    impactBurst(ctx, {
      x: W * 0.5,
      y: H * 0.45,
      radius: 90,
      color: PALETTE.ROOT_CYAN,
      frame: 12,
      at: 10,
      seed: 77,
    });
    return pixelHash(ctx, W, H);
  };

  const h1 = renderComposite();
  const h2 = renderComposite();
  assert.equal(h1, h2, 'Composite render with same inputs must yield identical pixel hash');

  // Also check impactFrame('ink') determinism
  const renderInk = () => {
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d');
    drawTestScene(ctx, W, H);
    impactFrame(ctx, W, H, { style: 'ink', focus: { x: W * 0.5, y: H * 0.45 }, frame: 3, seed: 99 });
    return pixelHash(ctx, W, H);
  };
  assert.equal(renderInk(), renderInk(), 'impactFrame("ink") must be deterministic');

  // Check smear determinism
  const renderSmear = () => {
    const src = createCanvas(W, H);
    drawTestSilhouette(src.getContext('2d'), W * 0.5, H * 0.52, 0.6);
    const dst = createCanvas(W, H);
    smear(dst.getContext('2d'), src, {
      from: { x: 0, y: 0 },
      to: { x: 60, y: -12 },
      strength: 1,
      frame: 4,
    });
    return pixelHash(dst.getContext('2d'), W, H);
  };
  assert.equal(renderSmear(), renderSmear(), 'smear() must be deterministic');
}

// ---------------------------------------------------------------------------
// 2. impactShake bounds
// ---------------------------------------------------------------------------
function testImpactShake() {
  const opts = { at: 20, ampPx: 24, decayFrames: 10, freqHz: 18, seed: 123 };

  for (let f = 0; f < 20; f++) {
    const s = impactShake(f, opts);
    assert.deepEqual(s, { x: 0, y: 0, rot: 0 }, `impactShake must be 0 before at (frame ${f})`);
  }

  const onHit = impactShake(20, opts);
  assert.ok(
    Math.hypot(onHit.x, onHit.y) > 0,
    'impactShake must land with non-zero kick on hit frame at',
  );

  for (let f = 30; f <= 45; f++) {
    const s = impactShake(f, opts);
    assert.deepEqual(s, { x: 0, y: 0, rot: 0 }, `impactShake must be 0 after decay (frame ${f})`);
  }
}

// ---------------------------------------------------------------------------
// 3. hitStop exact hold count
// ---------------------------------------------------------------------------
function testHitStop() {
  const at = 10;
  const hold = 4;

  assert.equal(hitStop(8, { at, hold }), 8);
  assert.equal(hitStop(9, { at, hold }), 9);

  let heldCount = 0;
  for (let f = 0; f <= 20; f++) {
    const out = hitStop(f, { at, hold });
    if (out === at) heldCount++;
  }
  assert.equal(heldCount, hold, `hitStop must hold frame ${at} for exactly ${hold} frames`);

  assert.equal(hitStop(10, { at, hold }), 10);
  assert.equal(hitStop(13, { at, hold }), 10);
  assert.equal(hitStop(14, { at, hold }), 11);
  assert.equal(hitStop(15, { at, hold }), 12);
}

// ---------------------------------------------------------------------------
// 4. impactAllowed photosensitivity guard
// ---------------------------------------------------------------------------
function testImpactAllowed() {
  assert.equal(IMPACT_MAX_PER_SEC, 3);
  assert.equal(impactAllowed([], 0, 30), true);
  assert.equal(impactAllowed([0, 10], 20, 30), true);
  assert.equal(impactAllowed([0, 10, 20], 25, 30), false, '4th impact within 30 frames must be blocked');
  assert.equal(impactAllowed([0, 10, 20], 29, 30), false, '4th impact at frame 29 (within 30f) must be blocked');
  assert.equal(impactAllowed([0, 10, 20], 30, 30), true, 'frame 30 starts a new 30-frame window with only 2 prior');
}

// ---------------------------------------------------------------------------
// 5. impactFrame('invert') is an INK-only alias (no colour invert)
// ---------------------------------------------------------------------------
function testImpactFrameInvert() {
  const c = createCanvas(4, 4);
  const ctx = c.getContext('2d');
  ctx.fillStyle = PALETTE.PURE_WHITE;
  ctx.fillRect(0, 0, 4, 4);

  // 'invert' is a legacy alias of 'ink': output must be pure INK/WHITE, never a channel-inverted colour.
  const c2 = createCanvas(4, 4);
  const x2 = c2.getContext('2d');
  x2.fillStyle = PALETTE.ROOT_CYAN;
  x2.fillRect(0, 0, 4, 4);
  impactFrame(x2, 4, 4, { style: 'invert' });
  const { data } = x2.getImageData(0, 0, 4, 4);
  for (let i = 0; i < data.length; i += 4) {
    const ink = data[i] < 20 && data[i + 1] < 20 && data[i + 2] < 30;
    const white = data[i] > 235 && data[i + 1] > 235 && data[i + 2] > 235;
    assert.ok(ink || white, 'impact frame pixel must be ink or white (never a colour invert)');
    assert.equal(data[i + 3], 255, 'Alpha channel must remain 255');
  }
}

// ---------------------------------------------------------------------------
// 5b. impactFrame('ink') subject-mask, fallback & 1080x1920 timing
// ---------------------------------------------------------------------------
function testImpactFrameInk() {
  const W = 360;
  const H = 640;
  const [inkR, inkG, inkB] = parseHexRgb(PALETTE.INK_BLACK);

  // 1) Subject-mask path
  const subject = drawTestSubject(W, H);
  const subData = subject.getContext('2d').getImageData(0, 0, W, H).data;
  const cSub = createCanvas(W, H);
  const ctxSub = cSub.getContext('2d');
  drawTestScene(ctxSub, W, H);
  impactFrame(ctxSub, W, H, {
    style: 'ink',
    subject,
    focus: { x: W * 0.5, y: H * 0.45 },
    frame: 2,
    seed: 11,
  });

  const outSub = ctxSub.getImageData(0, 0, W, H).data;
  let fgTotal = 0;
  let fgInk = 0;
  let bgTotal = 0;
  let bgWhite = 0;
  for (let i = 0; i < outSub.length; i += 4) {
    const sa = subData[i + 3];
    if (sa > 127) {
      fgTotal++;
      if (outSub[i] === inkR && outSub[i + 1] === inkG && outSub[i + 2] === inkB) {
        fgInk++;
      }
    } else if (sa === 0) {
      bgTotal++;
      if (outSub[i] >= 245 && outSub[i + 1] >= 245 && outSub[i + 2] >= 245) {
        bgWhite++;
      }
    }
  }
  const fgInkPct = (fgInk / fgTotal) * 100;
  const bgWhitePct = (bgWhite / bgTotal) * 100;
  assert.ok(fgInkPct >= 90, `Subject pixels (alpha > 0.5) must be >= 90% INK_BLACK, got ${fgInkPct.toFixed(1)}%`);
  assert.ok(bgWhitePct >= 70, `Background pixels (alpha == 0) must be >= 70% PURE_WHITE, got ${bgWhitePct.toFixed(1)}%`);

  // 2) No-subject fallback path
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  drawTestScene(ctx, W, H);
  impactFrame(ctx, W, H, { style: 'ink', focus: { x: W * 0.5, y: H * 0.45 }, frame: 2, seed: 11 });

  const { data } = ctx.getImageData(0, 0, W, H);
  const scale = Math.min(W, H) / 460;
  const figX = Math.floor(W * 0.5);
  // Lower coat/duster torso center (local y = +140 in drawTestSilhouette)
  const figY = Math.floor(H * 0.52 + 140 * scale);
  const figIdx = (figY * W + figX) * 4;
  const cornerIdx = (2 * W + 2) * 4;
  const differs =
    data[figIdx] !== data[cornerIdx] ||
    data[figIdx + 1] !== data[cornerIdx + 1] ||
    data[figIdx + 2] !== data[cornerIdx + 2];
  assert.ok(
    differs,
    `Fallback figure torso (${figX},${figY}) must differ in colour from background corner (2,2)`,
  );

  // 3) Timing check at 1080x1920 (subject path)
  const fullW = 1080;
  const fullH = 1920;
  const fullSubject = drawTestSubject(fullW, fullH);
  const fullCanvas = createCanvas(fullW, fullH);
  const fullCtx = fullCanvas.getContext('2d');
  drawTestScene(fullCtx, fullW, fullH);
  const t0 = performance.now();
  impactFrame(fullCtx, fullW, fullH, {
    style: 'ink',
    subject: fullSubject,
    focus: { x: fullW * 0.5, y: fullH * 0.45 },
    frame: 2,
    seed: 11,
  });
  const elapsedMs = performance.now() - t0;
  console.log(
    `impactFrame('ink') 1080x1920 timing: ${elapsedMs.toFixed(1)} ms (fgInk=${fgInkPct.toFixed(1)}%, bgWhite=${bgWhitePct.toFixed(1)}%)`,
  );
  assert.ok(elapsedMs < 150, `impactFrame('ink') at 1080x1920 must be under 150 ms, got ${elapsedMs.toFixed(1)} ms`);
}

// ---------------------------------------------------------------------------
// 6. Contact sheet (6 panels over test silhouette)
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
  sctx.fillText('ROOT ACCESS — HIT Kit Contact Sheet (impact.mjs)', pad, 38);

  const panels = [
    {
      label: '1. impactFrame: ink (subject)',
      draw: (ctx, w, h) => {
        drawTestScene(ctx, w, h);
        const subject = drawTestSubject(w, h);
        impactFrame(ctx, w, h, {
          style: 'ink',
          subject,
          focus: { x: w * 0.5, y: h * 0.45 },
          frame: 2,
          seed: 11,
        });
      },
    },
    {
      label: '2. impactFrame: invert',
      draw: (ctx, w, h) => {
        drawTestScene(ctx, w, h);
        impactFrame(ctx, w, h, { style: 'invert', focus: { x: w * 0.5, y: h * 0.45 }, frame: 2, seed: 11 });
      },
    },
    {
      label: '3. speedLines: focus',
      draw: (ctx, w, h) => {
        drawTestScene(ctx, w, h);
        speedLines(ctx, w, h, {
          mode: 'focus',
          focus: { x: w * 0.5, y: h * 0.46 },
          innerRadius: 115,
          count: 56,
          color: PALETTE.PURE_WHITE,
          alpha: 0.9,
          frame: 4,
          seed: 22,
        });
      },
    },
    {
      label: '4. speedLines: parallel',
      draw: (ctx, w, h) => {
        drawTestScene(ctx, w, h);
        speedLines(ctx, w, h, {
          mode: 'parallel',
          angle: -0.22,
          count: 48,
          color: PALETTE.ROOT_CYAN_PALE,
          alpha: 0.78,
          frame: 6,
          seed: 33,
        });
      },
    },
    {
      label: '5. afterimages (rainbow)',
      draw: (ctx, w, h) => {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, PALETTE.RAIN_LIGHT);
        grad.addColorStop(1, PALETTE.RAIN_BG);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        afterimages(
          ctx,
          (octx, tOff) => drawTestSilhouette(octx, w * 0.56, h * 0.52, 0.78, tOff),
          { count: 5, spacingFrames: 2, alphaFalloff: 0.68, rainbow: true },
        );
        drawTestSilhouette(ctx, w * 0.56, h * 0.52, 0.78, 0);
      },
    },
    {
      label: '6. impactBurst (dt=2)',
      draw: (ctx, w, h) => {
        drawTestScene(ctx, w, h);
        impactBurst(ctx, {
          x: w * 0.5,
          y: h * 0.46,
          radius: 150,
          color: PALETTE.ROOT_CYAN,
          frame: 12,
          at: 10,
          seed: 55,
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
testImpactShake();
testHitStop();
testImpactAllowed();
testImpactFrameInvert();
testImpactFrameInk();
renderContactSheet(SHEET_PATH);

console.log('test_impact.mjs: ALL TESTS PASSED');
console.log(`Contact sheet saved to: ${SHEET_PATH}`);
