// छिपकली बनाम दीवार वाली (Dec 16 2026, horrorbypreet, NIGHT 9-10 PM, SHAPE B): the lizard on your bedroom wall guards it;
// inside the damp patch above your pillow lives a woman in the plaster who pulls in whatever touches the wall. You sprayed
// lizard repellent; tonight her arm comes out for yours, a cat-sized lizard drops on you and leaves its tail in her fist.
// Shots anchored to l01..l42 (/channel_private/scripts/2026-12-16-chhipkali-banaam-deewar-wali.md). Lights off, moonlight
// from the window on the right; the plan's autoNight grade per shot.
import { W, H, composeLayers, cached, dust, lightShaft, glow, ellipse, rrect, poly, fillStroke, linear, radial, lerp, smooth, easeInOut, easeOut, clamp, talkAmt, blink, mulberry32, FONT } from '../../kit/core.mjs';
import { drawCharacter, drawHead, drawHand, SKIN } from '../../kit/chars.mjs';
import { wallClock } from '../../kit/sets.mjs';

const OUT = '#0e0c14';
const WALL = '#6a7a94', WALL_D = '#4a5670';
const GREY = '#8a9096', LIZ = '#b8b49a', LIZ_D = '#6e6a52';

export default function spec(tl) {
  const say = (id, t) => talkAmt(tl, id, t);
  const L = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
  const Wd = (id) => tl.words.filter((w) => w.line_id === id);
  const word = (id, i) => { const w = Wd(id); return w[Math.min(i, w.length - 1)].start_s; };
  const st = (id) => L[id].start_s, en = (id) => L[id].end_s;
  const me = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#3a6a5a', sleeve: '#3a6a5a', eyes: { size: 1.0 }, brows: 'neutral', mouth: 'neutral', blush: false, ...o });
  const dadi = (o = {}) => ({ hair: 'bun_white', skin: SKIN.old, clothes: '#e8e0cc', type: 'shawl', shawl: '#6a3a3a', bags: true, blush: false, bindi: true, browColor: '#d8d4cc', eyes: { lids: 0.3 }, mouth: 'talk', ...o });
  const cam = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => ({ x: lerp(x0, x1, easeInOut(env.p)), y: lerp(y0, y1, easeInOut(env.p)), zoom: lerp(z0, z1, easeInOut(env.p)), shakeX: env.shakeX, shakeY: env.shakeY });
  const PX = 330, PY = 820; // the damp patch, above the pillow

  // ---------- the lizard (s = scale; o.tail 0..1 how much tail is left; o.glow eyes catch the torch) ----------
  function lizard(x, cx, cy, s, rot, t, o = {}) {
    x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s);
    const wig = Math.sin(t * 3) * 0.08, tail = o.tail ?? 1;
    // tail
    if (tail > 0) { x.beginPath(); x.moveTo(0, 60); x.bezierCurveTo(16 + wig * 60, 150, -30, 230 * tail, 10, 300 * tail); x.lineTo(-4, 300 * tail); x.bezierCurveTo(-46, 220 * tail, -2, 150, -18, 60); x.closePath(); fillStroke(x, LIZ, OUT, 4); }
    // legs, splayed, toe pads
    for (const [lx, ly, a] of [[-26, -40, -2.3], [26, -40, -0.8], [-26, 40, 2.4], [26, 40, 0.7]]) {
      const ex = lx + Math.cos(a) * 46, ey = ly + Math.sin(a) * 46;
      x.strokeStyle = OUT; x.lineWidth = 14; x.lineCap = 'round'; x.beginPath(); x.moveTo(lx, ly); x.quadraticCurveTo(lx * 2.2, ly, ex, ey); x.stroke(); x.strokeStyle = LIZ; x.lineWidth = 9; x.stroke();
      for (let k = -2; k <= 2; k++) { const fa = a + k * 0.35; ellipse(x, ex + Math.cos(fa) * 16, ey + Math.sin(fa) * 16, 6, 6); fillStroke(x, LIZ, OUT, 2.5); }
    }
    // body
    ellipse(x, 0, 0, 34, 74); fillStroke(x, LIZ, OUT, 5);
    x.fillStyle = 'rgba(90,80,50,0.35)'; for (let k = 0; k < 9; k++) { ellipse(x, Math.sin(k * 2.1) * 14, -50 + k * 12, 4, 3); x.fill(); }
    // head
    poly(x, [[-26, -66], [-30, -96], [0, -132], [30, -96], [26, -66]]); fillStroke(x, LIZ, OUT, 5);
    for (const sd of [-1, 1]) { ellipse(x, sd * 22, -98, 10, 12); x.fillStyle = o.glow ? '#fff7c0' : '#1a1a10'; x.fill(); x.strokeStyle = OUT; x.lineWidth = 3; x.stroke();
      if (o.glow) { ellipse(x, sd * 22, -98, 3, 10); x.fillStyle = '#000'; x.fill(); } }
    x.restore();
    if (o.glow) for (const sd of [-1, 1]) glow(x, cx + sd * 22 * s, cy - 98 * s, 60 * s, '255,240,170', 0.35);
  }
  // ---------- the damp patch / her face (f 0..1 = how much of the face reads; mouth 0..1) ----------
  function patch(x, cx, cy, s, f, mouth = 0.3, t = 0) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    const R = mulberry32(17);
    for (let k = 0; k < 14; k++) { const a = R() * 6.28, d = R() * 90; ellipse(x, Math.cos(a) * d, Math.sin(a) * d * 1.2, 60 + R() * 60, 50 + R() * 70); x.fillStyle = `rgba(52,58,60,${0.12 + R() * 0.08})`; x.fill(); }
    x.strokeStyle = 'rgba(40,44,46,0.45)'; x.lineWidth = 4; ellipse(x, 0, 0, 150, 190); x.stroke();
    if (f > 0) {
      x.globalAlpha = f;
      ellipse(x, -50, -40, 34, 22); x.fillStyle = 'rgba(14,14,18,0.9)'; x.fill(); ellipse(x, 50, -40, 34, 22); x.fill();
      ellipse(x, 0, 70, 34 + mouth * 10, 18 + mouth * 60); x.fill();
      x.strokeStyle = 'rgba(14,14,18,0.6)'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, -20); x.lineTo(-8, 30); x.stroke();
      x.globalAlpha = 1;
    }
    x.restore();
  }
  // grey arm out of the plaster at (cx,cy) reaching to (tx,ty); out 0..1
  function arm(x, cx, cy, tx, ty, out) {
    if (out <= 0) return;
    const ex = lerp(cx, tx, out), ey = lerp(cy, ty, out);
    x.strokeStyle = OUT; x.lineWidth = 58; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo((cx + ex) / 2 - 40, (cy + ey) / 2 - 60, ex, ey); x.stroke();
    x.strokeStyle = GREY; x.lineWidth = 46; x.stroke();
    x.strokeStyle = 'rgba(220,220,210,0.4)'; x.lineWidth = 3; for (let k = 0; k < 6; k++) { const p = k / 6; x.beginPath(); x.arc(lerp(cx, ex, p), lerp(cy, ey, p) - 10, 6, 0, 3); x.stroke(); } // plaster dust on the skin
    // cracks round the hole
    x.strokeStyle = 'rgba(20,22,26,0.8)'; x.lineWidth = 4; for (let k = 0; k < 9; k++) { const a = k * 0.7; x.beginPath(); x.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34); x.lineTo(cx + Math.cos(a + 0.2) * 90, cy + Math.sin(a + 0.2) * 90); x.lineTo(cx + Math.cos(a - 0.1) * 140, cy + Math.sin(a - 0.1) * 140); x.stroke(); }
    ellipse(x, cx, cy, 40, 40); x.fillStyle = '#0a0a0e'; x.fill();
    // long fingers that bend backward to grip
    for (let f = 0; f < 4; f++) { x.strokeStyle = OUT; x.lineWidth = 15; x.beginPath(); x.moveTo(ex, ey); x.quadraticCurveTo(ex + 40 + f * 6, ey - 30 + f * 16, ex + 30 + f * 10, ey + 30 + f * 10); x.stroke(); x.strokeStyle = GREY; x.lineWidth = 10; x.stroke(); }
  }
  // ---------- the room: front view of the wall your bed runs along ----------
  const room = () => cached('cb-room', (x) => {
    x.fillStyle = WALL; x.fillRect(-300, -300, W + 600, H + 600);
    x.fillStyle = 'rgba(255,255,255,0.04)'; for (let y = -300; y < H + 300; y += 40) x.fillRect(-300, y, W + 600, 2);
    // window on the right
    rrect(x, 760, 260, 300, 440, 8); fillStroke(x, '#3a4664', OUT, 10);
    x.fillStyle = linear(x, 0, 270, 0, 690, [[0, '#3a56a0'], [1, '#7a98d8']]); x.fillRect(770, 270, 280, 420);
    ellipse(x, 960, 360, 40, 40); x.fillStyle = '#eef3ff'; x.fill();
    x.strokeStyle = '#22263a'; x.lineWidth = 10; x.beginPath(); x.moveTo(910, 260); x.lineTo(910, 700); x.moveTo(760, 480); x.lineTo(1060, 480); x.stroke();
    // a wall clock and a switchboard
    rrect(x, 80, 300, 150, 90, 8); fillStroke(x, '#c8c4b0', OUT, 4);
    // floor and the bed along the wall
    x.fillStyle = '#2a2a3a'; x.fillRect(-300, 1500, W + 600, 900);
  });
  function bed(x, t, o = {}) {
    rrect(x, -60, 1240, 1120, 130, 12); fillStroke(x, '#4a2e1c', OUT, 6);
    rrect(x, -40, 1170, 1080, 90, 18); fillStroke(x, '#9aa6c8', OUT, 5);
    rrect(x, 60, 1110, 250, 80, 34); fillStroke(x, o.wet ? '#8a94b0' : '#c8cce0', OUT, 5); // pillow
    if (o.wet) { ellipse(x, 150, 1130, 70, 20); x.fillStyle = 'rgba(40,50,80,0.4)'; x.fill(); }
    // you, lying on your back along the wall, head left
    x.save(); x.translate(190 + (o.headX || 0), 1110); x.rotate(-Math.PI / 2); x.scale(0.55, 0.55);
    drawHead(x, me({ eyes: o.eyes || { mode: 'closed' }, brows: o.brows || 'neutral', mouth: o.mouth || 'neutral' }));
    x.restore();
    if (o.hair) { x.strokeStyle = '#1a1210'; x.lineWidth = 4; for (let k = 0; k < 7; k++) { x.beginPath(); x.moveTo(140 + k * 8, 1100); x.quadraticCurveTo(150 + k * 10, 1060, 140 + k * 14, 1010 - o.hair * 30); x.stroke(); } }
    x.beginPath(); x.moveTo(290, 1170); x.quadraticCurveTo(500, 1080, 1040, 1150); x.lineTo(1040, 1250); x.lineTo(290, 1250); x.closePath(); fillStroke(x, '#5a3a5a', OUT, 6);
  }
  const moon = (ctx, env, a = 0.18) => { lightShaft(ctx, { x0: 900, y0: 480, x1a: 100, x1b: 760, y1: 1900, color: '150,180,255', alpha: a, t: env.t }); dust(ctx, env.t, { n: 22, seed: 4, color: '170,200,255', alpha: 0.25, bokeh: true }); };
  function hud(ctx, lines, x0, y0, a = 1, hi = -1) {
    ctx.save(); ctx.globalAlpha = a; ctx.font = `bold 46px ${FONT}`;
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 60;
    rrect(ctx, x0, y0, w, 30 + lines.length * 62, 14); ctx.fillStyle = 'rgba(8,10,20,0.75)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(160,190,255,0.5)'; ctx.stroke();
    ctx.textBaseline = 'middle'; lines.forEach((l, i) => { ctx.fillStyle = i === hi ? '#ff5a4a' : '#fff'; ctx.fillText(l, x0 + 30, y0 + 46 + i * 62); });
    ctx.restore();
  }
  const wallLayer = (o = {}) => (x, t) => { x.drawImage(room().canvas, room().ox, room().oy); patch(x, PX, PY, o.ps || 1, o.face || 0, o.mouth ?? 0.3, t); if (o.liz) lizard(x, o.liz[0], o.liz[1], o.liz[2], o.liz[3], t, o.lizo || {}); bed(x, t, o.bed || {}); if (o.after) o.after(x, t); };

  const shots = [
    { // S1 a lizard on the moonlit wall above the bed; your hand reaches for a slipper (hook + cover)
      draw(ctx, env) {
        const reach = smooth((env.t - st('l02')) / 0.8) * (1 - smooth((env.t - st('l03')) / 0.6));
        composeLayers(ctx, [{ z: 1, draw: wallLayer({ face: 0, liz: [620, 640, 0.8, 0.3], after: (x) => {
          drawHand(x, lerp(880, 760, reach), lerp(1500, 1360, reach), 1.3, { skin: SKIN.brown, rot: -0.4, pose: 'open' });
          poly(x, [[lerp(840, 720, reach), lerp(1440, 1300, reach)], [lerp(990, 870, reach), lerp(1400, 1260, reach)], [lerp(1010, 890, reach), lerp(1460, 1320, reach)], [lerp(860, 740, reach), lerp(1500, 1360, reach)]]); fillStroke(x, '#3a5a8a', OUT, 4);
        } }) }], cam(env, 1.15, 1.25, 40, 60, -80, -120), env.t);
        moon(ctx, env);
      },
    },
    { // S2 VS card: your guard vs your worst fear
      draw(ctx, env) {
        const t = env.t - st('l05'), r = smooth(t / 0.3), f = smooth((env.t - st('l06')) / 0.3);
        ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, W, H);
        ctx.save(); ctx.globalAlpha = r; ctx.fillStyle = linear(ctx, 0, 0, 0, H, [[0, '#123a2a'], [1, '#06140e']]); ctx.fillRect(0, 0, W, H / 2 - 8);
        lizard(ctx, 540, 400 + Math.sin(env.t * 2.2) * 6, 1.25, Math.sin(env.t * 1.3) * 0.04, env.t, { glow: true }); glow(ctx, 540, 400, 300, '120,255,170', 0.15 + 0.04 * Math.sin(env.t * 3)); // breathes, no frozen card
        // label on a dark stroke so the lizard's tail never cuts through the letters (Dec 16: read as 'तुम्हाग')
        ctx.font = `bold 66px ${FONT}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 14; ctx.strokeStyle = '#06140e'; ctx.strokeText('तुम्हारा रक्षक', 540, 860); ctx.fillStyle = '#9dffc4'; ctx.fillText('तुम्हारा रक्षक', 540, 860); ctx.restore();
        ctx.save(); ctx.globalAlpha = f; ctx.fillStyle = linear(ctx, 0, H / 2, 0, H, [[0, '#3a0a0a'], [1, '#120404']]); ctx.fillRect(0, H / 2 + 8, W, H / 2);
        patch(ctx, 540, 1380, 1.5, 1, 0.6 + 0.2 * Math.sin(env.t * 2)); glow(ctx, 540, 1380, 320, '255,60,60', 0.12);
        ctx.font = `bold 62px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#ff8a7a'; ctx.fillText('तुम्हारा सबसे बड़ा ख़ौफ़', 540, 1760); ctx.restore();
        const vs = smooth((env.t - st('l06')) / 0.15), sc = 1 + 1.5 * (1 - easeOut((env.t - st('l06')) / 0.15));
        if (vs > 0) { ctx.save(); ctx.translate(540, H / 2); ctx.scale(sc, sc); ellipse(ctx, 0, 0, 110, 110); fillStroke(ctx, '#f0d040', '#000', 8); ctx.font = `bold 96px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText('VS', 0, 6); ctx.restore(); }
      },
    },
    { // S3 push on the damp patch above the pillow; on "चेहरा है" it has eyes and an open mouth
      draw(ctx, env) {
        const face = smooth((env.t - st('l11')) / 0.4);
        composeLayers(ctx, [{ z: 1, draw: wallLayer({ face, mouth: 0.4 }) }], cam(env, 1.3, 1.75, -160, -210, -240, -300), env.t);
        moon(ctx, env, 0.2);
      },
    },
    { // S4 (AUDIT window) thermal wall scan: a cold woman inside the plaster; the pillow corner sinks; fingers press out
      draw(ctx, env) {
        const sink = smooth((env.t - st('l14')) / 1.2), press = smooth((env.t - st('l13')) / 1.6);
        ctx.fillStyle = '#221c48'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = 'rgba(80,120,255,0.05)'; for (let y = 0; y < H; y += 8) ctx.fillRect(0, y, W, 3);
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          // warm room air, wall a cool band
          x.fillStyle = linear(x, 0, 0, W, 0, [[0, '#2a1a6a'], [1, '#3a2a8a']]); x.fillRect(0, 200, W, 1100);
          // the woman lying flat in the wall, face over the pillow
          x.save(); x.translate(330, 760);
          const g = linear(x, 0, -300, 0, 600, [[0, '#40e0ff'], [0.6, '#2a5aff'], [1, '#2a1aa0']]);
          ellipse(x, 0, 0, 120, 150); x.fillStyle = g; x.fill(); rrect(x, -150, 130, 300, 520, 110); x.fill();
          for (const sd of [-1, 1]) { x.strokeStyle = '#40d8ff'; x.lineWidth = 46; x.lineCap = 'round'; x.beginPath(); x.moveTo(sd * 140, 200); x.lineTo(sd * 260, -60 - press * 40); x.stroke();
            for (let f = 0; f < 4; f++) { x.lineWidth = 14; x.beginPath(); x.moveTo(sd * 260, -60 - press * 40); x.lineTo(sd * (230 + f * 22), -150 - press * 60); x.stroke(); } }
          ellipse(x, -44, -30, 22, 15); x.fillStyle = '#04041a'; x.fill(); ellipse(x, 44, -30, 22, 15); x.fill(); ellipse(x, 0, 60, 26, 40); x.fill();
          x.restore();
          // you: warm, lying along the wall, the pillow corner in the wall
          const warm = linear(x, 0, 0, W, 0, [[0, '#ffd040'], [0.4, '#ff7a20'], [1, '#d82a40']]);
          ellipse(x, 190, 1150, 80, 70); x.fillStyle = warm; x.fill(); rrect(x, 260, 1110, 780, 110, 50); x.fill();
          rrect(x, 60, 1110 - sink * 160, 250, 70, 30); x.fillStyle = `rgba(255,180,80,${1 - sink * 0.6})`; x.fill();
          x.strokeStyle = 'rgba(255,255,255,0.6)'; x.lineWidth = 3; x.setLineDash([10, 8]); x.beginPath(); x.moveTo(0, 1060); x.lineTo(W, 1060); x.stroke(); x.setLineDash([]);
          x.font = `bold 34px ${FONT}`; x.fillStyle = '#cfe0ff'; x.fillText('DEEWAR', 860, 1040);
        } }], cam(env, 1.0, 1.1, 0, -40, 0, -40), env.t);
        hud(ctx, ['WALL SCAN', `DEEWAR: 1 SHARIR`], 60, 1470, smooth((env.t - st('l12')) / 0.3), 1);
      },
    },
    { // S5 the lizard high on the wall, eyes fixed on the patch; the patch stops spreading
      draw(ctx, env) {
        composeLayers(ctx, [{ z: 1, draw: wallLayer({ face: 0.35, mouth: 0.2, liz: [560, 560, 0.9, -0.9], lizo: { glow: false } }) }], cam(env, 1.2, 1.35, -60, -80, -280, -320), env.t);
        moon(ctx, env);
        ctx.save(); ctx.globalAlpha = 0.5 * smooth((env.t - st('l16')) / 0.6); ctx.strokeStyle = 'rgba(160,255,190,0.8)'; ctx.setLineDash([8, 12]); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(560, 680); ctx.lineTo(380, 900); ctx.stroke(); ctx.restore();
      },
    },
    { // S6 warm memory: you spray the repellent and the lizards run off
      draw(ctx, env) {
        const sp = smooth((env.t - st('l19')) / 1.2), gone = smooth((env.t - st('l20')) / 0.6);
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#f0d0a0'], [1, '#c89060']]); x.fillRect(-300, -300, W + 600, H + 600);
          glow(x, 540, 200, 400, '255,220,150', 0.5);
          for (let k = 0; k < 3; k++) lizard(x, 300 + k * 230 + gone * (k - 1) * 600, 600 + k * 120 - gone * 500, 0.5, 0.4 * (k - 1), env.t);
          // the spray can and its mist
          x.save(); x.translate(820, 1350); x.rotate(-0.5); rrect(x, -50, -120, 100, 260, 20); fillStroke(x, '#d04040', OUT, 5); rrect(x, -20, -150, 40, 34, 6); fillStroke(x, '#e0e0e0', OUT, 4); x.restore();
          for (let k = 0; k < 40; k++) { const R = mulberry32(k + 3); const p = (R() + sp) % 1; ellipse(x, 760 - p * 500 + R() * 80, 1170 - p * 400 + R() * 80, 20 + p * 50, 20 + p * 50); x.fillStyle = `rgba(255,255,255,${0.25 * (1 - p)})`; x.fill(); }
          drawHand(x, 880, 1420, 1.3, { skin: SKIN.brown, rot: -0.5, pose: 'point' });
        } }], cam(env, 1.0, 1.08), env.t);
        hud(ctx, ['CHHIPKALI', `${gone > 0.5 ? '3 से 0' : '3'}`], 60, 260, 1, 1);
      },
    },
    { // S7 2 AM: empty wall, wet pillow, your hair drawn toward the wall
      draw(ctx, env) {
        const hair = smooth((env.t - st('l22')) / 1.4);
        composeLayers(ctx, [{ z: 1, draw: wallLayer({ face: 0.5, mouth: 0.4, bed: { wet: true, hair } }) }], cam(env, 1.4, 1.55, -220, -240, 120, 80), env.t);
        moon(ctx, env, 0.16);
        hud(ctx, ['02:00 AM'], 640, 300, 1);
      },
    },
    { // S8 hard moment: a grey arm out of the plaster grips your fingers and pulls your arm into the wall to the elbow
      draw(ctx, env) {
        const out = smooth((env.t - st('l23')) / 1.4), pull = smooth((env.t - st('l24')) / 2.2), elbow = smooth((env.t - st('l25')) / 0.8);
        const shake = Math.sin(env.t * 40) * 6 * pull;
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          x.drawImage(room().canvas, room().ox, room().oy);
          patch(x, PX, PY, 1.1, 0.9, 0.8, env.t);
          // your arm raised to the wall, sliding in (hand hidden inside the plaster)
          const hx = lerp(470, PX + 20, pull), hy = lerp(1020, PY + 60, pull);
          x.strokeStyle = OUT; x.lineWidth = 64; x.lineCap = 'round'; x.beginPath(); x.moveTo(560 + shake, 1300); x.quadraticCurveTo(560, 1100, hx, hy); x.stroke(); x.strokeStyle = SKIN.brown; x.lineWidth = 52; x.stroke();
          if (elbow < 1) drawHand(x, hx, hy, 1.1, { skin: SKIN.brown, rot: -2.6 + pull, pose: 'open' });
          arm(x, PX, PY + 40, hx + 10, hy + 10, Math.min(out, 1) * (1 - elbow * 0.6));
          // plaster dust falling
          for (let k = 0; k < 24; k++) { const R = mulberry32(k); const p = ((env.t * 0.4 + R()) % 1); ellipse(x, PX - 100 + R() * 220, PY + 40 + p * 500, 3, 3); x.fillStyle = 'rgba(230,230,220,0.6)'; x.fill(); }
          // your face, side-lit, 40% of the frame
          x.save(); x.translate(700, 1470); x.rotate(-0.25); x.scale(1.7, 1.7); drawHead(x, me({ eyes: { size: 1.4, lookX: -0.6, lookY: -0.5 }, brows: 'worried', mouth: 'scream' })); x.restore();
          bedEdge(x);
        } }], cam(env, 1.0, 1.12, 0, -40, 0, 60), env.t);
        moon(ctx, env, 0.12);
        const g = smooth((env.t - st('l24')) / 1.5); hud(ctx, ['GRIP', `${Math.round(lerp(0, 92, g))} %`], 60, 260, g, 1);
      },
    },
    { // S9 thud: the huge lizard on your chest, eyes catching the phone torch, inches from your face
      draw(ctx, env) {
        const drop = 1 - easeOut((env.t - st('l27')) / 0.35);
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          x.fillStyle = '#20283e'; x.fillRect(-300, -300, W + 600, H + 600);
          x.save(); x.translate(540, 1500); x.scale(2.0, 2.0); drawHead(x, me({ eyes: { size: 1.4, lookY: -0.6 }, brows: 'worried', mouth: 'open' })); x.restore();
          lizard(x, 540, 900 - drop * 900, 3.0, Math.PI, env.t, { glow: true });
        } }], cam(env, 1.0, 1.1), env.t);
        lightShaft(ctx, { x0: 980, y0: 1900, x1a: 200, x1b: 900, y1: 0, color: '255,250,220', alpha: 0.18, t: env.t });
      },
    },
    { // S10 Dadi's memory, warm; then dark: the lizard pressed between you and the wall
      draw(ctx, env) {
        const mem = env.t < st('l32');
        if (mem) {
          const m = say('l31', env.t);
          composeLayers(ctx, [{ z: 1, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#f0c890'], [1, '#b87a40']]); x.fillRect(-300, -300, W + 600, H + 600);
            drawCharacter(x, dadi({ mouth: m > 0.05 ? 'talk' : 'neutral', mouthOpen: m * 0.5 }), 540, 560, 1.2); } }], cam(env, 1.04, 1.1), env.t);
          ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = radial(ctx, 540, 900, 900, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(90,60,30,1)']]); ctx.fillRect(0, 0, W, H); ctx.restore();
        } else {
          composeLayers(ctx, [{ z: 1, draw: wallLayer({ face: 1, mouth: 0.9, bed: { eyes: { size: 1.2, lookX: -0.5 }, brows: 'worried', mouth: 'open' }, after: (x) => {
            arm(x, PX, PY + 40, 430, 1000, 1); lizard(x, 400, 980, 1.3, -0.6, env.t, { glow: true });
          } }) }], cam(env, 1.35, 1.5, -200, -220, -40, -60), env.t);
          moon(ctx, env, 0.14);
        }
      },
    },
    { // S11 macro: the tail drops into her grey fist and twitches like a finger; she yanks it in; your arm slides free
      draw(ctx, env) {
        const drop = smooth((env.t - st('l35')) / 0.5), twitch = env.t > st('l36') ? Math.sin(env.t * 18) * 0.3 : 0, yank = smooth((env.t - word('l38', 2)) / 0.5), free = smooth((env.t - word('l38', 5)) / 0.8);
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          x.fillStyle = WALL_D; x.fillRect(-300, -300, W + 600, H + 600);
          x.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 0; y < H; y += 40) x.fillRect(-300, y, W + 600, 2);
          // the hole in the plaster and her fist
          ellipse(x, 300 - yank * 40, 700, 160, 160); x.fillStyle = '#08080c'; x.fill();
          const fx = 380 - yank * 200, fy = 760;
          rrect(x, fx - 70, fy - 60, 160, 130, 50); fillStroke(x, GREY, OUT, 6);
          for (let f = 0; f < 4; f++) { rrect(x, fx + 70, fy - 50 + f * 28, 50, 24, 12); fillStroke(x, GREY, OUT, 4); }
          // the tail in the fist, twitching
          if (drop > 0) { x.save(); x.translate(fx + 110, fy); x.rotate(0.6 + twitch); x.globalAlpha = drop; x.beginPath(); x.moveTo(0, -16); x.bezierCurveTo(120, -30, 200, 10, 300, 0); x.lineTo(300, 8); x.bezierCurveTo(200, 30, 120, 30, 0, 16); x.closePath(); fillStroke(x, LIZ, OUT, 5); x.restore(); }
          // the lizard runs off up the wall, tailless
          lizard(x, lerp(720, 860, drop), lerp(1000, 400, drop), 1.3, -0.3, env.t, { tail: 1 - drop, glow: true });
          // your arm slides free
          const ax = lerp(400, 820, free), ay = lerp(1100, 1500, free);
          x.strokeStyle = OUT; x.lineWidth = 80; x.lineCap = 'round'; x.beginPath(); x.moveTo(1100, 1700); x.lineTo(ax, ay); x.stroke(); x.strokeStyle = SKIN.brown; x.lineWidth = 66; x.stroke();
          drawHand(x, ax - 20, ay - 30, 1.4, { skin: SKIN.brown, rot: -2.2, pose: 'open' });
          for (let k = 0; k < 30; k++) { const R = mulberry32(k + 9); const p = ((env.t * 0.5 + R()) % 1); ellipse(x, 200 + R() * 400, 700 + p * 900, 4, 4); x.fillStyle = 'rgba(230,230,220,0.55)'; x.fill(); }
        } }], cam(env, 1.05, 1.18, 0, -30, 0, 0), env.t);
        lightShaft(ctx, { x0: 1000, y0: 0, x1a: 200, x1b: 800, y1: 1900, color: '150,180,255', alpha: 0.2, t: env.t });
      },
    },
    { // S12 morning blue: the tailless lizard on the wall; push into a crack where a tail still twitches
      draw(ctx, env) {
        const push = smooth((env.t - st('l40')) / 1.5);
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          x.drawImage(room().canvas, room().ox, room().oy); patch(x, PX, PY, 1, 0.15, 0.1, env.t);
          lizard(x, 640, 560, 0.85, 0.2, env.t, { tail: 0 });
          // the crack with the tail tip
          x.strokeStyle = '#15161c'; x.lineWidth = 7; x.beginPath(); x.moveTo(PX - 80, PY + 20); x.lineTo(PX - 20, PY + 60); x.lineTo(PX + 40, PY + 50); x.lineTo(PX + 90, PY + 110); x.stroke();
          x.save(); x.translate(PX - 20, PY + 60); x.rotate(0.4 + Math.sin(env.t * 16) * 0.35); x.beginPath(); x.moveTo(0, -5); x.quadraticCurveTo(20, -8, 46, 0); x.quadraticCurveTo(20, 8, 0, 5); x.closePath(); fillStroke(x, LIZ, OUT, 3); x.restore();
          bed(x, env.t, {});
        } }], cam(env, 1.15, lerp(1.15, 2.4, 1), -100, -200, -200, -220 + 0 * push), env.t);
        ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgba(80,110,170,0.25)'; ctx.fillRect(0, 0, W, H); ctx.restore();
        hud(ctx, ['POONCHH', '0'], 640, 280, smooth((env.t - st('l39')) / 0.4), 1);
      },
    },
    { // S13 night again, your wall with no lizard on it; the damp mouth opens a little more
      draw(ctx, env) {
        const m = smooth((env.t - st('l42')) / 2.5);
        composeLayers(ctx, [{ z: 1, draw: wallLayer({ face: 0.7 + 0.3 * m, mouth: 0.4 + 0.6 * m }) }], cam(env, 1.2, 1.6, -100, -210, -100, -280), env.t);
        moon(ctx, env, 0.15);
        hud(ctx, ['CHHIPKALI', '0'], 640, 280, smooth((env.t - st('l41')) / 0.4), 1);
      },
    },
    { // S14 black
      draw(ctx) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); },
    },
  ];
  function bedEdge(x) { rrect(x, -60, 1600, 1200, 400, 30); fillStroke(x, '#5a3a5a', OUT, 6); }

  return { duration: L.l42.end_s + 3.6, shots, capY: 1330, keywords: {}, hits: [] };
}
