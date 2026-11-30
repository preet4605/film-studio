import { createRequire } from 'node:module';
import {
  mulberry32,
  clamp01,
  lerp,
  easeOutCubic,
  easeInOutQuad
} from '../../engine/lib/widgets.mjs';
import { createVhs } from '../../lib/vhs2d.mjs';
import { drawCamcorderOSD } from '../../lib/osd_bitmap.mjs';
import { drawCC608 } from '../../lib/captions.mjs';
import { handheld } from '../../lib/fx2d.mjs';

const require = createRequire(new URL('../../engine/package.json', import.meta.url));
const { createCanvas } = require('@napi-rs/canvas');

const WORLD_W = 720;
const WORLD_H = 540;

const vhs = createVhs({ w: WORLD_W, h: WORLD_H, createCanvas });
const worldCanvas = vhs.canvas;
const worldCtx = vhs.ctx;

// Lazy-initialized high-res cached assets (built after registerBundledFonts())
let noticeCanvas = null;
let noticeSheetCanvas = null;
let exitSignCanvas = null;

const NOTICE_W = 496;
const NOTICE_H = 456;

function getNoticeCanvas() {
  if (noticeSheetCanvas) return noticeSheetCanvas;
  const nw = 1000;
  const nh = 920;
  const c = createCanvas(nw, nh);
  const g = c.getContext('2d');

  // Yellowed laser-print paper
  g.fillStyle = '#efe6c8';
  g.fillRect(0, 0, nw, nh);

  // Subtle deterministic paper grain & ageing
  const rng = mulberry32(90421);
  for (let i = 0; i < 4500; i++) {
    const px = rng() * nw;
    const py = rng() * nh;
    const a = 0.02 + rng() * 0.035;
    g.fillStyle = rng() > 0.5 ? `rgba(120,98,55,${a.toFixed(3)})` : `rgba(255,250,235,${a.toFixed(3)})`;
    g.fillRect(px, py, 2 + rng() * 3, 1 + rng() * 2);
  }

  // Slight edge yellowing
  const edgeGrad = g.createRadialGradient(nw * 0.5, nh * 0.48, nw * 0.25, nw * 0.5, nh * 0.5, nw * 0.72);
  edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
  edgeGrad.addColorStop(1, 'rgba(138,112,58,0.16)');
  g.fillStyle = edgeGrad;
  g.fillRect(0, 0, nw, nh);

  // Thin institutional border
  g.strokeStyle = 'rgba(35,30,22,0.45)';
  g.lineWidth = 4;
  g.strokeRect(44, 44, nw - 88, nh - 88);

  // Header
  g.fillStyle = '#181612';
  g.textBaseline = 'top';
  g.font = 'bold 52px "Noto Sans Devanagari", "Noto Sans", sans-serif';
  g.fillText('सूचना / NOTICE', 78, 80);

  g.fillStyle = '#3a3428';
  g.font = 'bold 26px "Noto Sans Devanagari", "Noto Sans", sans-serif';
  g.fillText('फ़ॉर्म 3-ख · संशोधन 4', 78, 152);

  // Rule divider
  g.fillStyle = '#252018';
  g.fillRect(78, 198, nw - 156, 4);

  // Numbered rules
  g.fillStyle = '#1d1a14';
  g.font = '40px "Noto Sans Devanagari", "Noto Sans", sans-serif';
  g.fillText('1. गलियारे में दौड़ना मना है।', 78, 250);
  g.fillText('2. बत्ती बुझे तो वहीं रुकें।', 78, 340);

  // Rule 3: larger and bold (stays >= 26px final glyph height at 1080p)
  g.fillStyle = '#100e0b';
  g.font = 'bold 50px "Noto Sans Devanagari", "Noto Sans", sans-serif';
  g.fillText('3. रात 3 बजे दस्तक हो', 78, 455);
  g.fillText('    तो जवाब न दें।', 78, 530);

  // Subtle underline under Rule 3
  g.fillStyle = 'rgba(20,16,12,0.35)';
  g.fillRect(78, 608, nw - 156, 2);

  // Closing line
  g.fillStyle = '#262119';
  g.font = 'bold 36px "Noto Sans Devanagari", "Noto Sans", sans-serif';
  g.textAlign = 'right';
  g.fillText('— प्रबंधन', nw - 86, 755);
  g.textAlign = 'left';

  noticeCanvas = c;
  // Pre-bake 1:1 world-scale sheet so per-frame drawImage has zero downscaling cost
  const sc = createCanvas(NOTICE_W, NOTICE_H);
  const sctx = sc.getContext('2d');
  sctx.imageSmoothingEnabled = true;
  sctx.drawImage(c, 0, 0, nw, nh, 0, 0, NOTICE_W, NOTICE_H);
  noticeSheetCanvas = sc;
  return sc;
}

function getExitSignCanvas() {
  if (exitSignCanvas) return exitSignCanvas;
  const sw = 180;
  const sh = 76;
  const c = createCanvas(sw, sh);
  const g = c.getContext('2d');

  // Metal housing
  g.fillStyle = '#1d1010';
  g.fillRect(0, 0, sw, sh);

  // Glowing red diffuser face
  g.fillStyle = '#ff1c14';
  g.fillRect(6, 6, sw - 12, sh - 12);

  // Hot inner core
  const core = g.createRadialGradient(sw * 0.5, sh * 0.5, 4, sw * 0.5, sh * 0.5, sw * 0.55);
  core.addColorStop(0, 'rgba(255, 185, 165, 0.55)');
  core.addColorStop(1, 'rgba(255, 20, 12, 0)');
  g.fillStyle = core;
  g.fillRect(6, 6, sw - 12, sh - 12);

  // Devanagari text
  g.fillStyle = '#fff3ef';
  g.font = 'bold 38px "Noto Sans Devanagari", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('निकास', sw * 0.5, sh * 0.52);

  exitSignCanvas = c;
  return c;
}

function getCameraState(t, timeline) {
  const ev = timeline?.events || {};
  const panStart = ev.pan_start ?? 3.0;
  const panEnd = ev.pan_end ?? 4.0;
  const flickerT = ev.flicker ?? 3.55;
  const knocks = ev.knocks || [4.05, 4.37, 4.69];
  const firstKnock = knocks[0] ?? 4.05;

  // Pan: 0 = facing notice on right wall, 1 = looking straight down corridor
  let pan = 0;
  if (t >= panStart && t < panEnd) {
    pan = easeInOutQuad((t - panStart) / (panEnd - panStart));
  } else if (t >= panEnd) {
    pan = 1;
  }

  // Handheld breathing (~0.27 Hz) + tremor + slight roll; freezes on first knock
  const ht = Math.min(t, firstKnock);
  const fear = ht < panStart ? 0 : lerp(0, 1.05, clamp01((ht - panStart) / (firstKnock - panStart)));
  const hh = handheld(t, {
    breath: 1,
    tremor: 0.45,
    fear,
    freeze: firstKnock,
    rollScale: ht < panStart ? 0.5 : 1.0
  });

  // Tiny 1-2 px flinch at each knock
  let flinchX = 0;
  let flinchY = 0;
  for (let i = 0; i < knocks.length; i++) {
    const kt = knocks[i];
    if (t >= kt && t < kt + 0.16) {
      const dt = t - kt;
      const decay = Math.exp(-dt * 28);
      flinchX += (i % 2 === 0 ? 1.6 : -1.4) * decay;
      flinchY += -1.5 * decay;
    }
  }

  // Autofocus hunt: blurred -> lock at 0.9 -> slip at 2.0 -> lock at 2.35
  let blurAmount = 0;
  if (t < 0.45) {
    blurAmount = 0.55;
  } else if (t < 0.9) {
    const p = (t - 0.45) / 0.45;
    blurAmount = Math.max(0, 0.65 * (1 - easeOutCubic(p)) + Math.sin(p * Math.PI * 2.5) * 0.1 * (1 - p));
  } else if (t >= 2.0 && t < 2.35) {
    const p = (t - 2.0) / 0.35;
    blurAmount = Math.sin(p * Math.PI) * 0.45;
  }

  // Light flicker at 3.55 (0.1s blackout of nearest panel) + auto-exposure lag (~0.45s)
  const nearestPanelOff = t >= flickerT && t < flickerT + 0.1;
  let exposureMul = 1.0;
  let gainPump = 0.0;
  if (nearestPanelOff) {
    exposureMul = 0.42;
    gainPump = 0.55;
  } else if (t >= flickerT + 0.1 && t < flickerT + 0.55) {
    const p = (t - (flickerT + 0.1)) / 0.45;
    exposureMul = lerp(0.45, 1.0, easeOutCubic(p));
    gainPump = lerp(1.0, 0.08, p);
  }

  return {
    pan,
    shakeX: hh.x + flinchX,
    shakeY: hh.y + flinchY,
    roll: hh.roll,
    blurAmount,
    nearestPanelOff,
    exposureMul,
    gainPump
  };
}

function rgbScale(hexR, hexG, hexB, light, fogR, fogG, fogB, fogF) {
  const lr = hexR * light;
  const lg = hexG * light;
  const lb = hexB * light;
  const r = Math.round(clamp01(lerp(lr, fogR, fogF) / 255) * 255);
  const g = Math.round(clamp01(lerp(lg, fogG, fogF) / 255) * 255);
  const b = Math.round(clamp01(lerp(lb, fogB, fogF) / 255) * 255);
  return `rgb(${r},${g},${b})`;
}

function drawCorridor(ctx, cam) {
  const vpX = WORLD_W * 0.5 - (1 - cam.pan) * 860 + cam.shakeX * 1.1;
  const vpY = WORLD_H * 0.47 + cam.shakeY * 1.1;

  const focal = 420;
  const halfW = 1.65;
  const ceilH = 1.48;
  const floorH = 1.15;

  const panels = [
    { z: 2.0, on: !cam.nearestPanelOff, tint: [1.0, 0.96, 0.84] },
    { z: 5.0, on: true, tint: [0.98, 0.96, 0.86] },
    { z: 8.0, on: true, tint: [1.0, 0.95, 0.82] },
    { z: 11.0, on: true, tint: [0.95, 0.97, 0.85] },
    { z: 14.0, on: true, tint: [0.99, 0.94, 0.80] },
    { z: 17.0, on: false, tint: [1.0, 0.95, 0.82] }
  ];

  function localLightAt(z) {
    let sum = 0.04;
    for (let i = 0; i < panels.length; i++) {
      const p = panels[i];
      if (!p.on) continue;
      const dz = z - p.z;
      sum += 3.1 / (dz * dz + 2.1);
    }
    return Math.min(1.15, sum * cam.exposureMul);
  }

  const farLight = localLightAt(26.0);
  const bgR = Math.round(42 * farLight * 0.15);
  const bgG = Math.round(37 * farLight * 0.15);
  const bgB = Math.round(22 * farLight * 0.15);
  ctx.fillStyle = `rgb(${bgR},${bgG},${bgB})`;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  const numSlices = 34;
  const zMin = 0.7;
  const zMax = 26.0;

  for (let i = numSlices - 1; i >= 0; i--) {
    const t0 = i / numSlices;
    const t1 = (i + 1) / numSlices;
    const z0 = zMin + (zMax - zMin) * t0 * t0;
    const z1 = zMin + (zMax - zMin) * t1 * t1;
    const zMid = (z0 + z1) * 0.5;

    const s0 = focal / z0;
    const s1 = focal / z1;

    const l0 = vpX - halfW * s0;
    const r0 = vpX + halfW * s0;
    const tY0 = vpY - ceilH * s0;
    const bY0 = vpY + floorH * s0;

    const l1 = vpX - halfW * s1;
    const r1 = vpX + halfW * s1;
    const tY1 = vpY - ceilH * s1;
    const bY1 = vpY + floorH * s1;

    const light = localLightAt(zMid);
    const fogF = 1 - Math.exp(-zMid * 0.088);
    const fogR = 52 * light;
    const fogG = 46 * light;
    const fogB = 26 * light;

    const mottle = ((i * 7) % 3 === 0 ? 0.96 : 1.03);
    ctx.fillStyle = rgbScale(140 * mottle, 118 * mottle, 60 * mottle, light, fogR, fogG, fogB, fogF);
    ctx.beginPath();
    ctx.moveTo(l0, bY0);
    ctx.lineTo(r0, bY0);
    ctx.lineTo(r1, bY1);
    ctx.lineTo(l1, bY1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = rgbScale(214, 210, 192, light, fogR, fogG, fogB, fogF);
    ctx.beginPath();
    ctx.moveTo(l0, tY0);
    ctx.lineTo(r0, tY0);
    ctx.lineTo(r1, tY1);
    ctx.lineTo(l1, tY1);
    ctx.closePath();
    ctx.fill();

    if (i % 2 === 0) {
      ctx.strokeStyle = rgbScale(175, 170, 152, light * 0.9, fogR, fogG, fogB, fogF);
      ctx.lineWidth = Math.max(0.5, s1 * 0.006);
      ctx.beginPath();
      ctx.moveTo(l1, tY1);
      ctx.lineTo(r1, tY1);
      ctx.stroke();
    }

    const wallShade = 0.94 + ((i % 2) * 0.03);
    ctx.fillStyle = rgbScale(213 * wallShade, 189 * wallShade, 102 * wallShade, light, fogR, fogG, fogB, fogF);
    ctx.beginPath();
    ctx.moveTo(l0, tY0);
    ctx.lineTo(l1, tY1);
    ctx.lineTo(l1, bY1);
    ctx.lineTo(l0, bY0);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(r0, tY0);
    ctx.lineTo(r1, tY1);
    ctx.lineTo(r1, bY1);
    ctx.lineTo(r0, bY0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rgbScale(184, 160, 82, light, fogR, fogG, fogB, fogF);
    ctx.lineWidth = Math.max(0.6, s1 * 0.007);
    ctx.beginPath();
    ctx.moveTo(l1, tY1);
    ctx.lineTo(l1, bY1);
    ctx.moveTo(r1, tY1);
    ctx.lineTo(r1, bY1);
    ctx.stroke();

    ctx.fillStyle = rgbScale(77, 61, 38, light, fogR, fogG, fogB, fogF);
    const baseH0 = 0.14 * s0;
    const baseH1 = 0.14 * s1;
    ctx.beginPath();
    ctx.moveTo(l0, bY0 - baseH0);
    ctx.lineTo(l1, bY1 - baseH1);
    ctx.lineTo(l1, bY1);
    ctx.lineTo(l0, bY0);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(r0, bY0 - baseH0);
    ctx.lineTo(r1, bY1 - baseH1);
    ctx.lineTo(r1, bY1);
    ctx.lineTo(r0, bY0);
    ctx.closePath();
    ctx.fill();

    const cr0 = bY0 - (bY0 - tY0) * 0.38;
    const cr1 = bY1 - (bY1 - tY1) * 0.38;
    const crT0 = 0.055 * s0;
    const crT1 = 0.055 * s1;
    ctx.beginPath();
    ctx.moveTo(l0, cr0 - crT0);
    ctx.lineTo(l1, cr1 - crT1);
    ctx.lineTo(l1, cr1);
    ctx.lineTo(l0, cr0);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(r0, cr0 - crT0);
    ctx.lineTo(r1, cr1 - crT1);
    ctx.lineTo(r1, cr1);
    ctx.lineTo(r0, cr0);
    ctx.closePath();
    ctx.fill();

    for (let p = 0; p < panels.length; p++) {
      const panObj = panels[p];
      if (panObj.z >= z0 && panObj.z < z1) {
        const ps0 = focal / (panObj.z - 0.35);
        const ps1 = focal / (panObj.z + 0.35);
        const pw0 = 0.45 * ps0;
        const pw1 = 0.45 * ps1;
        const py0 = vpY - ceilH * ps0;
        const py1 = vpY - ceilH * ps1;
        if (panObj.on) {
          ctx.fillStyle = rgbScale(255, 248, 224, Math.min(1.0, 0.95 * cam.exposureMul + 0.25), fogR, fogG, fogB, fogF * 0.35);
        } else {
          ctx.fillStyle = rgbScale(48, 44, 36, light, fogR, fogG, fogB, fogF);
        }
        ctx.beginPath();
        ctx.moveTo(vpX - pw0, py0);
        ctx.lineTo(vpX + pw0, py0);
        ctx.lineTo(vpX + pw1, py1);
        ctx.lineTo(vpX - pw1, py1);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  const doors = [
    { side: -1, z0: 4.2, z1: 5.15 },
    { side: 1, z0: 7.2, z1: 8.15 },
    { side: -1, z0: 10.2, z1: 11.15 },
    { side: 1, z0: 13.2, z1: 14.15 },
    { side: -1, z0: 16.2, z1: 17.15 }
  ];
  for (let d = 0; d < doors.length; d++) {
    const door = doors[d];
    const zMid = (door.z0 + door.z1) * 0.5;
    const light = localLightAt(zMid);
    const fogF = 1 - Math.exp(-zMid * 0.088);
    const fogR = 52 * light;
    const fogG = 46 * light;
    const fogB = 26 * light;

    const s0 = focal / door.z0;
    const s1 = focal / door.z1;
    const x0 = vpX + door.side * halfW * s0;
    const x1 = vpX + door.side * halfW * s1;
    const top0 = vpY - (ceilH - 0.38) * s0;
    const bot0 = vpY + floorH * s0;
    const top1 = vpY - (ceilH - 0.38) * s1;
    const bot1 = vpY + floorH * s1;

    ctx.fillStyle = rgbScale(86, 68, 40, light, fogR, fogG, fogB, fogF);
    ctx.beginPath();
    ctx.moveTo(x0, top0);
    ctx.lineTo(x1, top1);
    ctx.lineTo(x1, bot1);
    ctx.lineTo(x0, bot0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rgbScale(52, 40, 24, light, fogR, fogG, fogB, fogF);
    ctx.lineWidth = Math.max(1, s1 * 0.02);
    ctx.stroke();
  }

  // Almost-human silhouette in the dead zone (z = 21.5m)
  {
    const sz = 21.5;
    const sc = focal / sz;
    const sx = vpX - 0.30 * sc;
    const sy = vpY + floorH * sc;
    const h = 2.08 * sc;

    ctx.save();
    const halo = ctx.createRadialGradient(sx, sy - h * 0.6, h * 0.05, sx, sy - h * 0.6, h * 1.1);
    halo.addColorStop(0, 'rgba(120, 34, 26, 0.55)');
    halo.addColorStop(0.55, 'rgba(70, 20, 15, 0.28)');
    halo.addColorStop(1, 'rgba(20, 8, 6, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sx, sy - h * 0.6, h * 1.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(sx, sy);
    ctx.fillStyle = 'rgba(2, 2, 2, 0.96)';
    ctx.beginPath();
    ctx.moveTo(-0.11 * h, 0);
    ctx.bezierCurveTo(-0.12 * h, -0.25 * h, -0.10 * h, -0.45 * h, -0.09 * h, -0.52 * h);
    ctx.bezierCurveTo(-0.15 * h, -0.46 * h, -0.18 * h, -0.34 * h, -0.17 * h, -0.27 * h);
    ctx.bezierCurveTo(-0.16 * h, -0.35 * h, -0.15 * h, -0.60 * h, -0.14 * h, -0.76 * h);
    ctx.bezierCurveTo(-0.13 * h, -0.82 * h, -0.05 * h, -0.83 * h, -0.032 * h, -0.88 * h);
    ctx.lineTo(-0.028 * h, -0.94 * h);
    ctx.bezierCurveTo(-0.048 * h, -0.96 * h, -0.045 * h, -1.03 * h, 0, -1.035 * h);
    ctx.bezierCurveTo(0.045 * h, -1.03 * h, 0.048 * h, -0.96 * h, 0.028 * h, -0.94 * h);
    ctx.lineTo(0.032 * h, -0.88 * h);
    ctx.bezierCurveTo(0.06 * h, -0.83 * h, 0.14 * h, -0.81 * h, 0.15 * h, -0.74 * h);
    ctx.bezierCurveTo(0.17 * h, -0.58 * h, 0.19 * h, -0.35 * h, 0.17 * h, -0.25 * h);
    ctx.bezierCurveTo(0.15 * h, -0.35 * h, 0.14 * h, -0.46 * h, 0.09 * h, -0.52 * h);
    ctx.bezierCurveTo(0.10 * h, -0.42 * h, 0.11 * h, -0.22 * h, 0.09 * h, 0);
    ctx.lineTo(0.03 * h, 0);
    ctx.bezierCurveTo(0.02 * h, -0.25 * h, 0.015 * h, -0.42 * h, 0, -0.45 * h);
    ctx.bezierCurveTo(-0.015 * h, -0.42 * h, -0.02 * h, -0.25 * h, -0.03 * h, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(92, 82, 60, 0.32)';
    ctx.lineWidth = Math.max(1.2, h * 0.025);
    ctx.beginPath();
    ctx.moveTo(0.04 * h, -0.86 * h);
    ctx.bezierCurveTo(0.09 * h, -0.83 * h, 0.14 * h, -0.80 * h, 0.15 * h, -0.73 * h);
    ctx.stroke();
    ctx.restore();
  }

  // Red EXIT sign (`निकास`) hanging over far end
  {
    const ez = 19.8;
    const esc = focal / ez;
    const ex = vpX;
    const ey = vpY - (ceilH - 0.18) * esc;
    const signW = 0.62 * esc;
    const signH = signW * (76 / 180);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const bloom = ctx.createRadialGradient(ex, ey, signH * 0.2, ex, ey, signW * 2.4);
    bloom.addColorStop(0, 'rgba(255, 34, 18, 0.55)');
    bloom.addColorStop(0.35, 'rgba(220, 16, 10, 0.22)');
    bloom.addColorStop(1, 'rgba(140, 0, 0, 0)');
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(ex, ey, signW * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const signImg = getExitSignCanvas();
    ctx.drawImage(signImg, ex - signW * 0.5, ey - signH * 0.5, signW, signH);
  }
}

function drawNoticeWallAndSheet(ctx, cam) {
  if (cam.pan >= 0.85) return;

  const noticeImg = getNoticeCanvas();
  const slideX = cam.pan * WORLD_W * 1.32;
  const wallLight = cam.exposureMul;

  ctx.save();
  ctx.translate(WORLD_W * 0.5 + cam.shakeX * 0.85 + slideX, WORLD_H * 0.5 + cam.shakeY * 0.85);
  ctx.rotate(cam.roll * (1 - cam.pan * 0.5));

  const wallLeft = -WORLD_W * 0.72;
  const wallW = WORLD_W * 1.44;
  const wallH = WORLD_H * 1.3;
  const r = Math.round(213 * wallLight);
  const g = Math.round(189 * wallLight);
  const b = Math.round(102 * wallLight);
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(wallLeft, -wallH * 0.5, wallW, wallH);

  ctx.fillStyle = `rgba(140, 114, 48, ${(0.12 * wallLight).toFixed(3)})`;
  for (let wx = wallLeft; wx < wallLeft + wallW; wx += 28) {
    ctx.fillRect(wx, -wallH * 0.5, 4, wallH);
  }

  const sheetW = 496;
  const sheetH = 456;
  ctx.fillStyle = 'rgba(20, 16, 8, 0.36)';
  ctx.beginPath();
  ctx.moveTo(-sheetW * 0.5 + 8, -sheetH * 0.5 + 8);
  ctx.lineTo(sheetW * 0.5 + 8, -sheetH * 0.5 + 8);
  ctx.lineTo(sheetW * 0.5 + 14, sheetH * 0.5 + 14);
  ctx.lineTo(-sheetW * 0.5 + 6, sheetH * 0.5 + 8);
  ctx.closePath();
  ctx.fill();

  ctx.drawImage(noticeImg, -sheetW * 0.5, -sheetH * 0.5, sheetW, sheetH);

  if (wallLight < 0.99) {
    ctx.fillStyle = `rgba(0,0,0,${(1 - wallLight).toFixed(3)})`;
    ctx.fillRect(-sheetW * 0.5, -sheetH * 0.5, sheetW, sheetH);
  }

  const tapeCoords = [
    [-sheetW * 0.5 + 4, -sheetH * 0.5 + 4, -0.62],
    [sheetW * 0.5 - 4, -sheetH * 0.5 + 4, 0.65],
    [-sheetW * 0.5 + 4, sheetH * 0.5 - 4, 0.58],
    [sheetW * 0.5 - 4, sheetH * 0.5 - 4, -0.60]
  ];
  for (let i = 0; i < tapeCoords.length; i++) {
    const [tx, ty, ang] = tapeCoords[i];
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(232, 224, 188, 0.58)';
    ctx.fillRect(-26, -9, 52, 18);
    ctx.strokeStyle = 'rgba(180, 168, 130, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-26, -9, 52, 18);
    ctx.restore();
  }

  ctx.restore();
}

let currentTime = 0;

export const VideoClock = {
  setTime(t) {
    currentTime = t;
  },

  draw(ctx, width, height, timeline) {
    const t = currentTime;
    const s = width / 1080;
    const pic = timeline?.picture || { x: 0, y: 555, w: 1080, h: 810 };
    const picX = pic.x * s;
    const picY = pic.y * s;
    const picW = pic.w * s;
    const picH = pic.h * s;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    const ev = timeline?.events || {};
    const stopT = ev.stop ?? 4.8;

    if (t >= stopT) {
      worldCtx.fillStyle = '#05070c';
      worldCtx.fillRect(0, 0, WORLD_W, WORLD_H);
    } else {
      const cam = getCameraState(t, timeline);
      const frameIndex = Math.round(t * (timeline?.fps || 30));

      worldCtx.clearRect(0, 0, WORLD_W, WORLD_H);
      if (cam.pan > 0.01) {
        drawCorridor(worldCtx, cam);
      }
      drawNoticeWallAndSheet(worldCtx, cam);
      vhs.blur(cam.blurAmount);

      const rollEnd = ev.roll_in_end ?? 0.45;
      const tearStart = ev.tear ?? 4.72;
      const inRoll = t < rollEnd;
      const rollP = inRoll ? clamp01(t / rollEnd) : 1.0;
      const vRollOffset = inRoll ? Math.round((1 - easeOutCubic(rollP)) * 210) : 0;
      const fadeIn = inRoll ? clamp01(t / 0.22) : 1.0;
      const wbSwing = inRoll ? (1 - rollP) * 0.22 : 0;
      const tearP = t >= tearStart ? clamp01((t - tearStart) / 0.08) : 0;
      const noiseBase = 11.0 + cam.gainPump * 26.0 + (inRoll ? (1 - rollP) * 28.0 : 0);

      vhs.apply(t, frameIndex, {
        noise: noiseBase,
        exposure: fadeIn,
        tear: tearP,
        roll: vRollOffset,
        rollBars: inRoll,
        wbSwing
      });
    }

    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(worldCanvas, 0, 0, WORLD_W, WORLD_H, picX, picY, picW, picH);

    drawCamcorderOSD(ctx, {
      t,
      rect: { x: picX, y: picY, w: picW, h: picH },
      s,
      rec: t < stopT,
      stop: t >= stopT,
      clockStart: '03:00:07 AM',
      date: 'NOV.29 2026',
      battery: 2,
      title: 'TAPE 03',
      titleUntil: 0.9
    });

    const caps = timeline?.captions || [];
    let activeText = null;
    for (let i = 0; i < caps.length; i++) {
      if (t >= caps[i].start_s && t <= caps[i].end_s) {
        activeText = caps[i].text;
        break;
      }
    }
    if (activeText) {
      drawCC608(ctx, activeText, {
        centerX: picX + picW * 0.5,
        y: picY + picH - Math.round(145 * s),
        s,
        font: '"Noto Sans Devanagari", sans-serif'
      });
    }
  }
};
