// रात के कपड़े (Dec 16 2026, doomsday_penguin, DAY slot): the shirt left on the balcony overnight; something thin and boneless
// sleeps in its folds and you wear it all day (lift mirror, the second elbow, the sleeves on your throat, the metro, the scissors).
// Shots are anchored to script line ids l01..l46 (/channel_private/scripts/2026-12-16-raat-ke-kapde.md). DAY look: bright warm
// daylight, darkness only inside the folds of the shirt. Two night inserts (S4 time-lapse, S15 last balcony) are moonlit.
import { W, H, composeLayers, cached, dust, fog, lightShaft, glow, ellipse, rrect, poly, fillStroke, linear, radial, lerp, smooth, easeInOut, easeOut, clamp, talkAmt, blink, mulberry32, FONT } from '../../kit/core.mjs';
import { drawCharacter, drawHead, drawHand, SKIN } from '../../kit/chars.mjs';
import { nightSky, devText } from '../../kit/sets.mjs';
import { ruleCard } from '../../kits/rule-card-slam/rulecard.mjs';

const OUT = '#1a1210';
const SHIRT = '#cfe0ee', SHIRT_D = '#9fb6c8';

export default function spec(tl) {
  const say = (id, t) => talkAmt(tl, id, t);
  const L = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
  const Wd = (id) => tl.words.filter((w) => w.line_id === id);
  const word = (id, i) => { const w = Wd(id); return w[Math.min(i, w.length - 1)].start_s; };
  const st = (id) => L[id].start_s, en = (id) => L[id].end_s;
  const END = L.l46.end_s;

  const me = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: SHIRT, sleeve: SHIRT, eyes: { size: 1.0 }, brows: 'neutral', mouth: 'neutral', blush: false, mustache: true, mustacheColor: '#1a1210', ...o });
  const dadi = (o = {}) => ({ hair: 'bun_white', skin: SKIN.old, clothes: '#e8e0cc', type: 'shawl', shawl: '#7a3a3a', bags: true, blush: false, bindi: true, browColor: '#d8d4cc', eyes: { lids: 0.3 }, mouth: 'smile', ...o });
  const cam = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => ({ x: lerp(x0, x1, easeInOut(env.p)), y: lerp(y0, y1, easeInOut(env.p)), zoom: lerp(z0, z1, easeInOut(env.p)), shakeX: env.shakeX, shakeY: env.shakeY });
  const sun = (ctx, env, x0 = 900) => { lightShaft(ctx, { x0, y0: -60, x1a: x0 - 900, x1b: x0 - 200, y1: 1950, color: '255,226,170', alpha: 0.16, t: env.t, flicker: 0.05 }); dust(ctx, env.t, { n: 46, seed: 5, color: '255,236,200', alpha: 0.42, bokeh: true }); };
  const moonPost = (ctx, env) => { fog(ctx, env.t, { y: 1400, alpha: 0.16 }); dust(ctx, env.t, { n: 26, seed: 9, color: '200,220,255', alpha: 0.3 }); };

  // ---------- the shirt (front view, on a hanger or worn) ----------
  // o: wet 0..1 (dark patches + drips), fill 0..1 (something inside: chest swells, sleeves round), sag 0..1 (hanger bends),
  //    sleeveL/sleeveR: {ang (rad from hanging), len (1 = normal), elbow (0..1 second bend), bulge 0..1}, face 0..1 (face bulge in the back)
  function shirt(x, cx, cy, s, t, o = {}) {
    const wet = o.wet ?? 0, fill = o.fill ?? 0, sag = o.sag ?? 0, col = o.col || SHIRT;
    x.save(); x.translate(cx, cy); x.scale(s, s);
    // hanger
    if (o.hanger !== false) {
      x.strokeStyle = '#5a4a3a'; x.lineWidth = 9; x.lineCap = 'round';
      x.beginPath(); x.moveTo(0, -60); x.quadraticCurveTo(0, -95, 22, -98); x.stroke();
      x.beginPath(); x.moveTo(-210, 20 + sag * 40); x.quadraticCurveTo(-100, -30 + sag * 30, 0, -50 + sag * 20); x.quadraticCurveTo(100, -30 + sag * 30, 210, 20 + sag * 40); x.stroke();
    }
    const bw = 190 + 26 * fill; // half width with the thing inside
    const sleeve = (sd, so = {}) => {
      const ang = -(so.ang ?? 0.5) * sd, len = so.len ?? 1, elb = so.elbow ?? 0, bul = so.bulge ?? fill;
      x.save(); x.translate(sd * 168, 26 + sag * 30); x.rotate(ang);
      const L1 = 250 * len, w0 = 64 + 10 * bul, w1 = 52 + 10 * bul;
      // upper sleeve
      x.beginPath(); x.moveTo(-w0 / 2 * sd, 0); x.lineTo(w0 / 2 * sd, 0); x.lineTo((w1 / 2 + 4) * sd, L1 * 0.55); x.lineTo(-(w1 / 2) * sd, L1 * 0.55); x.closePath(); fillStroke(x, col, OUT, 5);
      // lower sleeve: bends at the extra elbow
      x.translate(0, L1 * 0.55); x.rotate(-elb * 1.25 * sd);
      x.beginPath(); x.moveTo(-(w1 / 2) * sd, -6); x.lineTo((w1 / 2 + 4) * sd, -6); x.lineTo((w1 / 2) * sd, L1 * 0.5); x.lineTo(-(w1 / 2 - 2) * sd, L1 * 0.5); x.closePath(); fillStroke(x, col, OUT, 5);
      if (elb > 0.05) { ellipse(x, 0, -4, w1 / 2 + 6, 18 * elb); x.fillStyle = 'rgba(70,90,110,0.35)'; x.fill(); }
      rrect(x, -(w1 / 2) * sd - (sd < 0 ? w1 : 0) + 0, L1 * 0.5 - 4, w1 + 4, 22, 4); fillStroke(x, col, OUT, 4); // cuff
      // dark inside the cuff
      ellipse(x, 2 * sd, L1 * 0.5 + 18, w1 / 2 - 4, 8); x.fillStyle = '#0c0f14'; x.fill();
      if (so.fingers > 0) wetFingers(x, 2 * sd, L1 * 0.5 + 18, 0.8, so.fingers, t, 1);
      x.restore();
    };
    sleeve(-1, o.sleeveL || {}); sleeve(1, o.sleeveR || {});
    // body
    x.beginPath(); x.moveTo(-70, -10 + sag * 30); x.quadraticCurveTo(-bw, 0 + sag * 30, -bw - 8, 60 + sag * 30); x.lineTo(-bw + 10 - fill * 6, 640); x.quadraticCurveTo(0, 668 + fill * 20, bw - 10 + fill * 6, 640); x.lineTo(bw + 8, 60 + sag * 30); x.quadraticCurveTo(bw, 0 + sag * 30, 70, -10 + sag * 30); x.closePath();
    fillStroke(x, col, OUT, 6);
    x.save(); x.clip();
    x.fillStyle = linear(x, -bw, 0, bw, 0, [[0, 'rgba(255,255,255,0.16)'], [0.6, 'rgba(0,0,0,0)'], [1, 'rgba(30,50,70,0.22)']]); x.fillRect(-300, -100, 600, 800);
    // folds
    x.strokeStyle = 'rgba(70,90,110,0.28)'; x.lineWidth = 5;
    for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(i * 60, 120); x.quadraticCurveTo(i * 70 + Math.sin(t * 0.7 + i) * 6 * fill, 380, i * 58, 650); x.stroke(); }
    // swell of something inside (chest + a face-shaped bulge)
    if (fill > 0.02) {
      x.fillStyle = `rgba(255,255,255,${0.12 * fill})`; ellipse(x, -40, 260, 90 * fill, 120 * fill); x.fill();
      x.fillStyle = `rgba(40,60,80,${0.18 * fill})`; ellipse(x, 60, 330, 80 * fill, 130 * fill); x.fill();
    }
    if ((o.face ?? 0) > 0) { const f = o.face; x.fillStyle = `rgba(30,45,60,${0.3 * f})`; ellipse(x, 0, 210, 70, 90); x.fill(); x.fillStyle = `rgba(10,14,20,${0.55 * f})`; ellipse(x, -24, 196, 12, 18); x.fill(); ellipse(x, 24, 196, 12, 18); x.fill(); ellipse(x, 0, 262, 16, 8 + 8 * f); x.fill(); }
    // wet patches
    if (wet > 0) { const rr = mulberry32(7); for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(60,90,120,${0.22 * wet})`; ellipse(x, -150 + rr() * 300, 380 + rr() * 260, 40 + rr() * 60, 30 + rr() * 50); x.fill(); } }
    x.restore();
    // placket + buttons + pocket
    x.strokeStyle = 'rgba(60,80,100,0.5)'; x.lineWidth = 4; x.beginPath(); x.moveTo(8, 40); x.lineTo(8, 650); x.stroke();
    for (let i = 0; i < 6; i++) { ellipse(x, 22, 90 + i * 95, 9, 9); fillStroke(x, '#f4f2ea', OUT, 3); }
    rrect(x, -150, 150, 100, 110, 8); x.strokeStyle = 'rgba(60,80,100,0.45)'; x.lineWidth = 4; x.stroke();
    // collar, dark inside
    x.beginPath(); x.moveTo(-72, -12 + sag * 30); x.quadraticCurveTo(0, 50 + sag * 20, 72, -12 + sag * 30); x.quadraticCurveTo(0, 10 + sag * 20, -72, -12 + sag * 30); x.fillStyle = '#07090c'; x.fill();
    poly(x, [[-74, -14 + sag * 30], [-6, 70 + sag * 20], [-50, 95 + sag * 20], [-104, 10 + sag * 30]]); fillStroke(x, col, OUT, 5);
    poly(x, [[74, -14 + sag * 30], [6, 70 + sag * 20], [50, 95 + sag * 20], [104, 10 + sag * 30]]); fillStroke(x, col, OUT, 5);
    if ((o.collarFingers ?? 0) > 0) wetFingers(x, 0, 10 + sag * 25, 1, o.collarFingers, t, -1);
    // drips
    if (wet > 0) { const rr = mulberry32(3); for (let i = 0; i < 7; i++) { const dx = -170 + rr() * 340, ph = (t * 0.9 + rr()) % 1; x.fillStyle = `rgba(170,210,240,${0.8 * wet})`; ellipse(x, dx, 660 + ph * 900, 5, 9); x.fill(); } }
    x.restore();
  }
  // wet grey boneless fingertips sliding out of an opening; dir -1 = up out of a collar, 1 = down out of a cuff
  function wetFingers(x, cx, cy, s, k, t, dir) {
    x.save(); x.translate(cx, cy); x.scale(s, s * dir * -1);
    const n = k > 1.5 ? 4 : 2;
    for (let i = 0; i < n; i++) {
      const ox = (i - (n - 1) / 2) * 30, len = 70 * clamp(k) * (0.85 + 0.2 * Math.sin(i * 2.1)), wig = Math.sin(t * 3 + i) * 6;
      x.beginPath(); x.moveTo(ox - 11, 10); x.quadraticCurveTo(ox - 13 + wig, -len * 0.6, ox - 6 + wig, -len); x.quadraticCurveTo(ox + wig, -len - 12, ox + 6 + wig, -len); x.quadraticCurveTo(ox + 13 + wig, -len * 0.6, ox + 11, 10); x.closePath();
      fillStroke(x, '#7c8a90', '#20282c', 4);
      x.fillStyle = 'rgba(220,240,250,0.55)'; ellipse(x, ox - 4 + wig, -len + 12, 3, 7); x.fill();   // wet shine
      x.fillStyle = 'rgba(40,50,56,0.6)'; ellipse(x, ox + wig * 0.8, -len + 8, 6, 4); x.fill();       // nail-less tip
    }
    x.restore();
  }
  // a balcony: dawn (day) or moonlit (night); line from the left wall to a pole
  const balcony = (night) => cached(night ? 'rkk-balcony-n' : 'rkk-balcony-d', (x) => {
    if (night) nightSky(x, { moonX: 780, moonY: 300, moonR: 60, top: '#0e1430', bottom: '#2a3a68' });
    else { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#f6c890'], [0.45, '#fbe2bc'], [1, '#f2d6b4']]); x.fillRect(-300, -300, W + 600, H + 600); glow(x, 820, 520, 260, '255,236,190', 0.9); }
    // opposite buildings
    const rr = mulberry32(night ? 11 : 12);
    for (let i = 0; i < 6; i++) { const bx = -260 + i * 260, bh = 700 + rr() * 500; x.fillStyle = night ? '#1c2440' : ['#d8b090', '#c89a80', '#e0c0a0'][i % 3]; x.fillRect(bx, 1500 - bh, 240, bh + 600);
      for (let r = 0; r < 8; r++) for (let c = 0; c < 3; c++) { x.fillStyle = night ? (rr() < 0.12 ? 'rgba(255,200,120,0.7)' : '#10162a') : 'rgba(90,70,60,0.35)'; x.fillRect(bx + 24 + c * 72, 1500 - bh + 40 + r * 110, 44, 60); } }
    // our railing + floor
    x.fillStyle = night ? '#262a3a' : '#9a8676'; x.fillRect(-300, 1520, W + 600, 700);
    for (let i = -3; i < 16; i++) { x.fillStyle = night ? '#141826' : '#4a3a30'; x.fillRect(i * 80, 1300, 14, 230); }
    x.fillStyle = night ? '#141826' : '#4a3a30'; x.fillRect(-300, 1290, W + 600, 22);
    // plant pot
    rrect(x, 60, 1420, 140, 110, 10); fillStroke(x, night ? '#3a2a24' : '#a0522d', OUT, 5);
    for (let k = 0; k < 7; k++) { x.save(); x.translate(130, 1430); x.rotate(-0.9 + k * 0.3); ellipse(x, 0, -70, 18, 70); x.fillStyle = night ? '#1a2a22' : '#4a7a3a'; x.fill(); x.restore(); }
    // left wall + the line
    x.fillStyle = night ? '#1a1e2c' : '#e8d4bc'; x.fillRect(-300, -300, 330, H + 600);
    x.strokeStyle = night ? '#6a7490' : '#5a4a40'; x.lineWidth = 4; x.beginPath(); x.moveTo(30, 330); x.quadraticCurveTo(540, 380, 1100, 320); x.stroke();
  });

  // lift interior: steel walls, a mirror wall at the back, floor display
  const lift = cached('rkk-lift', (x) => {
    x.fillStyle = linear(x, 0, 0, W, 0, [[0, '#8a9096'], [0.5, '#c4cad0'], [1, '#7c8288']]); x.fillRect(-300, -300, W + 600, H + 600);
    for (let i = -2; i < 9; i++) { x.fillStyle = 'rgba(255,255,255,0.10)'; x.fillRect(i * 150, -300, 4, H + 600); }
    x.fillStyle = '#e8f0f4'; x.fillRect(-300, -300, W + 600, 160); // ceiling light panel
    glow(x, 540, -40, 600, '240,250,255', 0.5);
    x.fillStyle = '#5a5e64'; x.fillRect(-300, 1700, W + 600, 600);  // floor
  });
  function mirrorFrame(x, x0, y0, w, h) { rrect(x, x0, y0, w, h, 6); x.lineWidth = 14; x.strokeStyle = '#6a7076'; x.stroke(); x.fillStyle = 'rgba(200,225,240,0.16)'; x.fillRect(x0, y0, w, h); }

  // a person standing in a shirt; arms down (sleeve swing is drawn as separate shirt sleeves over the body when needed)
  function person(x, px, py, s, c, opts = {}) { drawCharacter(x, c, px, py, s, opts); }

  // small rule tag top-left with three progress dots (the stage tracker): n = how many rules said
  function tag(ctx, n, t) {
    ctx.save(); ctx.globalAlpha = 0.92;
    rrect(ctx, 40, 150, 270, 86, 18); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
    ctx.font = `bold 40px ${FONT}`; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('3 नियम', 62, 193);
    for (let i = 0; i < 3; i++) { ellipse(ctx, 222 + i * 30, 193, 10, 10); ctx.fillStyle = i < n ? '#ff3b2f' : 'rgba(255,255,255,0.35)'; ctx.fill(); }
    ctx.restore();
  }
  const rules = (t) => (t >= st('l38') ? 3 : t >= st('l22') ? 2 : t >= st('l15') ? 1 : 0);
  const card = (ctx, env, canvas) => {
    for (const [id, n, text, keys] of [['l15', 1, 'कमीज़ भारी लगे, तो आईना मत देखना', ['आईना']], ['l22', 2, 'आस्तीन लंबी हो जाए, तो मोड़ना मत', ['मोड़ना']], ['l38', 3, 'उतरने से मना करे, तो खींचना मत', ['खींचना']]])
      ruleCard(ctx, { t: env.t - st(id), n, text, keys, y: 700, dur: 2.0, canvas, title: n === 3 ? 'तीसरा नियम' : undefined });
    if (env.t >= st('l04')) tag(ctx, rules(env.t), env.t);
  };

  // proof graphic: a white HUD box with roman text
  function hud(ctx, lines, x0, y0, a = 1) {
    ctx.save(); ctx.globalAlpha = a; ctx.font = `bold 46px ${FONT}`;
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 60;
    rrect(ctx, x0, y0, w, 30 + lines.length * 62, 14); ctx.fillStyle = 'rgba(10,12,16,0.72)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.stroke();
    ctx.textBaseline = 'middle'; lines.forEach((l, i) => { ctx.fillStyle = i === lines.length - 1 ? '#ffd23a' : '#fff'; ctx.fillText(l, x0 + 30, y0 + 46 + i * 62); });
    ctx.restore();
  }

  const shots = [
    { // S1 dawn balcony: one shirt on the line, dripping (hook + cover)
      grade: ['#ffb070', 0.06], vig: 0.6,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 2.6, blur: 6, ...balcony(false) },
          { z: 1.2, draw: (x) => shirt(x, 560, 470 + Math.sin(env.t * 1.3) * 6, 1.05, env.t, { wet: 1, sleeveL: { ang: 0.16 + 0.03 * Math.sin(env.t) }, sleeveR: { ang: 0.2 } }) },
          { z: 0.55, blur: 10, draw: (x) => { for (let i = 0; i < 3; i++) { x.fillStyle = '#3a2a22'; x.fillRect(-200 + i * 520, 1700, 22, 600); } } },
        ], cam(env, 1.0, 1.12, 0, 20, 40, -30), env.t);
        sun(ctx, env);
      },
    },
    { // S2 push into the open collar: dark inside; a drop falls
      grade: ['#ffb070', 0.05], vig: 0.72,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 2.4, blur: 14, ...balcony(false) },
          { z: 1, draw: (x) => shirt(x, 560, 330, 2.2, env.t, { wet: 1, hanger: true }) },
        ], cam(env, 1.0, 1.25, 0, 0, -60, -220), env.t);
        sun(ctx, env, 1000); card(ctx, env, ctx.canvas);
      },
    },
    { // S3 Dadi's warning: warm memory, sepia
      grade: ['#ffa050', 0.12], vig: 0.8,
      draw(ctx, env) {
        const m = say('l07', env.t);
        composeLayers(ctx, [
          { z: 2.4, blur: 14, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#e8c48a'], [1, '#9a6a44']]); x.fillRect(-300, -300, W + 600, H + 600); x.strokeStyle = '#6a4a3a'; x.lineWidth = 4; x.beginPath(); x.moveTo(-300, 420); x.lineTo(W + 300, 380); x.stroke(); for (let i = 0; i < 4; i++) { rrect(x, 60 + i * 260, 400, 150, 260, 10); x.fillStyle = ['#c06040', '#4a7aa0', '#e0c060', '#7a4a8a'][i]; x.fill(); } } },
          { z: 1, draw: (x) => { x.save(); x.translate(560, 880); x.scale(3.0, 3.0); drawHead(x, dadi({ mouth: m > 0.05 ? 'talk' : 'neutral', mouthOpen: m * 0.6, brows: 'worried', eyes: { lids: 0.3, lookX: 0.2, open: blink(env.t, 3) } })); x.restore();
            drawHand(x, 300, 1500, 1.6, { skin: SKIN.old, rot: -0.3, pose: 'point' }); } },
        ], cam(env, 1.04, 1.16, 0, 0, 0, -40), env.t);
        dust(ctx, env.t, { n: 30, alpha: 0.35, bokeh: true }); card(ctx, env, ctx.canvas);
      },
    },
    { // S4 night time-lapse on the balcony: the shirt fills out, sags, the hanger bends (moonlit insert)
      grade: ['#2040a0', 0.14], vig: 0.86,
      draw(ctx, env) {
        const k = smooth((env.t - st('l08')) / Math.max(0.5, en('l09') - st('l08')));
        composeLayers(ctx, [
          { z: 2.6, blur: 5, ...balcony(true) },
          { z: 1.2, draw: (x) => shirt(x, 560, 470, 1.05, env.t * 3, { wet: 0.6, fill: k, sag: k, sleeveL: { ang: 0.16 - 0.1 * k, bulge: k }, sleeveR: { ang: 0.2 - 0.1 * k, bulge: k }, face: smooth((k - 0.6) / 0.4) * 0.9 }) },
        ], cam(env, 1.0, 1.18, 0, 0, 30, -60), env.t);
        moonPost(ctx, env); card(ctx, env, ctx.canvas);
      },
    },
    { // S5 morning: you button the shirt in the sun; a shiver
      grade: ['#ffb070', 0.06], vig: 0.62,
      draw(ctx, env) {
        const sh = Math.sin(env.t * 40) * 3 * smooth((env.t - st('l10')) / 0.6);
        composeLayers(ctx, [
          { z: 2.4, blur: 12, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#f8e4c4'], [1, '#d8b894']]); x.fillRect(-300, -300, W + 600, H + 600); rrect(x, 640, 220, 360, 560, 8); x.fillStyle = '#fff4dc'; x.fill(); x.strokeStyle = '#8a6a50'; x.lineWidth = 10; x.stroke(); x.fillRect(812, 220, 10, 560); } },
          { z: 1, draw: (x) => { person(x, 520 + sh, 760, 1.35, me({ mouth: 'neutral', brows: 'worried', eyes: { lookX: -0.3, lookY: 0.4, open: blink(env.t, 2) } })); drawHand(x, 520 + sh, 1180, 0.9, { rot: 0.2, pose: 'fist' }); } },
        ], cam(env, 1.02, 1.14, 0, 0, 0, -40), env.t);
        sun(ctx, env, 980); card(ctx, env, ctx.canvas);
      },
    },
    { // S6 macro at your neck: two wet grey fingertips slide out of the collar (the AUDIT window threat)
      grade: ['#ffb070', 0.04], vig: 0.78,
      draw(ctx, env) {
        const k = smooth((env.t - word('l13', 0)) / 0.9) * 1.0;
        composeLayers(ctx, [
          { z: 2.2, blur: 16, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#f8e4c4'], [1, '#d8b894']]); x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1, draw: (x) => { x.save(); x.translate(540, 1000); x.scale(2.6, 2.6); drawCharacter(x, me({ brows: k > 0.5 ? 'worried' : 'neutral', eyes: { lookX: 0.5, lookY: 0.5, open: blink(env.t, 4) } }), 0, -150, 1); x.restore();
            wetFingers(x, 560, 1135, 2.6, k, env.t, -1); } },
        ], cam(env, 1.0, 1.22, 0, 30, 180, 120), env.t);
        sun(ctx, env, 1100); card(ctx, env, ctx.canvas);
      },
    },
    { // S7 "a thread": you flick it off at the collar; then rule 1 slams
      grade: ['#ffb070', 0.05], vig: 0.66,
      draw(ctx, env) {
        const fl = smooth((env.t - st('l14')) / 0.5);
        composeLayers(ctx, [
          { z: 2.4, blur: 12, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#f8e4c4'], [1, '#d8b894']]); x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1, draw: (x) => { person(x, 540, 820, 1.55, me({ brows: 'raised', mouth: 'neutral', eyes: { lookX: 0.5, lookY: 0.6 } })); drawHand(x, 640 + 60 * fl, 1060 - 40 * fl, 1.1, { rot: -0.6 + fl, pose: 'point' }); } },
        ], cam(env, 1.04, 1.12, 0, 0, 0, -20), env.t);
        sun(ctx, env); card(ctx, env, ctx.canvas);
      },
    },
    { // S8 the kitchen scale: the shirt weighs 2.1 kg
      grade: ['#ffb070', 0.05], vig: 0.68,
      draw(ctx, env) {
        const k = smooth((env.t - st('l16')) / 1.0);
        composeLayers(ctx, [
          { z: 2.2, blur: 10, draw: (x) => { x.fillStyle = '#e8dcc8'; x.fillRect(-300, -300, W + 600, H + 600); x.fillStyle = '#b89070'; x.fillRect(-300, 1150, W + 600, 900); for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(255,255,255,0.4)'; x.fillRect(80 + i * 170, 200, 120, 120); } } },
          { z: 1, draw: (x) => { rrect(x, 230, 1080, 620, 200, 30); fillStroke(x, '#f0f0f0', OUT, 6); rrect(x, 380, 1190, 320, 70, 10); x.fillStyle = '#20302a'; x.fill();
            x.font = `bold 54px ${FONT}`; x.fillStyle = '#7cff9c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${(0.3 + 1.8 * k).toFixed(1)} kg`, 540, 1226); x.textAlign = 'left';
            shirt(x, 540, 640 + 30 * k, 0.55, env.t, { hanger: false, fill: 0.5 * k, sleeveL: { ang: 1.2 }, sleeveR: { ang: 1.2 } }); } },
        ], cam(env, 1.0, 1.12, 0, 0, 0, 60), env.t);
        sun(ctx, env); hud(ctx, ['KAMEEZ', `0.3 kg  से  ${(0.3 + 1.8 * k).toFixed(1)} kg`], 220, 420, smooth((env.t - st('l16')) / 0.3)); card(ctx, env, ctx.canvas);
      },
    },
    { // S9 the office lift: your arms hang still, the sleeves in the mirror keep swaying
      grade: ['#e8f0ff', 0.04], vig: 0.7,
      draw(ctx, env) {
        const sw = smooth((env.t - word('l21', 0)) / 0.6), a = Math.sin(env.t * 2.6) * 0.55 * sw;
        composeLayers(ctx, [
          { z: 2.2, ...lift },
          { z: 1.8, draw: (x) => { mirrorFrame(x, 200, 220, 680, 1320); x.save(); x.beginPath(); x.rect(200, 220, 680, 1320); x.clip(); x.globalAlpha = 0.9;
            person(x, 540, 640, 1.5, me({ noArms: true, brows: sw > 0.5 ? 'worried' : 'neutral', eyes: { lookX: 0, lookY: 0.1, open: blink(env.t, 5) } }));
            x.save(); x.translate(540, 640); x.scale(1.5, 1.5); shirtSleevesOnBody(x, a, env.t); x.restore();
            drawHand(x, 330, 1235, 0.9, { rot: Math.PI }); drawHand(x, 750, 1235, 0.9, { rot: Math.PI }); x.restore(); } },
          { z: 0.7, blur: 8, draw: (x) => { ellipse(x, 130, 1900, 330, 420); x.fillStyle = '#3a4048'; x.fill(); } },
        ], cam(env, 1.0, 1.1, 0, 0, -40, 40), env.t);
        card(ctx, env, ctx.canvas);
      },
    },
    { // S10 rule 2: the sleeve grows past your hand; you fold it; a second elbow bends inside
      grade: ['#e8f0ff', 0.04], vig: 0.74,
      draw(ctx, env) {
        const long = smooth((env.t - st('l23')) / 1.2), fold = smooth((env.t - st('l25')) / 0.6), elb = smooth((env.t - st('l26')) / 0.8);
        composeLayers(ctx, [
          { z: 2.2, blur: 10, ...lift },
          // your own chest and shoulder at the frame edge, so the sleeve reads as yours, not a loose tube
          { z: 1.1, draw: (x) => { rrect(x, -260, 260, 560, 1900, 120); fillStroke(x, SHIRT, OUT, 6); for (let i = 0; i < 5; i++) { ellipse(x, 230, 520 + i * 260, 12, 12); x.fillStyle = '#e8ecef'; x.fill(); x.strokeStyle = OUT; x.lineWidth = 3; x.stroke(); } } },
          { z: 1, draw: (x) => { x.save(); x.translate(560, 400); x.rotate(-0.25); x.scale(2.4, 2.4);
            x.save(); x.translate(-175, -30); shirtArm(x, 1 + 0.35 * long - 0.15 * fold, elb, env.t, 1, { hand: long < 0.5 }); x.restore(); x.restore();
            if (fold > 0.05 && fold < 0.98) drawHand(x, 300 + 200 * fold, 1300, 1.3, { rot: 0.8, pose: 'fist' }); } },
        ], cam(env, 1.02, 1.16, 0, 0, 0, 60), env.t);
        card(ctx, env, ctx.canvas);
      },
    },
    { // S11 the hard moment: the sleeves swing up, cross and squeeze your throat; your face fills the frame
      grade: ['#ff3030', 0.06], vig: 0.84,
      draw(ctx, env) {
        const sq = smooth((env.t - st('l28')) / 0.5), strug = Math.sin(env.t * 18) * 8 * sq;
        composeLayers(ctx, [
          { z: 2.2, blur: 12, ...lift },
          { z: 1, draw: (x) => { x.save(); x.translate(540 + strug, 1050); x.scale(2.6, 2.6);
            drawCharacter(x, me({ noArms: true, mouth: sq > 0.3 ? 'scream' : 'open', mouthOpen: 0.5 + 0.4 * sq, brows: 'worried', sweat: [[70, -70, 1], [-80, -40, 0.8]], eyes: { open: 1.2, size: 1.15, lookX: Math.sin(env.t * 7) * 0.4 } }), 0, -330, 1);
            // the sleeves come up from the shoulders and cross on the throat
            for (const sd of [-1, 1]) { x.save(); x.translate(sd * 120, -140); x.rotate(sd * lerp(0.2, 2.25, sq)); x.save(); shirtArm(x, 1.25, 0.7 * sq, env.t * 2, sd); x.restore(); x.restore(); }
            x.restore();
            drawHand(x, 400 + strug, 820, 1.3, { rot: -0.35, pose: 'open' }); drawHand(x, 680 - strug, 820, 1.3, { rot: 0.35, pose: 'open' }); /* clawing at the collar */ } },
        ], cam(env, 1.06, 1.24, 0, 0, -60, -120), env.t);
        card(ctx, env, ctx.canvas);
      },
    },
    { // S12 the doors open on 9: people see only a man pulling at his own collar
      grade: ['#e8f0ff', 0.04], vig: 0.66,
      draw(ctx, env) {
        const op = smooth((env.t - st('l29')) / 1.0);
        composeLayers(ctx, [
          { z: 2.6, blur: 6, draw: (x) => { x.fillStyle = '#eaeef0'; x.fillRect(-300, -300, W + 600, H + 600); x.fillStyle = '#c8ccd0'; x.fillRect(-300, 1500, W + 600, 800); for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(120,140,160,0.25)'; x.fillRect(-100 + i * 340, 300, 220, 300); } } },
          { z: 1.6, draw: (x) => { person(x, 180, 900, 1.1, me({ clothes: '#e0a050', sleeve: '#e0a050', mustache: false, hair: 'open_long', brows: 'raised', mouth: 'open', eyes: { lookX: 0.6 } })); person(x, 900, 900, 1.1, me({ clothes: '#506a8a', sleeve: '#506a8a', mustache: false, glasses: true, brows: 'raised', mouth: 'neutral', eyes: { lookX: -0.6 } })); } },
          { z: 1.2, draw: (x) => { x.fillStyle = '#c4cad0'; x.fillRect(540 - 300 - 300 * op, 300, 300, 1500); x.fillRect(540 + 300 * op, 300, 300, 1500); x.save(); x.beginPath(); x.rect(540 - 300 * op, 300, 600 * op, 1500); x.clip();
            const tug = Math.sin(env.t * 9) * 10; person(x, 540, 900, 1.2, me({ noArms: true, mouth: 'frown', brows: 'worried', eyes: { lookY: -0.3 } })); drawHand(x, 500 + tug, 900, 0.9, { rot: 0.4, pose: 'fist' }); drawHand(x, 590 - tug, 900, 0.9, { rot: -0.4, pose: 'fist' }); x.restore();
            rrect(x, 470, 180, 140, 100, 10); x.fillStyle = '#101010'; x.fill(); x.font = `bold 70px ${FONT}`; x.fillStyle = '#ff5030'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('9', 540, 232); x.textAlign = 'left'; } },
        ], cam(env, 1.0, 1.08, 0, 0, 0, 0), env.t);
        card(ctx, env, ctx.canvas);
      },
    },
    { // S13 the twist: a slow pan of a bright metro crowd, every shirt in daylight; one collar ripples
      grade: ['#ffffff', 0.0], vig: 0.7,
      draw(ctx, env) {
        const rip = smooth((env.t - st('l35')) / 0.8);
        composeLayers(ctx, [
          { z: 2.8, blur: 8, draw: (x) => { x.fillStyle = '#dfe6ea'; x.fillRect(-300, -300, W + 900, H + 600); for (let i = 0; i < 6; i++) { rrect(x, -200 + i * 380, 260, 300, 380, 30); x.fillStyle = '#9ac8e8'; x.fill(); } x.fillStyle = '#b8c0c8'; x.fillRect(-300, 1600, W + 900, 700); x.fillStyle = '#e8c040'; x.fillRect(-300, 140, W + 900, 30); } },
          { z: 1.3, draw: (x) => { const cols = ['#f0e0c0', '#a8c8a0', SHIRT, '#e8b0b0', '#c0b0e0', '#f4f4f4']; for (let i = 0; i < 6; i++) { const c = cols[i]; person(x, -60 + i * 300, 980 + (i % 2) * 40, 1.05, me({ clothes: c, sleeve: c, mustache: i % 3 === 0, hair: i % 2 ? 'open_long' : 'short', eyes: { lookX: 0.2, lookY: 0.3, open: blink(env.t, i + 2) } })); }
            x.save(); x.translate(840, 1020); x.scale(1.05, 1.05); wetFingers(x, 0, -170, 0.5, rip, env.t, -1); x.restore(); } },
        ], { x: lerp(-260, 260, easeInOut(env.p)), y: 0, zoom: lerp(1.05, 1.14, env.p), shakeX: env.shakeX, shakeY: env.shakeY }, env.t);
        sun(ctx, env, 1000); card(ctx, env, ctx.canvas);
      },
    },
    { // S14 rule 3: scissors cut the shirt off your own arm; count your fingers: 5, 5, 6
      grade: ['#ffb070', 0.04], vig: 0.76,
      draw(ctx, env) {
        const cut = clamp((env.t - st('l41')) / Math.max(1, en('l42') - st('l41'))), six = smooth((env.t - st('l43')) / 0.6);
        const count = env.t < st('l42') ? '' : env.t < st('l43') ? '5, 5' : '5, 5, 6';
        composeLayers(ctx, [
          { z: 2.2, blur: 12, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#f0dcc0'], [1, '#c8a888']]); x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1, draw: (x) => { x.save(); x.translate(540, 300); x.rotate(-0.12); x.scale(2.6, 2.6); shirtArm(x, 1.05, 0, env.t, 1, { slit: cut, hand: true, six }); x.restore();
            scissors(x, 560 + 30 * Math.sin(env.t * 8), 360 + 980 * cut, 1.6, Math.sin(env.t * 10) * 0.25 + 0.3); } },
        ], cam(env, 1.0, 1.1, 0, 0, -40, 60), env.t);
        sun(ctx, env); if (count) hud(ctx, ['UNGLIYAN', count], 560, 300, 1); card(ctx, env, ctx.canvas);
      },
    },
    { // S15 back to the balcony at night: a shirt hangs; its sleeve lifts on its own (cut to black on the loudest hit)
      grade: ['#2040a0', 0.16], vig: 0.9,
      draw(ctx, env) {
        const lift_ = smooth((env.t - (END + 0.1)) / 0.4);
        composeLayers(ctx, [
          { z: 2.6, blur: 5, ...balcony(true) },
          { z: 1.2, draw: (x) => shirt(x, 560, 470, 1.05, env.t, { wet: 0.4, fill: 0.35, sleeveL: { ang: 0.16 }, sleeveR: { ang: 0.2 + 2.2 * lift_, elbow: 0.6 * lift_, fingers: lift_ } }) },
        ], cam(env, 1.0, 1.25, 0, 40, 30, -120), env.t);
        moonPost(ctx, env); card(ctx, env, ctx.canvas);
      },
    },
    { // S16 black
      grade: ['#000000', 0], vig: 0,
      draw(ctx) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); },
    },
  ];

  // sleeves drawn over a body without arms (mirror reflection): a = swing amount (rad)
  function shirtSleevesOnBody(x, a, t) {
    for (const sd of [-1, 1]) { x.save(); x.translate(sd * 112, 190); x.rotate(sd * (0.12 + a * (sd > 0 ? 1 : -0.8))); shirtArm(x, 1.0, 0, t, sd, { small: true }); x.restore(); }
  }
  // one sleeve as a whole arm unit (origin at the shoulder, hanging down): len, extra elbow bend, side
  function shirtArm(x, len, elb, t, sd = 1, o = {}) {
    const s = o.small ? 0.55 : 1, L1 = 300 * len * s, w = 86 * s;
    x.save();
    x.beginPath(); x.moveTo(-w / 2, 0); x.lineTo(w / 2, 0); x.lineTo(w / 2 - 6 * s, L1 * 0.5); x.lineTo(-w / 2 + 6 * s, L1 * 0.5); x.closePath(); fillStroke(x, SHIRT, OUT, 5);
    x.translate(0, L1 * 0.5); x.rotate(-elb * 1.4 * sd);
    x.beginPath(); x.moveTo(-w / 2 + 6 * s, -4); x.lineTo(w / 2 - 6 * s, -4); x.lineTo(w / 2 - 10 * s, L1 * 0.5); x.lineTo(-w / 2 + 10 * s, L1 * 0.5); x.closePath(); fillStroke(x, SHIRT, OUT, 5);
    if (elb > 0.05) { ellipse(x, 0, -2, w / 2, 22 * elb * s); x.fillStyle = 'rgba(60,80,100,0.4)'; x.fill(); x.strokeStyle = 'rgba(40,60,80,0.6)'; x.lineWidth = 4; x.beginPath(); x.arc(0, -2, w / 2 - 4, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
    if (o.slit > 0) { x.save(); x.strokeStyle = '#3a2a20'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, -L1 * 0.5); x.lineTo(0, -L1 * 0.5 + L1 * o.slit); x.stroke(); x.fillStyle = '#c98a5a'; x.fillRect(-6, -L1 * 0.5, 12, L1 * o.slit); x.restore(); }
    rrect(x, -w / 2 + 8 * s, L1 * 0.5 - 6, w - 16 * s, 26 * s, 5); fillStroke(x, SHIRT, OUT, 4);
    if (o.hand) { x.save(); x.translate(0, L1 * 0.5 + 30); x.rotate(Math.PI); drawHand(x, 0, -60, 1.0, { pose: 'open' }); x.restore();
      if (o.six > 0) { x.save(); x.translate(56, L1 * 0.5 + 120); x.rotate(0.4); x.globalAlpha = o.six; x.beginPath(); rrect(x, -10, 0, 20, 70 * o.six, 10); fillStroke(x, '#7c8a90', '#20282c', 4); x.restore(); } }
    x.restore();
  }
  function scissors(x, cx, cy, s, open) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    for (const sd of [-1, 1]) { x.save(); x.rotate(sd * open * 0.5); poly(x, [[0, 0], [sd * 10, -140], [sd * 2, -150], [-sd * 8, 0]]); fillStroke(x, '#d8dde4', OUT, 4); x.beginPath(); x.ellipse(-sd * 26, 50, 24, 32, 0, 0, Math.PI * 2); x.lineWidth = 12; x.strokeStyle = '#d4302a'; x.stroke(); x.restore(); }
    ellipse(x, 0, 0, 7, 7); x.fillStyle = '#444'; x.fill();
    x.restore();
  }

  const SPEC = { duration: END + 3.6, shots, capY: 1330, keywords: {}, hits: [] };
  return SPEC;
}
