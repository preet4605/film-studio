import { clamp01 } from '../engine/lib/widgets.mjs';

// 5x7 Bitmap font for OSD (Latin capitals, digits, ':', '.', '/', '-', ' ')
const BITMAP_FONT = {
  'A': [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  'B': [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  'C': [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  'D': [0x1c, 0x12, 0x11, 0x11, 0x11, 0x12, 0x1c],
  'E': [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  'F': [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  'G': [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  'H': [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  'I': [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  'J': [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  'K': [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  'L': [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  'M': [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  'N': [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  'O': [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  'P': [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  'Q': [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  'R': [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  'S': [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  'T': [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  'U': [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  'V': [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  'W': [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  'X': [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  'Y': [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  'Z': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  '3': [0x1e, 0x01, 0x01, 0x0e, 0x01, 0x01, 0x1e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ':': [0x00, 0x04, 0x04, 0x00, 0x04, 0x04, 0x00],
  '.': [0x00, 0x00, 0x00, 0x00, 0x00, 0x06, 0x06],
  '/': [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  '-': [0x00, 0x00, 0x00, 0x1f, 0x00, 0x00, 0x00],
  ' ': [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]
};

function drawBitmapGlyphOutline(ctx, glyph, x, y, cell) {
  for (let row = 0; row < 7; row++) {
    const bits = glyph[row];
    for (let col = 0; col < 5; col++) {
      if ((bits >> (4 - col)) & 1) {
        ctx.fillRect(x + (col - 1) * cell, y + (row - 1) * cell, cell * 3, cell * 3);
      }
    }
  }
}

function drawBitmapGlyphFill(ctx, glyph, x, y, cell) {
  for (let row = 0; row < 7; row++) {
    const bits = glyph[row];
    for (let col = 0; col < 5; col++) {
      if ((bits >> (4 - col)) & 1) {
        ctx.fillRect(x + col * cell, y + row * cell, cell + 0.3, cell + 0.3);
      }
    }
  }
}

/** Draw 5x7 bitmap text with a 1-cell black outline. */
export function drawBitmapText(ctx, text, x, y, cell, color = '#f2f2ee', alpha = 1) {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const step = 6 * cell;

  ctx.fillStyle = '#000000';
  for (let i = 0; i < text.length; i++) {
    const glyph = BITMAP_FONT[text[i]] || BITMAP_FONT[' '];
    drawBitmapGlyphOutline(ctx, glyph, x + i * step, y, cell);
  }

  ctx.fillStyle = color;
  for (let i = 0; i < text.length; i++) {
    const glyph = BITMAP_FONT[text[i]] || BITMAP_FONT[' '];
    drawBitmapGlyphFill(ctx, glyph, x + i * step, y, cell);
  }
  ctx.restore();
}

/** Draw an arbitrary pixel-art icon from an array of strings ('.' = transparent). */
export function drawBitmapIcon(ctx, rows, x, y, cell, color) {
  ctx.fillStyle = '#000000';
  for (let r = 0; r < rows.length; r++) {
    const str = rows[r];
    for (let c = 0; c < str.length; c++) {
      if (str[c] !== '.') {
        ctx.fillRect(x + (c - 1) * cell, y + (r - 1) * cell, cell * 3, cell * 3);
      }
    }
  }
  ctx.fillStyle = color;
  for (let r = 0; r < rows.length; r++) {
    const str = rows[r];
    for (let c = 0; c < str.length; c++) {
      if (str[c] !== '.') {
        ctx.fillRect(x + c * cell, y + r * cell, cell + 0.3, cell + 0.3);
      }
    }
  }
}

function advanceClock(clockStart, elapsedSec) {
  const m = String(clockStart).match(/^(\d{1,2}):(\d{2}):(\d{2})(.*)$/);
  if (!m) return clockStart;
  let hh = parseInt(m[1], 10);
  let mm = parseInt(m[2], 10);
  let ss = parseInt(m[3], 10) + Math.floor(Math.max(0, elapsedSec));
  const suffix = m[4] || '';

  mm += Math.floor(ss / 60);
  ss = ss % 60;
  hh += Math.floor(mm / 60);
  mm = mm % 60;
  if (suffix.includes('AM') || suffix.includes('PM')) {
    hh = ((hh - 1) % 12) + 1;
  } else {
    hh = hh % 24;
  }

  const pad2 = (n) => (n < 10 ? `0${n}` : `${n}`);
  return `${pad2(hh)}:${pad2(mm)}:${pad2(ss)}${suffix}`;
}

function makeBatteryRows(bars) {
  const b = Math.max(0, Math.min(3, Math.round(bars)));
  const seg1 = b >= 1 ? 'BB' : '..';
  const seg2 = b >= 2 ? 'BB' : '..';
  const seg3 = b >= 3 ? 'BB' : '..';
  const mid = `B.${seg1}.${seg2}.${seg3}`;
  return [
    'BBBBBBBBBB..',
    `${mid.slice(0, 10)}B.`,
    `${mid.slice(0, 10)}BB`,
    `${mid.slice(0, 10)}BB`,
    `${mid.slice(0, 10)}B.`,
    'BBBBBBBBBB..'
  ];
}

/**
 * Draw camcorder On-Screen Display (REC/STOP, battery, clock/date, optional title).
 */
export function drawCamcorderOSD(ctx, opts = {}) {
  const {
    t = 0,
    s = 1,
    rect = { x: 0, y: 0, w: 1080 * s, h: 810 * s },
    rec = true,
    stop = false,
    clockStart = '03:00:07 AM',
    date = 'NOV.29 2026',
    battery = 2,
    title = null,
    titleUntil = 0,
    titleFrom = 0.45
  } = opts;

  const { x: picX, y: picY, w: picW, h: picH } = rect;
  const cell = Math.max(2, Math.round(4.5 * s));
  const padX = Math.round(46 * s);
  const padY = Math.round(38 * s);

  if (stop) {
    drawBitmapIcon(
      ctx,
      ['SSSSS', 'SSSSS', 'SSSSS', 'SSSSS', 'SSSSS'],
      picX + padX,
      picY + padY + cell,
      cell,
      '#f4f4ee'
    );
    drawBitmapText(ctx, 'STOP', picX + padX + 7 * cell, picY + padY, cell, '#f4f4ee');
  } else if (rec) {
    const dotOn = (t % 1.0) < 0.5;
    if (dotOn) {
      drawBitmapIcon(
        ctx,
        ['.RRR.', 'RRRRR', 'RRRRR', 'RRRRR', '.RRR.'],
        picX + padX,
        picY + padY + cell,
        cell,
        '#ff2424'
      );
    }
    drawBitmapText(ctx, 'REC', picX + padX + 7 * cell, picY + padY, cell, '#f4f4ee');
  }

  // Top-right: Battery icon
  const batRows = makeBatteryRows(battery);
  const batW = 12 * cell;
  const batX = picX + picW - padX - batW;
  const batY = picY + padY;
  drawBitmapIcon(ctx, batRows, batX, batY, cell, '#f4f4ee');

  // Bottom-left: Time & Date
  const timeStr = advanceClock(clockStart, t);
  const botY = picY + picH - padY - 16 * cell;
  drawBitmapText(ctx, timeStr, picX + padX, botY, cell, '#f4f4ee');
  if (date) {
    drawBitmapText(ctx, date, picX + padX, botY + 9 * cell, cell, '#f4f4ee');
  }

  // Optional title generator
  if (title && t >= titleFrom && t < titleUntil) {
    const fadeStart = Math.max(titleFrom, titleUntil - 0.2);
    const titleAlpha = t < fadeStart ? 1.0 : clamp01(1.0 - (t - fadeStart) / 0.2);
    const titleCell = Math.max(4, Math.round(9.5 * s));
    const titleW = (title.length * 6 - 1) * titleCell;
    const titleH = 7 * titleCell;
    drawBitmapText(
      ctx,
      title,
      picX + (picW - titleW) * 0.5,
      picY + picH * 0.68 - titleH * 0.5,
      titleCell,
      '#f7f7f0',
      titleAlpha
    );
  }
}
