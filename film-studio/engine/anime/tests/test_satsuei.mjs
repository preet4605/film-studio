#!/usr/bin/env node
/**
 * test_satsuei.mjs — Unit, determinism, performance, and visual contact-sheet test for satsuei.mjs.
 *
 * Usage:
 *   node films/root-access/kit/test_satsuei.mjs
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '../../lib/canvas.mjs';
import { ensureFontsLoaded, cel, drawSafeText } from '../core.mjs';
import { PALETTE } from '../palette.mjs';
import {
  SATSUEI_PRESETS,
  bloom,
  chromaticAberration,
  depthHaze,
  lensFlare,
  lightLeak,
  satsueiPass,
  shadeLayer,
} from '../satsuei.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(os.tmpdir(), 'film-studio-anime-tests');
const SHEET_PATH = path.join(OUT_DIR, 'satsuei_sheet.png');

function hashCanvas(canvas) {
  const bytes = typeof canvas.data === 'function'
    ? canvas.data()
    : canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

function drawSyntheticAlleyScene(ctx, w, h) {
  const s = w / 1080;

  // Sky & wet alley backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, PALETTE.RAIN_BG);
  bg.addColorStop(0.65, PALETTE.RAIN_MID);
  bg.addColorStop(1, PALETTE.INK_BLACK);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Alley walls
  ctx.fillStyle = PALETTE.RAIN_LIGHT;
  ctx.fillRect(0, 120 * s, 210 * s, 1320 * s);
  ctx.fillRect(870 * s, 140 * s, 210 * s, 1300 * s);

  // Overhead floodlight fixture & cone
  ctx.fillStyle = PALETTE.SYSTEM_WHITE;
  ctx.fillRect(790 * s, 260 * s, 64 * s, 24 * s);
  const cone = ctx.createLinearGradient(822 * s, 284 * s, 680 * s, 1380 * s);
  cone.addColorStop(0, 'rgba(244, 247, 250, 0.28)');
  cone.addColorStop(1, 'rgba(244, 247, 250, 0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(792 * s, 284 * s);
  ctx.lineTo(852 * s, 284 * s);
  ctx.lineTo(1020 * s, 1420 * s);
  ctx.lineTo(440 * s, 1420 * s);
  ctx.closePath();
  ctx.fill();

  // Neon strips (magenta left, cyan right, amber shop sign)
  ctx.fillStyle = PALETTE.NEON_MAGENTA;
  ctx.fillRect(150 * s, 420 * s, 18 * s, 320 * s);
  ctx.fillStyle = PALETTE.ROOT_CYAN;
  ctx.fillRect(885 * s, 480 * s, 16 * s, 280 * s);
  ctx.fillStyle = PALETTE.HEAT_AMBER;
  ctx.fillRect(230 * s, 310 * s, 120 * s, 38 * s);

  // Wet asphalt ground
  ctx.fillStyle = PALETTE.INK_BLACK;
  ctx.fillRect(0, 1380 * s, w, h - 1380 * s);

  // Figure silhouette with 2-kage cel + cyan root lines
  const figurePath = (c) => {
    c.moveTo(455 * s, 650 * s);
    c.lineTo(625 * s, 650 * s);
    c.lineTo(665 * s, 1380 * s);
    c.lineTo(415 * s, 1380 * s);
    c.closePath();
  };
  cel(ctx, { scale: s, light: { key: PALETTE.HEAT_AMBER, keyDir: [-0.65, -0.75], keyIntensity: 0.9, rim: PALETTE.ROOT_CYAN_PALE, rimSide: 'left', rimIntensity: 0.85, fog: 0 } }, figurePath, PALETTE.VAL_DUSTER, PALETTE.VAL_DUSTER_SHADOW, { deep: true });

  // Head + spiky hair silhouette
  ctx.fillStyle = PALETTE.SKIN_VAL;
  ctx.beginPath();
  ctx.arc(540 * s, 580 * s, 56 * s, 0, Math.PI * 2);
  ctx.fill();

  // Cyan root lines on neck & coat
  ctx.strokeStyle = PALETTE.ROOT_CYAN;
  ctx.lineWidth = 4 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(525 * s, 628 * s);
  ctx.lineTo(518 * s, 675 * s);
  ctx.lineTo(492 * s, 740 * s);
  ctx.moveTo(552 * s, 632 * s);
  ctx.lineTo(564 * s, 690 * s);
  ctx.stroke();

  // Bright cyan eye-ring accent
  ctx.fillStyle = PALETTE.PURE_WHITE;
  ctx.beginPath();
  ctx.arc(522 * s, 578 * s, 5 * s, 0, Math.PI * 2);
  ctx.arc(558 * s, 578 * s, 5 * s, 0, Math.PI * 2);
  ctx.fill();
}

// 1. Test bloom brightens around a bright dot, leaves far dark area unchanged
{
  const w = 320;
  const h = 320;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#05070B';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(80, 80, 10, 0, Math.PI * 2);
  ctx.fill();

  const beforeNear = ctx.getImageData(98, 80, 1, 1).data[0];
  const beforeFar = Array.from(ctx.getImageData(280, 280, 1, 1).data);

  bloom(ctx, w, h, { threshold: 0.72, radius: 28, intensity: 0.8 });

  const afterNear = ctx.getImageData(98, 80, 1, 1).data[0];
  const afterFar = Array.from(ctx.getImageData(280, 280, 1, 1).data);

  assert.ok(afterNear > beforeNear, `Expected bloom to brighten near dot (${beforeNear} -> ${afterNear})`);
  assert.deepEqual(afterFar, beforeFar, 'Expected dark area far from dot to remain unchanged');
  console.log(`[PASS] bloom locality: near ${beforeNear} -> ${afterNear}, far unchanged`);
}

// 2. Test chromaticAberration(0 px) is an exact no-op
{
  const w = 240;
  const h = 240;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d');
  drawSyntheticAlleyScene(ctx, w, h);
  const hBefore = hashCanvas(c);
  chromaticAberration(ctx, w, h, { px: 0 });
  const hAfter = hashCanvas(c);
  assert.equal(hAfter, hBefore, 'chromaticAberration with px=0 must be a no-op');

  chromaticAberration(ctx, w, h, { px: 3 });
  const hShifted = hashCanvas(c);
  assert.notEqual(hShifted, hBefore, 'chromaticAberration with px=3 must modify edge pixels');
  console.log('[PASS] chromaticAberration(px=0) is a no-op; px=3 shifts channels');
}

// 3. Test determinism (identical pixel hash across two runs)
{
  const w = 360;
  const h = 640;
  const runOnce = () => {
    const c = createCanvas(w, h);
    const ctx = c.getContext('2d');
    drawSyntheticAlleyScene(ctx, w, h);
    satsueiPass(ctx, w, h, 'root_ignition', { frame: 17, seed: 4242 });
    return hashCanvas(c);
  };
  const h1 = runOnce();
  const h2 = runOnce();
  assert.equal(h1, h2, 'satsueiPass must be deterministic across identical calls');
  console.log(`[PASS] determinism: sha256=${h1.slice(0, 16)}...`);
}

// 4. Test shadeLayer & all named presets run without throwing
{
  const w = 360;
  const h = 640;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d');
  drawSyntheticAlleyScene(ctx, w, h);
  shadeLayer(ctx, (sc) => {
    sc.rect(80, 100, 120, 180);
  });

  for (const name of Object.keys(SATSUEI_PRESETS)) {
    const pc = createCanvas(w, h);
    const pctx = pc.getContext('2d');
    drawSyntheticAlleyScene(pctx, w, h);
    satsueiPass(pctx, w, h, name, { frame: 10, seed: 7 });
  }
  console.log(`[PASS] all ${Object.keys(SATSUEI_PRESETS).length} presets + shadeLayer ran cleanly`);
}

// 5. Full 1080x1920 performance benchmark (< 120 ms per frame)
{
  const W = 1080;
  const H = 1920;
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  drawSyntheticAlleyScene(ctx, W, H);

  // Warm up JIT + scratch buffers once, then measure per-preset timings
  satsueiPass(ctx, W, H, 'alley_rain', { frame: 0, seed: 1 });

  const timings = {};
  for (const preset of Object.keys(SATSUEI_PRESETS)) {
    const fc = createCanvas(W, H);
    const fctx = fc.getContext('2d');
    drawSyntheticAlleyScene(fctx, W, H);
    fc.data(); // Flush scene rasterization before timing satsueiPass itself
    const t0 = performance.now();
    satsueiPass(fctx, W, H, preset, { frame: 12, seed: 101 });
    const dt = performance.now() - t0;
    timings[preset] = dt;
    console.log(`[PERF] 1080x1920 satsueiPass('${preset}'): ${dt.toFixed(1)} ms`);
    assert.ok(dt < 120, `Expected ${preset} < 120 ms on 1080x1920, got ${dt.toFixed(1)} ms`);
  }
}

// 6. Generate before/after contact sheet for visual verification
{
  ensureFontsLoaded();
  const panelW = 360;
  const panelH = 640;
  const labels = ['BEFORE', ...Object.keys(SATSUEI_PRESETS)];
  const cols = labels.length;
  const pad = 16;
  const headerH = 56;
  const sheetW = cols * panelW + (cols + 1) * pad;
  const sheetH = headerH + panelH + pad * 2;

  const sheet = createCanvas(sheetW, sheetH);
  const sctx = sheet.getContext('2d');
  sctx.fillStyle = PALETTE.INK_BLACK;
  sctx.fillRect(0, 0, sheetW, sheetH);

  drawSafeText(sctx, 'ROOT ACCESS — SATSUEI COMPOSITING CONTACT SHEET', pad, 38, {
    size: 24,
    color: PALETTE.SYSTEM_WHITE,
    strokeWidth: 0,
  });

  labels.forEach((label, idx) => {
    const px = pad + idx * (panelW + pad);
    const py = headerH + pad;
    const panel = createCanvas(panelW, panelH);
    const pctx = panel.getContext('2d');
    drawSyntheticAlleyScene(pctx, panelW, panelH);
    if (label !== 'BEFORE') {
      satsueiPass(pctx, panelW, panelH, label, { frame: 24, seed: 101 });
    }
    sctx.drawImage(panel, px, py);
    drawSafeText(sctx, label.toUpperCase(), px + 14, py + 34, {
      size: 20,
      color: label === 'BEFORE' ? PALETTE.SYSTEM_SILVER : PALETTE.ROOT_CYAN,
      strokeColor: PALETTE.INK_BLACK,
      strokeWidth: 4,
    });
  });

  fs.mkdirSync(path.dirname(SHEET_PATH), { recursive: true });
  fs.writeFileSync(SHEET_PATH, sheet.toBuffer('image/png'));
  assert.ok(fs.existsSync(SHEET_PATH), 'Contact sheet PNG must exist');
  console.log(`[PASS] wrote contact sheet: ${SHEET_PATH}`);
}
