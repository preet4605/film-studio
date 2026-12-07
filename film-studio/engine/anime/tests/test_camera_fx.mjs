#!/usr/bin/env node
/**
 * test_camera_fx.mjs — Unit tests and visual contact sheet for kit/camera_fx.mjs.
 *
 * Usage:
 *   node films/root-access/kit/test_camera_fx.mjs
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '../../lib/canvas.mjs';
import { ensureFontsLoaded } from '../core.mjs';
import { PALETTE } from '../palette.mjs';
import { withCameraTransform } from '../camera_util.mjs';
import {
  TRANSITIONS,
  cadenceTime,
  dollyZoom,
  flashCut,
  holdPose,
  irisToBlack,
  matchCut,
  onThrees,
  onTwos,
  orbit,
  parseTransition,
  rainWipe,
  smashToBlack,
  snapZoom,
  speedRamp,
  steamWipe,
  whipPan,
} from '../camera_fx.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(os.tmpdir(), 'film-studio-anime-tests');
const SHEET_PATH = path.join(OUT_DIR, 'camera_sheet.png');

function sampleCenterRgb(canvas) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const { data } = ctx.getImageData(Math.floor(w / 2), Math.floor(h / 2), 1, 1);
  return [data[0], data[1], data[2]];
}

function sampleCornersAndCenter(canvas) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const pts = [
    [2, 2],
    [w - 3, 2],
    [Math.floor(w / 2), Math.floor(h / 2)],
    [2, h - 3],
    [w - 3, h - 3],
  ];
  return pts.map(([x, y]) => {
    const { data } = ctx.getImageData(x, y, 1, 1);
    return [data[0], data[1], data[2]];
  });
}

function hexToRgbTuple(hex) {
  const clean = hex.replace('#', '');
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

// 1. speedRamp: continuous and monotonic
{
  const segs = [
    { until: 20, speed: 1 },
    { until: 60, speed: 0.25 },
    { until: 80, speed: 1 },
  ];
  let prev = speedRamp(0, segs);
  assert.equal(prev, 0);
  for (let f = 0.5; f <= 100; f += 0.5) {
    const cur = speedRamp(f, segs);
    assert.ok(cur >= prev, `speedRamp not monotonic at f=${f}: ${cur} < ${prev}`);
    assert.ok(cur - prev <= 1.0001, `speedRamp jump too large at f=${f}: ${cur - prev}`);
    prev = cur;
  }
  assert.equal(speedRamp(20, segs), 20);
  assert.equal(speedRamp(60, segs), 30);
  assert.equal(speedRamp(80, segs), 50);
  assert.equal(speedRamp(90, segs), 60);
}

// 2. onTwos, onThrees, cadenceTime
{
  assert.equal(onTwos(0), 0);
  assert.equal(onTwos(1), 0);
  assert.equal(onTwos(2), 2);
  assert.equal(onTwos(3), 2);
  assert.equal(onTwos(4), 4);
  assert.equal(onThrees(5), 3);
  assert.equal(onThrees(6), 6);
  assert.equal(cadenceTime(3 / 30, 2, 30), 2 / 30);
}

// 3. snapZoom: ends exactly at 'to' and has 1-frame overshoot before settle
{
  const pre = snapZoom(9, { at: 10, from: 1, to: 1.35, frames: 4 });
  const start = snapZoom(10, { at: 10, from: 1, to: 1.35, frames: 4 });
  const overshootFrame = snapZoom(13, { at: 10, from: 1, to: 1.35, frames: 4 });
  const end = snapZoom(14, { at: 10, from: 1, to: 1.35, frames: 4 });
  const after = snapZoom(20, { at: 10, from: 1, to: 1.35, frames: 4 });

  assert.equal(pre.zoom, 1);
  assert.equal(start.zoom, 1);
  assert.ok(overshootFrame.zoom > 1.35, `Expected overshoot > 1.35, got ${overshootFrame.zoom}`);
  assert.equal(end.zoom, 1.35);
  assert.equal(after.zoom, 1.35);
}

// 4. whipPan: blurAmount is 0 outside its window, > 0 inside
{
  const opts = { at: 10, dir: 'R', frames: 6, distancePx: 1400 };
  assert.equal(whipPan(0, opts).blurAmount, 0);
  assert.equal(whipPan(10, opts).blurAmount, 0);
  assert.ok(whipPan(13, opts).blurAmount > 0.8);
  assert.equal(whipPan(16, opts).blurAmount, 0);
  assert.equal(whipPan(30, opts).blurAmount, 0);
  assert.equal(whipPan(16, opts).x, 1400);
}

// 5. orbit and dollyZoom
{
  const orb = orbit(0.25, { degrees: 20, radiusPx: 200 });
  assert.ok(typeof orb.x === 'number' && typeof orb.dutchDeg === 'number');
  assert.ok(orb.layerMultipliers.fg > orb.layerMultipliers.mid);
  assert.ok(orb.layerMultipliers.far < orb.layerMultipliers.mid);

  const dz = dollyZoom(1, { strength: 0.4 });
  assert.equal(dz.layerZooms.mid, 1);
  assert.ok(dz.layerZooms.far < 1);
  assert.ok(dz.layerZooms.fg > 1);
}

// 6. holdPose: mix only moves during in-between frames
{
  const keys = [
    { f: 0, pose: 'A', hold: 5 },
    { f: 10, pose: 'B', hold: 4 },
  ];
  assert.deepEqual(holdPose(0, keys), { pose: 'A', nextPose: 'B', mix: 0 });
  assert.deepEqual(holdPose(4, keys), { pose: 'A', nextPose: 'B', mix: 0 });
  const mid = holdPose(7.5, keys);
  assert.equal(mid.pose, 'A');
  assert.equal(mid.nextPose, 'B');
  assert.ok(mid.mix > 0 && mid.mix < 1);
  assert.deepEqual(holdPose(10, keys), { pose: 'B', nextPose: 'B', mix: 0 });
}

// 7. parseTransition & TRANSITIONS registry (including EP01_v4.md names)
{
  assert.deepEqual(parseTransition('steamWipe:8f'), { name: 'steamWipe', frames: 8 });
  assert.deepEqual(parseTransition('smashToBlack:4f'), { name: 'smashToBlack', frames: 4 });
  assert.deepEqual(parseTransition('hardCut'), { name: 'hardCut', frames: 1 });
  for (const required of [
    'hardCut',
    'cut',
    'jCut',
    'J',
    'lCut',
    'L',
    'smashToBlack',
    'smash',
    'flashCut',
    'flash',
    'steamWipe',
    'rainWipe',
    'matchCut',
    'match',
    'irisToBlack',
    'iris',
  ]) {
    assert.equal(typeof TRANSITIONS[required], 'function', `Missing transition: ${required}`);
  }
}

// 8. Transition pixel verification: A-only at frame 0 and B-only at last frame
{
  const w = 64;
  const h = 64;
  const colA = PALETTE.HEAT_ORANGE;
  const colB = PALETTE.ROOT_CYAN;
  const rgbA = hexToRgbTuple(colA);
  const rgbB = hexToRgbTuple(colB);

  const drawA = (ctx) => {
    ctx.fillStyle = colA;
    ctx.fillRect(0, 0, w, h);
  };
  const drawB = (ctx) => {
    ctx.fillStyle = colB;
    ctx.fillRect(0, 0, w, h);
  };

  for (const [name, fn] of Object.entries(TRANSITIONS)) {
    const frames = 6;
    const c0 = createCanvas(w, h);
    fn(c0.getContext('2d'), w, h, { frame: 0, frames, drawA, drawB, whitePop: true });
    for (const px of sampleCornersAndCenter(c0)) {
      assert.deepEqual(px, rgbA, `${name} frame 0 must be A-only`);
    }

    const cEnd = createCanvas(w, h);
    fn(cEnd.getContext('2d'), w, h, { frame: frames - 1, frames, drawA, drawB, whitePop: true });
    for (const px of sampleCornersAndCenter(cEnd)) {
      assert.deepEqual(px, rgbB, `${name} last frame must be B-only`);
    }
  }

  // Verify flashCut middle frames are PURE_WHITE
  const cFlash = createCanvas(w, h);
  flashCut(cFlash.getContext('2d'), w, h, { frame: 1, frames: 4, drawA, drawB });
  assert.deepEqual(sampleCenterRgb(cFlash), hexToRgbTuple(PALETTE.PURE_WHITE));

  // Verify smashToBlack middle frame is INK_BLACK (and PURE_WHITE on whitePop frame 1)
  const cSmash = createCanvas(w, h);
  smashToBlack(cSmash.getContext('2d'), w, h, { frame: 2, frames: 5, drawA, drawB, whitePop: true });
  assert.deepEqual(sampleCenterRgb(cSmash), hexToRgbTuple(PALETTE.INK_BLACK));
}

// 9. Render contact sheet: whipPan, snapZoom, steamWipe, rainWipe, irisToBlack at 5 frames each
{
  const cellW = 180;
  const cellH = 320;
  const cols = 5;
  const pad = 16;
  const labelH = 28;
  const rows = [
    { name: 'whipPan', type: 'cam' },
    { name: 'snapZoom', type: 'cam' },
    { name: 'steamWipe', type: 'tr', fn: steamWipe },
    { name: 'rainWipe', type: 'tr', fn: rainWipe },
    { name: 'irisToBlack', type: 'tr', fn: irisToBlack },
  ];

  ensureFontsLoaded();
  const sheetW = pad + cols * (cellW + pad);
  const sheetH = pad + rows.length * (cellH + labelH + pad);
  const sheet = createCanvas(sheetW, sheetH);
  const sCtx = sheet.getContext('2d');

  sCtx.fillStyle = PALETTE.INK_BLACK;
  sCtx.fillRect(0, 0, sheetW, sheetH);

  const drawShotA = (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, PALETTE.RAIN_BG);
    g.addColorStop(1, PALETTE.SHOP_RUST);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = PALETTE.HEAT_ORANGE;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.45, w * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.HEAT_WHITE_HOT;
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, w - 36, h - 36);
  };

  const drawShotB = (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, PALETTE.SPIRE_NAVY);
    g.addColorStop(1, PALETTE.THERMAL_BLUE);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = PALETTE.ROOT_CYAN;
    ctx.fillRect(w * 0.25, h * 0.3, w * 0.5, h * 0.4);
    ctx.strokeStyle = PALETTE.ROOT_CYAN_PALE;
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, w - 36, h - 36);
  };

  rows.forEach((row, rIdx) => {
    const y0 = pad + rIdx * (cellH + labelH + pad);
    sCtx.fillStyle = PALETTE.SYSTEM_WHITE;
    sCtx.font = 'bold 16px "Noto Sans"';
    sCtx.fillText(row.name, pad, y0 + 18);

    for (let cIdx = 0; cIdx < cols; cIdx++) {
      const x0 = pad + cIdx * (cellW + pad);
      const cell = createCanvas(cellW, cellH);
      const cCtx = cell.getContext('2d');

      if (row.type === 'cam') {
        cCtx.fillStyle = PALETTE.ECLIPSE_BLACK;
        cCtx.fillRect(0, 0, cellW, cellH);
        const cam =
          row.name === 'whipPan'
            ? whipPan(cIdx * 1.5, { at: 0, dir: 'R', frames: 6, distancePx: 140 })
            : snapZoom(cIdx, { at: 0, from: 1, to: 1.45, frames: 4 });
        withCameraTransform(cCtx, cellW, cellH, cam, () => {
          drawShotA(cCtx, cellW, cellH);
        });
        if (cam.blurAmount > 0) {
          cCtx.fillStyle = `rgba(0, 229, 255, ${0.28 * cam.blurAmount})`;
          cCtx.fillRect(0, cellH * 0.35, cellW, cellH * 0.3);
        }
      } else {
        row.fn(cCtx, cellW, cellH, {
          frame: cIdx,
          frames: cols,
          drawA: (ctx) => drawShotA(ctx, cellW, cellH),
          drawB: (ctx) => drawShotB(ctx, cellW, cellH),
        });
      }

      sCtx.drawImage(cell, x0, y0 + labelH);
      sCtx.strokeStyle = PALETTE.SHOP_STEEL_LIGHT;
      sCtx.lineWidth = 1;
      sCtx.strokeRect(x0, y0 + labelH, cellW, cellH);
    }
  });

  fs.mkdirSync(path.dirname(SHEET_PATH), { recursive: true });
  fs.writeFileSync(SHEET_PATH, sheet.toBuffer('image/png'));
  assert.ok(fs.existsSync(SHEET_PATH), 'Contact sheet PNG was not written');
}

console.log('test_camera_fx: ALL TESTS PASSED');
console.log(`Contact sheet written: ${SHEET_PATH}`);
