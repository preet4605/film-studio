// जिन्न बनाम चुड़ैल (Dec 15 2026): Dadi's courtyard house in Moradabad during a power cut, the stair to the roof,
// the churel at the roof door (back to you, toes to you), the smoke hand that throws you down, the agarbatti niche.
// Shots are anchored to script line ids l01..l42 (l29a/l29b), see writing/drafts/2026-12-15-jinn-banaam-chudail-v2.md.
import { W, H, composeLayers, cached, dust, fog, lightShaft, glow, ellipse, rrect, poly, fillStroke, linear, lerp, smooth, easeInOut, easeOut, clamp, talkAmt, blink, mulberry32 } from '../../kit/core.mjs';
import { drawCharacter, drawHead, drawHand, SKIN } from '../../kit/chars.mjs';
import { devText, lantern, wallClock, nightSky } from '../../kit/sets.mjs';

const OUT = '#1a1210';

export default function spec(tl) {
  const say = (id, t) => talkAmt(tl, id, t);
  const L = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
  const W_ = (id) => tl.words.filter((w) => w.line_id === id);
  const word = (id, i) => { const w = W_(id); return w[Math.min(i, w.length - 1)].start_s; };
  const END = L.l42.end_s;

  const me = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#4a5a6a', eyes: { size: 1.0 }, brows: 'neutral', mouth: 'neutral', blush: false, ...o });
  const dadi = (o = {}) => ({ hair: 'bun_white', skin: SKIN.old, clothes: '#e8e0cc', type: 'shawl', shawl: '#3a5a6a', bags: true, blush: false, bindi: true, browColor: '#d8d4cc', eyes: { lids: 0.3 }, mouth: 'smile', ...o });
  const camPush = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => ({ x: lerp(x0, x1, easeInOut(env.p)), y: lerp(y0, y1, easeInOut(env.p)), zoom: lerp(z0, z1, easeInOut(env.p)), shakeX: env.shakeX, shakeY: env.shakeY });
  const bluePost = (ctx, env, a = 1) => { fog(ctx, env.t, { y: 1350, alpha: 0.18 * a }); dust(ctx, env.t, { n: 30, seed: 9, color: '200,220,255', alpha: 0.32 * a }); };
  const warmPost = (ctx, env) => { lightShaft(ctx, { x0: 200, y0: -40, x1a: 0, x1b: 700, y1: 1900, color: '255,200,130', alpha: 0.1, t: env.t, flicker: 0.3 }); dust(ctx, env.t, { n: 40, seed: 3, alpha: 0.38, bokeh: true }); };
  const sepia = (ctx, a = 0.16) => { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(255,170,90,${a * 2})`; ctx.fillRect(0, 0, W, H); ctx.restore(); };

  // ---------- smoke (the jinn): soft puffs along a path, curling with time ----------
  function smoke(x, pts, t, { a = 0.5, col = '190,200,215', r0 = 40, seed = 1 } = {}) {
    const rr = mulberry32(seed);
    for (let i = 0; i < pts.length; i++) {
      const [px, py] = pts[i]; const k = rr();
      const r = r0 * (0.7 + 0.6 * k) * (1 + 0.15 * Math.sin(t * 1.7 + i));
      const g = x.createRadialGradient(px + Math.sin(t * 0.9 + i) * 14, py, 0, px, py, r);
      g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
    }
  }
  const curve = (x0, y0, x1, y1, bend, n = 22, t = 0) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1); return [lerp(x0, x1, u) + Math.sin(u * Math.PI) * bend + Math.sin(u * 9 + t) * 10, lerp(y0, y1, u)]; });
  // a smoke hand: wrist trail + palm + four fingers
  function smokeHand(x, cx, cy, s, t, a = 0.6) {
    smoke(x, curve(cx - 300 * s, cy + 520 * s, cx, cy + 60 * s, 80 * s, 18, t), t, { a: a * 0.7, r0: 60 * s, seed: 4 });
    smoke(x, [[cx, cy]], t, { a, r0: 120 * s, seed: 5 });
    for (let f = 0; f < 4; f++) smoke(x, curve(cx - 70 * s + f * 46 * s, cy - 40 * s, cx - 90 * s + f * 60 * s, cy - 230 * s, 10, 6, t + f), t, { a, r0: 30 * s, seed: 10 + f });
  }
  // agarbatti stick in a wall niche; on = ember lit
  function niche(x, cx, cy, s, t, { on = 1, smokeA = 0.45, eyes = 0 } = {}) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    x.fillStyle = '#3a2c22'; x.fillRect(-500, -500, 1000, 1000);
    x.beginPath(); x.moveTo(-150, 160); x.lineTo(-150, -60); x.quadraticCurveTo(0, -230, 150, -60); x.lineTo(150, 160); x.closePath(); x.fillStyle = '#120c08'; x.fill(); x.lineWidth = 10; x.strokeStyle = '#5a4434'; x.stroke();
    rrect(x, -40, 120, 80, 40, 6); fillStroke(x, '#8a6a3a', OUT, 4);                   // stand
    x.strokeStyle = '#3a2416'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 125); x.lineTo(16, -20); x.stroke();   // stick
    if (on > 0) { glow(x, 16, -22, 90, '255,120,40', 0.7 * on); ellipse(x, 16, -22, 6, 6); x.fillStyle = `rgba(255,${120 + 80 * on},60,1)`; x.fill(); }
    if (smokeA > 0) smoke(x, curve(16, -30, -10, -520, 40, 16, t), t, { a: smokeA, r0: 18, seed: 7 });
    if (eyes > 0) { for (const sx of [-50, 50]) { glow(x, sx, -300, 60, '255,90,30', 0.8 * eyes); ellipse(x, sx, -300, 16 * eyes, 9 * eyes); x.fillStyle = '#ffb060'; x.fill(); } }
    x.restore();
  }
  // the stairwell looking up to the roof door; doorGlow = moonlight through the door crack, open = door ajar 0..1
  const stairs = (x, { doorGlow = 0.6, open = 0 } = {}) => {
    x.fillStyle = '#20263e'; x.fillRect(-300, -300, W + 600, H + 600);
    for (let i = 0; i < 13; i++) { const y = 1960 - i * 120, xo = 120 + i * 30, w = 840 - i * 40; poly(x, [[xo - 200, y], [xo + w, y], [xo + w + 20, y - 120], [xo - 180, y - 120]]); fillStroke(x, i % 2 ? '#4a4c5c' : '#40424e', OUT, 5); x.fillStyle = 'rgba(170,190,255,0.08)'; x.fillRect(xo - 200, y - 12, w + 200, 12); }
    x.fillStyle = '#16182a'; x.fillRect(-300, -300, 260, H + 600); // left wall
    rrect(x, 440, 40, 330, 400, 6); fillStroke(x, '#3a2a20', OUT, 8);  // roof door
    if (open > 0) { x.fillStyle = linear(x, 0, 40, 0, 440, [[0, '#6a80c0'], [1, '#9ab0e8']]); x.fillRect(440, 46, 330 * open, 390); }
    x.fillStyle = `rgba(190,210,255,${doorGlow})`; x.fillRect(770 - 8, 46, 8, 390); x.fillRect(440, 436, 330, 6);
  };
  const courtyard = cached('jbc-courtyard', (x) => {
    nightSky(x, { moonX: 780, moonY: 260, moonR: 70, top: '#141c40', bottom: '#3a4c80' });
    x.fillStyle = '#2a2a3c'; x.fillRect(-300, 520, W + 600, H); // house walls around the open courtyard
    for (const [rx, rw] of [[-300, 420], [880, 500]]) { x.fillStyle = '#24243a'; x.fillRect(rx, 420, rw, 1500); for (let k = 0; k < 3; k++) { rrect(x, rx + 120, 620 + k * 320, 160, 220, 60); x.fillStyle = '#0c0c16'; x.fill(); } }
    x.fillStyle = '#343448'; x.fillRect(120, 420, 760, 40); // parapet edge
    x.fillStyle = '#3c3a46'; x.fillRect(-300, 1300, W + 600, 900); // courtyard floor
    x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = 3; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(-300, 1300 + i * 70); x.lineTo(W + 300, 1300 + i * 70); x.stroke(); }
    // stair along the right wall up to the roof
    for (let i = 0; i < 9; i++) { rrect(x, 880 - i * 36, 1280 - i * 90, 200, 30, 4); x.fillStyle = '#4a4a5a'; x.fill(); }
  });
  // the churel from behind: long open hair down a pale saree; feet reversed (toes face you)
  function churelBack(x, cx, cy, s, t, { hairSway = 1 } = {}) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    const pale = '#9a948a';
    rrect(x, -205, 40, 60, 470, 30); fillStroke(x, pale, OUT, 6); rrect(x, 145, 40, 60, 470, 30); fillStroke(x, pale, OUT, 6);   // arms hanging
    poly(x, [[-150, 10], [150, 10], [240, 900], [-240, 900]]); fillStroke(x, '#c8c4b8', OUT, 6);                                  // saree
    poly(x, [[-150, 10], [60, 10], [-60, 520], [-215, 560]]); x.fillStyle = 'rgba(120,110,100,0.35)'; x.fill();                   // pallu fold
    x.strokeStyle = 'rgba(90,80,70,0.3)'; x.lineWidth = 6; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * 30, 560); x.lineTo(i * 60, 890); x.stroke(); }
    ellipse(x, 0, -90, 100, 115); fillStroke(x, '#0a0808', OUT, 6);                                                              // head from behind
    x.fillStyle = '#060505'; x.beginPath(); x.moveTo(-100, -100);                                                                // open hair to the waist
    for (let i = 0; i <= 12; i++) { const u = i / 12; x.lineTo(-100 - 20 * u + Math.sin(t * 1.3 + u * 5) * 16 * hairSway * u, -100 + u * 560); }
    for (let i = 12; i >= 0; i--) { const u = i / 12; x.lineTo(100 + 20 * u + Math.sin(t * 1.3 + u * 5 + 1) * 16 * hairSway * u, -100 + u * 560); }
    x.closePath(); x.fill();
    feetToward(x, -80, 950, 0.75, 1, pale); feetToward(x, 80, 950, 0.75, 1, pale);
    x.restore();
  }

  // a bare foot whose toes point at the camera (heel away); payal at the ankle
  function feetToward(x, cx, cy, s, payal = 1, skin = '#a89a8a') {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -40, -160, 80, 150, 30); fillStroke(x, skin, OUT, 5);                // ankle
    ellipse(x, 0, 30, 70, 90); fillStroke(x, skin, OUT, 5);                        // foot toward us
    for (let k = 0; k < 5; k++) { ellipse(x, -48 + k * 24, 110 - Math.abs(k - 1) * 4, 13 - k, 15 - k); fillStroke(x, skin, OUT, 4); }
    if (payal) { for (let k = 0; k < 9; k++) { ellipse(x, -44 + k * 11, -40 + Math.sin(k) * 3, 8, 8); x.fillStyle = '#d8b040'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#6a4a10'; x.stroke(); } }
    x.restore();
  }
  function bareFootStep(x, cx, cy, s, lift = 0) { // your own bare foot climbing, side view (toes to the right, up the stair)
    x.save(); x.translate(cx, cy - lift * 70); x.rotate(-lift * 0.25); x.scale(s, s);
    poly(x, [[-70, -520], [70, -520], [62, -170], [-58, -170]]); fillStroke(x, '#3a4a5a', OUT, 6);              // pyjama leg
    x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 5; x.beginPath(); x.moveTo(-20, -500); x.lineTo(-14, -190); x.stroke();
    x.beginPath(); x.moveTo(-50, -180); x.lineTo(-48, -60); x.quadraticCurveTo(-95, -40, -88, 0); x.quadraticCurveTo(-80, 22, -40, 22);
    x.lineTo(150, 22); x.quadraticCurveTo(205, 20, 205, -4); x.quadraticCurveTo(200, -30, 150, -40); x.quadraticCurveTo(70, -60, 45, -110); x.lineTo(46, -180); x.closePath();
    fillStroke(x, SKIN.brown, OUT, 6);                                                                         // ankle, heel, sole, toes
    for (let k = 0; k < 4; k++) { ellipse(x, 186 - k * 22, -12 + k * 3, 12 - k * 1.5, 13 - k * 1.5); fillStroke(x, SKIN.brown, OUT, 3); }
    x.fillStyle = 'rgba(255,220,180,0.25)'; x.fillRect(-48, -170, 18, 150);
    x.restore();
  }


  const shots = [
    { // S1 the dark stairwell, moonlight in the crack of the roof door (hook + cover)
      start: 0, grade: ['#2040a0', 0.12], vig: 0.86,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 1.6, draw: (x) => stairs(x, { doorGlow: 0.55 + 0.25 * Math.sin(env.t * 2) }) },
          { z: 1.2, draw: (x) => lightShaft(x, { x0: 760, y0: 240, x1a: 300, x1b: 900, y1: 1900, color: '160,190,255', alpha: 0.14, t: env.t }) },
          { z: 0.6, blur: 8, draw: (x) => { x.fillStyle = '#0a0c16'; x.fillRect(-300, -300, 300, H + 600); x.fillRect(W - 60, -300, 400, H + 600); } },
        ], camPush(env, 1.0, 1.16, 0, 0, 60, -40), env.t);
        bluePost(ctx, env);
      },
    },
    { // S2 "I went": your bare foot on the first step
      start: 'l03', lead: 0.1, grade: ['#2040a0', 0.16], vig: 0.9,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 1.8, blur: 6, draw: (x) => stairs(x, { doorGlow: 0.7 }) },
          { z: 1, draw: (x) => { bareFootStep(x, 560, 1650, 1.5, 1 - easeOut(clamp(env.lt / 0.6))); } },
        ], camPush(env, 1.2, 1.32, 0, 0, 0, 0), env.t);
        bluePost(ctx, env);
      },
    },
    { // S3 Dadi's courtyard house in a power cut; you alone on a quilt under the moon
      start: 'l04', grade: ['#2040a0', 0.12], vig: 0.86,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 2.4, ...courtyard },
          { z: 1, draw: (x) => { rrect(x, 160, 1380, 760, 280, 24); fillStroke(x, '#6a3a4a', OUT, 6); x.save(); x.translate(330, 1390); x.rotate(-1.3); x.scale(1.15, 1.15); drawHead(x, me({ eyes: { open: 1, lookX: 0.5, lookY: -0.7, fixed: true } })); x.restore(); } },
          { z: 0.6, blur: 8, draw: (x) => { x.fillStyle = '#121220'; x.fillRect(-300, 1780, W + 600, 500); } },
        ], camPush(env, 1.0, 1.14, 0, 0, -40, 40), env.t);
        bluePost(ctx, env);
      },
    },
    { // S4 warm flashback: a small boy on the stairs, a shape of smoke behind him (lantern)
      start: 'l05', grade: ['#ff9a40', 0.08], vig: 0.88,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 1.6, draw: (x) => { stairs(x, { doorGlow: 0.2 }); x.fillStyle = 'rgba(120,70,30,0.35)'; x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1.2, draw: (x) => smoke(x, curve(760, 1200, 700, 520, 60, 26, env.t), env.t, { a: 0.35, r0: 70, col: '230,220,200', seed: 3 }) },
          { z: 1, draw: (x) => { drawCharacter(x, me({ hair: 'curly', clothes: '#c86a3a', eyes: { size: 1.15, lookX: 0.6 }, mouth: 'open', mouthOpen: 0.3, brows: 'raised' }), 520, 1080, 0.62); } },
          { z: 0.7, draw: (x) => { lantern(x, 160, 1500, 1.6, 1); glow(x, 160, 1480, 300, '255,170,70', 0.5); } },
        ], camPush(env, 1.04, 1.14, 0, 0, 0, -20), env.t);
        sepia(ctx); warmPost(ctx, env);
      },
    },
    { // S5 3:00 on Dadi's wall clock; the roof edge above
      start: 'l06', grade: ['#2040a0', 0.14], vig: 0.9,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 1.6, draw: (x) => { x.fillStyle = '#20243a'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 540, 700, 600, '150,180,255', 0.12); } },
          { z: 1, draw: (x) => { wallClock(x, 540, 760, 230, 3, 0, { seconds: env.t * 6 }); } },
        ], camPush(env, 1.0, 1.2, 0, 0, 0, 0), env.t);
        bluePost(ctx, env, 0.6);
      },
    },
    { // S6 chhan... chhan...: the roof door, a cold pulse with each step of the payal
      start: 'l07', lead: 0.15, grade: ['#2040a0', 0.16], vig: 0.92,
      draw(ctx, env) {
        const hits = [L.l07.start_s, L.l08.start_s]; const pul = Math.max(...hits.map((h) => Math.max(0, 1 - Math.abs(env.t - h - 0.08) / 0.35)));
        composeLayers(ctx, [
          { z: 1.6, draw: (x) => stairs(x, { doorGlow: 0.4 + 0.6 * pul }) },
          { z: 1.1, draw: (x) => glow(x, 600, 240, 380, '190,210,255', 0.2 + 0.35 * pul) },
        ], camPush(env, 1.05, 1.2, 0, 0, -220, -260), env.t);
        bluePost(ctx, env);
      },
    },
    { // S7 the agarbatti in the wall niche lights by itself
      start: 'l09', grade: ['#2040a0', 0.12], vig: 0.92,
      draw(ctx, env) {
        const on = smooth((env.t - word('l09', 7)) / 0.4);
        composeLayers(ctx, [{ z: 1, draw: (x) => { niche(x, 540, 960, 2.2, env.t, { on, smokeA: 0.4 * on }); glow(x, 120, 700, 700, '150,175,235', 0.3); x.fillStyle = 'rgba(160,180,240,0.25)'; x.fillRect(470, 1160, 140, 70); } }], camPush(env, 1.0, 1.15, 0, 0, 0, -40), env.t);
        dust(ctx, env.t, { n: 20, color: '255,200,150', alpha: 0.3 });
      },
    },
    { // S8 warm flashback: Dadi at the gate with her bag, finger raised
      start: 'l10', grade: ['#ff9a40', 0.08], vig: 0.86,
      draw(ctx, env) {
        const m = Math.max(say('l11', env.t), say('l12', env.t));
        composeLayers(ctx, [
          { z: 2.4, blur: 10, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#4a3a5a'], [0.6, '#c0704a'], [1, '#6a4a3a']]); x.fillRect(-300, -300, W + 600, H + 600); x.strokeStyle = '#2a1a10'; x.lineWidth = 16; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(-100 + i * 170, 700); x.lineTo(-100 + i * 170, 1500); x.stroke(); } } },
          { z: 1, draw: (x) => { drawCharacter(x, dadi({ mouth: m > 0.05 ? 'talk' : 'frown', mouthOpen: m * 0.6, brows: 'worried', eyes: { lids: 0.3, open: blink(env.t, 2) } }), 540, 760, 2.3); drawHand(x, 860, 900, 1.6, { skin: SKIN.old, pose: 'open', rot: 0.12 }); } },
        ], camPush(env, 1.02, 1.14, 0, 0, 0, -20), env.t);
        sepia(ctx); warmPost(ctx, env);
      },
    },
    { // S9 your feet climb on their own; the step counter ticks
      start: 'l13', grade: ['#2040a0', 0.16], vig: 0.9,
      draw(ctx, env) {
        const step = Math.min(3, W_('l14').filter((w) => env.t >= w.start_s).length); // one digit per spoken count
        const ph = (env.lt * 1.1) % 1;
        composeLayers(ctx, [
          { z: 1.8, blur: 5, draw: (x) => stairs(x, { doorGlow: 0.6 }) },
          { z: 1, draw: (x) => { bareFootStep(x, 440, 1500 - env.lt * 40, 1.3, ph < 0.5 ? ph * 2 : 0); bareFootStep(x, 700, 1640 - env.lt * 40, 1.3, ph >= 0.5 ? (ph - 0.5) * 2 : 0); } },
        ], camPush(env, 1.05, 1.25, 0, 0, 40, -80), env.t);
        if (step > 0) devText(ctx, ['', '१', '२', '३'][Math.min(3, step)], 900, 420, 150, '#e8f0ff', { stroke: '#0a0c18', lw: 8 });
        bluePost(ctx, env);
      },
    },
    { // S10 the payal stops; your feet stop
      start: 'l15', grade: ['#2040a0', 0.18], vig: 0.94,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 1.8, blur: 6, draw: (x) => stairs(x, { doorGlow: 0.85 }) },
          { z: 1, draw: (x) => { bareFootStep(x, 470, 1500, 1.5, 0); bareFootStep(x, 680, 1520, 1.5, 0); } },
        ], camPush(env, 1.3, 1.36, 0, 0, 0, 0), env.t);
        bluePost(ctx, env, 0.5);
      },
    },
    { // S11 low angle: a woman at the roof door, back to you, moonlight behind her
      start: 'l17', grade: ['#2040a0', 0.18], vig: 0.94,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 2.2, draw: (x) => { nightSky(x, { moonX: 640, moonY: 300, moonR: 90, top: '#1a2450', bottom: '#5a70b0' }); x.fillStyle = '#16182a'; x.fillRect(-300, -300, 330, H + 600); x.fillRect(800, -300, 600, H + 600); x.fillRect(-300, 1500, W + 600, 800); } },
          { z: 1.3, draw: (x) => lightShaft(x, { x0: 540, y0: 300, x1a: 200, x1b: 900, y1: 1900, color: '170,200,255', alpha: 0.18, t: env.t }) },
          { z: 1, draw: (x) => churelBack(x, 540, 640, 0.95, env.t) },
          { z: 0.6, blur: 8, draw: (x) => { for (let i = 0; i < 3; i++) { rrect(x, -200, 1600 + i * 150, 1500, 150, 0); fillStroke(x, i % 2 ? '#2a2c3a' : '#24262e', OUT, 6); } } },
        ], camPush(env, 1.0, 1.12, 0, 0, 80, 20), env.t);
        bluePost(ctx, env);
      },
    },
    { // S12 her feet: heels away, toes toward you. Backward feet.
      start: 'l19', grade: ['#2040a0', 0.2], vig: 0.94,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 1.8, draw: (x) => { x.fillStyle = '#1a1c2c'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 540, 400, 700, '170,200,255', 0.22); } },
          { z: 1, draw: (x) => { poly(x, [[200, -300], [880, -300], [960, 820], [120, 820]]); fillStroke(x, '#b8b4a8', OUT, 8); x.fillStyle = '#060505'; x.fillRect(260, -300, 560, 700); feetToward(x, 400, 1080, 2.0, 1); feetToward(x, 690, 1100, 2.0, 1); } },
          { z: 0.7, draw: (x) => { x.fillStyle = '#2a2c3a'; x.fillRect(-300, 1420, W + 600, 800); x.fillStyle = 'rgba(170,200,255,0.12)'; x.fillRect(-300, 1420, W + 600, 14); } },
        ], camPush(env, 1.0, 1.18, 0, 0, 40, 60), env.t);
        bluePost(ctx, env, 0.5);
      },
    },
    { // S13 the last step: behind you, smoke gathers into an arm
      start: 'l21', grade: ['#2040a0', 0.18], vig: 0.94,
      draw(ctx, env) {
        const form = smooth((env.t - L.l22.start_s) / 1.0);
        composeLayers(ctx, [
          { z: 2, blur: 6, draw: (x) => stairs(x, { doorGlow: 0.8 }) },
          { z: 1, draw: (x) => { x.save(); x.translate(560, 900); x.scale(1.05, 1.05); x.fillStyle = '#3a4a5a'; rrect(x, -150, 130, 300, 520, 80); fillStroke(x, '#3a4a5a', OUT, 6); ellipse(x, 0, 0, 110, 120); fillStroke(x, '#1d120c', OUT, 6); x.restore(); } },
          { z: 0.8, draw: (x) => { if (form > 0) smokeHand(x, 520, 1240, 1.0 * form + 0.2, env.t, 0.55 * form); } },
        ], camPush(env, 1.0, 1.15, 0, 0, 0, 40), env.t);
        bluePost(ctx, env);
      },
    },
    { // S14 thrown down: the stairwell whips past
      start: 'l23', grade: ['#2040a0', 0.2], vig: 0.95, flash: '#d8e4ff',
      draw(ctx, env) {
        const f = easeOut(clamp(env.lt / 0.7));
        composeLayers(ctx, [
          { z: 1.4, draw: (x) => stairs(x, { doorGlow: 0.8 }) }, // Dec 16: was blur 10+10f, the whole frame read blurry (sharp check); the whip reads from the camera move
          { z: 0.9, draw: (x) => smokeHand(x, 540, 900 + 500 * f, 1.4, env.t, 0.5 * (1 - f)) },
        ], { x: 0, y: lerp(-300, 500, f), zoom: 1.2, rot: lerp(0, 0.35, f), shakeX: env.shakeX, shakeY: env.shakeY }, env.t);
      },
    },
    { // S15 you wake on the courtyard floor; the agarbatti is out, one thread of smoke
      start: 'l24', grade: ['#2040a0', 0.16], vig: 0.92,
      draw(ctx, env) {
        const op = smooth(env.lt / 0.8);
        composeLayers(ctx, [
          { z: 2.2, blur: 8, draw: (x) => niche(x, 820, 520, 1.0, env.t, { on: 0, smokeA: 0.25 }) },
          { z: 1, draw: (x) => { x.fillStyle = '#3c3a46'; x.fillRect(-300, 900, W + 600, 1300); ellipse(x, 560, 1580, 520, 70); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fill(); drawCharacter(x, me({ eyes: { open: op, lookX: 0.7, fixed: true }, brows: 'worried', mouth: 'open', mouthOpen: 0.15 }), 240, 1480, 1.55, { rot: -Math.PI / 2 }); } },
        ], camPush(env, 1.0, 1.12, 0, 0, 0, -30), env.t);
        bluePost(ctx, env, 0.6);
      },
    },
    { // S16 morning: Dadi comes back with her bag and smiles at you
      start: 'l26', grade: ['#ffb060', 0.05],
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 2.4, blur: 8, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#f2dcb0'], [1, '#c8a07a']]); x.fillRect(-300, -300, W + 600, H + 600); x.fillStyle = '#9a8a7a'; x.fillRect(-300, 1300, W + 600, 900); } },
          { z: 1, draw: (x) => { drawCharacter(x, dadi({ mouth: 'smile', eyes: { lids: 0.35, lookX: 0.4 } }), 520, 720, 1.9); x.beginPath(); x.arc(880, 1250, 70, Math.PI, 0); x.lineWidth = 14; x.strokeStyle = '#3a2440'; x.stroke(); rrect(x, 760, 1240, 240, 190, 30); fillStroke(x, '#5a3a6a', OUT, 6); } },
        ], camPush(env, 1.0, 1.12, -30, 30, 0, 0), env.t);
        lightShaft(ctx, { x0: -40, y0: 0, x1a: 200, x1b: 800, y1: 1900, color: '255,230,180', alpha: 0.14, t: env.t });
        dust(ctx, env.t, { n: 40, alpha: 0.35, bokeh: true });
      },
    },
    { // S17 Dadi close, kind: "Did it throw you again?" ... "to save you from the one on the roof"
      start: 'l28', grade: ['#ffb060', 0.06],
      draw(ctx, env) {
        const m = ['l28', 'l30', 'l31', 'l32'].reduce((a, id) => Math.max(a, say(id, env.t)), 0);
        composeLayers(ctx, [
          { z: 2.4, blur: 14, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#e8c890'], [1, '#a8805a']]); x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1, draw: (x) => { x.save(); x.translate(560, 820); x.scale(3.1, 3.1); drawHead(x, dadi({ mouth: m > 0.05 ? 'talk' : 'smile', mouthOpen: m * 0.6, eyes: { lids: 0.35, lookX: -0.3, open: blink(env.t, 3) } })); x.restore(); } },
          { z: 0.6, blur: 10, draw: (x) => { x.save(); x.translate(60, 1560); x.scale(2.4, 2.4); drawHead(x, me({ mouth: say('l29b', env.t) > 0.05 ? 'talk' : 'neutral', mouthOpen: 0.4, eyes: { lookX: 0.8 } })); x.restore(); } },
        ], camPush(env, 1.04, 1.2, 0, 0, 0, -30), env.t);
        dust(ctx, env.t, { n: 30, alpha: 0.35, bokeh: true });
      },
    },
    { // S18 Dadi lights a fresh stick; the smoke leans toward her hand
      start: 'l33', grade: ['#ff9a40', 0.06], vig: 0.88,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 1, draw: (x) => { niche(x, 540, 900, 1.8, env.t, { on: 1, smokeA: 0.5 }); x.save(); x.translate(760, 1060); x.rotate(-0.6); x.fillStyle = '#c8a070'; x.fillRect(-4, 0, 8, 150); ellipse(x, 0, -4, 9, 12); x.fillStyle = '#5a2010'; x.fill(); x.restore(); glow(x, 760, 1040, 120, '255,170,60', 0.6 * (0.8 + 0.2 * Math.sin(env.t * 17))); ellipse(x, 762, 1030, 10, 22); x.fillStyle = '#ffd070'; x.fill(); } },
        ], camPush(env, 1.0, 1.16, 0, 0, 0, -40), env.t);
        warmPost(ctx, env);
      },
    },
    { // S19 in the mirror: a blue bruise of four fingers on your chest
      start: 'l34', grade: ['#ffb060', 0.05], vig: 0.88,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 1.6, blur: 8, draw: (x) => { x.fillStyle = '#7a6a5a'; x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1, draw: (x) => { rrect(x, 120, 160, 840, 1500, 30); fillStroke(x, '#8a6a3a', OUT, 14); x.save(); x.beginPath(); rrect(x, 140, 180, 800, 1460, 24); x.clip(); x.fillStyle = '#b8c0c4'; x.fillRect(140, 180, 800, 1460);
            rrect(x, 300, 560, 480, 900, 120); fillStroke(x, SKIN.brown, OUT, 6); rrect(x, 490, 500, 100, 90, 20); fillStroke(x, SKIN.brown, OUT, 6);
            x.save(); x.translate(540, 400); x.scale(1.25, 1.25); drawHead(x, me({ eyes: { lookY: 0.7, lookX: 0, open: 1, fixed: true }, brows: 'worried', mouth: 'open', mouthOpen: 0.12 })); x.restore();
            for (let f = 0; f < 4; f++) { x.save(); x.translate(430 + f * 55, 800 - Math.abs(f - 1.5) * 18); x.rotate(-0.15); rrect(x, -18, -90, 36, 180, 18); x.fillStyle = 'rgba(40,60,140,0.65)'; x.fill(); x.restore(); }
            x.restore(); } },
        ], camPush(env, 1.0, 1.2, 0, 0, 0, 120), env.t);
        dust(ctx, env.t, { n: 20, alpha: 0.3, bokeh: true });
      },
    },
    { // S20 on the parapet: backward footprints, and this time the toes point down into the courtyard
      start: 'l35', grade: ['#8090b0', 0.06], vig: 0.88,
      draw(ctx, env) {
        const turnTo = smooth((env.t - L.l37.start_s) / 0.6);
        composeLayers(ctx, [
          { z: 2.4, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#9aa4c0'], [1, '#6a7290']]); x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1, draw: (x) => { rrect(x, -300, 900, W + 600, 220, 6); fillStroke(x, '#8a8a92', OUT, 8); x.fillStyle = '#4a4a52'; x.fillRect(-300, 1120, W + 600, 900);
            for (let i = 0; i < 4; i++) { const px = 170 + i * 240, py = 1000 + (i % 2) * 40; x.save(); x.translate(px, py); x.rotate(lerp(-Math.PI / 2, Math.PI, i < 2 ? 0 : turnTo)); x.scale(1.3, 1.3); x.fillStyle = 'rgba(36,26,22,0.8)';
              x.beginPath(); x.ellipse(0, 10, 26, 50, 0, 0, Math.PI * 2); x.fill(); x.beginPath(); x.ellipse(0, -36, 30, 26, 0, 0, Math.PI * 2); x.fill();
              for (let k = 0; k < 5; k++) { ellipse(x, -24 + k * 12, -72 + Math.abs(k - 1) * 3, 7 - k * 0.6, 8 - k * 0.6); x.fill(); } x.restore(); }
            devText(x, 'आँगन', 540, 1520, 64, 'rgba(230,230,240,0.55)', { stroke: 'rgba(0,0,0,0.5)', lw: 4 }); x.strokeStyle = 'rgba(230,230,240,0.55)'; x.lineWidth = 8; x.beginPath(); x.moveTo(540, 1560); x.lineTo(540, 1680); x.stroke(); poly(x, [[505, 1670], [575, 1670], [540, 1720]]); x.fillStyle = 'rgba(230,230,240,0.55)'; x.fill(); } },
        ], camPush(env, 1.0, 1.22, -60, 60, -100, 60), env.t);
      },
    },
    { // S21 evening: smoke rises from the niche and opens two ember eyes
      start: 'l39', grade: ['#2040a0', 0.14], vig: 0.94,
      draw(ctx, env) {
        const eyes = smooth((env.t - L.l41.start_s + 0.2) / 0.6);
        composeLayers(ctx, [{ z: 1, draw: (x) => niche(x, 540, 1160, 2.0, env.t, { on: 1, smokeA: 0.55, eyes }) }], camPush(env, 1.0, 1.25, 0, 0, 0, -200), env.t);
        dust(ctx, env.t, { n: 20, color: '255,200,150', alpha: 0.3 });
      },
    },
    { // S22 black: the last line stands on caption only
      start: L.l42.end_s - 0.05, grade: ['#000000', 0], vig: 0,
      draw(ctx) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); },
    },
  ];

  const SPEC = {
    duration: END + 3.5, shots, capY: 1330,
    keywords: { l01: ['पायल'], l02: ['छत'], l03: ['गया।'], l09: ['अगरबत्ती,'], l12: ['बुझने'], l17: ['औरत'], l19: ['पंजे'], l20: ['उल्टे'], l22: ['धुएँ'], l23: ['फेंक'], l32: ['बचाने'], l33: ['अगरबत्ती'], l38: ['आँगन'], l41: ['पूरा'], l42: ['नीचे'] },
    hits: [],
  };
  SPEC.nightDefaults = SPEC.shots.map(() => ({ amb: 0.15, gain: 2.3 }));
  return SPEC;
}
