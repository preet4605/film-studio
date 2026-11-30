import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas } from '@napi-rs/canvas';

import {
  EDITORIAL_THEMES,
  drawProvenanceHeader,
  drawHudBadge,
  drawChecklistCard,
  drawQuoteCard,
  drawColorSwatch,
  drawIconGridCounter,
  drawWaveformOscilloscope
} from '../lib/widgets.mjs';
import { registerBundledFonts } from '../scripts/render_and_lint.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ROOT = path.resolve(__dirname, '..');

test('EDITORIAL_THEMES exports all 4 required palettes with required keys', () => {
  for (const name of ['horror', 'science-doc', 'editorial-light', 'vintage-warm']) {
    const theme = EDITORIAL_THEMES[name];
    assert.ok(theme, `Missing theme: ${name}`);
    for (const key of ['bg', 'surface', 'accent', 'secondary', 'text', 'muted']) {
      assert.match(theme[key], /^#[0-9a-fA-F]{6}$/, `${name}.${key} must be hex color`);
    }
  }
});

test('lib/widgets.mjs contains zero banned non-deterministic APIs', () => {
  const src = fs.readFileSync(path.join(STUDIO_ROOT, 'lib/widgets.mjs'), 'utf8');
  for (const banned of ['Math.random', 'Date.now', 'performance.now', 'requestAnimationFrame']) {
    assert.equal(src.includes(banned), false, `Banned API found in lib/widgets.mjs: ${banned}`);
  }
});

test('All 7 Phase 5 editorial widgets render non-blank, respect bounds, and are deterministic', () => {
  registerBundledFonts();

  const blankCanvas = createCanvas(720, 1280);
  const blankCtx = blankCanvas.getContext('2d');
  blankCtx.fillStyle = '#090d16';
  blankCtx.fillRect(0, 0, 720, 1280);
  const blankPng = blankCanvas.toBuffer('image/png');

  const renderAll = (t) => {
    const canvas = createCanvas(720, 1280);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = EDITORIAL_THEMES.horror.bg;
    ctx.fillRect(0, 0, 720, 1280);

    const prov = drawProvenanceHeader(ctx, {
      width: 720,
      height: 1280,
      text: 'PHOTO: WIKIMEDIA COMMONS ARCHIVE · CC BY-SA 4.0 INTERNATIONAL',
      dotColor: '#ef4444'
    });
    assert.ok(prov.textWidth <= prov.maxWidth, `Provenance textWidth ${prov.textWidth} > maxWidth ${prov.maxWidth}`);

    const badge = drawHudBadge(ctx, { x: 360, y: 210, text: 'CLASSIFIED FILE', progress01: 1 });
    assert.ok(badge.boxW > 0 && badge.boxH > 0);

    const checklist = drawChecklistCard(ctx, {
      x: 360,
      y: 380,
      w: 440,
      title: 'MISSION CHECK',
      items: ['Telemetry lock', 'Oxygen pressure nominal', 'Hull seal verified'],
      checkedCount: 2,
      theme: 'light'
    });
    assert.equal(checklist.rowCount, 3);

    const quote = drawQuoteCard(ctx, {
      x: 360,
      y: 620,
      w: 520,
      quote: 'In space, nobody expects the pressure gauge to drop silently at midnight without a single alarm.',
      author: 'Flight Log 1971'
    });
    assert.ok(quote.maxLineWidth <= 520 - 56, `Quote line width ${quote.maxLineWidth} > ${520 - 56}`);
    assert.ok(quote.lines.length >= 2);

    const swatch = drawColorSwatch(ctx, {
      x: 190,
      y: 840,
      size: 130,
      color: '#10b981',
      label: 'EMERALD',
      sublabel: '#10B981'
    });
    assert.ok(swatch.w > 130 && swatch.h > 130);

    const grid = drawIconGridCounter(ctx, {
      x: 500,
      y: 840,
      cols: 8,
      rows: 4,
      activeCount: 19,
      label: '19 / 32 ACTIVE'
    });
    assert.equal(grid.total, 32);

    const wfVoice = drawWaveformOscilloscope(ctx, {
      x: 360,
      y: 1030,
      w: 480,
      h: 95,
      t,
      mode: 'voice',
      label: 'AAWAZ'
    });
    assert.equal(wfVoice.mode, 'voice');

    const wfHeart = drawWaveformOscilloscope(ctx, {
      x: 360,
      y: 1150,
      w: 480,
      h: 95,
      t,
      mode: 'heartbeat',
      color: '#22c55e',
      label: 'ECG'
    });
    assert.equal(wfHeart.mode, 'heartbeat');

    return canvas.toBuffer('image/png');
  };

  const buf1 = renderAll(1.75);
  const buf2 = renderAll(1.75);

  assert.equal(Buffer.compare(buf1, blankPng) !== 0, true, 'Rendered canvas must not be blank');
  assert.equal(Buffer.compare(buf1, buf2), 0, 'Rendered PNG buffers at identical t must be byte-identical');
});
