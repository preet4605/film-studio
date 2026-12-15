// नींद में बात (Dec 15 2026): two brothers' beds in a moonlit room, warm flashbacks of Nani and Mummy,
// Mummy's phone recordings with a third voice, and the map of where that voice came from each night.
// Shots are anchored to script line ids l01..l45 (one sentence per line, see writing/drafts/2026-12-15-neend-mein-baat-v2.md).
import { W, H, composeLayers, cached, dust, fog, lightShaft, glow, ellipse, rrect, poly, fillStroke, linear, lerp, smooth, easeInOut, easeOut, clamp, talkAmt, blink, mulberry32 } from '../../kit/core.mjs';
import { drawCharacter, drawHead, drawHand, drawSilhouette, SKIN } from '../../kit/chars.mjs';
import { devText, diya, lantern, wallClock } from '../../kit/sets.mjs';

const OUT = '#1a1210';

export default function spec(tl) {
  const say = (id, t) => talkAmt(tl, id, t);
  const L = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
  const W_ = (id) => tl.words.filter((w) => w.line_id === id);
  const word = (id, i) => { const w = W_(id); return w[Math.min(i, w.length - 1)].start_s; };
  const last = (id) => { const w = W_(id); return w[w.length - 1].start_s; };
  const END = L.l45.end_s;

  // the brothers: Bhaiya (narrator, ~14) and Chhotu (~8)
  const bhaiya = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#3a4e7a', eyes: { size: 1.0 }, brows: 'neutral', mouth: 'neutral', blush: false, ...o });
  const chhotu = (o = {}) => ({ hair: 'curly', skin: SKIN.brown, clothes: '#b84a3a', eyes: { size: 1.12, mode: 'closed' }, brows: 'neutral', mouth: 'neutral', blush: true, ...o });
  const nani = (o = {}) => ({ hair: 'bun_white', skin: SKIN.old, clothes: '#e8e0cc', type: 'shawl', shawl: '#7a5a3a', bags: true, blush: false, bindi: false, browColor: '#d8d4cc', eyes: { lids: 0.35 }, mouth: 'neutral', ...o });
  const mummy = (o = {}) => ({ hair: 'braid', skin: SKIN.light, clothes: '#6a3a7a', type: 'saree', pallu: '#8a4a9a', border: '#e0b040', sindoor: true, bindi: true, mouth: 'smile', ...o });
  const murmur = (t, a = 1) => a * (0.15 + 0.25 * Math.abs(Math.sin(t * 5.3) * Math.sin(t * 2.1)));

  // ---------- the room ----------
  const room = cached('nmb-room', (x) => {
    x.fillStyle = '#26304e'; x.fillRect(-300, -300, W + 600, H + 600);                    // wall
    x.fillStyle = '#1c2440'; x.fillRect(-300, 1180, W + 600, 1200);                       // floor
    x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 3; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(-300 + i * 120, 1180); x.lineTo(-500 + i * 160, H + 300); x.stroke(); }
    // window with grill, moon outside (right wall)
    rrect(x, 640, 220, 360, 470, 10); fillStroke(x, '#5a6a9a', OUT, 10);
    x.fillStyle = linear(x, 0, 220, 0, 690, [[0, '#4a64a8'], [1, '#8aa6e0']]); x.fillRect(652, 232, 336, 446);
    ellipse(x, 900, 330, 46, 46); x.fillStyle = '#eef2ff'; x.fill();
    x.strokeStyle = '#2a2a3a'; x.lineWidth = 12; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(640 + i * 90, 220); x.lineTo(640 + i * 90, 690); x.stroke(); } x.beginPath(); x.moveTo(640, 455); x.lineTo(1000, 455); x.stroke();
    // curtain bunched on the left of the window
    x.fillStyle = '#4a3a5a'; x.beginPath(); x.moveTo(600, 190); x.quadraticCurveTo(660, 450, 610, 760); x.lineTo(560, 760); x.quadraticCurveTo(600, 450, 560, 190); x.closePath(); x.fill();
    // school bag and a calendar on the wall
    rrect(x, 120, 300, 200, 250, 6); fillStroke(x, '#c8c0b0', OUT, 6); x.fillStyle = '#a03030'; x.fillRect(120, 300, 200, 60);
    rrect(x, 40, 1000, 160, 200, 30); fillStroke(x, '#2a5a8a', OUT, 6);
  });
  function bedFrame(x, cx, cy, w, { sheet = '#8a90b8', blanket = '#4a6a9a' } = {}) { // a single bed seen from the foot, low angle
    rrect(x, cx - w / 2, cy - 40, w, 120, 12); fillStroke(x, '#5a3a24', OUT, 6);           // frame
    rrect(x, cx - w / 2 + 10, cy - 90, w - 20, 70, 20); fillStroke(x, sheet, OUT, 5);       // mattress
    rrect(x, cx - w / 2 - 6, cy - 330, 40, 330, 8); fillStroke(x, '#5a3a24', OUT, 5); rrect(x, cx + w / 2 - 34, cy - 330, 40, 330, 8); fillStroke(x, '#5a3a24', OUT, 5); // headboard posts
    rrect(x, cx - w / 2, cy - 330, w, 90, 14); fillStroke(x, '#6a4428', OUT, 6);
  }
  function pillow(x, cx, cy, s = 1) { x.save(); x.translate(cx, cy); x.scale(s, s); rrect(x, -130, -50, 260, 100, 44); fillStroke(x, '#c8cce0', OUT, 5); x.restore(); }
  function blanket(x, cx, cy, w, col = '#4a6a9a', rise = 0) {
    x.beginPath(); x.moveTo(cx - w / 2, cy); x.quadraticCurveTo(cx - w / 4, cy - 60 - rise, cx, cy - 40 - rise * 0.6); x.quadraticCurveTo(cx + w / 4, cy - 20, cx + w / 2, cy); x.lineTo(cx + w / 2, cy + 120); x.lineTo(cx - w / 2, cy + 120); x.closePath(); fillStroke(x, col, OUT, 6);
    x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = 5; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(cx - w / 2 + 40 + i * w / 4, cy - 10); x.quadraticCurveTo(cx - w / 2 + 60 + i * w / 4, cy + 50, cx - w / 2 + 30 + i * w / 4, cy + 110); x.stroke(); }
  }
  // sleeper lying: head on its side on the pillow
  function sleeper(x, c, cx, cy, s, rot = -0.25) { x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s); drawHead(x, c); x.restore(); }
  // the wide: Bhaiya's bed in the near foreground (left), Chhotu's bed by the window; sit = 0..1 Chhotu sitting up, gap = 0..1 beds apart
  function bedsWide(env, { sit = 0, turn = 0, lips = 0, z0 = 1.0, z1 = 1.2, gap = 1, k = 1.45 } = {}) {
    const cam = { x: 0, y: lerp(0, -60, easeInOut(env.p)), zoom: lerp(z0, z1, easeInOut(env.p)), shakeX: env.shakeX, shakeY: env.shakeY };
    composeLayers(ctx_, [
      { z: 2.4, ...room },
      { z: 1.3, draw: (x) => lightShaft(x, { x0: 820, y0: 450, x1a: 380, x1b: 1000, y1: 1700, color: '150,180,255', alpha: 0.2, t: env.t }) },
      { z: 1, draw: (x) => {
        const bx = lerp(560, 640, gap);
        x.save(); x.translate(bx, 1150); x.scale(k, k); x.translate(-bx, -1150);
        bedFrame(x, bx, 1300, 440, { blanket: '#7a3a5a' }); pillow(x, bx, 1040);
        if (sit < 0.02) { sleeper(x, chhotu({ mouth: lips > 0 ? 'talk' : 'neutral', mouthOpen: lips }), bx - 30, 1030, 0.9, -0.3); blanket(x, bx, 1120, 420, '#7a3a5a', 10); }
        else {
          blanket(x, bx, 1200, 420, '#7a3a5a', 0);
          x.save(); x.translate(bx, lerp(1080, 900, sit)); x.rotate(lerp(-1.1, 0, sit));
          drawCharacter(x, chhotu({ headRot: 0 }), 0, 0, 0.62);
          x.restore();
          if (turn > 0) { x.save(); x.translate(bx, lerp(1080, 900, sit)); x.scale(0.62, 0.62); backOfHead(x, 1 - turn); x.restore(); }
          blanket(x, bx, 1240, 420, '#7a3a5a', 0);
        }
        x.restore();
      } },
      { z: 0.6, blur: 6, draw: (x) => { // near: Bhaiya's own bed edge and blanket
        rrect(x, -300, 1560, 760, 600, 30); fillStroke(x, '#2a3a5a', OUT, 8);
        x.strokeStyle = 'rgba(160,190,255,0.25)'; x.lineWidth = 8; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(-200 + i * 130, 1580); x.quadraticCurveTo(-140 + i * 130, 1800, -200 + i * 130, 2000); x.stroke(); }
        x.save(); x.globalAlpha = 0.4; pillow(x, 160, 1500, 1.6); x.restore();
      } },
    ], cam, env.t);
  }
  // back of a head (hair, no face), alpha a; used while a head turns toward camera
  function backOfHead(x, a) {
    if (a <= 0) return; x.save(); x.globalAlpha = a;
    ellipse(x, 0, 0, 112, 122); fillStroke(x, '#1d120c', OUT, 6);
    for (let i = 0; i < 9; i++) { ellipse(x, -80 + i * 20, -100 + (i % 2) * 14, 26, 24); x.fillStyle = '#24160e'; x.fill(); }
    ellipse(x, -112, 10, 16, 26); fillStroke(x, SKIN.brown, OUT, 4); ellipse(x, 112, 10, 16, 26); fillStroke(x, SKIN.brown, OUT, 4);
    x.restore();
  }
  let ctx_ = null; // set per draw so helpers can compose
  const camPush = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => ({ x: lerp(x0, x1, easeInOut(env.p)), y: lerp(y0, y1, easeInOut(env.p)), zoom: lerp(z0, z1, easeInOut(env.p)), shakeX: env.shakeX, shakeY: env.shakeY });
  const bluePost = (ctx, env, a = 1) => { fog(ctx, env.t, { y: 1300, alpha: 0.16 * a }); dust(ctx, env.t, { n: 30, seed: 9, color: '200,220,255', alpha: 0.32 * a }); };
  const warmPost = (ctx, env) => { lightShaft(ctx, { x0: 200, y0: -40, x1a: 0, x1b: 700, y1: 1900, color: '255,200,130', alpha: 0.1, t: env.t, flicker: 0.3 }); dust(ctx, env.t, { n: 40, seed: 3, alpha: 0.38, bokeh: true }); };
  const sepia = (ctx, a = 0.16) => { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(255,170,90,${a * 2})`; ctx.fillRect(0, 0, W, H); ctx.restore(); };
  // a close face in bed: head lying on a pillow, moon from the right
  function faceInBed(x, c, { s = 3.0, rot = -0.18, cx = 540, cy = 860, quilt = '#2a3a5a' } = {}) {
    x.save(); x.translate(cx - 40, cy - 20); x.rotate(rot); rrect(x, -520, -300, 1040, 600, 200); fillStroke(x, '#b8bcd4', OUT, 6); x.restore();
    sleeper(x, c, cx, cy, s, rot);
    x.beginPath(); x.moveTo(-300, cy + 330); x.quadraticCurveTo(300, cy + 230, 640, cy + 300); x.quadraticCurveTo(900, cy + 350, W + 300, cy + 270); x.lineTo(W + 300, H + 300); x.lineTo(-300, H + 300); x.closePath(); fillStroke(x, quilt, OUT, 8);
  }
  const barShadows = (x, a = 0.25) => { x.save(); x.globalAlpha = a; x.fillStyle = '#05060e'; for (let i = 0; i < 3; i++) { x.save(); x.translate(260 + i * 240, 0); x.rotate(0.3); x.fillRect(0, -300, 56, 2800); x.restore(); } x.restore(); };

  // ---------- phone UI (Mummy's recorder) ----------
  function phone(x, cx, cy, s, screen) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -230, -440, 460, 880, 56); fillStroke(x, '#14161c', '#05060a', 8);
    rrect(x, -206, -410, 412, 820, 36); x.fillStyle = '#0c0f16'; x.fill();
    x.save(); x.beginPath(); rrect(x, -206, -410, 412, 820, 36); x.clip(); screen(x); x.restore();
    x.restore();
  }
  function waveLane(x, y, label, col, t, amp, seed, { from = -200, to = 200, spikeAt = null, now = 0 } = {}) {
    devText(x, label, -150, y - 46, 26, col, { stroke: 'rgba(0,0,0,0)', align: 'left', lw: 0 });
    const r = mulberry32(seed);
    for (let i = 0; i < 64; i++) {
      const px = from + (i / 63) * (to - from), k = r();
      let h = amp * (0.2 + 0.8 * k * k) * (0.5 + 0.5 * Math.sin(i * 0.7 + seed));
      if (spikeAt != null && Math.abs(i - spikeAt) < 4) h = 60 + 30 * Math.sin(i * 2.3 + t * 9);
      x.fillStyle = px < now ? col : 'rgba(150,160,190,0.35)';
      x.fillRect(px - 2, y - h, 4, h * 2);
    }
  }

  const shots = [
    { // S1 two beds in moonlight, Chhotu's lips moving in his sleep (hook + cover frame)
      start: 0, grade: ['#2040a0', 0.12], vig: 0.84,
      draw(ctx, env) { ctx_ = ctx; bedsWide(env, { lips: murmur(env.t), z0: 1.02, z1: 1.18 }); bluePost(ctx, env); },
    },
    { // S2 Bhaiya in bed, eyes half open, he answers "haan"
      start: 'l03', lead: 0.1, grade: ['#2040a0', 0.16], vig: 0.9,
      draw(ctx, env) {
        const m = say('l03', env.t);
        composeLayers(ctx, [
          { z: 2.6, blur: 10, draw: (x) => { x.fillStyle = '#1a2240'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 980, 260, 520, '140,170,255', 0.3); } },
          { z: 1, draw: (x) => { faceInBed(x, bhaiya({ mouth: m > 0.05 ? 'talk' : 'neutral', mouthOpen: m * 0.4, eyes: { lids: 0.55, lookX: 0.6, open: 0.6 }, lightDir: 1 })); barShadows(x, 0.2); } },
        ], camPush(env, 1.04, 1.16, 0, 0, 0, -20), env.t);
        bluePost(ctx, env);
      },
    },
    { // S3 Chhotu asleep, blanket to the chin, lips moving
      start: 'l04', grade: ['#2040a0', 0.14], vig: 0.88,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 2.6, blur: 10, draw: (x) => { x.fillStyle = '#1a2240'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 900, 300, 560, '140,170,255', 0.3); } },
          { z: 1, draw: (x) => { faceInBed(x, chhotu({ mouth: 'talk', mouthOpen: murmur(env.t, 1.2), lightDir: 1 }), { s: 2.7, quilt: '#7a3a5a' }); barShadows(x, 0.22); } },
          { z: 0.55, blur: 12, draw: (x) => { x.fillStyle = '#0c0e1c'; x.fillRect(-300, 1650, W + 600, 600); } },
        ], camPush(env, 1.0, 1.15, 0, 0, 0, -30), env.t);
        bluePost(ctx, env);
      },
    },
    { // S4 warm flashback: Nani with her rosary, watching small Chhotu sleep (lantern)
      start: 'l05', grade: ['#ff9a40', 0.08], vig: 0.86,
      draw(ctx, env) {
        const m = Math.max(say('l06', env.t), say('l07', env.t));
        const bead = Math.floor(env.t * 1.6);
        composeLayers(ctx, [
          { z: 2.6, blur: 12, draw: (x) => { x.fillStyle = '#5a3a22'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 180, 900, 700, '255,170,80', 0.45); } },
          { z: 1.2, draw: (x) => { lantern(x, 160, 880, 1.4, 1); glow(x, 160, 860, 300, '255,170,70', 0.5); } },
          { z: 1, draw: (x) => {
            drawCharacter(x, nani({ mouth: m > 0.05 ? 'talk' : 'neutral', mouthOpen: m * 0.6, eyes: { lids: 0.35, lookX: 0.5, lookY: 0.4, open: blink(env.t, 4) }, brows: 'worried' }), 620, 760, 2.3);
            // rosary beads in her hand, one moves on
            for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 1.4 + 0.2 + (i === bead % 14 ? 0.05 : 0); ellipse(x, 520 + Math.cos(a) * 70, 1360 + Math.sin(a) * 90, 13, 13); x.fillStyle = '#6a2a1a'; x.fill(); }
            drawHand(x, 520, 1330, 1.4, { skin: SKIN.old, pose: 'fist' });
          } },
          { z: 0.6, blur: 7, draw: (x) => { x.fillStyle = '#7a4a3a'; rrect(x, -300, 1600, 1100, 700, 40); x.fill(); sleeper(x, chhotu({ blush: true }), 760, 1640, 1.2, -1.2); } },
        ], camPush(env, 1.02, 1.14, 20, -20, 0, -20), env.t);
        sepia(ctx); warmPost(ctx, env);
      },
    },
    { // S5 warm flashback: Mummy at the bedside, finger to her lips ("say haan softly")
      start: 'l08', grade: ['#ff9a40', 0.07], vig: 0.86,
      draw(ctx, env) {
        const m = Math.max(say('l09', env.t), say('l10', env.t));
        composeLayers(ctx, [
          { z: 2.6, blur: 12, draw: (x) => { x.fillStyle = '#4a2e22'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 900, 1300, 600, '255,170,80', 0.4); } },
          { z: 1.1, draw: (x) => { diya(x, 900, 1420, 2.2, env.t); glow(x, 900, 1380, 260, '255,170,70', 0.5); } },
          { z: 1, draw: (x) => { drawCharacter(x, mummy({ mouth: m > 0.05 ? 'talk' : 'smile', mouthOpen: m * 0.5, eyes: { lookX: -0.3, lookY: 0.3 } }), 560, 740, 2.2); if (env.lt < 2.2 || m < 0.05) drawHand(x, 640, 960, 1.3, { skin: SKIN.light, pose: 'point', rot: -0.15 }); } },
          { z: 0.6, blur: 7, draw: (x) => { x.fillStyle = '#5a3a5a'; rrect(x, -300, 1620, 1000, 700, 40); x.fill(); sleeper(x, chhotu({}), 260, 1660, 1.1, -1.1); } },
        ], camPush(env, 1.02, 1.12, 0, 0, 0, -20), env.t);
        sepia(ctx); warmPost(ctx, env);
      },
    },
    { // S6 six years of "haan": Bhaiya half asleep mumbling, the wall calendar flips 2019 .. 2025
      start: 'l11', grade: ['#2040a0', 0.14], vig: 0.88,
      draw(ctx, env) {
        const yr = 2019 + Math.min(6, Math.floor(clamp(env.lt / Math.max(0.5, env.dur - 0.6)) * 7));
        composeLayers(ctx, [
          { z: 2.2, draw: (x) => { x.fillStyle = '#20284a'; x.fillRect(-300, -300, W + 600, H + 600); rrect(x, 620, 260, 300, 380, 8); fillStroke(x, '#d8d4c8', OUT, 6); x.fillStyle = '#a03030'; x.fillRect(620, 260, 300, 80); devText(x, String(yr), 770, 470, 96, '#2a2a3a', { stroke: 'rgba(0,0,0,0)', lw: 0 }); for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { x.fillStyle = 'rgba(40,40,60,0.4)'; x.fillRect(650 + c * 42, 530 + r * 30, 26, 16); } } },
          { z: 1.3, draw: (x) => lightShaft(x, { x0: 900, y0: 0, x1a: 300, x1b: 1000, y1: 1900, color: '150,180,255', alpha: 0.16, t: env.t }) },
          { z: 1, draw: (x) => { faceInBed(x, bhaiya({ mouth: 'talk', mouthOpen: murmur(env.t * 1.3, 1), eyes: { mode: 'closed' }, lightDir: 1 }), { s: 2.2, cx: 420, cy: 1100, rot: -0.3 }); } },
        ], camPush(env, 1.0, 1.1, 0, 0, 0, 0), env.t);
        bluePost(ctx, env);
      },
    },
    { // S7 close on Chhotu's lips, side-lit by the moon
      start: 'l12', grade: ['#2040a0', 0.18], vig: 0.94,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 2, blur: 10, draw: (x) => { x.fillStyle = '#0e1226'; x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1, draw: (x) => { x.save(); x.translate(560, 620); x.rotate(-0.2); x.scale(5.2, 5.2); drawHead(x, chhotu({ mouth: 'talk', mouthOpen: murmur(env.t, 1), lightDir: 1 })); x.restore(); } },
        ], camPush(env, 1.0, 1.12, 0, 0, 0, 40), env.t);
        bluePost(ctx, env, 0.6);
      },
    },
    { // S8 Chhotu, eyes shut, says very clearly: "Bhaiya... say haan once more"
      start: 'l13', lead: 0.2, grade: ['#2040a0', 0.2], vig: 0.92,
      draw(ctx, env) {
        const m = Math.max(say('l13', env.t), say('l14', env.t));
        composeLayers(ctx, [
          { z: 2.6, blur: 10, draw: (x) => { x.fillStyle = '#141a34'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 980, 300, 520, '140,170,255', 0.3); } },
          { z: 1, draw: (x) => { faceInBed(x, chhotu({ mouth: m > 0.05 ? 'talk' : 'neutral', mouthOpen: m * 0.55, blush: false, lightDir: 1 }), { s: 3.2, quilt: '#7a3a5a' }); barShadows(x, 0.25); } },
        ], camPush(env, 1.02, 1.25, 0, 0, 0, -40), env.t);
        bluePost(ctx, env);
      },
    },
    { // S9 Bhaiya, lips pressed, does not answer
      start: 'l15', grade: ['#2040a0', 0.2], vig: 0.92,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 2.6, blur: 10, draw: (x) => { x.fillStyle = '#141a34'; x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1, draw: (x) => { faceInBed(x, bhaiya({ mouth: 'frown', eyes: { size: 1.15, iris: 11, lookX: 0.8, open: 1, fixed: true }, brows: 'worried', lightDir: 1 }), { s: 3.0, rot: 0.15 }); barShadows(x, 0.2); } },
        ], camPush(env, 1.0, 1.1, 0, 0, 0, 0), env.t);
        bluePost(ctx, env);
      },
    },
    { // S10 he sits up in his sleep, eyes shut
      start: 'l16', grade: ['#2040a0', 0.18], vig: 0.9,
      draw(ctx, env) { ctx_ = ctx; bedsWide(env, { sit: easeOut(clamp(env.lt / 1.1)), z0: 1.12, z1: 1.24 }); bluePost(ctx, env); },
    },
    { // S11 Bhaiya holds his breath (face 40% of the frame)
      start: 'l18', grade: ['#2040a0', 0.22], vig: 0.94,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 2.6, blur: 10, draw: (x) => { x.fillStyle = '#10142a'; x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1, draw: (x) => { faceInBed(x, bhaiya({ mouth: 'frown', eyes: { size: 1.2, iris: 9, lookX: 0.9, open: 1, fixed: true }, brows: 'worried', sweat: env.lt > 1 ? [[-90, -30, 1]] : [], lightDir: 1 }), { s: 3.6, cy: 900 }); barShadows(x, 0.22); } },
        ], camPush(env, 1.0, 1.12, 0, 0, 0, -20), env.t);
      },
    },
    { // S12 his head turns toward you, owl-slow, eyes still shut
      start: 'l20', grade: ['#2040a0', 0.2], vig: 0.94,
      draw(ctx, env) {
        const turn = smooth(clamp(env.lt / Math.max(1.2, env.dur - 0.3)));
        composeLayers(ctx, [
          { z: 2.4, blur: 8, ...room },
          { z: 1.3, draw: (x) => lightShaft(x, { x0: 820, y0: 450, x1a: 380, x1b: 1000, y1: 1700, color: '150,180,255', alpha: 0.2, t: env.t }) },
          { z: 1, draw: (x) => { poly(x, [[330, 1130], [790, 1130], [980, 1420], [1000, 2100], [120, 2100], [140, 1420]]); fillStroke(x, '#5a2620', OUT, 8); rrect(x, 505, 1060, 110, 100, 26); fillStroke(x, '#8a5a3a', OUT, 6);
            // the turn is a cartoon flip, not a cross-fade (Dec 16 frame review: the half-faded hair over the face read as a see-through head).
            // the back of the head narrows, the face widens from the same width; it never gets thinner than 40%
            const k = clamp((turn - 0.38) / 0.24), sx = 0.4 + 0.6 * Math.abs(Math.cos(k * Math.PI));
            x.save(); x.translate(560 + (k < 0.5 ? -18 : 18) * (1 - sx), 860); x.scale(2.6 * sx, 2.6);
            if (k < 0.5) backOfHead(x, 1); else drawHead(x, chhotu({ blush: false, lightDir: 1, mouth: 'neutral' }));
            x.restore(); } },
        ], camPush(env, 1.0, 1.18, 0, 0, 0, -30), env.t);
        bluePost(ctx, env, 0.7);
      },
    },
    { // S13 Bhaiya's lips barely move: "haan"
      start: 'l22', grade: ['#2040a0', 0.22], vig: 0.95,
      draw(ctx, env) {
        const m = say('l22', env.t) * (env.t > last('l22') - 0.05 ? 1 : 0.2);
        composeLayers(ctx, [
          { z: 2, blur: 10, draw: (x) => { x.fillStyle = '#0c1024'; x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1, draw: (x) => { x.save(); x.translate(520, 560); x.rotate(0.12); x.scale(5.0, 5.0); drawHead(x, bhaiya({ mouth: m > 0.05 ? 'talk' : 'frown', mouthOpen: m * 0.25, eyes: { size: 1.2, iris: 9, lookX: 0.9, fixed: true }, brows: 'worried', lightDir: 1 })); x.restore(); } },
        ], camPush(env, 1.0, 1.08, 0, 0, 0, 30), env.t);
      },
    },
    { // S14 he lies back down
      start: 'l23', grade: ['#2040a0', 0.18], vig: 0.9,
      draw(ctx, env) { ctx_ = ctx; bedsWide(env, { sit: 1 - easeInOut(clamp(env.lt / 1.2)), z0: 1.2, z1: 1.1 }); bluePost(ctx, env); },
    },
    { // S15 morning, from above: his bed now touches yours (the move is never shown)
      start: 'l24', grade: ['#ffc080', 0.05],
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.12, 0, 0, 40, -40);
        composeLayers(ctx, [
          { z: 1.6, draw: (x) => { x.fillStyle = '#c8a07a'; x.fillRect(-300, -300, W + 600, H + 600); x.strokeStyle = 'rgba(120,80,50,0.35)'; x.lineWidth = 4; for (let i = 0; i < 20; i++) { x.beginPath(); x.moveTo(-300, -300 + i * 140); x.lineTo(W + 300, -300 + i * 140); x.stroke(); } } },
          { z: 1, draw: (x) => {
            // two beds from above, flush together; scrape marks on the floor from his bed's old place
            x.strokeStyle = 'rgba(70,40,20,0.55)'; x.lineWidth = 6; for (const dx of [-40, 40]) { x.beginPath(); x.moveTo(760 + dx, 280); x.lineTo(640 + dx, 360); x.stroke(); }
            rrect(x, 110, 340, 420, 1300, 24); fillStroke(x, '#3a4e7a', OUT, 8); rrect(x, 150, 380, 340, 180, 40); fillStroke(x, '#e0e2ec', OUT, 6);
            rrect(x, 530, 340, 420, 1300, 24); fillStroke(x, '#7a3a5a', OUT, 8); rrect(x, 570, 380, 340, 180, 40); fillStroke(x, '#e0e2ec', OUT, 6);
            x.save(); x.translate(320, 480); x.scale(0.9, 0.9); drawHead(x, bhaiya({ eyes: { open: 1, lookX: 0.8, size: 1.15, iris: 11, fixed: true }, brows: 'worried', mouth: 'open', mouthOpen: 0.2 })); x.restore();
            x.save(); x.translate(720, 480); x.scale(0.8, 0.8); drawHead(x, chhotu({ blush: true })); x.restore();
            x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(526, 340, 8, 1300);
          } },
        ], cam, env.t);
        lightShaft(ctx, { x0: 1100, y0: -40, x1a: 200, x1b: 900, y1: 1900, color: '255,235,190', alpha: 0.16, t: env.t });
        dust(ctx, env.t, { n: 40, alpha: 0.35, bokeh: true });
      },
    },
    { // S16 Mummy holds out her phone, laughing (morning kitchen)
      start: 'l26', grade: ['#ffb060', 0.05],
      draw(ctx, env) {
        const m = Math.max(say('l28b', env.t), 0);
        composeLayers(ctx, [
          { z: 2.6, blur: 8, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#f2d6a6'], [1, '#c89a6a']]); x.fillRect(-300, -300, W + 600, H + 600); x.fillStyle = '#9a7a5a'; x.fillRect(-300, 1150, W + 600, 300); for (let i = 0; i < 5; i++) { ellipse(x, 120 + i * 200, 1120, 60, 30); x.fillStyle = '#b0b4bc'; x.fill(); } } },
          { z: 1, draw: (x) => { drawCharacter(x, mummy({ mouth: m > 0.05 ? 'talk' : 'smile', mouthOpen: 0.4 + m * 0.4, eyes: { lookX: 0.3, open: 1 } }), 420, 720, 2.0); } },
          { z: 0.75, draw: (x) => { phone(x, 800, 1360, 0.9, (s) => { s.fillStyle = '#10141c'; s.fillRect(-206, -410, 412, 820); devText(s, 'रिकॉर्डर', 0, -330, 40, '#e8ecf4', { stroke: 'rgba(0,0,0,0)', lw: 0 }); ellipse(s, 0, 260, 60, 60); s.fillStyle = '#e04040'; s.fill(); waveLane(s, 0, '', '#7ad0ff', env.t, 40, 4); }); drawHand(x, 800, 1700, 1.6, { skin: SKIN.light, rot: 0.1 }); } },
        ], camPush(env, 1.0, 1.1, 0, 30, 0, 0), env.t);
        dust(ctx, env.t, { n: 40, alpha: 0.35, bokeh: true });
      },
    },
    { // S17 the recording: Chhotu's lane, your "haan" lane, then a third lane, very close
      start: 'l29', grade: ['#3050a0', 0.1], vig: 0.9,
      draw(ctx, env) {
        const p = clamp((env.t - L.l29.start_s) / Math.max(1, L.l33.end_s - L.l29.start_s));
        const third = smooth((env.t - L.l32.start_s) / 0.4), spike = env.t > L.l33.start_s - 0.05;
        composeLayers(ctx, [
          { z: 2.2, blur: 14, draw: (x) => { x.fillStyle = '#2a2a3a'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 540, 900, 600, '120,160,255', 0.25); } },
          { z: 1, draw: (x) => phone(x, 540, 960, 1.9, (s) => {
            s.fillStyle = '#0c0f16'; s.fillRect(-206, -410, 412, 820);
            devText(s, 'छोटू_नींद_रात.m4a', 0, -350, 26, '#c8d0e0', { stroke: 'rgba(0,0,0,0)', lw: 0 });
            const now = lerp(-200, 200, p);
            waveLane(s, -200, 'छोटू', '#7ad0ff', env.t, 30, 11, { now });
            waveLane(s, -40, 'तुम', '#9ae07a', env.t, 24, 23, { now });
            if (third > 0) { s.save(); s.globalAlpha = third; waveLane(s, 120, '???', '#ff5a5a', env.t, spike ? 34 : 10, 37, { now, spikeAt: spike ? 48 : null }); s.restore(); }
            s.fillStyle = '#ffffff'; s.fillRect(now - 1.5, -260, 3, 420);
            devText(s, `00:${String(Math.floor(14 + p * 40)).padStart(2, '0')}`, 0, 300, 34, '#e8ecf4', { stroke: 'rgba(0,0,0,0)', lw: 0 });
          }) },
        ], camPush(env, 1.0, 1.25, 0, 0, 0, spike ? 100 : 0), env.t);
        if (spike) glow(ctx, 540, 1200, 500, '255,60,60', 0.12);
      },
    },
    { // S18 every file since 2019: the same third lane in each
      start: 'l34', grade: ['#3050a0', 0.12], vig: 0.9,
      draw(ctx, env) {
        const scroll = clamp(env.lt / Math.max(1, env.dur)) * 780; // linear: the eased 900 px peaked at 15.6 frame change (gate max 14)
        composeLayers(ctx, [
          { z: 2.2, blur: 14, draw: (x) => { x.fillStyle = '#1c1c2a'; x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1, draw: (x) => phone(x, 540, 960, 1.9, (s) => {
            s.fillStyle = '#0c0f16'; s.fillRect(-206, -410, 412, 820);
            for (let i = 0; i < 26; i++) {
              const y = -360 + i * 82 - scroll; if (y < -440 || y > 440) continue;
              const yr = 2019 + Math.floor(i / 4);
              devText(s, `छोटू_${yr}_${String(3 + (i * 7) % 9).padStart(2, '0')}.m4a`, -190, y, 22, '#c8d0e0', { stroke: 'rgba(0,0,0,0)', align: 'left', lw: 0 });
              const r = mulberry32(i + 5); for (let k = 0; k < 30; k++) { const h = 3 + r() * 12; s.fillStyle = k > 22 ? '#ff5a5a' : 'rgba(150,170,210,0.6)'; s.fillRect(-190 + k * 12, y + 22 - h / 2, 6, h); }
            }
          }) },
        ], camPush(env, 1.05, 1.2, 0, 0, 0, 0), env.t);
      },
    },
    { // S19 where the third voice was each night: lane, gate, stairs, door ... pillow (a floor plan)
      start: 'l37', grade: ['#2040a0', 0.1], vig: 0.86,
      draw(ctx, env) {
        const stops = [['l37', 540, 1760, 'गली'], ['l38', 540, 1450, 'गेट'], ['l39', 300, 1180, 'सीढ़ी'], ['l40', 640, 900, 'दरवाज़ा'], ['l42', 640, 560, 'तकिया']];
        composeLayers(ctx, [
          { z: 1.6, draw: (x) => { x.fillStyle = '#16203e'; x.fillRect(-300, -300, W + 600, H + 600); x.strokeStyle = 'rgba(120,150,220,0.15)'; x.lineWidth = 2; for (let i = -3; i < 16; i++) { x.beginPath(); x.moveTo(i * 90, -300); x.lineTo(i * 90, H + 300); x.stroke(); x.beginPath(); x.moveTo(-300, i * 140); x.lineTo(W + 300, i * 140); x.stroke(); } } },
          { z: 1, draw: (x) => {
            x.strokeStyle = '#b8c8f0'; x.lineWidth = 8; x.strokeRect(140, 340, 800, 1260); x.strokeRect(440, 360, 480, 620); x.beginPath(); x.moveTo(140, 1000); x.lineTo(940, 1000); x.stroke();
            for (let k = 0; k < 7; k++) { x.strokeRect(200, 1080 + k * 30, 200, 30); }  // stairs
            x.fillStyle = '#16203e'; x.fillRect(470, 1590, 140, 20); x.fillRect(600, 975, 90, 30);        // gate gap, door gap
            rrect(x, 540, 400, 300, 220, 16); x.stroke(); rrect(x, 600, 520, 90, 60, 20); x.stroke();      // your bed, your pillow
            devText(x, 'तुम्हारा कमरा', 690, 700, 34, '#b8c8f0', { stroke: 'rgba(0,0,0,0)', lw: 0 });
            let prev = null;
            for (const [id, px, py, lab] of stops) {
              const on = smooth((env.t - L[id].start_s) / 0.3); if (on <= 0) break;
              if (prev) { x.strokeStyle = `rgba(255,80,80,${0.7 * on})`; x.lineWidth = 6; x.setLineDash([16, 14]); x.beginPath(); x.moveTo(prev[0], prev[1]); x.lineTo(lerp(prev[0], px, on), lerp(prev[1], py, on)); x.stroke(); x.setLineDash([]); }
              glow(x, px, py, 90, '255,60,60', 0.6 * on); ellipse(x, px, py, 22 * on, 22 * on); x.fillStyle = '#ff4a4a'; x.fill();
              devText(x, lab, px + 40, py + 14, 40, '#ffd0d0', { stroke: '#200810', align: 'left', lw: 5 });
              prev = [px, py];
            }
          } },
        ], camPush(env, 1.0, 1.0 + 0.5 * smooth((env.t - L.l41.start_s) / 2), 0, 100 * smooth((env.t - L.l41.start_s) / 2), 0, -400 * smooth((env.t - L.l41.start_s) / 2)), env.t);
      },
    },
    { // S20 the next night: Bhaiya's eyes open; Chhotu asleep facing him; behind his pillow something leans to his ear
      start: 'l43', grade: ['#2040a0', 0.22], vig: 0.95,
      draw(ctx, env) {
        const lean = smooth(clamp(env.lt / Math.max(2, env.dur - 0.4)));
        composeLayers(ctx, [
          { z: 2.6, blur: 12, draw: (x) => { x.fillStyle = '#121830'; x.fillRect(-300, -300, W + 600, H + 600); sleeper(x, chhotu({ blush: false }), 860, 520, 1.2, 0.2); glow(x, 980, 300, 500, '140,170,255', 0.25); } },
          { z: 1.4, draw: (x) => { // the thing: a black shape behind the pillow, only its rim lit, one eye catching the moon
            x.save(); x.translate(lerp(160, 260, lean), lerp(620, 700, lean)); x.rotate(0.5);
            x.fillStyle = '#020306'; ellipse(x, 0, 0, 260, 320); x.fill(); x.lineWidth = 6; x.strokeStyle = 'rgba(190,215,255,0.85)'; x.lineWidth = 9; x.beginPath(); x.arc(0, 0, 262, -2.1, -0.3); x.stroke(); glow(x, 120, -200, 260, '150,180,255', 0.18);
            if (lean > 0.45) { glow(x, 120, 40, 50, '200,220,255', 0.5 * Math.min(1, (lean - 0.45) * 3)); ellipse(x, 120, 40, 16, 10); x.fillStyle = `rgba(235,245,255,${Math.min(1, (lean - 0.45) * 3)})`; x.fill(); }
            x.restore(); } },
          { z: 1, draw: (x) => { faceInBed(x, bhaiya({ mouth: 'frown', eyes: { size: 1.2, iris: 9, lookX: -0.9, open: 1, fixed: true }, brows: 'worried', sweat: [[-90, -20, 1]], lightDir: 1 }), { s: 2.8, cx: 600, cy: 1000, rot: -0.12 }); } },
        ], camPush(env, 1.0, 1.25, 0, -120, 0, -60), env.t);
        bluePost(ctx, env, 0.6);
      },
    },
    { // S21 black: the last line stands on caption only
      start: L.l45.end_s - 0.05, grade: ['#000000', 0], vig: 0,
      draw(ctx) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); },
    },
  ];

  const SPEC = {
    duration: END + 3.5, shots, capY: 1330,
    keywords: { l01: ['नींद'], l02: ['जवाब'], l03: ['दिया।'], l14: ['हाँ'], l17: ['बंद'], l20: ['मेरी'], l22: ['हाँ।'], l25: ['सटा'], l32: ['तीसरी'], l33: ['कदम'], l36: ['पास।'], l42: ['तकिए'], l45: ['अंदर'] },
    hits: [],
  };
  SPEC.nightDefaults = SPEC.shots.map(() => ({ amb: 0.15, gain: 2.3 }));
  return SPEC;
}
