import { mulberry32, clamp01, lerp } from '../engine/lib/widgets.mjs';

/**
 * Create a reusable CPU VHS camcorder pass + autofocus blur processor.
 * Zero per-frame buffer allocations; deterministic via mulberry32.
 */
export function createVhs({ w = 720, h = 540, createCanvas } = {}) {
  if (typeof createCanvas !== 'function') {
    throw new Error('createVhs requires a createCanvas(w, h) function');
  }

  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const blurCanvas = createCanvas(Math.max(1, w >> 1), Math.max(1, h >> 1));
  const blurCtx = blurCanvas.getContext('2d');

  const pixelCount = w * h;
  const vhsSrc = new Uint8ClampedArray(pixelCount * 4);
  const yRow = new Float32Array(w);
  const cbRow = new Float32Array(w);
  const crRow = new Float32Array(w);

  const barrelSrcX = new Int16Array(pixelCount);
  const barrelSrcY = new Int16Array(pixelCount);
  const vignetteLut = new Float32Array(pixelCount);

  // Precompute mild camcorder barrel distortion LUT and smooth radial vignette LUT
  const cx = w * 0.5;
  const cy = h * 0.5;
  const invHalfW = 1 / cx;
  const invHalfH = 1 / cy;
  const k = 0.068;
  const norm = 1 / (1 + k * 1.15);

  for (let y = 0; y < h; y++) {
    const ny = (y - cy) * invHalfH;
    const ny2 = ny * ny;
    const rowOff = y * w;
    for (let x = 0; x < w; x++) {
      const nx = (x - cx) * invHalfW;
      const r2 = nx * nx + ny2;
      const f = (1 + k * r2) * norm;
      let sx = Math.round(cx + nx * f * cx);
      let sy = Math.round(cy + ny * f * cy);
      if (sx < 0) sx = 0;
      else if (sx >= w) sx = w - 1;
      if (sy < 0) sy = 0;
      else if (sy >= h) sy = h - 1;
      const idx = rowOff + x;
      barrelSrcX[idx] = sx;
      barrelSrcY[idx] = sy;
      vignetteLut[idx] = 1.0 - 0.36 * Math.pow(Math.min(1.4, Math.sqrt(r2)) / 1.4, 2.0);
    }
  }

  function blur(amount) {
    if (amount <= 0.02) return;
    const scale = lerp(0.5, 0.18, clamp01(amount));
    const bw = Math.max(48, Math.round(w * scale));
    const bh = Math.max(36, Math.round(h * scale));
    blurCtx.imageSmoothingEnabled = true;
    blurCtx.clearRect(0, 0, bw, bh);
    blurCtx.drawImage(canvas, 0, 0, w, h, 0, 0, bw, bh);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(blurCanvas, 0, 0, bw, bh, 0, 0, w, h);
  }

  function apply(t, frameIndex, opts = {}) {
    const {
      jitter = 0.22,
      chroma = true,
      noise = 11.0,
      dropouts = true,
      liftBlack = 15.3,
      barrel = true,
      vignette = true,
      wbDrift = true,
      exposure = 1.0,
      tear = 0,
      roll = 0,
      rollBars = roll > 0,
      wbSwing = 0
    } = opts;

    const jitterAmp = jitter === true ? 0.22 : jitter === false ? 0 : Number(jitter);
    const chromaOn = Boolean(chroma);
    const noiseBase = noise === true ? 11.0 : noise === false ? 0 : Number(noise);
    const dropScale = dropouts === true ? 1.0 : dropouts === false ? 0 : Number(dropouts);
    const liftVal =
      liftBlack === true
        ? 15.3
        : liftBlack === false
          ? 0
          : liftBlack > 0 && liftBlack < 1
            ? liftBlack * 255
            : Number(liftBlack);
    const liftScale = 1 - liftVal / 255;

    const tearP = clamp01(tear);
    const inTear = tearP > 0;
    const tearRoll = inTear ? Math.round(tearP * 95) : 0;
    const vRollOffset = Math.round(roll);

    let wbR = 1.0;
    let wbG = 1.0;
    let wbB = 1.0;
    if (wbDrift === true) {
      wbR = 1.0 + Math.sin(t * 0.9) * 0.035 - wbSwing * 0.6;
      wbG = 1.0 + Math.sin(t * 0.6 + 2.0) * 0.025 + wbSwing;
      wbB = 0.98 + Math.cos(t * 0.75) * 0.04 + wbSwing * 0.4;
    } else if (wbDrift && typeof wbDrift === 'object') {
      wbR = wbDrift.r ?? 1.0;
      wbG = wbDrift.g ?? 1.0;
      wbB = wbDrift.b ?? 1.0;
    }

    const imgData = ctx.getImageData(0, 0, w, h);
    const dst = imgData.data;
    vhsSrc.set(dst);

    const rng = mulberry32(frameIndex * 7919 + 1337);

    // Rare dropouts (0-2 white horizontal streaks)
    let dropY0 = -1, dropX0 = 0, dropLen0 = 0;
    let dropY1 = -1, dropX1 = 0, dropLen1 = 0;
    if (dropScale > 0) {
      if (rng() < 0.38 * dropScale) {
        dropY0 = Math.floor(rng() * (h - 12));
        dropX0 = Math.floor(rng() * Math.max(1, w - 100));
        dropLen0 = 28 + Math.floor(rng() * 95);
      }
      if (rng() < 0.16 * dropScale) {
        dropY1 = Math.floor(rng() * (h - 12));
        dropX1 = Math.floor(rng() * Math.max(1, w - 80));
        dropLen1 = 20 + Math.floor(rng() * 65);
      }
    }

    // Tracking bar bands during roll-in
    const barY1 = rollBars ? Math.floor((t * 380) % h) : -999;
    const barY2 = rollBars ? Math.floor((t * 380 + 260) % h) : -999;

    for (let y = 0; y < h; y++) {
      const rowJitter = jitterAmp !== 0 ? Math.sin(y * 0.045 + t * 2.3) * jitterAmp : 0;
      let bandShift = 0;

      // Head-switching band (bottom ~8 px)
      if (y >= h - 8) {
        bandShift = Math.round(6 + rng() * 14);
      }

      // Power-on tracking noise bars
      let barNoise = 0;
      if (rollBars && (Math.abs(y - barY1) < 16 || Math.abs(y - barY2) < 12)) {
        bandShift += Math.round((rng() - 0.5) * 28);
        barNoise = 35;
      }

      // Tracking tear bands
      if (inTear) {
        const band = Math.floor(y / 14);
        if ((band + frameIndex) % 3 === 0) {
          bandShift += Math.round((Math.sin(band * 4.1 + frameIndex * 1.7) * 0.5 + 0.5) * 140 * tearP);
        }
        if (rng() < 0.25) barNoise = 45 * tearP;
      }

      const rowIdx = y * w;
      let xs = ((rng() * 0xffffffff) | 0) ^ (y * 2654435761);
      if (xs === 0) xs = 1;

      for (let x = 0; x < w; x++) {
        const idx = rowIdx + x;
        const baseX = barrel ? barrelSrcX[idx] : x;
        const baseY = barrel ? barrelSrcY[idx] : y;

        let sx = baseX + bandShift;
        if (sx < 0) sx += w;
        else if (sx >= w) sx -= w;

        let sy = baseY - vRollOffset - tearRoll;
        sy = ((sy % h) + h) % h;

        const sOff = (sy * w + sx) * 4;
        const sx2 = sx + 1 < w ? sx + 1 : sx;
        const sOff2 = (sy * w + sx2) * 4;
        const jf = rowJitter > 0 ? rowJitter : -rowJitter;

        const r = vhsSrc[sOff] * (1 - jf) + vhsSrc[sOff2] * jf;
        const g = vhsSrc[sOff + 1] * (1 - jf) + vhsSrc[sOff2 + 1] * jf;
        const b = vhsSrc[sOff + 2] * (1 - jf) + vhsSrc[sOff2 + 2] * jf;

        const yv = 0.299 * r + 0.587 * g + 0.114 * b;
        yRow[x] = yv;
        cbRow[x] = b - yv;
        crRow[x] = r - yv;
      }

      const hasDrop0 = y === dropY0 || y === dropY0 + 1;
      const hasDrop1 = y === dropY1;

      for (let x = 0; x < w; x++) {
        const xm2 = x > 1 ? x - 2 : 0;
        const xm1 = x > 0 ? x - 1 : 0;
        const xp1 = x + 1 < w ? x + 1 : w - 1;
        const xp2 = x + 2 < w ? x + 2 : w - 1;
        const yBlur =
          -0.08 * yRow[xm2] +
          0.24 * yRow[xm1] +
          0.68 * yRow[x] +
          0.24 * yRow[xp1] -
          0.08 * yRow[xp2];

        let cb, cr;
        if (chromaOn) {
          const cx0 = x;
          const cx1 = x > 0 ? x - 1 : 0;
          const cx2 = x > 1 ? x - 2 : 0;
          const cx3 = x > 2 ? x - 3 : 0;
          const cx4 = x > 3 ? x - 4 : 0;
          cb = cbRow[cx0] * 0.15 + cbRow[cx1] * 0.22 + cbRow[cx2] * 0.28 + cbRow[cx3] * 0.22 + cbRow[cx4] * 0.13;
          cr = crRow[cx0] * 0.15 + crRow[cx1] * 0.22 + crRow[cx2] * 0.28 + crRow[cx3] * 0.22 + crRow[cx4] * 0.13;
        } else {
          cb = cbRow[x];
          cr = crRow[x];
        }

        let r = yBlur + cr;
        let g = yBlur - 0.194 * cb - 0.509 * cr;
        let b = yBlur + cb;

        const vig = vignette ? vignetteLut[rowIdx + x] : 1.0;
        r *= wbR * vig;
        g *= wbG * vig;
        b *= wbB * vig;

        xs ^= xs << 13;
        xs ^= xs >>> 17;
        xs ^= xs << 5;
        const nNorm = ((xs & 0xffff) / 65535.0) - 0.5;

        const darkFactor = 1.15 - Math.min(1.0, yBlur * 0.0036);
        const n = nNorm * (noiseBase * darkFactor + barNoise);
        r += n;
        g += n;
        b += n;

        if ((hasDrop0 && x >= dropX0 && x < dropX0 + dropLen0) ||
            (hasDrop1 && x >= dropX1 && x < dropX1 + dropLen1)) {
          r = 238;
          g = 240;
          b = 244;
        }

        r = liftVal + Math.max(0, r) * liftScale;
        g = liftVal + Math.max(0, g) * liftScale;
        b = liftVal + Math.max(0, b) * liftScale;

        if (r > 220) r = 220 + (r - 220) * 0.45;
        if (g > 220) g = 220 + (g - 220) * 0.45;
        if (b > 220) b = 220 + (b - 220) * 0.45;

        const outOff = (rowIdx + x) * 4;
        dst[outOff] = r * exposure;
        dst[outOff + 1] = g * exposure;
        dst[outOff + 2] = b * exposure;
        dst[outOff + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }

  return { canvas, ctx, apply, blur };
}
