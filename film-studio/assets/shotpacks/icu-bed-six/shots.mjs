// Bed number 6: shot list (anchored to script line ids). NIGHT reel, lights off.
// Light sources: bed monitors (cold cyan), corridor tube light (cold blue, flickers), Sister Mercy's desk lamp (only warm source).
import { W, H, composeLayers, cached, dust, fog, lightShaft, glow, ellipse, rrect, poly, fillStroke, radial, linear, lerp, smooth, easeInOut, easeOut, clamp, noise1, mulberry32 } from '../../kit/core.mjs';
import { drawCharacter, drawHand, drawSilhouette, SKIN } from '../../kit/chars.mjs';
import { devText } from '../../kit/sets.mjs';
import { autoNight } from '../../kit/night.mjs';
import { sonu as sonuPreset, mama as mamaPreset } from '../../kits/originals-kit2/cast.mjs';

const OUT = '#141018';
const CY = '120,240,230';

export default function spec(tl) {
  const word = (id, i) => tl.words.filter((w) => w.line_id === id)[i].start_s;
  const L = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
  const END = L.n16.end_s;
  const CLICK = word('n9', 0);

  // ---------- characters ----------
  const nurse = (o = {}) => sonuPreset({ clothes: '#e6eef0', mustache: false, eyes: { lookX: 0 }, ...o });
  const patient = (o = {}) => sonuPreset({ clothes: '#9fb0b8', mustache: false, skin: '#c9b377', bags: true, blush: false, eyes: { mode: 'closed', lids: 1 }, mouth: 'open', mouthOpen: 0.25, life: 0, ...o });
  const mercy = (o = {}) => ({ hair: 'open_long', skin: SKIN.light, bindi: '#902030', clothes: '#eef2f2', blush: false, bags: true, brows: 'neutral', eyes: { lids: 0.3 }, mouth: 'smile', ...o });
  const verma = (o = {}) => mamaPreset({ clothes: '#f2f2f2', glasses: '#202020', mouth: 'neutral', brows: 'angry', eyes: { lids: 0.35, lookY: 0.5 }, ...o });
  function cap(x, X, Y, s) { // nurse's cap on Sister Mercy
    x.save(); x.translate(X, Y - 128 * s); x.scale(s, s);
    poly(x, [[-80, 10], [80, 10], [64, -46], [-64, -46]]); fillStroke(x, '#f6f8f8', OUT, 5);
    x.fillStyle = '#c02030'; x.fillRect(-7, -38, 14, 40); x.fillRect(-20, -25, 40, 14); x.restore();
  }
  function idCard(x, cx, cy, s, { text = 'नर्स', sub = 'आई सी यू', red = false, rot = 0 } = {}) {
    x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s);
    x.strokeStyle = '#3a6a9a'; x.lineWidth = 8; x.beginPath(); x.moveTo(0, -150); x.lineTo(0, -95); x.stroke();
    rrect(x, -130, -95, 260, 190, 14); fillStroke(x, red ? '#cfc4c4' : '#f2f6f6', OUT, 5);
    x.fillStyle = red ? '#b02030' : '#2a6a8a'; x.fillRect(-130, -95, 260, 40);
    devText(x, 'हैलट अस्पताल', 0, -75, 22, '#ffffff', { stroke: 'rgba(0,0,0,0)', lw: 1 });
    devText(x, text, 0, -5, red ? 50 : 54, red ? '#a01020' : '#1a2a3a', { stroke: 'rgba(0,0,0,0)', lw: 1 });
    devText(x, sub, 0, 55, 32, '#2a3a4a', { stroke: 'rgba(0,0,0,0)', lw: 1 });
    x.restore();
  }

  // ---------- ECG monitor ----------
  // bpm(t) gives heart rate; flat after `flatAt`
  function monitor(x, cx, cy, s, t, { bpm = 72, flat = false, glowA = 0.5, label = '6' } = {}) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -200, -140, 400, 280, 18); fillStroke(x, '#20262c', OUT, 7);
    rrect(x, -178, -118, 356, 210, 8); x.fillStyle = '#04100f'; x.fill();
    x.save(); x.beginPath(); x.rect(-178, -118, 356, 210); x.clip();
    x.strokeStyle = 'rgba(80,200,190,0.12)'; x.lineWidth = 1; for (let i = -170; i < 180; i += 30) { x.beginPath(); x.moveTo(i, -118); x.lineTo(i, 92); x.stroke(); }
    x.strokeStyle = `rgb(${CY})`; x.lineWidth = 5; x.lineJoin = 'round'; x.shadowColor = `rgb(${CY})`; x.shadowBlur = 14;
    x.beginPath();
    const per = 60 / bpm, speed = 160; // px per second
    for (let px = -178; px <= 178; px += 3) {
      const tt = t - (178 - px) / speed; const ph = ((tt % per) + per) % per / per;
      let y = 0;
      if (!flat) { if (ph > 0.10 && ph < 0.14) y = -22 * Math.sin((ph - 0.1) / 0.04 * Math.PI); else if (ph > 0.18 && ph < 0.2) y = 18; else if (ph >= 0.2 && ph < 0.23) y = -120 * Math.sin((ph - 0.2) / 0.03 * Math.PI); else if (ph >= 0.23 && ph < 0.26) y = 30; else if (ph > 0.36 && ph < 0.46) y = -26 * Math.sin((ph - 0.36) / 0.1 * Math.PI); }
      if (px === -178) x.moveTo(px, y); else x.lineTo(px, y);
    }
    x.stroke(); x.shadowBlur = 0; x.restore();
    devText(x, flat ? '0' : String(Math.round(bpm)), 130, -80, 44, `rgb(${CY})`, { stroke: 'rgba(0,0,0,0)', lw: 1 });
    devText(x, 'बेड ' + label, -120, 116, 28, '#9ab', { stroke: 'rgba(0,0,0,0)', lw: 1 });
    x.restore();
  }
  // nurse's fear drives bed-6 bpm
  const bpm6 = (t) => {
    if (t < L.n3.start_s) return 74;
    if (t < L.n4.start_s) return lerp(74, 132, smooth((t - word('n3', 3)) / 1.2));
    if (t < L.n5.start_s) return lerp(132, 84, smooth((t - L.n4.start_s) / 2));
    if (t < word('n5', 5)) return 62;
    if (t < L.n6.start_s) return 140;
    if (t < L.n8.start_s) return lerp(86, 118, (t - L.n6.start_s) / (L.n8.start_s - L.n6.start_s));
    return 150;
  };

  // ---------- sets ----------
  function bed(x, cx, cy, s, { occupied = false, sheet = '#d8e2e6' } = {}) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    x.strokeStyle = '#6a7a84'; x.lineWidth = 10; x.beginPath(); x.moveTo(-330, -260); x.lineTo(-330, 140); x.moveTo(330, -120); x.lineTo(330, 140); x.stroke();
    rrect(x, -350, -60, 700, 150, 20); fillStroke(x, sheet, OUT, 6);
    rrect(x, -320, -110, 190, 70, 30); fillStroke(x, '#eef2f4', OUT, 5); // pillow
    if (occupied) { rrect(x, -150, -100, 480, 90, 40); fillStroke(x, '#b8c8d0', OUT, 5); }
    x.restore();
  }
  const ward = cached('ward', (x) => {
    x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#2e4a52'], [1, '#18282e']]); x.fillRect(-300, -300, W + 600, H + 600);
    rrect(x, 640, 180, 360, 420, 8); fillStroke(x, '#1a3a64', OUT, 6); x.fillStyle = 'rgba(200,220,255,0.5)'; ellipse(x, 900, 270, 40, 40); x.fill(); // window, moon
    x.fillStyle = '#5a7078'; x.fillRect(780, 180, 10, 420); x.fillRect(640, 380, 360, 10);
    x.fillStyle = '#22343a'; x.fillRect(-300, 1300, W + 600, 900);
    for (let i = 0; i < 6; i++) { x.strokeStyle = 'rgba(120,150,160,0.18)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-300, 1320 + i * i * 22); x.lineTo(W + 300, 1320 + i * i * 22); x.stroke(); }
  });
  const corridor = cached('corridor', (x) => {
    x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#3a5070'], [1, '#1a2434']]); x.fillRect(-300, -300, W + 600, H + 600);
    poly(x, [[-300, 1250], [W + 300, 1250], [W + 300, H + 300], [-300, H + 300]]); x.fillStyle = '#2a3646'; x.fill();
    rrect(x, 200, 160, 680, 40, 16); fillStroke(x, '#eaf4ff', OUT, 4); // tube light
    for (let i = 0; i < 5; i++) { rrect(x, -200 + i * 300, 500, 200, 360, 6); fillStroke(x, '#24324a', OUT, 4); }
    devText(x, 'आई सी यू  वार्ड २', 540, 420, 44, '#c8d8e8', { stroke: '#101820', lw: 4 });
  });
  const deskBg = cached('desk', (x) => {
    x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#2a3a44'], [1, '#141c22']]); x.fillRect(-300, -300, W + 600, H + 600);
    x.fillStyle = '#2a3238'; for (let i = 0; i < 5; i++) { rrect(x, 80 + i * 180, 300, 150, 260, 6); fillStroke(x, '#24323a', OUT, 4); }
  });
  const darkRow = cached('rowWard', (x) => { // long ward, rows of beds, monitors glowing
    x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#1e2e36'], [1, '#0e161a']]); x.fillRect(-300, -300, W + 600, H + 600);
    x.fillStyle = '#18242a'; x.fillRect(-300, 1150, W + 600, 1000);
  });

  const tube = (t) => 1 - 0.6 * (noise1(t * 7, 3) > 0.62 ? 1 : 0) * (noise1(t * 1.3, 9) > 0.3 ? 1 : 0);
  const camPush = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => ({ x: lerp(x0, x1, easeInOut(env.p)), y: lerp(y0, y1, easeInOut(env.p)), zoom: lerp(z0, z1, easeInOut(env.p)), shakeX: env.shakeX, shakeY: env.shakeY });
  const haze = (ctx, env, c = '110,170,190', a = 0.07) => { fog(ctx, env.t, { color: c, alpha: a, y: 1300, n: 5 }); dust(ctx, env.t, { n: 26, seed: 6, color: '170,230,230', alpha: 0.3 }); };
  const blink = (t, s = 1) => ((t + s * 1.37) % 3.6) < 0.12 ? 0.9 : 0.2;
  const talk = (id, t) => (t >= L[id].start_s && t <= L[id].end_s) ? 0.25 + 0.35 * Math.abs(Math.sin(t * 12)) : 0;
  const M6 = { x: 760, y: 700 }; // monitor position in the ward shots

  const shots = [
    { // 1 dark ward: bed 6 empty, its monitor beeps; curtain occluder
      start: 0, vig: 0.9, night: { extra: [{ x: 760, y: 720, r: 650, i: 0.55, c: CY }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.15, 0, 60, 0, -20);
        composeLayers(ctx, [
          { z: 3, blur: 4, ...ward },
          { z: 1.5, draw: (x) => { bed(x, 600, 1260, 1.25); monitor(x, M6.x, M6.y, 0.9, env.t, { bpm: bpm6(env.t) }); glow(x, M6.x, M6.y, 520, CY, 0.35); } },
          { z: 0.55, blur: 9, draw: (x) => { x.fillStyle = '#56707a'; for (let i = 0; i < 5; i++) { rrect(x, -300 + i * 70, -300, 90, H + 600, 30); fillStroke(x, i % 2 ? '#56707a' : '#4a6470', OUT, 4); } x.fillStyle = '#8a9aa0'; x.fillRect(-300, -10, 700, 16); } },
        ], cam, env.t);
        haze(ctx, env);
      },
    },
    { // 1b the monitor up close: a live line over an empty bed
      start: word('h1', 8), lead: 0.1, vig: 0.9, capY: 1500, night: { extra: [{ x: 540, y: 820, r: 700, i: 0.6, c: CY }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.12);
        composeLayers(ctx, [
          { z: 2.6, blur: 12, ...ward },
          { z: 1.8, blur: 6, draw: (x) => bed(x, 540, 1600, 1.6) },
          { z: 1, draw: (x) => { monitor(x, 540, 820, 2.1, env.t, { bpm: bpm6(env.t) }); glow(x, 540, 820, 800, CY, 0.3); } },
        ], cam, env.t);
        haze(ctx, env, '110,200,200', 0.05);
      },
    },
    { // 2 corridor through the glass door: attendants asleep on the bench, tube light flickers
      start: 'n1', vig: 0.85, night: { amb: 0.14, extra: [{ x: 540, y: 300, r: 900, i: 0.55, c: '150,180,255' }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.1, -40, 40, 0, -20);
        const f = tube(env.t);
        composeLayers(ctx, [
          { z: 3, blur: 3, ...corridor },
          { z: 1.6, draw: (x) => {
            rrect(x, 80, 1180, 920, 60, 10); fillStroke(x, '#4a5a6a', OUT, 5); for (const lx of [140, 940]) { x.fillStyle = '#3a4656'; x.fillRect(lx - 14, 1240, 28, 180); }
            const shawls = ['#6a3a4a', '#4a5a3a', '#5a4a6a'];
            for (let i = 0; i < 3; i++) { x.save(); x.translate(250 + i * 290, 1120); ellipse(x, 0, 0, 140, 80, -0.1); fillStroke(x, shawls[i], OUT, 5); ellipse(x, -120, -30, 52, 46); fillStroke(x, '#3a2a1e', OUT, 4); x.restore(); }
            for (let i = 0; i < 3; i++) { rrect(x, 230 + i * 300, 1460, 80, 110, 10); fillStroke(x, '#b8c0c8', OUT, 4); x.fillStyle = '#8a929a'; x.fillRect(230 + i * 300, 1490, 80, 6); x.fillRect(230 + i * 300, 1525, 80, 6); }
          } },
          { z: 0.6, blur: 8, draw: (x) => { x.fillStyle = 'rgba(160,190,210,0.10)'; x.fillRect(-300, -300, W + 600, H + 600); x.fillStyle = '#3a4a54'; x.fillRect(-300, -300, 200, H + 600); x.fillRect(980, -300, 400, H + 600); x.fillStyle = 'rgba(220,240,255,0.18)'; poly(x, [[-60, -300], [80, -300], [300, H + 300], [160, H + 300]]); x.fill(); } },
        ], cam, env.t);
        lightShaft(ctx, { x0: 540, y0: 180, x1a: 60, x1b: 1020, y1: 1900, color: '170,200,255', alpha: 0.12 * f, t: env.t });
        if (f < 1) { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
      },
    },
    { // 2b Sister Mercy at her desk, warm lamp: "don't touch bed 6's machine"
      start: 'n2', vig: 0.85, night: { amb: 0.14, side: { dir: 'right', k: 0.55, reach: 0.7 }, extra: [{ x: 300, y: 760, r: 700, i: 0.6, c: '255,190,120' }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.02, 1.14, 0, -30, 0, -30);
        composeLayers(ctx, [
          { z: 3, blur: 6, ...deskBg },
          { z: 1.3, draw: (x) => { drawCharacter(x, mercy({ mouth: talk('n2', env.t) ? 'talk' : 'smile', mouthOpen: talk('n2', env.t), eyes: { lids: blink(env.t), lookX: 0.25 } }), 560, 760, 1.5); cap(x, 560, 760, 1.5); } },
          { z: 1.0, draw: (x) => { rrect(x, -100, 1300, 1280, 120, 10); fillStroke(x, '#3a2a20', OUT, 6); x.strokeStyle = '#2a2a2a'; x.lineWidth = 12; x.beginPath(); x.moveTo(180, 1300); x.lineTo(220, 1050); x.lineTo(300, 980); x.stroke(); poly(x, [[240, 900], [380, 940], [360, 1010], [230, 980]]); fillStroke(x, '#2e5a3a', OUT, 5); glow(x, 300, 1040, 520, '255,190,110', 0.55); rrect(x, 560, 1240, 300, 60, 6); fillStroke(x, '#d8d0b8', OUT, 4); } },
          { z: 0.55, blur: 9, draw: (x) => { x.fillStyle = 'rgba(30,40,46,0.95)'; x.fillRect(900, -300, 500, H + 600); } },
        ], cam, env.t);
        dust(ctx, env.t, { n: 22, seed: 5, color: '255,210,160', alpha: 0.35 });
      },
    },
    { // 3 the nurse's frightened eyes, side-lit cyan by the monitor
      start: 'n3', vig: 0.9, night: { amb: 0.12, side: { dir: 'left', k: 0.7, reach: 0.7 }, extra: [{ x: 900, y: 760, r: 700, i: 0.55, c: CY }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.1, 1.3, 0, 0, -60, -120);
        const fear = smooth((env.t - word('n3', 3)) / 0.4);
        composeLayers(ctx, [
          { z: 2.6, blur: 14, ...ward },
          { z: 1, draw: (x) => drawCharacter(x, nurse({ eyes: { size: 1 + 0.18 * fear, iris: 13 - 3 * fear, lookX: 0.5 }, brows: fear > 0.5 ? 'raised' : 'neutral', mouth: fear > 0.5 ? 'open' : 'neutral', mouthOpen: 0.25, lightDir: 1 }), 520, 860, 2.6) },
          { z: 0.55, blur: 10, draw: (x) => { glow(x, 1080, 760, 500, CY, 0.4); monitor(x, 1150, 900, 1.6, env.t, { bpm: bpm6(env.t) }); } },
        ], cam, env.t);
        haze(ctx, env, '110,200,200', 0.04);
      },
    },
    { // 3b match cut: bed 6's line races
      start: word('n3', 5), lead: 0.06, vig: 0.9, capY: 1500, night: { extra: [{ x: 540, y: 820, r: 700, i: 0.6, c: CY }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.05, 1.22, 0, 0, 0, 0);
        composeLayers(ctx, [
          { z: 2.6, blur: 12, ...ward },
          { z: 1, draw: (x) => { monitor(x, 540, 820, 2.2, env.t, { bpm: bpm6(env.t) }); glow(x, 540, 820, 800, CY, 0.32); } },
          { z: 0.55, blur: 10, draw: (x) => bed(x, 540, 1900, 2.2) },
        ], cam, env.t);
      },
    },
    { // 4 Sister Mercy laughs softly: "it gets scared too"
      start: 'n4', vig: 0.85, night: { amb: 0.14, side: { dir: 'right', k: 0.55, reach: 0.7 }, extra: [{ x: 260, y: 900, r: 700, i: 0.6, c: '255,190,120' }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.12, 1.24, 0, 0, -80, -100);
        const tk = talk('n4', env.t);
        composeLayers(ctx, [
          { z: 3, blur: 8, ...deskBg },
          { z: 1, draw: (x) => { drawCharacter(x, mercy({ mouth: tk ? 'talk' : 'grin', mouthOpen: tk || 0.2, eyes: { lids: 0.55, lookX: 0.3 } }), 600, 800, 2.0); cap(x, 600, 800, 2.0); glow(x, 160, 1200, 560, '255,190,110', 0.5); } },
          { z: 0.55, blur: 9, draw: (x) => { x.strokeStyle = '#2a2a2a'; x.lineWidth = 30; x.beginPath(); x.moveTo(60, 2000); x.lineTo(120, 1500); x.stroke(); } },
        ], cam, env.t);
        dust(ctx, env.t, { n: 20, seed: 5, color: '255,210,160', alpha: 0.35 });
      },
    },
    { // 5a chai: the line slows
      start: 'n5', vig: 0.85, capY: 1560, night: { amb: 0.14, extra: [{ x: 720, y: 600, r: 600, i: 0.5, c: CY }, { x: 380, y: 1200, r: 500, i: 0.35, c: '255,190,120' }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.1, 0, 0, 0, -30);
        composeLayers(ctx, [
          { z: 2.6, blur: 12, ...ward },
          { z: 1.4, draw: (x) => { monitor(x, 720, 600, 1.3, env.t, { bpm: bpm6(env.t) }); glow(x, 720, 600, 520, CY, 0.3); } },
          { z: 1, draw: (x) => { x.save(); x.translate(380, 1240); poly(x, [[-90, -130], [90, -130], [70, 130], [-70, 130]]); fillStroke(x, '#b8c0c8', OUT, 6); x.fillStyle = '#9a6a3a'; poly(x, [[-84, -108], [84, -108], [80, -84], [-80, -84]]); x.fill(); x.restore(); x.strokeStyle = 'rgba(255,255,255,0.4)'; x.lineWidth = 9; x.lineCap = 'round'; for (let k = 0; k < 2; k++) { x.beginPath(); x.moveTo(350 + k * 50, 1080); for (let j = 1; j < 9; j++) x.lineTo(350 + k * 50 + Math.sin(env.t * 1.5 + j * 0.7 + k) * 18 * j / 4, 1080 - j * 34); x.stroke(); } drawHand(x, 240, 1300, 1.5, { skin: SKIN.brown, pose: 'fist' }); } },
          { z: 0.55, blur: 9, draw: (x) => { x.fillStyle = 'rgba(40,52,58,0.95)'; rrect(x, -300, 1500, W + 600, 700, 30); x.fill(); } },
        ], cam, env.t);
        haze(ctx, env, '110,200,200', 0.04);
      },
    },
    { // 5b running down the dark corridor: the line races
      start: word('n5', 5), lead: 0.06, vig: 0.9, night: { amb: 0.12, extra: [{ x: 540, y: 260, r: 800, i: 0.5, c: '150,180,255' }] },
      draw(ctx, env) {
        const run = env.t * 9;
        const cam = { x: Math.sin(run) * 14, y: Math.abs(Math.sin(run)) * 16, zoom: lerp(1.0, 1.12, env.p), shakeX: env.shakeX, shakeY: env.shakeY };
        composeLayers(ctx, [
          { z: 3, blur: 4, ...corridor },
          { z: 1.2, draw: (x) => drawCharacter(x, nurse({ eyes: { size: 1.15, lookX: 0, lookY: -0.1 }, brows: 'raised', mouth: 'open', mouthOpen: 0.4, headRot: Math.sin(run) * 0.05 }), 540, 820 + Math.abs(Math.sin(run)) * 20, 1.5) },
          { z: 0.6, blur: 8, draw: (x) => { monitor(x, 900, 1600, 1.3, env.t, { bpm: bpm6(env.t) }); glow(x, 900, 1600, 400, CY, 0.4); } },
          { z: 0.5, blur: 12, draw: (x) => { x.fillStyle = '#30404c'; x.fillRect(-300, -300, 220 + Math.sin(run) * 10, H + 600); } },
        ], cam, env.t);
      },
    },
    { // 6 the new doctor reads the file under the monitor glow, face in shadow, low angle
      start: 'n6', vig: 0.92, night: { amb: 0.10, pow: 2.0, side: { dir: 'left', k: 0.75, reach: 0.75 }, extra: [{ x: 880, y: 760, r: 640, i: 0.55, c: CY }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.12, 0, 0, 60, 0);
        composeLayers(ctx, [
          { z: 3, blur: 6, ...ward },
          { z: 1.5, draw: (x) => { monitor(x, 900, 720, 1.1, env.t, { bpm: bpm6(env.t) }); glow(x, 900, 720, 600, CY, 0.32); } },
          { z: 1, draw: (x) => { drawCharacter(x, verma({ mouth: talk('n6', env.t) ? 'talk' : 'neutral', mouthOpen: talk('n6', env.t), lightDir: 1 }), 470, 820, 1.75); rrect(x, 330, 1220, 300, 380, 10); fillStroke(x, '#d8c890', OUT, 5); x.fillStyle = 'rgba(40,40,40,0.5)'; for (let i = 0; i < 8; i++) x.fillRect(360, 1270 + i * 36, 200 - (i * 23) % 70, 8); drawHand(x, 340, 1420, 1.3, { skin: SKIN.brown, pose: 'fist' }); drawHand(x, 620, 1420, 1.3, { skin: SKIN.brown, pose: 'fist' }); } },
          { z: 0.55, blur: 10, draw: (x) => bed(x, 640, 1900, 1.8) },
        ], cam, env.t);
        haze(ctx, env, '110,190,200', 0.08);
      },
    },
    { // 6b his hand reaches for the switch
      start: 'n7', vig: 0.92, capY: 1560, night: { amb: 0.10, extra: [{ x: 640, y: 700, r: 700, i: 0.55, c: CY }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.05, 1.25, 0, 60, 0, 40);
        const reach = smooth((env.t - L.n7.start_s) / (L.n7.end_s - L.n7.start_s + 0.4));
        composeLayers(ctx, [
          { z: 2.6, blur: 12, ...ward },
          { z: 1, draw: (x) => { monitor(x, 640, 640, 1.7, env.t, { bpm: bpm6(env.t) }); glow(x, 640, 640, 700, CY, 0.3); rrect(x, 760, 960, 120, 160, 12); fillStroke(x, '#3a4248', OUT, 5); rrect(x, 795, 990, 50, 90, 8); fillStroke(x, '#c02a2a', OUT, 4); devText(x, 'पावर', 820, 1150, 26, '#9ab', { stroke: 'rgba(0,0,0,0)', lw: 1 }); } },
          { z: 0.7, draw: (x) => { x.save(); x.fillStyle = '#f2f2f2'; x.strokeStyle = OUT; x.lineWidth = 6; const hx = lerp(-200, 690, easeOut(reach)), hy = lerp(1500, 1080, easeOut(reach)); poly(x, [[-400, 1900], [-200, 1900], [hx - 30, hy + 60], [hx - 90, hy - 20]]); x.fill(); x.stroke(); drawHand(x, hx, hy, 1.6, { skin: SKIN.brown, pose: 'point', rot: -0.5 }); x.restore(); } },
        ], cam, env.t);
        haze(ctx, env, '110,190,200', 0.06);
      },
    },
    { // 7 "मत करिए!": the nurse shouts at the lens, nobody turns
      start: 'n8', vig: 0.92, night: { amb: 0.12, side: { dir: 'right', k: 0.6, reach: 0.7 }, extra: [{ x: 200, y: 700, r: 700, i: 0.5, c: CY }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.15, 1.0, 0, 0, -40, 0);
        const shout = env.t > word('n8', 2) && env.t < word('n8', 4) + 0.2;
        composeLayers(ctx, [
          { z: 3, blur: 8, ...ward },
          { z: 1.8, blur: 4, draw: (x) => { drawCharacter(x, verma({ eyes: { lookX: -0.6, lids: 0.4 } }), 260, 760, 1.0); drawCharacter(x, { hair: 'short', skin: SKIN.brown, clothes: '#5a7a8a', mouth: 'neutral', eyes: { lookX: -0.6 } }, 820, 800, 0.95); } },
          { z: 1, draw: (x) => drawCharacter(x, nurse({ eyes: { size: 1.18, iris: 10, lookX: 0, lookY: 0 }, brows: 'raised', mouth: shout ? 'scream' : 'open', mouthOpen: shout ? 0.9 : 0.35, lightDir: -1 }), 540, 1180, 2.2) },
        ], cam, env.t);
        haze(ctx, env, '110,190,200', 0.06);
      },
    },
    { // 8 CLICK: the line goes flat
      start: 'n9', lead: 0.25, vig: 0.94, hold: true, night: { amb: 0.10, extra: [{ x: 540, y: 780, r: 700, i: 0.6, c: CY }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.15, 1.3);
        const flat = env.t >= CLICK;
        composeLayers(ctx, [
          { z: 2.6, blur: 12, ...ward },
          { z: 1, draw: (x) => { monitor(x, 540, 780, 2.1, env.t, { bpm: 150, flat }); glow(x, 540, 780, 760, CY, flat ? 0.22 : 0.32); } },
          { z: 0.6, blur: 9, draw: (x) => { drawHand(x, 860, 1460, 2.4, { skin: SKIN.brown, pose: 'point', rot: -0.4 }); } },
        ], cam, env.t);
      },
    },
    { // 8b the nurse clutches his chest; the light dips once
      start: word('n9', 5), lead: 0.06, vig: 0.94, night: { amb: 0.10, side: { dir: 'left', k: 0.7, reach: 0.7 }, extra: [{ x: 900, y: 800, r: 700, i: 0.5, c: CY }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.15, 0, 0, 0, -40);
        const grab = smooth((env.t - word('n9', 9)) / 0.3);
        composeLayers(ctx, [
          { z: 2.6, blur: 10, ...ward },
          { z: 1, draw: (x) => { drawCharacter(x, nurse({ eyes: { size: 1.1 + 0.1 * grab, iris: 11, lookY: -0.3 * grab }, brows: 'raised', mouth: 'open', mouthOpen: 0.3 + 0.3 * grab, lightDir: 1 }), 540, 780, 1.9); drawHand(x, 520, lerp(1700, 1240, grab), 1.6, { skin: SKIN.brown, pose: 'fist' }); } },
          { z: 0.55, blur: 10, draw: (x) => { x.fillStyle = '#3a4c54'; for (let i = 0; i < 3; i++) { rrect(x, 880 + i * 70, -300, 90, H + 600, 30); fillStroke(x, '#3e525a', OUT, 4); } } },
        ], cam, env.t);
        if (env.t > word('n9', 12) && env.t < word('n9', 12) + 0.15) { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
      },
    },
    { // 9 the card on his uniform: not "nurse". "Patient, bed 6"
      start: 'n10', vig: 0.92, capY: 1600, night: { amb: 0.09, gain: 2.0, extra: [{ x: 540, y: 860, r: 620, i: 0.3, c: CY }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.25, 0, 0, 0, -40);
        const turn = smooth((env.t - word('n10', 10)) / 0.6);
        composeLayers(ctx, [
          { z: 2.6, blur: 14, ...ward },
          { z: 1.6, blur: 5, draw: (x) => { rrect(x, -100, -300, 1280, 2400, 80); fillStroke(x, '#56646a', OUT, 6); } },
          { z: 1, blur: 26 * (1 - smooth((env.t - word('n10', 4)) / 0.9)), draw: (x) => idCard(x, 540, 900, 2.6, { text: 'मरीज़', sub: 'बेड ६', red: true, rot: lerp(0.5, -0.04, turn) }) },
          { z: 0.55, blur: 9, draw: (x) => drawHand(x, 140, 1500, 2.4, { skin: SKIN.brown, pose: 'fist' }) },
        ], cam, env.t);
        haze(ctx, env, '110,190,200', 0.04);
      },
    },
    { // 10 bed 6 is not empty: thin yellow face, a tube in the mouth. Your face. Rack focus from you to it
      start: 'n11', vig: 0.94, night: { amb: 0.12, pow: 1.9, extra: [{ x: 760, y: 820, r: 700, i: 0.55, c: CY }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.2, 0, 60, 0, -40);
        const rack = smooth((env.t - word('n11', 6)) / 0.6);
        composeLayers(ctx, [
          { z: 3, blur: 6, ...ward },
          { z: 1.4, blur: 7 * (1 - rack), draw: (x) => { bed(x, 760, 1330, 1.9, { occupied: true }); drawCharacter(x, patient(), 470, 1090, 1.45, { headOnly: true, rot: -0.2 }); x.strokeStyle = '#d8e8ec'; x.lineWidth = 12; x.beginPath(); x.moveTo(485, 1200); x.quadraticCurveTo(640, 1230, 740, 900); x.lineTo(860, 640); x.stroke(); monitor(x, 900, 560, 0.9, env.t, { flat: true }); glow(x, 900, 560, 520, CY, 0.25); } },
          { z: 0.6, blur: 2 + 9 * rack, draw: (x) => drawCharacter(x, nurse({ eyes: { size: 1.1, lookX: 0.6 }, brows: 'raised', mouth: 'open', mouthOpen: 0.3 }), 140, 1560, 2.0, { headOnly: true }) },
        ], cam, env.t);
        fog(ctx, env.t, { color: '120,170,190', alpha: 0.12, y: 1450, n: 6 });
      },
    },
    { // 11 Sister Mercy at the foot of the bed looks straight at you (the lens)
      start: 'n12', lead: 0.3, vig: 0.94, night: { amb: 0.10, pow: 2.0, side: { dir: 'right', k: 0.75, reach: 0.65 }, extra: [{ x: 260, y: 800, r: 650, i: 0.6, c: '255,190,120' }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.08, 1.3, 0, 0, -60, -120);
        composeLayers(ctx, [
          { z: 3, blur: 10, ...ward },
          { z: 1, draw: (x) => { drawCharacter(x, mercy({ mouth: 'neutral', eyes: { lids: 0.2, lookX: 0, lookY: 0, fixed: true, size: 1.05 }, lightDir: -1 }), 560, 820, 2.1); cap(x, 560, 820, 2.1); glow(x, 120, 1000, 600, '255,190,110', 0.5); } },
          { z: 0.6, blur: 9, draw: (x) => { x.strokeStyle = '#6a7a84'; x.lineWidth = 26; x.beginPath(); x.moveTo(-300, 1620); x.lineTo(1380, 1620); x.moveTo(-300, 1700); x.lineTo(1380, 1700); x.stroke(); } },
        ], cam, env.t);
      },
    },
    { // 11b small sad smile: "chalo. tumhari shift khatam"
      start: 'n13', vig: 0.94, night: { amb: 0.10, pow: 2.0, side: { dir: 'right', k: 0.75, reach: 0.65 }, extra: [{ x: 260, y: 800, r: 650, i: 0.6, c: '255,190,120' }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.3, 1.4, 0, 0, -120, -140);
        const tk = talk('n13', env.t);
        composeLayers(ctx, [
          { z: 3, blur: 10, ...ward },
          { z: 1, draw: (x) => { drawCharacter(x, mercy({ mouth: tk ? 'talk' : 'smile', mouthOpen: tk * 0.6, eyes: { lids: 0.35, lookX: 0, lookY: 0, fixed: true }, lightDir: -1 }), 560, 820, 2.1); cap(x, 560, 820, 2.1); glow(x, 120, 1000, 600, '255,190,110', 0.5); } },
          { z: 0.6, blur: 9, draw: (x) => { x.strokeStyle = '#6a7a84'; x.lineWidth = 26; x.beginPath(); x.moveTo(-300, 1620); x.lineTo(1380, 1620); x.stroke(); } },
        ], cam, env.t);
      },
    },
    { // 12 bed 7: a new patient wheeled in, family silhouettes behind the glass, Mercy turns to an empty corner
      start: 'n14', vig: 0.92, night: { amb: 0.12, extra: [{ x: 820, y: 640, r: 600, i: 0.5, c: CY }, { x: 260, y: 420, r: 700, i: 0.45, c: '150,180,255' }, { x: 600, y: 900, r: 420, i: 0.3, c: '255,190,120' }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.12, 40, -40, 0, -20);
        const turn = smooth((env.t - word('n14', 10)) / 0.5);
        composeLayers(ctx, [
          { z: 3.4, blur: 4, draw: (x) => { x.drawImage(ward.canvas, ward.ox, ward.oy); rrect(x, 40, 160, 480, 640, 8); fillStroke(x, '#2a3e5e', OUT, 6); for (let i = 0; i < 3; i++) drawSilhouette ? drawSilhouette(x, 130 + i * 140, 560, 0.6, { color: '#0c1420' }) : null; } },
          { z: 1.6, draw: (x) => { bed(x, 640, 1240, 1.15, { occupied: true }); drawCharacter(x, { hair: 'short', skin: SKIN.brown, clothes: '#9fb0b8', mustache: 'thin', mustacheColor: '#24160c', eyes: { mode: 'closed', lids: 1 }, mouth: 'neutral', life: 0 }, 380, 1130, 0.75, { headOnly: true, rot: -0.2 }); monitor(x, 840, 640, 0.85, env.t, { bpm: 78, label: '7' }); glow(x, 840, 640, 480, CY, 0.3); } },
          { z: 1.1, draw: (x) => { drawCharacter(x, mercy({ headRot: lerp(0, -0.25, turn), eyes: { lookX: lerp(0.4, -0.8, turn), lids: 0.3 }, mouth: turn > 0.5 ? 'smile' : 'neutral' }), 200, 1000, 1.25); cap(x, 200, 1000, 1.25); } },
          { z: 0.55, blur: 10, draw: (x) => { x.fillStyle = '#3a4c54'; for (let i = 0; i < 3; i++) { rrect(x, 900 + i * 70, -300, 90, H + 600, 30); fillStroke(x, '#3e525a', OUT, 4); } } },
        ], cam, env.t);
        haze(ctx, env, '110,190,200', 0.06);
      },
    },
    { // 12b the empty dark corner; bed 7's line starts racing
      start: 'n15', vig: 0.94, night: { amb: 0.10, pow: 1.9, extra: [{ x: 820, y: 560, r: 600, i: 0.55, c: CY }, { x: 160, y: 1000, r: 420, i: 0.35, c: '255,190,120' }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.18, 0, -80, 0, 0);
        const bpm7 = lerp(78, 150, smooth((env.t - word('n15', 3)) / 2.5));
        composeLayers(ctx, [
          { z: 3, blur: 8, ...ward },
          { z: 1.4, draw: (x) => { x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(-300, 300, 760, 1500); monitor(x, 820, 560, 1.15, env.t, { bpm: bpm7, label: '7' }); glow(x, 820, 560, 560, CY, 0.32); } },
          { z: 0.8, blur: 3, draw: (x) => { drawCharacter(x, mercy({ headRot: -0.2, eyes: { lookX: -0.8, lids: 0.3 }, mouth: talk('n15', env.t) ? 'talk' : 'smile', mouthOpen: talk('n15', env.t) * 0.5, lightDir: 1 }), 820, 1130, 1.6); cap(x, 820, 1130, 1.6); } },
        ], cam, env.t);
        fog(ctx, env.t, { color: '110,160,180', alpha: 0.12, y: 1400, n: 6 });
      },
    },
    { // 13 across the dark ward, every monitor glowing; we drift to the far end: an unlabelled bed, curtain drawn, a nurse's cap on the pillow
      start: 'n16', lead: 0.3, vig: 0.95, night: { amb: 0.10, pow: 1.8, extra: [{ x: 300, y: 820, r: 360, i: 0.4, c: CY }, { x: 800, y: 820, r: 360, i: 0.4, c: CY }, { x: 540, y: 1000, r: 380, i: 0.5, c: '220,230,240' }] },
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.7, 0, 0, 0, 60);
        composeLayers(ctx, [
          { z: 4, blur: 3, ...darkRow },
          { z: 1.5, draw: (x) => { rrect(x, 330, 780, 420, 360, 12); fillStroke(x, '#34484f', OUT, 4); bed(x, 540, 1050, 0.5); x.save(); x.translate(430, 985); x.scale(1.4, 1.4); poly(x, [[-30, 6], [30, 6], [24, -18], [-24, -18]]); fillStroke(x, '#f4f6f6', OUT, 3); x.fillStyle = '#c02030'; x.fillRect(-3, -15, 6, 16); x.fillRect(-9, -10, 18, 6); x.restore(); x.fillStyle = 'rgba(80,110,118,0.9)'; rrect(x, 640, 780, 130, 380, 20); fillStroke(x, '#56707a', OUT, 4); } },
          { z: 1.0, draw: (x) => { for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) { const bx = 540 + sd * (300 + k * 180), by = 1150 + k * 170; bed(x, bx, by, 0.55 + k * 0.22); monitor(x, bx + sd * 40, by - 240 - k * 50, 0.42 + k * 0.15, env.t + k + sd, { bpm: 70 + k * 6 + sd * 3 }); glow(x, bx + sd * 40, by - 240 - k * 50, 240, CY, 0.25); } } },
          { z: 0.6, blur: 9, draw: (x) => { bed(x, 120, 1820, 1.6); bed(x, 1000, 1820, 1.6); } },
        ], cam, env.t);
        fog(ctx, env.t, { color: '110,160,180', alpha: 0.1, y: 1250, n: 6 });
      },
    },
  ];

  const SPEC = {
    duration: END + 2.4,
    shots,
    capY: 1300,
    keywords: { h1: ['खाली', 'बीप'], n1: ['तीमारदार'], n2: ['हाथ', 'मत'], n3: ['तेज़'], n4: ['हँसते', 'डर'], n5: ['धीमी।', 'तेज़।'], n6: ['भारी'], n7: ['परमिशन'], n8: ['मत', 'करिए!'], n9: ['क्लिक।', 'रुक'], n10: ['मरीज़,'], n11: ['तुम्हारा', 'चेहरा।'], n12: ['तुम्हें'], n13: ['ख़त्म।'], n14: ['ख़ाली'], n15: ['तेज़'], n16: ['किस', 'बेड'] },
    hits: [
      { at: word('n3', 3), amt: 0.4, len: 0.4 },
      { at: CLICK, amt: 0.9, len: 0.6 },
      { at: word('n9', 12), amt: 0.6, len: 0.5 },
      { at: word('n10', 12), amt: 0.8, len: 0.7 },
      { at: word('n11', 11), amt: 0.8, len: 0.7 },
      { at: L.n12.start_s, amt: 0.5, len: 0.6 },
      { at: word('n16', 4), amt: 0.4, len: 0.6 },
    ],
  };
  { const scares = SPEC.hits.filter((h) => h.amt >= 0.5).map((h) => h.at);
    SPEC.shots.forEach((s) => { const d0 = s.draw; const o = { scares, amb: 0.15, gain: 2.3, ...(s.night || {}) }; o.gain *= 1.38; o.amb += 0.05; s.flash = '#40507a'; s.draw = (ctx, env) => { d0(ctx, env); autoNight(ctx, env, o); }; }); }
  return SPEC;
}
