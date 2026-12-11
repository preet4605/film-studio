// Kunde ka kuan shot pack: the drawing code from the Dec 11 v2 build (anchored to script line ids h1..c1, n12),
// index.mjs wraps it as a library shot pack; timing, light, hits and captions come from the reel's plan.json.
import { W, H, composeLayers, cached, dust, fog, lightShaft, glow, wash, ellipse, rrect, poly, fillStroke, radial, linear, lerp, smooth, easeInOut, easeOut, clamp, talkAmt, blink, mulberry32 } from '../../kit/core.mjs';
import { autoNight } from '../../kit/night.mjs';
import { drawCharacter, drawHead, drawHand, drawSilhouette, SKIN } from '../../kit/chars.mjs';
import { nightSky, rooftops, amberWall, lantern, devText, diya } from '../../kit/sets.mjs';

const OUT = '#24150c';

export default function spec(tl) {
  const say = (id, t) => talkAmt(tl, id, t);
  const word = (id, i) => tl.words.filter((w) => w.line_id === id)[i].start_s;
  const L = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
  const last = (id) => { const w = tl.words.filter((x) => x.line_id === id); return w[w.length - 1].start_s; };
  const ECHO = L.e1 ? [0, 1, 2].map((i) => word('e1', i)) : [2, 3, 4].map((i) => word('n2', i));
  const END = (L.n12 || L.c1).end_s;

  const bunty = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#e0a030', eyes: { size: 1.08 }, brows: 'neutral', mouth: 'smile', blush: true, ...o });
  const possessed = (o = {}) => bunty({ life: 0.3, eyes: { size: 1.08, sclera: '#15151c', irisColor: '#050505', pupilColor: '#050505', glowPupil: 'rgba(225,240,255,0.95)', iris: 12 }, blush: false, ...o });
  const dadi = (o = {}) => ({ hair: 'bun_white', skin: SKIN.old, clothes: '#e8e0cc', type: 'shawl', shawl: '#6a4a6a', bags: true, blush: false, bindi: true, browColor: '#d8d4cc', eyes: { lids: 0.3 }, mouth: 'neutral', ...o });
  const maa = (o = {}) => ({ hair: 'braid', skin: SKIN.light, clothes: '#2f7a4a', type: 'saree', pallu: '#3a9a5a', border: '#e0b040', sindoor: true, bindi: true, mouth: 'talk', mouthOpen: 0.5, ...o });

  // ---------- the well ----------
  function wellRing(x, cx, cy, r, { col = '#6a6a72', dark = 0 } = {}) {
    const rr = mulberry32(Math.round(r));
    x.save(); x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.arc(cx, cy, r * 0.84, 0, Math.PI * 2, true); x.fillStyle = col; x.fill('evenodd'); x.clip('evenodd');
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + rr() * 0.1; const sx = cx + Math.cos(a) * r * 0.93, sy = cy + Math.sin(a) * r * 0.93; ellipse(x, sx, sy, r * 0.11, r * 0.07, a + Math.PI / 2); x.fillStyle = rr() < 0.5 ? '#7a7a84' : '#5c5c66'; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,0.35)'; x.stroke(); }
    if (dark) { x.fillStyle = `rgba(0,0,0,${dark})`; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
    x.restore(); x.beginPath(); x.arc(cx, cy, r * 0.84, 0, Math.PI * 2); x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,0.6)'; x.stroke();
  }
  // layers looking down the well: each ring its own parallax plane (true depth)
  const wellDown = (env, { zoom = 0, glowDeep = 0 } = {}) => {
    const layers = [{ z: 6, draw: (x) => { x.fillStyle = '#020204'; x.fillRect(-300, -300, W + 600, H + 600); if (glowDeep) glow(x, 540, 960, 160, '170,200,255', glowDeep); } }];
    for (let i = 0; i < 9; i++) {
      const z = 0.55 + i * 0.6, r = 720 - i * 70;
      layers.push({ z, draw: (x) => wellRing(x, 540, 960, r, { dark: Math.min(0.94, 0.12 + i * 0.1) }) });
    }
    return layers;
  };
  const village = cached('village', (x) => {
    nightSky(x, { moonX: 820, moonY: 300, top: '#24306a', bottom: '#8a7ab0' });
    rooftops(x, { y: 1100, color: '#3a3a6a', seed: 5, lit: 0.3, n: 6 });
    x.fillStyle = '#4a4a5a'; x.fillRect(-300, 1150, W + 600, 1200);
  });
  const dryField = cached('field', (x) => { x.fillStyle = '#5a5244'; x.fillRect(-300, 1180, W + 600, 1200); x.strokeStyle = 'rgba(30,24,16,0.5)'; x.lineWidth = 4; const r = mulberry32(3); for (let i = 0; i < 140; i++) { const px = r() * (W + 600) - 300, py = 1200 + r() * 900; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 20, py - 20 - r() * 30); x.stroke(); } });
  function wellSide(x, cx, cy, s = 1) { // the well from the side
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -260, -40, 520, 260, 20); fillStroke(x, '#7a7480', OUT, 6);
    x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 4; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { x.strokeRect(-250 + c * 84 + (r % 2) * 40, -30 + r * 62, 84, 62); }
    ellipse(x, 0, -40, 260, 60); fillStroke(x, '#8a8490', OUT, 6); ellipse(x, 0, -40, 215, 44); x.fillStyle = '#050508'; x.fill();
    x.strokeStyle = '#3a2a1a'; x.lineWidth = 16; x.beginPath(); x.moveTo(-230, -40); x.lineTo(-230, -380); x.lineTo(230, -380); x.lineTo(230, -40); x.stroke(); // wooden frame
    ellipse(x, 0, -380, 36, 36); fillStroke(x, '#5a3a22', OUT, 5); x.beginPath(); x.moveTo(0, -344); x.lineTo(0, -120); x.lineWidth = 4; x.strokeStyle = '#a08a60'; x.stroke();
    x.restore();
  }
  function deadTree(x, bx, by, s) { x.save(); x.translate(bx, by); x.scale(s, s); x.strokeStyle = '#0d0d18'; x.lineCap = 'round'; const br = (l, a, w, d) => { if (d > 5) return; x.lineWidth = w; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -l); x.stroke(); x.save(); x.translate(0, -l); for (const da of [-0.5, 0.4]) { x.save(); x.rotate(da + a * 0.1); br(l * 0.7, a, w * 0.65, d + 1); x.restore(); } x.restore(); }; br(260, 0, 40, 0); x.restore(); }

  const camPush = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => ({ x: lerp(x0, x1, easeInOut(env.p)), y: lerp(y0, y1, easeInOut(env.p)), zoom: lerp(z0, z1, easeInOut(env.p)), shakeX: env.shakeX, shakeY: env.shakeY });
  const bluePost = (ctx, env) => { fog(ctx, env.t, { y: 1350, alpha: 0.25 }); dust(ctx, env.t, { n: 30, seed: 9, color: '200,220,255', alpha: 0.35 }); };
  const amberPost = (ctx, env) => { lightShaft(ctx, { x0: 860, y0: -40, x1a: 260, x1b: 760, y1: 1900, color: '255,200,130', alpha: 0.1, t: env.t, flicker: 0.3 }); fog(ctx, env.t, { color: '255,190,120', alpha: 0.07, y: 1100, h: 900, n: 5, speed: 6 }); dust(ctx, env.t, { n: 46, seed: 3, alpha: 0.4, bokeh: true }); };
  const pulse = (x, t, at, dir) => { const d = (t - at) / 1.4; if (d < 0 || d > 1) return; const r = dir > 0 ? lerp(60, 700, d) : lerp(700, 60, d); ellipse(x, 540, 960, r, r); x.lineWidth = 14 * (1 - d) + 2; x.strokeStyle = dir > 0 ? `rgba(180,210,255,${0.7 * (1 - d)})` : `rgba(255,120,120,${0.9 * d})`; x.stroke(); };

  const shots = [
    { // K1 the dry well at the edge of the village, push in
      start: 0, grade: ['#2040a0', 0.12], vig: 0.82,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.3, 0, 0, 0, 140);
        composeLayers(ctx, [
          { z: 4, ...village }, { z: 2.2, draw: (x) => deadTree(x, 220, 1250, 1.6) },
          { z: 1.5, ...dryField },
          { z: 1, draw: (x) => { wellSide(x, 560, 1350, 1.2); glow(x, 560, 1300, 260, '120,150,255', 0.12); } },
          { z: 0.9, draw: (x) => fog(x, env.t, { y: 1450, alpha: 0.35 }) },
          { z: 0.55, blur: 8, draw: (x) => { x.fillStyle = '#14141e'; for (let i = 0; i < 40; i++) { const px = i * 30 - 60; x.beginPath(); x.moveTo(px, 2100); x.quadraticCurveTo(px + 20, 1750 - (i % 5) * 40, px + 40 + (i % 3) * 10, 1650 - (i % 7) * 30); x.lineTo(px + 18, 2100); x.fill(); } } },
        ], cam, env.t);
        bluePost(ctx, env);
      },
    },
    { // K2 looking straight down: ring after ring into black
      start: 'h2', grade: ['#3050a0', 0.12], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.45, 0, 0, 0, 0);
        composeLayers(ctx, wellDown(env), cam, env.t);
        dust(ctx, env.t, { n: 26, color: '200,220,255', alpha: 0.3 });
      },
    },
    { // K3 dadi warns
      start: 'd1', grade: ['#ff9a40', 0.06],
      draw(ctx, env) {
        const cam = camPush(env, 1.04, 1.16, 0, 0, 0, -20);
        const m = say('d1', env.t);
        composeLayers(ctx, [
          { z: 3, blur: 14, draw: (x) => { amberWall(x, { band: 560 }); x.fillStyle = '#5a3418'; for (let i = 0; i < 4; i++) x.fillRect(-300 + i * 420, -300, 60, 260); } },
          { z: 1, draw: (x) => { drawCharacter(x, dadi({ mouth: m > 0.05 ? 'talk' : 'frown', mouthOpen: m * 0.8, eyes: { lids: 0.3, lookX: -0.2, open: blink(env.t, 4) }, brows: 'worried' }), 540, 760, 2.8); drawHand(x, 880, 1180, 1.9, { skin: SKIN.old, pose: 'point' }); } },
          { z: 0.6, blur: 8, draw: (x) => { diya(x, 160, 1650, 2.4, env.t); glow(x, 160, 1600, 300, '255,170,70', 0.4); } },
        ], cam, env.t);
        amberPost(ctx, env);
      },
    },
    { // K4 the dare: kids around the well at dusk, bunty leans in
      start: 'n1', grade: ['#ff8040', 0.1], vig: 0.85,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.2, 0, 0, 0, 80);
        const lean = smooth((env.t - word('n1', 11)) / 0.8);
        composeLayers(ctx, [
          { z: 4, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#3a2a5a'], [0.55, '#d0704a'], [1, '#f0a050']]); x.fillRect(-300, -300, W + 600, H + 600); ellipse(x, 540, 1120, 120, 120); x.fillStyle = '#ffd890'; x.fill(); rooftops(x, { y: 1140, color: '#4a2a3a', seed: 7, lit: 0 }); } },
          { z: 1.6, draw: (x) => { x.fillStyle = '#6a4a3a'; x.fillRect(-300, 1200, W + 600, 1200); drawCharacter(x, bunty({ clothes: '#3a7ac0', hair: 'curly', eyes: { lookX: 0.4 } }), 200, 1180, 0.7); drawCharacter(x, bunty({ clothes: '#c03a3a', eyes: { lookX: 0.6 }, mouth: 'open', mouthOpen: 0.3 }), 880, 1170, 0.68); } },
          { z: 1, draw: (x) => { wellSide(x, 540, 1500, 1.25); x.save(); x.translate(540, lerp(1120, 1210, lean)); x.rotate(lerp(0, 0.5, lean)); drawCharacter(x, bunty({ mouth: lean > 0.5 ? 'open' : 'grin', mouthOpen: 0.4, eyes: { lookY: 0.4 } }), 0, 0, 0.95); x.restore(); wellSide(x, 540, 1500, 1.25); } },
          { z: 0.6, blur: 9, draw: (x) => { drawCharacter(x, bunty({ clothes: '#3a9a5a', eyes: { lookX: 0.5 } }), 980, 1900, 1.6); } },
        ], cam, env.t);
        dust(ctx, env.t, { n: 40, color: '255,220,170', alpha: 0.4, bokeh: true });
      },
    },
    { // K5 from inside the well looking up: his face in the circle of sky, shouting his name
      start: 'b1', lead: 0.25, grade: ['#3050a0', 0.12], vig: 0.92,
      draw(ctx, env) {
        const cam = camPush(env, 1.1, 1.0, 0, 0, 0, 0);
        const m = say('b1', env.t);
        const layers = [{ z: 6, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#f0a060'], [1, '#d07050']]); x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 5.5, draw: (x) => { x.save(); x.translate(540, 1020); x.scale(1.8, 1.8); x.rotate(Math.PI); drawHead(x, bunty({ mouth: 'scream', mouthOpen: 0.3 + m * 0.7, eyes: { lookY: -0.2 } })); x.restore(); } }];
        for (let i = 0; i < 8; i++) layers.push({ z: 5 - i * 0.6, draw: (x) => wellRing(x, 540, 960, 330 + i * 120, { col: '#3a3a44', dark: 0.3 + i * 0.08 }) });
        composeLayers(ctx, layers, cam, env.t);
      },
    },
    { // K6 the echo comes back three times (last one climbs up)
      start: 'n2', grade: ['#3050a0', 0.12], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.3, 0, 0, 0, 0);
        composeLayers(ctx, [...wellDown(env), { z: 0.5, draw: (x) => { pulse(x, env.t, ECHO[0], 1); pulse(x, env.t, ECHO[1], 1); pulse(x, env.t, ECHO[2], -1); } }], cam, env.t);
        dust(ctx, env.t, { n: 26, color: '200,220,255', alpha: 0.3 });
      },
    },
    { // K6b from just inside the well mouth: the kids lean over the rim; on the third echo their grins drop
      start: ECHO[1] - 0.04, lead: 0, grade: ['#3050a0', 0.14], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.12, 0, 0, 0, -40);
        const fr = smooth((env.t - ECHO[2]) / 0.25);
        const kid = (o) => bunty({ mouth: fr > 0.5 ? 'open' : 'grin', mouthOpen: 0.25 * fr, eyes: { lookY: 0.7, size: 1.08 + 0.14 * fr, iris: lerp(17, 10, fr) }, brows: fr > 0.5 ? 'raised' : 'neutral', lightDir: 1, ...o });
        composeLayers(ctx, [
          { z: 5, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#2a2a5a'], [0.6, '#b0604a'], [1, '#e09050']]); x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 2.2, draw: (x) => { x.save(); x.translate(250, 800); x.rotate(0.35); x.scale(1.25, 1.25); drawHead(x, kid({ clothes: '#3a7ac0', hair: 'curly' })); x.restore(); x.save(); x.translate(830, 790); x.rotate(-0.35); x.scale(1.25, 1.25); drawHead(x, kid({ clothes: '#c03a3a' })); x.restore(); } },
          { z: 1.6, draw: (x) => { x.save(); x.translate(540, 760); x.scale(1.6, 1.6); drawHead(x, kid({})); x.restore(); } },
          { z: 1, draw: (x) => { x.save(); x.beginPath(); x.rect(-400, -400, W + 800, H + 800); x.arc(540, 820, 470, 0, Math.PI * 2); x.fillStyle = '#050508'; x.fill('evenodd'); x.restore(); wellRing(x, 540, 820, 560, { col: '#4a4a54', dark: 0.35 }); } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = '#020204'; x.fillRect(-300, 1500, W + 600, 900); } },
        ], cam, env.t);
        dust(ctx, env.t, { n: 26, color: '200,220,255', alpha: 0.3 });
      },
    },
    { // K7 bunty hears it: face lit from below, eyes widen
      start: 'n3', grade: ['#3050a0', 0.18], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.05, 1.25, 0, 0, 0, -30);
        const fear = smooth((env.t - word('n3', 3)) / 0.7);
        composeLayers(ctx, [
          { z: 3, blur: 12, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#4a3a6a'], [1, '#c06a50']]); x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1, draw: (x) => { x.save(); x.translate(540, 820); x.scale(3.2, 3.2); x.rotate(0.12); drawHead(x, bunty({ mouth: fear > 0.5 ? 'open' : 'neutral', mouthOpen: 0.3 * fear, eyes: { size: 1.08 + 0.12 * fear, iris: lerp(17, 10, fear), lookY: 0.5 }, brows: fear > 0.4 ? 'raised' : 'neutral', sweat: fear > 0.6 ? [[100, -40, 1]] : [], blush: false, lightDir: 1 })); x.restore(); } },
          { z: 0.6, blur: 6, draw: (x) => { wellRing(x, 540, 2050, 760, { col: '#5a5a64', dark: 0.2 }); x.fillStyle = '#020204'; ellipse(x, 540, 2050, 600, 600); x.fill(); glow(x, 540, 1750, 500, '150,180,255', 0.2); } },
        ], cam, env.t);
      },
    },
    { // K7b down in the dark: something climbs toward the light
      start: 'n3+4.15', grade: ['#3050a0', 0.18], vig: 0.95,
      draw(ctx, env) {
        const cam = camPush(env, 1.15, 1.5, 0, 0, 0, 0);
        const up = easeOut(clamp(env.lt / 2.4));
        composeLayers(ctx, [...wellDown(env, { glowDeep: 0.25 }), { z: lerp(3.5, 0.9, up), draw: (x) => {
          for (const s of [-1, 1]) { ellipse(x, 540 + s * 34, 940, 16, 11); x.fillStyle = 'rgba(230,240,255,0.95)'; x.fill(); }
          drawHand(x, 430, 1060, 0.9, { skin: '#a8b0bc', rot: -0.3 }); drawHand(x, 660, 1070, 0.9, { skin: '#a8b0bc', rot: 0.3 });
        } }], cam, env.t);
        dust(ctx, env.t, { n: 20, color: '200,220,255', alpha: 0.25 });
      },
    },
    { // K8 night: bunty asleep on the charpai; at the window, a small head
      start: 'n4', grade: ['#3050a0', 0.2], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.18, 0, 0, 0, -60);
        const head = smooth((env.t - word('n4', 2)) / 2.5);
        composeLayers(ctx, [
          { z: 2.4, draw: (x) => { x.fillStyle = '#1e2240'; x.fillRect(-300, -300, W + 600, H + 600); rrect(x, 560, 300, 360, 460, 8); fillStroke(x, '#8aa4e0', OUT, 10); x.strokeStyle = '#3a2a1a'; x.lineWidth = 14; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(560 + i * 90, 300); x.lineTo(560 + i * 90, 760); x.stroke(); }
            x.save(); x.beginPath(); x.rect(560, 300, 360, 460); x.clip(); x.globalAlpha = head; x.fillStyle = '#05060e'; ellipse(x, 740, 760 - 120 * head, 110, 120); x.fill(); for (let k = -4; k <= 4; k++) { x.beginPath(); x.moveTo(740 + k * 22, 650 - 120 * head); x.lineTo(740 + k * 26, 610 - 120 * head - (k % 2) * 16); x.lineTo(740 + k * 22 + 14, 650 - 120 * head); x.fill(); } x.restore(); } },
          { z: 1.5, draw: (x) => lightShaft(x, { x0: 740, y0: 500, x1a: 200, x1b: 900, y1: 1900, color: '150,180,255', alpha: 0.18, t: env.t }) },
          { z: 1, draw: (x) => { rrect(x, 80, 1250, 920, 120, 10); fillStroke(x, '#6a4a2a', OUT, 6); x.strokeStyle = 'rgba(230,210,170,0.5)'; x.lineWidth = 4; for (let i = 0; i < 18; i++) { x.beginPath(); x.moveTo(100 + i * 50, 1260); x.lineTo(130 + i * 50, 1360); x.stroke(); }
            x.save(); x.translate(300, 1190); x.rotate(-Math.PI / 2); x.scale(1.3, 1.3); drawHead(x, bunty({ eyes: { mode: 'closed' }, mouth: 'neutral', lightDir: 1 })); x.restore();
            x.beginPath(); x.moveTo(380, 1120); x.quadraticCurveTo(700, 1080, 960, 1150); x.lineTo(960, 1260); x.lineTo(380, 1260); x.closePath(); fillStroke(x, '#7a3a5a', OUT, 5); } },
          { z: 0.55, blur: 12, draw: (x) => { x.fillStyle = '#0c0e1c'; x.fillRect(-300, 1500, W + 600, 900); x.fillRect(-300, -300, 260, H + 600); } },
        ], cam, env.t);
        bluePost(ctx, env);
      },
    },
    { // K9 his eyes open: it is calling him in his own voice (face framed upright, on his pillow, quilt to the chin)
      start: 'n5', grade: ['#3050a0', 0.25], vig: 0.92,
      draw(ctx, env) {
        const cam = camPush(env, 1.05, 1.22, 0, 0, 0, -20);
        const op = smooth(env.lt / 0.25), side = smooth((env.lt - 0.9) / 0.35);
        composeLayers(ctx, [
          { z: 3, blur: 10, draw: (x) => { x.fillStyle = '#141830'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 980, 300, 520, '140,170,255', 0.3); } },
          { z: 1.4, draw: (x) => { x.save(); x.translate(520, 760); x.rotate(0.22); rrect(x, -420, -260, 840, 520, 200); fillStroke(x, '#c8cce0', OUT, 6); x.strokeStyle = 'rgba(60,70,110,0.35)'; x.lineWidth = 5; for (const k of [-1, 1]) { x.beginPath(); x.moveTo(k * 300, -200); x.quadraticCurveTo(k * 250, 0, k * 320, 200); x.stroke(); } x.restore(); } },
          { z: 1, draw: (x) => { x.save(); x.translate(520, 820); x.rotate(0.22); x.scale(2.9, 2.9); drawHead(x, bunty({ eyes: { open: op, lookX: lerp(0.2, 0.95, side), lookY: -0.25, iris: 10, size: 1.15, fixed: true }, brows: 'raised', mouth: 'neutral', blush: false, sweat: side > 0.5 ? [[-96, -30, 0.9]] : [], lightDir: 1 })); x.restore();
            // window-bar shadows across the face
            x.save(); x.globalAlpha = 0.28; x.fillStyle = '#05060e'; for (let i = 0; i < 3; i++) { x.save(); x.translate(300 + i * 230, 0); x.rotate(0.35); x.fillRect(0, -200, 60, 2600); x.restore(); } x.restore(); } },
          { z: 0.75, draw: (x) => { x.beginPath(); x.moveTo(-300, 1180); x.quadraticCurveTo(300, 1080, 640, 1150); x.quadraticCurveTo(900, 1200, W + 300, 1120); x.lineTo(W + 300, H + 300); x.lineTo(-300, H + 300); x.closePath(); fillStroke(x, '#7a3a5a', OUT, 8); x.strokeStyle = 'rgba(255,200,230,0.25)'; x.lineWidth = 6; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(-200 + i * 240, 1260); x.quadraticCurveTo(-100 + i * 240, 1500, -160 + i * 240, 1900); x.stroke(); } } },
          { z: 0.55, blur: 14, draw: (x) => { x.fillStyle = '#0a0c18'; x.fillRect(W - 120, -300, 400, H + 600); } },
        ], cam, env.t);
        bluePost(ctx, env);
      },
    },
    { // K10 morning: maa calls "bunty!", he doesn't turn
      start: 'n6', grade: ['#ffb060', 0.06],
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.12, -40, 40, 0, 0);
        const m = clamp(say('n6', env.t) * (env.t > word('n6', 4) - 0.1 && env.t < word('n6', 5) ? 1 : 0));
        composeLayers(ctx, [
          { z: 3, blur: 6, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#f6d6a0'], [1, '#c89a6a']]); x.fillRect(-300, -300, W + 600, H + 600); x.fillStyle = '#b07a4a'; x.fillRect(-300, 300, W + 600, 900); rrect(x, 700, 420, 260, 600, 6); x.fillStyle = '#5a3a22'; x.fill(); } },
          { z: 1.5, draw: (x) => drawCharacter(x, maa({ mouth: m > 0.05 ? 'open' : 'neutral', mouthOpen: 0.6, eyes: { lookX: -0.4 } }), 820, 860, 1.05) },
          { z: 1, draw: (x) => { x.save(); x.translate(330, 1350); x.scale(1.5, 1.5); x.fillStyle = '#e0a030'; rrect(x, -130, 140, 260, 420, 60); fillStroke(x, '#e0a030', OUT, 6); ellipse(x, 0, 0, 110, 120); fillStroke(x, SKIN.brown, OUT, 6); x.beginPath(); x.moveTo(-108, 10); x.quadraticCurveTo(-110, -126, 0, -124); x.quadraticCurveTo(110, -126, 108, 10); x.quadraticCurveTo(90, 60, 0, 70); x.quadraticCurveTo(-90, 60, -108, 10); fillStroke(x, '#1d120c', OUT, 6); x.restore(); } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = '#7a5a3a'; ellipse(x, 1060, 1800, 300, 500); x.fill(); } },
        ], cam, env.t);
        dust(ctx, env.t, { n: 40, alpha: 0.4, bokeh: true });
        lightShaft(ctx, { x0: -40, y0: 0, x1a: 200, x1b: 800, y1: 1900, color: '255,230,180', alpha: 0.15, t: env.t });
      },
    },
    { // K11 blank face: as if someone else was called
      start: 'n7', grade: ['#ffb060', 0.05],
      draw(ctx, env) {
        const cam = camPush(env, 1.08, 1.22, 0, 0, 0, -20);
        const glance = smooth((env.t - word('n7', 7)) / 0.8);
        composeLayers(ctx, [
          { z: 3, blur: 14, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#e8c890'], [1, '#b08a5a']]); x.fillRect(-300, -300, W + 600, H + 600); drawCharacter(x, bunty({ clothes: '#c03a3a', mouth: 'open', mouthOpen: 0.4 }), 900, 900, 0.9); } },
          { z: 1, draw: (x) => { x.save(); x.translate(520, 860); x.scale(3.1, 3.1); drawHead(x, bunty({ mouth: 'neutral', eyes: { lookX: lerp(0, 0.9, glance), iris: 13, open: 0.85 }, brows: 'neutral', blush: false })); x.restore(); } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = '#3a7ac0'; ellipse(x, 40, 1800, 300, 500); x.fill(); } },
        ], cam, env.t);
        dust(ctx, env.t, { n: 30, alpha: 0.35, bokeh: true });
      },
    },
    { // K12 dadi studies him
      start: 'n8', grade: ['#ff9a40', 0.07], vig: 0.88,
      draw(ctx, env) {
        const cam = camPush(env, 1.06, 1.3, 0, 0, 0, -30);
        const narrow = smooth((env.t - word('n8', 3)) / 0.8);
        composeLayers(ctx, [
          { z: 3, blur: 14, draw: (x) => { amberWall(x, { band: 560 }); } },
          { z: 1, draw: (x) => { x.save(); x.translate(560, 840); x.scale(3.2, 3.2); drawHead(x, dadi({ eyes: { lids: lerp(0.3, 0.5, narrow), lookX: -0.5 }, brows: narrow > 0.5 ? 'angry' : 'worried', mouth: 'frown' })); x.restore(); } },
          { z: 0.6, blur: 10, draw: (x) => { x.save(); x.translate(80, 1500); x.scale(2.4, 2.4); drawHead(x, { ...bunty(), skin: '#3a2416', mouth: 'neutral', eyes: { mode: 'closed' } }); x.restore(); } },
        ], cam, env.t);
        amberPost(ctx, env);
      },
    },
    { // K13 over dadi's shoulder: she calls "kuen" to his back
      start: 'd2', lead: 0.3, grade: ['#ff9a40', 0.07], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.15, 0, 0, 0, 0);
        composeLayers(ctx, [
          { z: 2.5, blur: 4, draw: (x) => { amberWall(x, { band: 700 }); x.fillStyle = '#8a6a4a'; x.fillRect(-300, 1200, W + 600, 1200); } },
          { z: 1.4, draw: (x) => { x.save(); x.translate(620, 1100); x.fillStyle = '#e0a030'; rrect(x, -130, 140, 260, 420, 60); fillStroke(x, '#e0a030', OUT, 6); ellipse(x, 0, 0, 110, 120); fillStroke(x, SKIN.brown, OUT, 6); x.beginPath(); x.moveTo(-108, 10); x.quadraticCurveTo(-110, -126, 0, -124); x.quadraticCurveTo(110, -126, 108, 10); x.quadraticCurveTo(90, 60, 0, 70); x.quadraticCurveTo(-90, 60, -108, 10); fillStroke(x, '#1d120c', OUT, 6); x.restore(); } },
          { z: 0.6, blur: 8, draw: (x) => { x.save(); x.translate(180, 1350); x.scale(3.2, 3.2); x.fillStyle = '#6a4a6a'; ellipse(x, 0, 200, 200, 160); x.fill(); ellipse(x, 0, 0, 110, 120); fillStroke(x, SKIN.old, OUT, 5); ellipse(x, 30, -108, 58, 44); fillStroke(x, '#d9d6d0', OUT, 5); x.beginPath(); x.moveTo(-98, 10); x.quadraticCurveTo(-110, -118, 0, -120); x.quadraticCurveTo(110, -118, 98, 10); x.quadraticCurveTo(0, -40, -98, 10); fillStroke(x, '#d9d6d0', OUT, 5); x.restore(); } },
        ], cam, env.t);
        amberPost(ctx, env);
      },
    },
    { // K14 he turns, smiling, eyes black
      start: 'n9', grade: ['#4060a0', 0.2], vig: 0.95, flash: '#d8e4ff',
      draw(ctx, env) {
        const cam = camPush(env, 1.1, 1.38, 0, 0, 0, -40);
        composeLayers(ctx, [
          { z: 3, blur: 14, draw: (x) => { amberWall(x, { band: 560, dark: 0.5 }); x.fillStyle = 'rgba(20,30,70,0.5)'; x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1.5, blur: 4, draw: (x) => fog(x, env.t, { y: 1400, alpha: 0.3, color: '150,175,230' }) },
          { z: 1, draw: (x) => { x.save(); x.translate(540, 860); x.scale(3.3, 3.3); drawHead(x, possessed({ mouth: 'grin', lightDir: 1 })); x.restore(); } },
          { z: 0.55, blur: 12, draw: (x) => { x.fillStyle = '#e0a030'; ellipse(x, 540, 2050, 620, 330); x.fill(); } },
        ], cam, env.t);
        glow(ctx, 540, 900, 400, '160,190,255', 0.1);
      },
    },
    { // K15 night path: villagers' lanterns swing wide of the well
      start: 'n10', grade: ['#2040a0', 0.15], vig: 0.88,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.15, 60, -60, 0, 0);
        const walk = env.lt * 70;
        composeLayers(ctx, [
          { z: 4, ...village }, { z: 2.2, draw: (x) => deadTree(x, 900, 1250, 1.4) }, { z: 1.5, ...dryField },
          { z: 1.2, draw: (x) => { wellSide(x, 360, 1380, 0.9); fog(x, env.t, { y: 1450, alpha: 0.4 }); } },
          { z: 1, draw: (x) => { for (const [ox, s] of [[0, 0.55], [140, 0.5]]) { const px = 700 + ox + walk * 0.6; drawSilhouette(x, px, 1420, s, { color: '#0a0c18', rim: 'rgba(255,190,110,0.7)' }); lantern(x, px - 90 * s * 2, 1380, 0.8, 1); glow(x, px - 90 * s * 2, 1360, 160, '255,170,70', 0.4); } } },
          { z: 0.55, blur: 8, draw: (x) => { x.fillStyle = '#14141e'; for (let i = 0; i < 40; i++) { const px = i * 30 - 60; x.beginPath(); x.moveTo(px, 2100); x.quadraticCurveTo(px + 20, 1780 - (i % 5) * 40, px + 40, 1680 - (i % 7) * 30); x.lineTo(px + 18, 2100); x.fill(); } } },
        ], cam, env.t);
        bluePost(ctx, env);
      },
    },
    { // K16 down, down the well: at the bottom the real bunty, crying
      start: 'n11', grade: ['#3050a0', 0.15], vig: 0.95,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 2.1, 0, 0, 0, 0);
        const see = smooth((env.t - word('n11', 3)) / 2.0);
        composeLayers(ctx, [...wellDown(env, { glowDeep: 0.3 * see }), { z: 5.8, draw: (x) => { x.save(); x.globalAlpha = see; x.translate(540, 960); x.scale(0.5, 0.5); drawHead(x, bunty({ eyes: { mode: 'closed' }, mouth: 'frown', blush: false, skin: '#8a9ab0', sweat: [[-40, 30, 1.4], [40, 30, 1.4]] })); x.restore(); } }], cam, env.t);
        dust(ctx, env.t, { n: 26, color: '200,220,255', alpha: 0.3 });
      },
    },
    { // K17 at the bottom: the real bunty looks up at the circle of sky, crying, asking for his name back
      start: 'c1', lead: 0.2, grade: ['#3050a0', 0.2], vig: 0.95,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.18, 0, 0, 0, -30);
        const m = say('c1', env.t);
        composeLayers(ctx, [
          { z: 4, draw: (x) => { x.fillStyle = '#05060c'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 540, 200, 520, '170,200,255', 0.35); ellipse(x, 540, 120, 260, 120); x.fillStyle = 'rgba(190,210,255,0.55)'; x.fill(); } },
          { z: 2.2, draw: (x) => { for (let i = 0; i < 4; i++) wellRing(x, 540, 300 - i * 60, 700 - i * 90, { col: '#3a3a44', dark: 0.55 + i * 0.08 }); } },
          { z: 1.6, draw: (x) => lightShaft(x, { x0: 540, y0: 0, x1a: 280, x1b: 800, y1: 1700, color: '170,200,255', alpha: 0.16, t: env.t }) },
          { z: 1, draw: (x) => { x.save(); x.translate(540, 1020); x.scale(2.8, 2.8);
            drawHead(x, bunty({ skin: '#8a9ab0', blush: false, mouth: m > 0.05 ? 'talk' : 'frown', mouthOpen: m * 0.6, eyes: { lookY: -0.8, iris: 13, size: 1.05, open: 1, fixed: true }, brows: 'worried', lightDir: -1, sweat: [[-60, 40, 1.2], [62, 52, 1.1]] }));
            x.restore();
            // tear streaks
            x.strokeStyle = 'rgba(200,225,255,0.55)'; x.lineWidth = 7; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(540 + sd * 112, 1040); x.quadraticCurveTo(540 + sd * 120, 1180, 540 + sd * 104, 1300); x.stroke(); } } },
          { z: 0.6, blur: 12, draw: (x) => { x.fillStyle = '#0a0c14'; ellipse(x, 540, 2100, 800, 420); x.fill(); x.fillStyle = 'rgba(120,140,180,0.25)'; ellipse(x, 540, 1760, 560, 60); x.fill(); } },
        ], cam, env.t);
        dust(ctx, env.t, { n: 30, color: '200,220,255', alpha: 0.3 });
        fog(ctx, env.t, { y: 1500, alpha: 0.2 });
      },
    },
    { // K18 (v3) your own view down a well: two small grey hands climb up the rings toward you
      start: 'n12', grade: ['#3050a0', 0.16], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.6, 0, 0, 0, 0);
        const up = smooth((env.lt - 0.6) / Math.max(1, env.dur - 1.2));
        const hand = (x, sx) => drawHand(x, 540 + sx * 130, lerp(1220, 1020, up), 0.8, { skin: '#8a9ab0', rot: sx * 0.3 });
        composeLayers(ctx, [...wellDown(env, { glowDeep: 0.18 }), { z: 3.2, draw: (x) => { hand(x, -1); hand(x, 1); } },
          { z: 0.45, blur: 10, draw: (x) => { x.fillStyle = '#2a2a34'; x.beginPath(); x.arc(540, 960, 1500, 0, Math.PI * 2); x.arc(540, 960, 760, 0, Math.PI * 2, true); x.fill('evenodd'); } }], cam, env.t);
        dust(ctx, env.t, { n: 26, color: '200,220,255', alpha: 0.3 });
      },
    },
  ];

  const SPEC = {
    duration: END + 2.6,
    shots,
    capY: 1270,
    keywords: { h1: ['कुएँ', 'नियम'], h2: ['नाम'], d1: ['याद'], n1: ['शर्त'], b1: ['बंटी!'], n2: ['बंटी।'], n3: ['ऊपर', 'चढ़'], n4: ['बंटी।'], n5: ['आवाज़'], n6: ['बंटी!', 'नहीं'], n7: ['और'], n8: ['दादी'], d2: ['कुएँ।'], n9: ['मुस्कुराकर'], n10: ['रात'], n11: ['बच्चा'], c1: ['नाम'] },
    hits: [
      { at: L.b1.start_s, amt: 0.4, len: 0.4 },
      { at: ECHO[2], amt: 0.5, len: 0.5 },
      { at: word('n3', 10), amt: 1, len: 0.9 },
      { at: last('n4'), amt: 0.6, len: 0.6 },
      { at: word('n9', 1), amt: 1, len: 1.0 },
      { at: L.c1.start_s, amt: 0.5, len: 0.7 },
    ],
  };
  { // the plan names each shot's light; these are the approved v2 night defaults it starts from (index.mjs applies them)
    const scares = (SPEC.hits || []).filter((h) => h.amt >= 0.5).map((h) => h.at);
    const WELL = { amb: 0.2, extra: [{ x: 540, y: 860, r: 720, i: 0.32 }] };
    const PER = { 1: WELL, 5: WELL, 17: WELL, 18: WELL, 9: { amb: 0.18, extra: [{ x: 700, y: 640, r: 620, i: 0.35 }, { x: 300, y: 1450, r: 500, i: 0.25 }] } };
    SPEC.nightDefaults = SPEC.shots.map((s, i) => ({ scares, amb: 0.15, gain: 2.3, ...(PER[i] || {}) }));
  }
  return SPEC;
}
