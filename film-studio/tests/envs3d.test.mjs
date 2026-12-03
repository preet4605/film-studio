import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createCanvas, GlobalFonts } from '../engine/lib/canvas.mjs';
import { project, createScene3D, createCamera, renderScene3D } from '../lib/scene3d.mjs';
import {
  ENV_NAMES,
  ENV_MOODS,
  buildEnvironment,
  renderEnvironment,
  drawFigure,
  figureBillboard,
} from '../lib/envs3d.mjs';
import { signatureFromImages, distance } from '../scripts/look_check.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENVS3D_PATH = path.resolve(__dirname, '../lib/envs3d.mjs');
const OUT_DIR = path.resolve(__dirname, 'out');
const OUT_SHEET = path.join(OUT_DIR, 'envs3d_sheet.png');
const OUT_MOODS_SHEET = path.join(OUT_DIR, 'envs3d_moods_sheet.png');
const OUT_METRICS = path.join(OUT_DIR, 'envs3d_metrics.json');

const EXPECTED_ENVS = [
  'railway-platform',
  'level-crossing',
  'haveli-corridor',
  'village-lane',
  'hospital-ward',
  'forest-trail',
];

const EXPECTED_PRESETS = ['establish', 'push', 'low', 'dutch', 'pov', 'reveal'];

function ensureFonts() {
  if (GlobalFonts.families && GlobalFonts.families.length > 0) return;
  const fontsDir = path.resolve(__dirname, '../engine/fonts');
  if (!fs.existsSync(fontsDir)) return;
  for (const file of fs.readdirSync(fontsDir).sort()) {
    if (/\.(ttf|otf)$/i.test(file)) {
      GlobalFonts.registerFromPath(path.join(fontsDir, file));
    }
  }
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

function buffersEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function meanAbsDiff(a, b) {
  let sum = 0;
  const n = (a.length / 4) * 3;
  for (let i = 0; i < a.length; i += 4) {
    sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
  }
  return sum / n;
}

function computeSignature(data) {
  const numPx = data.length / 4;
  const pixels = new Array(numPx);
  let lumSum = 0;
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    lumSum += lum;
    pixels[p] = { r, g, b, lum };
  }
  pixels.sort((a, b) => b.lum - a.lum);
  const topN = Math.max(1, Math.floor(numPx * 0.15));
  let tr = 0;
  let tg = 0;
  let tb = 0;
  for (let i = 0; i < topN; i++) {
    tr += pixels[i].r;
    tg += pixels[i].g;
    tb += pixels[i].b;
  }
  return [tr / topN, tg / topN, tb / topN, lumSum / numPx];
}

function euclidean(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    s += d * d;
  }
  return Math.sqrt(s);
}

test('1. every env builds, renders non-blank establish(0.5), and is deterministic', () => {
  assert.deepEqual(ENV_NAMES, EXPECTED_ENVS);

  const w = 270;
  const h = 480;
  for (const name of ENV_NAMES) {
    const env = buildEnvironment(name, { seed: 1, labels: { station: 'BHULGANJ' } });
    assert.equal(env.name, name);
    assert.equal(env.seed, 1);
    assert.ok(env.scene && env.look && env.anchors && env.cameras && typeof env.fx === 'function');

    const c1 = createCanvas(w, h);
    const ctx1 = c1.getContext('2d');
    const c2 = createCanvas(w, h);
    const ctx2 = c2.getContext('2d');

    const cam = env.cameras.establish(0.5);
    renderEnvironment(ctx1, env, cam, w, h, 1.5);
    renderEnvironment(ctx2, env, cam, w, h, 1.5);

    const d1 = ctx1.getImageData(0, 0, w, h).data;
    const d2 = ctx2.getImageData(0, 0, w, h).data;

    const variance = rgbVariance(d1);
    assert.ok(variance > 8, `${name} render should be non-blank (RGB variance=${variance.toFixed(2)})`);
    assert.ok(buffersEqual(d1, d2), `${name} renderEnvironment must be deterministic`);
  }
});

test('2. every camera preset of every env returns finite fields at u=0,0.5,1 and renders', () => {
  const w = 270;
  const h = 480;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  for (const name of ENV_NAMES) {
    const env = buildEnvironment(name, { seed: 1 });
    for (const preset of EXPECTED_PRESETS) {
      assert.equal(typeof env.cameras[preset], 'function', `${name} missing camera preset ${preset}`);
      for (const u of [0, 0.5, 1]) {
        const cam = env.cameras[preset](u, { handheld: 0.3 });
        for (const k of ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'fov']) {
          assert.ok(Number.isFinite(cam[k]), `${name}.${preset}(${u}).${k} not finite: ${cam[k]}`);
        }
        renderEnvironment(ctx, env, cam, w, h, u * 3);
      }
      const dutchCam = env.cameras.dutch(0.5);
      assert.ok(
        Math.abs(dutchCam.roll) >= 8 && Math.abs(dutchCam.roll) <= 14,
        `${name}.dutch roll=${dutchCam.roll} expected in 8..14`
      );
    }
  }
});

test('3. distinct looks: pairwise Euclidean distance >= 18 across all 6 environments', () => {
  const w = 270;
  const h = 480;
  const sigs = [];

  for (const name of ENV_NAMES) {
    const env = buildEnvironment(name, { seed: 1 });
    const canvas = createCanvas(w, h);
    const ctx = canvas.getContext('2d');
    renderEnvironment(ctx, env, env.cameras.establish(0.5), w, h, 1.0);
    const sig = computeSignature(ctx.getImageData(0, 0, w, h).data);
    sigs.push({ name, sig });
  }

  let minDist = Infinity;
  let minPair = '';
  for (let i = 0; i < sigs.length; i++) {
    for (let j = i + 1; j < sigs.length; j++) {
      const dist = euclidean(sigs[i].sig, sigs[j].sig);
      if (dist < minDist) {
        minDist = dist;
        minPair = `${sigs[i].name} vs ${sigs[j].name}`;
      }
      assert.ok(
        dist >= 18,
        `Pair ${sigs[i].name} vs ${sigs[j].name} distance ${dist.toFixed(2)} < 18 (${sigs[i].sig.map((v) => v.toFixed(1))} vs ${sigs[j].sig.map((v) => v.toFixed(1))})`
      );
    }
  }
  console.log(`Signature pairwise min distance: ${minDist.toFixed(2)} (${minPair})`);
  for (const s of sigs) {
    console.log(`  ${s.name}: [${s.sig.map((v) => v.toFixed(1)).join(', ')}]`);
  }
});

test('4. seed variation: seed 1 vs 2 produces mean absolute pixel difference > 2', () => {
  const w = 270;
  const h = 480;
  for (const name of ENV_NAMES) {
    const env1 = buildEnvironment(name, { seed: 1 });
    const env2 = buildEnvironment(name, { seed: 2 });

    const c1 = createCanvas(w, h);
    const ctx1 = c1.getContext('2d');
    const c2 = createCanvas(w, h);
    const ctx2 = c2.getContext('2d');

    const cam = env1.cameras.establish(0.5);
    renderEnvironment(ctx1, env1, cam, w, h, 1.0);
    renderEnvironment(ctx2, env2, cam, w, h, 1.0);

    const diff = meanAbsDiff(ctx1.getImageData(0, 0, w, h).data, ctx2.getImageData(0, 0, w, h).data);
    assert.ok(diff > 2, `${name} seed 1 vs 2 meanAbsDiff=${diff.toFixed(2)} expected > 2`);
  }
});

test('5. anchors contain subject, far, near and env-specific anchor with finite numbers', () => {
  const envSpecific = {
    'railway-platform': 'bench5',
    'level-crossing': 'barrier',
    'haveli-corridor': 'door3',
    'village-lane': 'well',
    'hospital-ward': 'bed4',
    'forest-trail': 'clearing',
  };

  for (const name of ENV_NAMES) {
    const env = buildEnvironment(name, { seed: 1 });
    for (const key of ['subject', 'far', 'near', envSpecific[name]]) {
      const a = env.anchors[key];
      assert.ok(a && typeof a === 'object', `${name} missing anchor ${key}`);
      for (const axis of ['x', 'y', 'z']) {
        assert.ok(Number.isFinite(a[axis]), `${name}.anchors.${key}.${axis} not finite`);
      }
    }
  }
});

test('6. drawFigure renders non-blank and deterministically for all garments x poses, full-body rim, and figureBillboard; writes figures_sheet.png', () => {
  ensureFonts();
  const pw = 100;
  const ph = 200;
  const info = { depth: 5, fog: 0.2, light: 0.6, t: 0 };
  const garments = ['shawl', 'kurta', 'frock', 'none'];
  const poses = ['stand', 'sit', 'walk', 'hang'];

  for (const garment of garments) {
    for (const pose of poses) {
      const opts = { pose, garment, color: '#07080a', eyes: '#ff3b3b', rim: '#a8d0d8', phase: 0.4 };
      const c1 = createCanvas(pw, ph);
      const ctx1 = c1.getContext('2d');
      ctx1.fillStyle = '#20262c';
      ctx1.fillRect(0, 0, pw, ph);
      drawFigure(ctx1, pw, ph, info, opts);

      const c2 = createCanvas(pw, ph);
      const ctx2 = c2.getContext('2d');
      ctx2.fillStyle = '#20262c';
      ctx2.fillRect(0, 0, pw, ph);
      drawFigure(ctx2, pw, ph, info, opts);

      const d1 = ctx1.getImageData(0, 0, pw, ph).data;
      const d2 = ctx2.getImageData(0, 0, pw, ph).data;
      assert.ok(rgbVariance(d1) > 10, `drawFigure garment=${garment} pose=${pose} should be non-blank`);
      assert.ok(buffersEqual(d1, d2), `drawFigure garment=${garment} pose=${pose} must be deterministic`);
    }
  }

  // Rim must change pixels along the silhouette edge in the lower half of the box, not only at the head
  for (const garment of garments) {
    const cNoRim = createCanvas(pw, ph);
    const ctxNoRim = cNoRim.getContext('2d');
    ctxNoRim.fillStyle = '#2a2e33';
    ctxNoRim.fillRect(0, 0, pw, ph);
    drawFigure(ctxNoRim, pw, ph, info, { pose: 'stand', garment, color: '#07080a', eyes: '#ff3b3b', phase: 0 });

    const cRim = createCanvas(pw, ph);
    const ctxRim = cRim.getContext('2d');
    ctxRim.fillStyle = '#2a2e33';
    ctxRim.fillRect(0, 0, pw, ph);
    drawFigure(ctxRim, pw, ph, info, { pose: 'stand', garment, color: '#07080a', eyes: '#ff3b3b', rim: '#a8d0d8', phase: 0 });

    const dNoRim = ctxNoRim.getImageData(0, 0, pw, ph).data;
    const dRim = ctxRim.getImageData(0, 0, pw, ph).data;
    const halfOffset = Math.floor(ph / 2) * pw * 4;
    let lowerChanged = 0;
    for (let i = halfOffset; i < dRim.length; i += 4) {
      if (dRim[i] !== dNoRim[i] || dRim[i + 1] !== dNoRim[i + 1] || dRim[i + 2] !== dNoRim[i + 2]) {
        lowerChanged++;
      }
    }
    assert.ok(lowerChanged >= 15, `garment=${garment} rim must change pixels in lower half (changed=${lowerChanged})`);
  }

  // figureBillboard adds a billboard and renders cleanly with soft contact shadow
  const scene = createScene3D({ background: '#1a1e24', fog: { color: '#1a1e24', near: 2, far: 20 }, ambient: 0.35 });
  const bb = figureBillboard(scene, {
    x: 0,
    z: 5,
    height: 1.75,
    garment: 'kurta',
    build: 'tall-thin',
    headTilt: 0.18,
    eyes: '#ff3b3b',
    rim: '#a8d0d8',
  });
  assert.equal(scene.billboards.length, 1);
  assert.ok(bb && bb.type === 'billboard');
  assert.ok(Math.abs(bb.w - 1.75 * 0.55) < 1e-6 && bb.h === 1.75);
  const fbCanvas = createCanvas(180, 320);
  const fbCtx = fbCanvas.getContext('2d');
  renderScene3D(fbCtx, scene, createCamera({ x: 0, y: 1.3, z: 0 }), 180, 320, 0.5);
  assert.ok(rgbVariance(fbCtx.getImageData(0, 0, 180, 320).data) > 5);

  // Write skill/film-studio/tests/out/figures_sheet.png (4 garments x 4 poses, 135x240 cells)
  const cellW = 135;
  const cellH = 240;
  const sheet = createCanvas(cellW * poses.length, cellH * garments.length);
  const sctx = sheet.getContext('2d');
  for (let r = 0; r < garments.length; r++) {
    const garment = garments[r];
    for (let c = 0; c < poses.length; c++) {
      const pose = poses[c];
      const cell = createCanvas(cellW, cellH);
      const cctx = cell.getContext('2d');
      cctx.fillStyle = '#2a2e33';
      cctx.fillRect(0, 0, cellW, cellH);
      drawFigure(cctx, cellW, cellH, { depth: 4, fog: 0.1, light: 0.6, t: 0 }, {
        pose,
        garment,
        color: '#07080a',
        eyes: '#ff3b3b',
        rim: '#a8d0d8',
        phase: 0.35,
      });

      cctx.save();
      cctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      cctx.fillRect(4, 4, cellW - 8, 16);
      cctx.font = 'bold 9px "Noto Sans", "DejaVu Sans", sans-serif';
      cctx.fillStyle = '#ffffff';
      cctx.textBaseline = 'middle';
      cctx.fillText(`${garment} · ${pose}`, 8, 12);
      cctx.restore();

      sctx.drawImage(cell, c * cellW, r * cellH);
    }
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outFigSheet = path.join(OUT_DIR, 'figures_sheet.png');
  fs.writeFileSync(outFigSheet, sheet.toBuffer('image/png'));
  assert.ok(fs.existsSync(outFigSheet) && fs.statSync(outFigSheet).size > 5000);
});

test('7. perf: each env averages < 150 ms/frame at 540x960 over 3 frames', () => {
  const w = 540;
  const h = 960;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  for (const name of ENV_NAMES) {
    const env = buildEnvironment(name, { seed: 1 });
    // Warmup 1 frame outside timed average
    renderEnvironment(ctx, env, env.cameras.establish(0.25), w, h, 0.5);

    const t0 = process.hrtime.bigint();
    for (let f = 0; f < 3; f++) {
      const u = f / 2;
      renderEnvironment(ctx, env, env.cameras.establish(u), w, h, f * 0.8);
    }
    const elapsedMs = Number(process.hrtime.bigint() - t0) / 1e6;
    const avgMs = elapsedMs / 3;
    console.log(`Perf ${name}: ${avgMs.toFixed(2)} ms/frame @ 540x960`);
    assert.ok(avgMs < 150, `${name} averaged ${avgMs.toFixed(2)} ms/frame (>= 150 ms)`);
  }
});

test('8. envs3d.mjs contains none of Math.random, Date.now, performance.now, requestAnimationFrame', () => {
  const src = fs.readFileSync(ENVS3D_PATH, 'utf8');
  for (const forbidden of ['Math.random', 'Date.now', 'performance.now', 'requestAnimationFrame']) {
    assert.ok(!src.includes(forbidden), `Forbidden non-deterministic call "${forbidden}" found in envs3d.mjs`);
  }
});

test('9. generate contact sheet envs3d_sheet.png (6 rows x 2 cols, 270x480 cells)', () => {
  ensureFonts();
  const cellW = 270;
  const cellH = 480;
  const cols = 2;
  const rows = ENV_NAMES.length;

  const sheet = createCanvas(cellW * cols, cellH * rows);
  const sctx = sheet.getContext('2d');

  const secondPreset = {
    'railway-platform': 'dutch',
    'level-crossing': 'low',
    'haveli-corridor': 'push',
    'village-lane': 'reveal',
    'hospital-ward': 'dutch',
    'forest-trail': 'low',
  };

  for (let r = 0; r < rows; r++) {
    const name = ENV_NAMES[r];
    const env = buildEnvironment(name, { seed: 1, labels: { station: 'BHULGANJ' } });
    const presets = ['establish', secondPreset[name]];

    for (let c = 0; c < cols; c++) {
      const cell = createCanvas(cellW, cellH);
      const cctx = cell.getContext('2d');
      const presetName = presets[c];
      renderEnvironment(cctx, env, env.cameras[presetName](0.5), cellW, cellH, 1.2);

      // Label top-left
      cctx.save();
      cctx.fillStyle = 'rgba(0, 0, 0, 0.68)';
      cctx.fillRect(6, 6, cellW - 12, 24);
      cctx.font = 'bold 12px "Noto Sans", "DejaVu Sans", sans-serif';
      cctx.fillStyle = '#ffffff';
      cctx.textBaseline = 'middle';
      cctx.fillText(`${name} · ${presetName}`, 12, 18);
      cctx.restore();

      sctx.drawImage(cell, c * cellW, r * cellH);
    }
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT_SHEET, sheet.toBuffer('image/png'));
  assert.ok(fs.existsSync(OUT_SHEET) && fs.statSync(OUT_SHEET).size > 10000);
});

function computeFrameMetrics(data) {
  const numPx = data.length / 4;
  let lumSum = 0;
  let satSum = 0;
  let darkCount = 0;
  let hiCount = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : ((max - min) / max) * 255;
    lumSum += lum;
    satSum += sat;
    if (lum < 30) darkCount++;
    if (lum > 150) hiCount++;
  }
  return {
    lum: Number((lumSum / numPx).toFixed(2)),
    sat: Number((satSum / numPx).toFixed(2)),
    dark: Number(((darkCount / numPx) * 100).toFixed(2)),
    hi: Number(((hiCount / numPx) * 100).toFixed(2)),
  };
}

test('10. night-horror lighting targets on establish(0.5) for seed 1 and 2 + write envs3d_metrics.json', () => {
  const w = 270;
  const h = 480;
  const metrics = {};

  for (const name of ENV_NAMES) {
    metrics[name] = {};
    for (const seed of [1, 2]) {
      const env = buildEnvironment(name, { seed, labels: { station: 'BHULGANJ' } });
      const canvas = createCanvas(w, h);
      const ctx = canvas.getContext('2d');
      renderEnvironment(ctx, env, env.cameras.establish(0.5), w, h, 1.2);

      const m = computeFrameMetrics(ctx.getImageData(0, 0, w, h).data);
      const key = `seed${seed}`;
      metrics[name][key] = m;

      assert.ok(m.lum >= 20 && m.lum <= 50, `${name} ${key} lum=${m.lum} expected in 20..50`);
      assert.ok(m.dark >= 18, `${name} ${key} dark=${m.dark}% expected >= 18%`);
      assert.ok(m.hi >= 0.4, `${name} ${key} hi=${m.hi}% expected >= 0.4%`);
      assert.ok(m.sat <= 160, `${name} ${key} sat=${m.sat} expected <= 160`);
    }
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT_METRICS, JSON.stringify(metrics, null, 2) + '\n');
  assert.ok(fs.existsSync(OUT_METRICS) && fs.statSync(OUT_METRICS).size > 50);
});

test('11. ENV_MOODS has 3 moods per env, first is default, env.mood is set, unknown mood throws', () => {
  for (const name of ENV_NAMES) {
    const moods = ENV_MOODS[name];
    assert.ok(Array.isArray(moods) && moods.length === 3, `${name} must have 3 moods`);
    const defEnv = buildEnvironment(name, { seed: 1 });
    assert.equal(defEnv.mood, moods[0], `${name} default mood must be ${moods[0]}`);
    const nullEnv = buildEnvironment(name, { seed: 1, mood: null });
    assert.equal(nullEnv.mood, moods[0]);

    for (const m of moods) {
      const env = buildEnvironment(name, { seed: 1, mood: m });
      assert.equal(env.mood, m);
    }

    assert.throws(
      () => buildEnvironment(name, { seed: 1, mood: 'nonexistent-mood' }),
      (err) => err instanceof Error && moods.every((m) => err.message.includes(m)),
      `${name} unknown mood must throw an Error listing valid moods`
    );
  }
});

test('12. seeded camera variety keeps subject anchor inside frame for establish(0.5)', () => {
  const w = 540;
  const h = 960;
  for (const name of ENV_NAMES) {
    const cam1 = buildEnvironment(name, { seed: 1 }).cameras.establish(0.5);
    const cam2 = buildEnvironment(name, { seed: 2 }).cameras.establish(0.5);
    assert.ok(
      cam1.x !== cam2.x || cam1.y !== cam2.y || cam1.fov !== cam2.fov,
      `${name} seeded camera offsets must vary between seeds`
    );
    for (let seed = 1; seed <= 10; seed++) {
      const env = buildEnvironment(name, { seed });
      const cam = env.cameras.establish(0.5);
      const p = project(cam, env.anchors.subject, w, h);
      assert.ok(p !== null, `${name} seed=${seed} subject projected to null`);
      assert.ok(
        p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h,
        `${name} seed=${seed} subject (${p.x.toFixed(1)}, ${p.y.toFixed(1)}) outside ${w}x${h}`
      );
    }
  }
});

test('13. mood distinctness: every mood pair within an env has look_check distance >= 18', () => {
  const w = 540;
  const h = 960;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  for (const name of ENV_NAMES) {
    const moods = ENV_MOODS[name];
    const sigs = [];
    for (const mood of moods) {
      const env = buildEnvironment(name, { seed: 1, labels: { station: 'BHULGANJ' }, mood });
      const imgs = [];
      for (const u of [0.3, 0.6]) {
        renderEnvironment(ctx, env, env.cameras.establish(u), w, h, 1);
        imgs.push(ctx.getImageData(0, 0, w, h));
      }
      sigs.push({ mood, sig: signatureFromImages(imgs) });
    }

    console.log(`Mood distance matrix (${name}):`);
    for (let i = 0; i < sigs.length; i++) {
      const row = [];
      for (let j = 0; j < sigs.length; j++) {
        const d = i === j ? 0 : distance(sigs[i].sig, sigs[j].sig);
        row.push(d.toFixed(1).padStart(5));
      }
      console.log(`  ${sigs[i].mood.padEnd(16)} ${row.join(' ')}`);
    }

    for (let i = 0; i < sigs.length; i++) {
      for (let j = i + 1; j < sigs.length; j++) {
        const d = distance(sigs[i].sig, sigs[j].sig);
        assert.ok(
          d >= 18,
          `${name}: ${sigs[i].mood} vs ${sigs[j].mood} distance=${d.toFixed(2)} < 18`
        );
      }
    }
  }
});

test('14. night-horror targets hold for EVERY mood at seed 1', () => {
  const w = 270;
  const h = 480;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  for (const name of ENV_NAMES) {
    for (const mood of ENV_MOODS[name]) {
      const env = buildEnvironment(name, { seed: 1, labels: { station: 'BHULGANJ' }, mood });
      renderEnvironment(ctx, env, env.cameras.establish(0.5), w, h, 1.2);
      const m = computeFrameMetrics(ctx.getImageData(0, 0, w, h).data);
      assert.ok(
        m.lum >= 20 && m.lum <= 50,
        `${name}/${mood} lum=${m.lum} expected in 20..50`
      );
      assert.ok(m.dark >= 18, `${name}/${mood} dark=${m.dark}% expected >= 18%`);
      assert.ok(m.hi >= 0.4, `${name}/${mood} hi=${m.hi}% expected >= 0.4%`);
      assert.ok(m.sat <= 160, `${name}/${mood} sat=${m.sat} expected <= 160`);
    }
  }
});

test('15. rain mood renders are byte-identical deterministic at the same t', () => {
  const w = 270;
  const h = 480;
  const c1 = createCanvas(w, h);
  const ctx1 = c1.getContext('2d');
  const c2 = createCanvas(w, h);
  const ctx2 = c2.getContext('2d');

  const env = buildEnvironment('railway-platform', { seed: 3, mood: 'sodium-rain' });
  const cam = env.cameras.establish(0.5);
  renderEnvironment(ctx1, env, cam, w, h, 1.75);
  renderEnvironment(ctx2, env, cam, w, h, 1.75);
  assert.ok(
    buffersEqual(ctx1.getImageData(0, 0, w, h).data, ctx2.getImageData(0, 0, w, h).data),
    'sodium-rain render must be byte-identical at same t'
  );
});

test('16. perf: every mood < 70 ms/frame at 540x960 (best of 3)', () => {
  const w = 540;
  const h = 960;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  for (const name of ENV_NAMES) {
    for (const mood of ENV_MOODS[name]) {
      const env = buildEnvironment(name, { seed: 1, labels: { station: 'BHULGANJ' }, mood });
      const cam = env.cameras.establish(0.5);
      // Warmup 1 frame
      renderEnvironment(ctx, env, cam, w, h, 0.5);

      let best = Infinity;
      for (let i = 0; i < 3; i++) {
        const t0 = process.hrtime.bigint();
        renderEnvironment(ctx, env, cam, w, h, 0.8 + i * 0.4);
        const ms = Number(process.hrtime.bigint() - t0) / 1e6;
        if (ms < best) best = ms;
      }
      console.log(`Perf ${name}/${mood}: ${best.toFixed(2)} ms/frame @ 540x960`);
      assert.ok(best < 70, `${name}/${mood} best=${best.toFixed(2)} ms (>= 70 ms)`);
    }
  }
});

test('17. generate mood contact sheet envs3d_moods_sheet.png (6 rows x 3 cols, 180x320 cells)', () => {
  ensureFonts();
  const cellW = 180;
  const cellH = 320;
  const cols = 3;
  const rows = ENV_NAMES.length;

  const sheet = createCanvas(cellW * cols, cellH * rows);
  const sctx = sheet.getContext('2d');

  for (let r = 0; r < rows; r++) {
    const name = ENV_NAMES[r];
    const moods = ENV_MOODS[name];
    for (let c = 0; c < cols; c++) {
      const mood = moods[c];
      const env = buildEnvironment(name, { seed: 1, labels: { station: 'BHULGANJ' }, mood });
      const cell = createCanvas(cellW, cellH);
      const cctx = cell.getContext('2d');
      renderEnvironment(cctx, env, env.cameras.establish(0.5), cellW, cellH, 1.2);

      cctx.save();
      cctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
      cctx.fillRect(4, 4, cellW - 8, 20);
      cctx.font = 'bold 9px "Noto Sans", "DejaVu Sans", sans-serif';
      cctx.fillStyle = '#ffffff';
      cctx.textBaseline = 'middle';
      cctx.fillText(`${name} · ${mood}`, 8, 14, cellW - 16);
      cctx.restore();

      sctx.drawImage(cell, c * cellW, r * cellH);
    }
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT_MOODS_SHEET, sheet.toBuffer('image/png'));
  assert.ok(fs.existsSync(OUT_MOODS_SHEET) && fs.statSync(OUT_MOODS_SHEET).size > 10000);
});
