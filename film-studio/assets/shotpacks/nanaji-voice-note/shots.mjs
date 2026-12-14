// Shot pack: Nanaji ka voice note (dead man's voice notes in the family group). Shots in story order; the plan picks, times and lights them.
// Needs v3 wording: n3 "मामा ने हँसते हुए कहा, ..." (word indices shifted by 2 from v2).
import { W, H, FONT, composeLayers as composeAll, cached, dust as dustAll, fog, lightShaft, glow, wash, ellipse, rrect, poly, fillStroke, radial, linear, lerp, smooth, easeInOut, easeOut, clamp, noise1, talkAmt, mulberry32 } from '../../kit/core.mjs';
import { autoNight } from '../../kit/night.mjs';
import { drawCharacter, drawHead, drawHand, SKIN } from '../../kit/chars.mjs';
import { nightSky, rooftops, amberWall, wallClock, framedPicture, devText, marigoldGarland, diya } from '../../kit/sets.mjs';

const OUT = '#24150c';

export default function spec(tl, P = {}) {
  // v4 options (all off by default, so older plans render as before): bg_blur_max caps the blur of layers behind the subject
  // plane (z > 1); dust scales dust-speck opacity; sharp_phone keeps the phone in the last shot in focus.
  const composeLayers = (ctx, layers, cam, t) => composeAll(ctx, P.bg_blur_max == null ? layers
    : layers.map((l) => (l.z > 1 && l.blur > P.bg_blur_max ? { ...l, blur: P.bg_blur_max } : l)), cam, t);
  const dust = (ctx, t, o = {}) => dustAll(ctx, t, { ...o, alpha: (o.alpha ?? 0.5) * (P.dust ?? 1) });
  const say = (id, t) => talkAmt(tl, id, t);
  const word = (id, i) => tl.words.filter((w) => w.line_id === id)[i].start_s;
  const L = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
  const END = L.o3.end_s;

  // ---------- characters ----------
  const nanaji = (o = {}) => ({ hair: 'bald_white', skin: SKIN.old, clothes: '#efe8d8', mustache: 'bushy', mustacheColor: '#ece8e0', glasses: '#3a2614', bags: true, blush: false, browColor: '#e4e0d8', browThick: 9, brows: 'neutral', eyes: { lids: 0.2 }, mouth: 'smile', ...o });
  const nani = (o = {}) => ({ hair: 'bun_white', skin: SKIN.old, clothes: '#ecebe6', type: 'saree', pallu: '#dcdad2', border: '#a8a8a8', glasses: '#4a3a2a', bags: true, blush: false, browColor: '#d8d4cc', brows: 'neutral', eyes: { lids: 0.3 }, mouth: 'neutral', ...o });
  const mama = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#5a6a7e', mustache: 'bushy', mustacheColor: '#1c120a', bags: true, blush: false, browThick: 10, brows: 'neutral', eyes: { lids: 0.15 }, mouth: 'neutral', ...o });
  const pinky = (o = {}) => ({ hair: 'open_long', skin: SKIN.light, clothes: '#3a6aa8', bindi: '#b01a2a', blush: true, brows: 'neutral', eyes: { lookX: 0 }, mouth: 'neutral', ...o });

  // ---------- props ----------
  function txt(x, s, px, py, size, color, align = 'left', weight = 'bold') {
    x.save(); x.font = `${weight} ${size}px ${FONT}`; x.textAlign = align; x.textBaseline = 'middle'; x.fillStyle = color; x.fillText(s, px, py); x.restore();
  }
  function micIcon(x, cx, cy, r, color) {
    x.save(); x.translate(cx, cy); x.fillStyle = color; x.strokeStyle = color; x.lineWidth = r * 0.22; x.lineCap = 'round';
    rrect(x, -r * 0.32, -r * 0.8, r * 0.64, r * 1.1, r * 0.32); x.fill();
    x.beginPath(); x.arc(0, 0, r * 0.62, 0.15, Math.PI - 0.15); x.stroke();
    x.beginPath(); x.moveTo(0, r * 0.62); x.lineTo(0, r * 0.95); x.stroke(); x.restore();
  }
  // generic family chat (dark-blue theme). st: { sub, subColor, items, scroll, pop, rec, hi }
  function phone(x, cx, cy, s, st = {}) {
    x.save(); x.translate(cx, cy); x.rotate(st.rot || 0); x.scale(s, s);
    rrect(x, -270, -550, 540, 1100, 64); fillStroke(x, '#15151d', OUT, 8);
    x.save(); rrect(x, -252, -532, 504, 1064, 48); x.clip();
    x.fillStyle = st.off ? '#050508' : '#0d1530'; x.fillRect(-260, -540, 520, 1080);
    if (st.off) { x.fillStyle = 'rgba(255,255,255,0.06)'; poly(x, [[-252, -532], [-60, -532], [-252, 120]]); x.fill(); x.restore(); x.restore(); return; }
    // messages (bottom up)
    let y = 430 + (st.scroll || 0);
    const items = st.items || [];
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i]; const h = it.kind === 'voice' ? 132 : it.kind === 'sys' ? 64 : 96;
      y -= h + 18;
      const pop = i === items.length - 1 ? (st.pop ?? 1) : 1;
      if (pop <= 0) continue;
      x.save(); x.translate(0, y + h / 2); x.scale(lerp(0.7, 1, easeOut(pop)), lerp(0.7, 1, easeOut(pop))); x.globalAlpha = clamp(pop * 1.5); x.translate(0, -h / 2);
      if (it.kind === 'sys') {
        x.font = `bold 25px ${FONT}`; const w = x.measureText(it.text).width + 44;
        rrect(x, -w / 2, 6, w, 50, 25); x.fillStyle = it.alert ? 'rgba(200,60,60,0.35)' : 'rgba(255,255,255,0.10)'; x.fill();
        txt(x, it.text, 0, 32, 25, it.alert ? '#ffd2d2' : '#c8d2ea', 'center');
      } else if (it.kind === 'text') {
        x.font = `bold 30px ${FONT}`; const w = Math.min(380, x.measureText(it.text).width + 48);
        const bx = it.mine ? 232 - w : -175;
        if (!it.mine) { ellipse(x, -212, h / 2, 30, 30); x.fillStyle = it.color || '#e08a3a'; x.fill(); txt(x, it.ini || it.from[0], -212, h / 2 + 2, 28, '#fff', 'center'); }
        rrect(x, bx, 0, w, h, 26); x.fillStyle = it.mine ? '#2c5a9a' : '#22325e'; x.fill();
        if (!it.mine) txt(x, it.from, bx + 22, 24, 24, it.color || '#f0a050');
        txt(x, it.text, bx + 22, it.mine ? h / 2 : 62, 30, '#eef2ff');
      } else { // voice note
        ellipse(x, -212, h / 2, 32, 32); x.fillStyle = it.color || '#e08a3a'; x.fill(); txt(x, it.ini || it.from[0], -212, h / 2 + 2, 30, '#fff', 'center');
        rrect(x, -172, 0, 400, h, 28); x.fillStyle = it.dead ? '#2a2236' : '#22325e'; x.fill();
        txt(x, it.from, -150, 26, 26, it.color || '#f0a050');
        const playing = (it.prog ?? 0) > 0 && (it.prog ?? 0) < 1;
        x.fillStyle = '#d8e2ff';
        if (playing) { x.fillRect(-152, 54, 10, 34); x.fillRect(-134, 54, 10, 34); } else poly(x, [[-150, 52], [-150, 90], [-118, 71]]), x.fill();
        const r = mulberry32(it.seed || 5);
        for (let k = 0; k < 26; k++) { const bh = 8 + r() * 36 * (0.5 + 0.5 * Math.sin(k * 0.7 + (it.seed || 5))); const bx = -100 + k * 11.5; x.fillStyle = k / 26 < (it.prog ?? 0) ? '#62b8ff' : '#6a78a8'; rrect(x, bx, 71 - bh / 2, 6, bh, 3); x.fill(); }
        txt(x, it.dur || '0:04', -150, 112, 23, '#9fb0d8');
        x.save(); if (it.hiTime) { x.font = `bold 22px ${FONT}`; rrect(x, 100, 96, 122, 34, 17); x.strokeStyle = `rgba(255,80,70,${it.hiTime})`; x.lineWidth = 4; x.stroke(); } x.restore();
        txt(x, it.time || '', 212, 113, 23, it.hiTime ? '#ffb0a8' : '#9fb0d8', 'right');
      }
      x.restore();
    }
    // header
    x.fillStyle = '#18264e'; x.fillRect(-260, -540, 520, 140);
    x.strokeStyle = '#c8d2ea'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(-210, -484); x.lineTo(-230, -466); x.lineTo(-210, -448); x.stroke();
    ellipse(x, -160, -466, 36, 36); x.fillStyle = '#d06a2a'; x.fill(); txt(x, 'प', -160, -463, 34, '#fff', 'center');
    txt(x, 'परिवार', -110, -486, 38, '#f2f5ff');
    if (st.rec) {
      const pulse = 0.55 + 0.45 * Math.sin(st.rec * 9);
      micIcon(x, -96, -440, 18, `rgba(255,70,60,${pulse})`);
      txt(x, st.recText || 'नानाजी रिकॉर्ड कर रहे हैं...', -72, -440, 24, '#ff8a80');
    } else txt(x, st.sub || 'मामा, मामी, नानी, पिंकी', -110, -440, 27, st.subColor || '#9fb0d8');
    // input bar
    x.fillStyle = '#0d1530'; x.fillRect(-260, 446, 520, 100);
    rrect(x, -236, 456, 392, 62, 31); x.fillStyle = '#1c2a52'; x.fill(); txt(x, 'संदेश', -206, 488, 26, '#6a78a8');
    ellipse(x, 202, 487, 34, 34); x.fillStyle = '#2f7de0'; x.fill(); micIcon(x, 202, 490, 20, '#fff');
    x.restore(); // clip
    x.restore();
  }
  function holdHand(x, cx, cy, s, skin = SKIN.light, part = 'all') { // hand cradling the phone: palm + fingers behind, thumb in front
    x.save(); x.translate(cx, cy); x.scale(s, s);
    if (part !== 'front') {
      poly(x, [[-60, 480], [230, 470], [400, 1100], [60, 1100]]); fillStroke(x, skin, OUT, 6); // wrist going down
      poly(x, [[40, 900], [420, 860], [520, 1200], [80, 1200]]); fillStroke(x, '#3a4a6a', OUT, 6); // sleeve
      ellipse(x, 40, 520, 170, 90, -0.15); fillStroke(x, skin, OUT, 6);
      for (let i = 0; i < 3; i++) { rrect(x, 236, 170 + i * 92, 66, 80, 34); fillStroke(x, skin, OUT, 5); }
    }
    if (part !== 'back') { ellipse(x, -262, 300, 44, 118, 0.3); fillStroke(x, skin, OUT, 5); ellipse(x, -246, 222, 26, 22, 0.3); x.fillStyle = 'rgba(255,230,210,0.5)'; x.fill(); }
    x.restore();
  }
  function heldPhone(x, cx, cy, s, st, skin = SKIN.light) { holdHand(x, cx, cy, s, skin, 'back'); phone(x, cx, cy, s, st); holdHand(x, cx, cy, s, skin, 'front'); }
  function photoNanaji(x, cx, cy, s, { look = 0, lids = 0.2, smile = true } = {}) {
    framedPicture(x, cx, cy, 300 * s, 380 * s, { inner: '#c8a070' });
    x.save(); x.beginPath(); x.rect(cx - 136 * s, cy - 176 * s, 272 * s, 352 * s); x.clip();
    x.fillStyle = '#a88860'; x.fillRect(cx - 136 * s, cy - 176 * s, 272 * s, 352 * s);
    x.translate(cx, cy + 60 * s); x.scale(0.95 * s, 0.95 * s);
    drawCharacter(x, nanaji({ life: 0, mouth: smile ? 'smile' : 'neutral', eyes: { lids, lookX: look, lookY: 0, fixed: true, open: 1 } }), 0, -10, 1, {});
    x.restore();
    x.fillStyle = 'rgba(120,90,50,0.28)'; x.fillRect(cx - 136 * s, cy - 176 * s, 272 * s, 352 * s);
    marigoldGarland(x, [[cx - 150 * s, cy + 70 * s], [cx - 70 * s, cy + 200 * s], [cx, cy + 222 * s], [cx + 70 * s, cy + 200 * s], [cx + 150 * s, cy + 70 * s]], 14 * s, 5);
  }
  function blister(x, cx, cy, s, { popped = [1, 3, 4, 7], rot = 0 } = {}) {
    x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s);
    rrect(x, -170, -90, 340, 180, 14); fillStroke(x, '#c4c9d2', OUT, 5);
    x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(-160, -84, 320, 10);
    for (let i = 0; i < 10; i++) {
      const px = -128 + (i % 5) * 64, py = i < 5 ? -38 : 40;
      if (popped.includes(i)) { ellipse(x, px, py, 24, 17); x.fillStyle = '#8a909c'; x.fill(); x.strokeStyle = OUT; x.lineWidth = 3; x.stroke(); x.beginPath(); x.moveTo(px - 14, py - 6); x.lineTo(px + 10, py + 8); x.lineTo(px + 16, py - 4); x.stroke(); }
      else { ellipse(x, px, py, 26, 18); fillStroke(x, 'rgba(240,245,255,0.8)', OUT, 3); ellipse(x, px, py, 17, 11); x.fillStyle = i % 2 ? '#e8e2d0' : '#f2ecda'; x.fill(); }
    }
    x.restore();
  }
  function armchair(x, cx, cy, s) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -230, -520, 460, 620, 40); fillStroke(x, '#6a3a1c', OUT, 7); // back
    rrect(x, -190, -480, 380, 520, 30); x.fillStyle = '#8a4a2a'; x.fill();
    // crochet doily on the headrest
    for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; ellipse(x, Math.cos(a) * 120, -380 + Math.sin(a) * 70, 26, 22); x.fillStyle = '#f2ecdc'; x.fill(); }
    ellipse(x, 0, -380, 120, 70); x.fillStyle = '#f2ecdc'; x.fill(); x.strokeStyle = 'rgba(120,100,70,0.6)'; x.lineWidth = 3; x.stroke();
    x.fillStyle = 'rgba(150,120,80,0.6)'; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; ellipse(x, Math.cos(a) * 70, -380 + Math.sin(a) * 40, 7, 6); x.fill(); }
    for (const sd of [-1, 1]) { rrect(x, sd * 250 - 45, -120, 90, 360, 24); fillStroke(x, '#5a2e14', OUT, 6); } // arms
    rrect(x, -240, 60, 480, 120, 20); fillStroke(x, '#7a4020', OUT, 6); // seat
    x.restore();
  }
  function almirah(x, cx, cy, s, { open = 0 } = {}) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -270, -640, 540, 1280, 14); fillStroke(x, '#5c6c78', OUT, 7);
    x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(-250, -620, 40, 1240);
    x.strokeStyle = OUT; x.lineWidth = 6; x.beginPath(); x.moveTo(0, -630); x.lineTo(0, 630); x.stroke();
    for (const sd of [-1, 1]) { rrect(x, sd * 30 - 10, -80, 20, 150, 8); fillStroke(x, '#c8ccd2', OUT, 4); }
    rrect(x, -36, 90, 72, 86, 12); fillStroke(x, '#c8a040', OUT, 5); ellipse(x, 0, 72, 26, 30); x.lineWidth = 9; x.strokeStyle = '#c8a040'; x.stroke(); // padlock
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(-260, 600, 520, 30);
    x.restore();
  }

  // ---------- sets ----------
  const amberRoom = cached('amberRoom', (x) => { amberWall(x, { band: 600, top: '#b07040', bottom: '#6c4020' }); });
  const shrineWall = cached('shrine', (x) => {
    amberWall(x, { band: 640, top: '#a86a3c', bottom: '#5e3518' });
    photoNanaji(x, 540, 760, 2.0);
    x.fillStyle = '#5a3418'; rrect(x, 200, 1300, 680, 60, 10); x.fill(); // ledge
  });
  const coldRoom = cached('coldRoom', (x) => {
    const g = linear(x, 0, 0, 0, H, [[0, '#24345e'], [1, '#101a34']]); x.fillStyle = g; x.fillRect(-300, -300, W + 600, H + 600);
    rrect(x, 700, 260, 300, 420, 10); fillStroke(x, '#3a5590', OUT, 6); // window
    x.fillStyle = '#0c1430'; for (let i = 1; i < 4; i++) x.fillRect(700 + i * 75 - 6, 260, 12, 420);
  });
  const greyRoom = cached('greyRoom', (x) => { // tube-light lit sitting room at 3 am
    const g = linear(x, 0, 0, 0, H, [[0, '#55665e'], [1, '#232c2a']]); x.fillStyle = g; x.fillRect(-300, -300, W + 600, H + 600);
    rrect(x, 240, 140, 600, 34, 17); fillStroke(x, '#eaf6ee', OUT, 4); // tube light
    photoNanaji(x, 820, 620, 1.0);
  });
  const morningRoom = cached('morningRoom', (x) => {
    const g = linear(x, 0, 0, 0, H, [[0, '#9aa6b4'], [1, '#4a525e']]); x.fillStyle = g; x.fillRect(-300, -300, W + 600, H + 600);
    rrect(x, 80, 200, 260, 520, 10); fillStroke(x, '#dfe6ee', OUT, 6); x.fillStyle = 'rgba(80,90,110,0.4)'; x.fillRect(205, 200, 10, 520); // window
    photoNanaji(x, 720, 560, 1.05);
    x.fillStyle = '#3a3a40'; x.fillRect(-300, 1500, W + 600, 700);
  });
  const aanganFar = cached('aanganFar', (x) => { nightSky(x, { moonX: 780, moonY: 260, moonR: 80 }); rooftops(x, { y: 900, color: '#24346a', seed: 8, lit: 0.1 }); });
  const aanganMid = cached('aanganMid', (x) => {
    x.fillStyle = '#34447a'; x.fillRect(-300, 700, W + 600, 520); // courtyard walls
    for (const [dx, lit] of [[150, 0], [700, 0.5]]) { rrect(x, dx, 820, 220, 400, 8); fillStroke(x, lit ? '#d89a50' : '#1c2440', OUT, 6); }
    // tulsi chaura
    rrect(x, 420, 980, 240, 260, 10); fillStroke(x, '#8a7a6a', OUT, 6); x.fillStyle = '#c84a2a'; x.fillRect(420, 1040, 240, 18);
    x.strokeStyle = '#2a5a30'; x.lineWidth = 8; for (let k = -3; k <= 3; k++) { x.beginPath(); x.moveTo(540, 980); x.quadraticCurveTo(540 + k * 30, 900, 540 + k * 40, 840); x.stroke(); }
    x.fillStyle = '#3a7a40'; for (let k = 0; k < 30; k++) { ellipse(x, 540 + noise1(k, 3) * 120, 860 + noise1(k, 4) * 70, 14, 9, k); x.fill(); }
  });
  const stoneFloor = cached('stone', (x) => {
    x.fillStyle = '#4a5a84'; x.fillRect(-300, 1180, W + 600, 1100);
    x.strokeStyle = 'rgba(15,20,40,0.6)'; x.lineWidth = 5;
    for (let i = 0; i < 9; i++) { const y = 1200 + Math.pow(i, 1.6) * 40; x.beginPath(); x.moveTo(-300, y); x.lineTo(W + 300, y); x.stroke(); }
    for (let k = -8; k <= 8; k++) { x.beginPath(); x.moveTo(540 + k * 70, 1180); x.lineTo(540 + k * 320, 2200); x.stroke(); }
  });

  const camPush = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => ({ x: lerp(x0, x1, easeInOut(env.p)), y: lerp(y0, y1, easeInOut(env.p)), zoom: lerp(z0, z1, easeInOut(env.p)), shakeX: env.shakeX, shakeY: env.shakeY });
  const amberPost = (ctx, env) => { lightShaft(ctx, { x0: 860, y0: -40, x1a: 260, x1b: 760, y1: 1900, color: '255,200,130', alpha: 0.10, t: env.t, flicker: 0.3 }); fog(ctx, env.t, { color: '255,190,120', alpha: 0.07, y: 1100, h: 900, n: 5, speed: 6 }); dust(ctx, env.t, { n: 46, seed: 3, alpha: 0.4, bokeh: true }); };
  const bluePost = (ctx, env, a = 0.25) => { fog(ctx, env.t, { y: 1350, alpha: a }); dust(ctx, env.t, { n: 30, seed: 9, color: '200,220,255', alpha: 0.35 }); };
  const greyPost = (ctx, env) => { fog(ctx, env.t, { color: '200,230,210', alpha: 0.08, y: 1200, n: 5 }); dust(ctx, env.t, { n: 26, seed: 5, color: '220,240,230', alpha: 0.3 }); };
  const prog = (id, t) => clamp((t - L[id].start_s) / (L[id].end_s - L[id].start_s));

  // chat history, built up over the film
  const NN = { kind: 'voice', from: 'नानाजी', ini: 'न', color: '#f0a050' };
  const hist = [
    { kind: 'voice', ...NN, dur: '0:05', time: 'मंगल 8:02 PM', seed: 2 },
    { kind: 'text', mine: true, text: 'जी नानाजी, खा लिया' },
    { kind: 'voice', ...NN, dur: '0:03', time: 'बुध 8:10 PM', seed: 3 },
    { kind: 'text', mine: true, text: 'हाँ नानाजी' },
  ];
  const note1 = (p) => ({ ...NN, dur: '0:04', time: '9:41 PM', seed: 7, prog: p });
  const note2 = (p) => ({ ...NN, dur: '0:07', time: '3:10 AM', seed: 11, prog: p });
  const note3 = (p, hi = 0) => ({ kind: 'voice', from: 'मामा', ini: 'म', color: '#7ad0a0', dur: '0:03', time: '3:10 AM', seed: 13, prog: p, hiTime: hi });
  const phoneShot = (start, st, o = {}) => ({
    start, capY: 1650, grade: o.grade || ['#3050b0', 0.12], vig: 0.85, lead: o.lead,
    draw(ctx, env) {
      const cam = camPush(env, o.z0 ?? 1.0, o.z1 ?? 1.1, 0, 0, o.y0 ?? 0, o.y1 ?? -30);
      const s = typeof st === 'function' ? st(env) : st;
      composeLayers(ctx, [
        { z: 3, blur: 16, ...(o.bg || coldRoom) },
        { z: 2.2, blur: 10, draw: (x) => { if (o.face) drawCharacter(x, o.face(env), 560, 1500, 2.6); } },
        { z: 1, draw: (x) => { glow(x, 540, 760, 620, '120,160,255', 0.16); heldPhone(x, 540, 760, 1.18, s, o.skin || SKIN.light); } },
        { z: 0.6, blur: 9, draw: (x) => { x.fillStyle = 'rgba(10,14,30,0.85)'; ellipse(x, 1120, 1700, 260, 420); x.fill(); } },
      ], cam, env.t);
      bluePost(ctx, env, 0.15);
    },
  });

  const shots = [
    { // N1 the garlanded photo, diya, incense: tehravi night
      start: 0, grade: ['#ff9a40', 0.06], vig: 0.82,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.2, 0, 0, 40, -40);
        composeLayers(ctx, [
          { z: 2.2, ...shrineWall },
          { z: 1.4, draw: (x) => { diya(x, 400, 1290, 1.6, env.t); diya(x, 680, 1290, 1.6, env.t + 1); x.strokeStyle = 'rgba(230,220,200,0.35)'; x.lineWidth = 4; for (let k = 0; k < 2; k++) { x.beginPath(); x.moveTo(540 + k * 20, 1280); for (let j = 1; j < 14; j++) x.lineTo(540 + k * 20 + Math.sin(env.t * 1.3 + j * 0.6 + k) * 22 * j / 6, 1280 - j * 50); x.stroke(); } } },
          { z: 0.55, blur: 10, draw: (x) => marigoldGarland(x, [[-120, 1650], [540, 1820], [1200, 1650]], 36, 9) },
        ], cam, env.t);
        amberPost(ctx, env);
      },
    },
    phoneShot(word('h1', 5), (env) => ({ items: [...hist, note1(0)], pop: clamp((env.t - word('h1', 9)) / 0.35) }), { bg: amberRoom, grade: ['#ff9a40', 0.05], lead: 0.1, z0: 1.12, z1: 1.0 }),
    { // N3 nanaji's almirah, locked
      start: 'n1', grade: ['#2040a0', 0.15],
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.18, -30, 20, 0, -40);
        composeLayers(ctx, [
          { z: 2.6, ...coldRoom },
          { z: 1.2, draw: (x) => { almirah(x, 470, 1060, 1.0); x.fillStyle = 'rgba(0,0,0,0.35)'; ellipse(x, 470, 1720, 330, 40); x.fill(); } },
          { z: 1.19, draw: (x) => { lightShaft(x, { x0: 850, y0: 300, x1a: 300, x1b: 700, y1: 1800, color: '170,200,255', alpha: 0.12, t: env.t }); } },
          { z: 0.55, blur: 9, draw: (x) => { x.fillStyle = '#0a0e20'; x.fillRect(-300, -300, 220, H + 600); rrect(x, 900, 1500, 400, 600, 30); x.fill(); } },
        ], cam, env.t);
        bluePost(ctx, env);
      },
    },
    { // N3b inside the almirah: his switched-off phone among folded kurtas and his glasses case
      start: word('n1', 9), lead: 0.15, grade: ['#2040a0', 0.18], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.05, 1.2, 0, 0, 0, 0);
        composeLayers(ctx, [
          { z: 2, draw: (x) => { x.fillStyle = '#1c2436'; x.fillRect(-300, -300, W + 600, H + 600); for (const y of [560, 1260]) { x.fillStyle = '#4a5664'; x.fillRect(-300, y, W + 600, 26); } for (let i = 0; i < 3; i++) { rrect(x, 80 + i * 40, 380 - i * 60, 420, 180, 14); fillStroke(x, ['#e8e2d2', '#d8d2c2', '#cfc8b6'][i], OUT, 5); } } },
          { z: 1.2, draw: (x) => { x.save(); x.translate(560, 1120); x.rotate(-1.35); phone(x, 0, 0, 0.42, { off: true }); x.restore(); rrect(x, 770, 1150, 220, 80, 36); fillStroke(x, '#5a2a1a', OUT, 5); } },
          { z: 1.1, draw: (x) => { glow(x, 560, 1120, 520, '160,190,255', 0.2); } },
          { z: 0.55, blur: 12, draw: (x) => { x.fillStyle = '#5c6c78'; x.fillRect(-300, -300, 330, H + 600); x.fillRect(880, -300, 500, H + 600); rrect(x, 940, 800, 40, 160, 10); x.fillStyle = '#c8ccd2'; x.fill(); } },
        ], cam, env.t);
        bluePost(ctx, env, 0.18);
      },
    },
    { // N4 pinky listens, phone light on her face
      start: 'o1', lead: 0.25, grade: ['#3050b0', 0.12],
      draw(ctx, env) {
        const cam = camPush(env, 1.02, 1.16, 0, 0, 0, -30);
        const wide = smooth((env.t - word('o1', 4)) / 0.25);
        composeLayers(ctx, [
          { z: 3, blur: 14, ...amberRoom },
          { z: 1, draw: (x) => { drawCharacter(x, pinky({ eyes: { size: 1 + 0.15 * wide, iris: 17 - 5 * wide, lookY: 0.4 }, brows: wide > 0.5 ? 'raised' : 'neutral', mouth: wide > 0.5 ? 'open' : 'neutral', mouthOpen: 0.25 * wide, lightDir: 1 }), 540, 760, 3.0); glow(x, 540, 900, 420, '120,160,255', 0.22); } },
          { z: 0.6, blur: 8, draw: (x) => { x.save(); x.translate(560, 1760); x.rotate(0.15); phone(x, 0, 0, 0.9, { items: [note1(prog('o1', env.t))] }); x.restore(); } },
        ], cam, env.t);
        amberPost(ctx, env);
      },
    },
    { // N5 flashback: nanaji alive in his armchair, recording a note
      start: 'n2', grade: ['#c08040', 0.22], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.14, 0, 0, 0, -30);
        const m = 0.3 + 0.4 * Math.abs(Math.sin(env.t * 6));
        composeLayers(ctx, [
          { z: 2.4, blur: 4, ...amberRoom },
          { z: 1.4, draw: (x) => armchair(x, 540, 1300, 1.25) },
          { z: 1.2, draw: (x) => { drawCharacter(x, nanaji({ mouth: 'talk', mouthOpen: m * 0.5, eyes: { lids: 0.35, lookX: 0.3, lookY: 0.5 } }), 540, 820, 2.0); x.save(); x.translate(780, 1080); x.rotate(-0.4); phone(x, 0, 0, 0.42, { rec: env.t, items: [] }); x.restore(); drawHand(x, 760, 1180, 1.4, { skin: SKIN.old, pose: 'fist' }); } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = 'rgba(40,20,8,0.85)'; rrect(x, -200, 1550, 600, 600, 60); x.fill(); } },
        ], cam, env.t);
        amberPost(ctx, env);
        ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(200,160,110,0.25)'; ctx.fillRect(0, 0, W, H); ctx.restore();
      },
    },
    phoneShot(word('n2', 9), (env) => ({ items: [...hist, note1(1), { kind: 'text', mine: true, text: 'खा लिया नानाजी' }], scroll: lerp(-60, 60, env.p) }), { bg: amberRoom, grade: ['#ff9a40', 0.05], lead: 0.1 }),
    { // N7 mama, angry, in the aangan
      start: 'n3', grade: ['#2a48a0', 0.12],
      draw(ctx, env) {
        const cam = camPush(env, 1.04, 1.14, 20, -20, 0, -20);
        const m = 0;
        composeLayers(ctx, [
          { z: 4, ...aanganFar }, { z: 2.2, blur: 5, ...aanganMid }, { z: 2.1, blur: 3, ...stoneFloor },
          { z: 1.6, blur: 6, draw: (x) => drawCharacter(x, nani({ eyes: { lids: 0.4, lookX: 0.5 } }), 230, 1080, 1.3) },
          { z: 1, draw: (x) => { drawCharacter(x, mama({ mouth: 'frown', brows: 'angry', eyes: { lids: 0.25, lookX: -0.3 } }), 600, 760, 2.7); x.save(); x.translate(900, 1420); x.rotate(-0.3); phone(x, 0, 0, 0.38, { items: [note1(1)] }); x.restore(); drawHand(x, 900, 1520, 1.6, { skin: SKIN.brown, pose: 'fist' }); } },
          { z: 0.55, blur: 9, draw: (x) => { x.fillStyle = '#0c1022'; rrect(x, -150, 1300, 320, 900, 60); x.fill(); } },
        ], cam, env.t);
        bluePost(ctx, env);
      },
    },
    phoneShot(word('n3', 11), (env) => ({ items: [...hist.slice(2), note1(1), { kind: 'sys', text: 'मामा ने नानाजी को हटाया' }], pop: clamp((env.t - word('n3', 16)) / 0.3) }), { lead: 0.1, skin: SKIN.brown }),
    { // N9 wall clock ticks to 3:10, cold blue room
      start: 'n4', grade: ['#2040a0', 0.18], vig: 0.88,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.3, 0, 0, 40, -80);
        const mins = env.t < word('n4', 4) ? 9 : 10;
        composeLayers(ctx, [
          { z: 2.4, ...coldRoom },
          { z: 1.3, draw: (x) => { wallClock(x, 540, 760, 230, 3, mins, { seconds: env.t < word('n4', 4) ? 50 + (env.t - L.n4.start_s) * 3 : (env.t - word('n4', 4)) }); } },
          { z: 1.29, draw: (x) => { x.fillStyle = 'rgba(10,14,30,0.35)'; for (let i = 0; i < 4; i++) poly(x, [[200 + i * 150, 300], [260 + i * 150, 300], [140 + i * 190, 1900], [60 + i * 190, 1900]]), x.fill(); } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = '#080c1c'; rrect(x, -200, 1450, 700, 700, 80); x.fill(); } },
        ], cam, env.t);
        bluePost(ctx, env);
      },
    },
    phoneShot(word('n4', 7), (env) => ({ items: [...hist.slice(2), note1(1), { kind: 'sys', text: 'मामा ने नानाजी को हटाया' }, { kind: 'sys', text: 'नानाजी ग्रुप में शामिल हुए  3:10 AM', alert: true }], pop: clamp((env.t - word('n4', 7)) / 0.35) }), { lead: 0.1, face: () => pinky({ eyes: { size: 1.15, iris: 12, lookY: -0.5 }, brows: 'raised', mouth: 'open', mouthOpen: 0.2 }), grade: ['#2a48b0', 0.16] }),
    { // N11 flashback still life: his bedside at 3:10, medicine strip, glass of water, his hand hanging off the bed
      start: 'n5', grade: ['#3050a0', 0.2], vig: 0.9,
      draw(ctx, env) {
        const cam = P.still_drift ? (() => { const q = 0.6 * env.p + 0.4 * easeInOut(env.p); return { x: lerp(-20, 20, q), y: lerp(0, -30, q), zoom: lerp(1.02, 1.2, q), shakeX: env.shakeX, shakeY: env.shakeY }; })() : camPush(env, 1.02, 1.2, -20, 20, 0, -30); // still_drift: part-linear push so the long still life never freezes before the cut
        composeLayers(ctx, [
          { z: 2.6, blur: 6, ...coldRoom },
          { z: 1.5, draw: (x) => { x.translate(-40, -120); x.scale(1.15, 1.15);
            rrect(x, -260, 1020, 860, 900, 20); fillStroke(x, '#4a2c18', OUT, 6); // bed frame
            rrect(x, -240, 960, 820, 140, 40); fillStroke(x, '#e8e4da', OUT, 5); // mattress + sheet
            rrect(x, -200, 860, 360, 150, 60); fillStroke(x, '#f2eee4', OUT, 5); // pillow
            x.beginPath(); x.moveTo(100, 990); x.quadraticCurveTo(300, 930, 560, 980); x.lineTo(600, 1160); x.quadraticCurveTo(300, 1200, 60, 1150); x.closePath(); fillStroke(x, '#3a5a9a', OUT, 5); // quilt
            x.fillStyle = 'rgba(255,255,255,0.18)'; for (let k = 0; k < 8; k++) { ellipse(x, 150 + k * 55, 1040 + (k % 2) * 40, 10, 10); x.fill(); }
            rrect(x, 470, 1050, 90, 260, 40); fillStroke(x, '#efe8d8', OUT, 5); // sleeve hanging off the bed
            drawHand(x, 515, 1350, 1.3, { skin: '#b0a49a', rot: Math.PI, pose: 'open' }); } },
          { z: 1.15, draw: (x) => { x.translate(120, 0); rrect(x, 600, 1180, 460, 60, 10); fillStroke(x, '#5a3218', OUT, 6); x.fillStyle = '#4a2a14'; x.fillRect(620, 1240, 420, 520); blister(x, 760, 1140, 0.55, { rot: 0.1 }); rrect(x, 900, 990, 90, 170, 12); fillStroke(x, 'rgba(200,220,255,0.35)', OUT, 4); x.fillStyle = 'rgba(160,200,255,0.3)'; x.fillRect(906, 1060, 78, 96); wallClock(x, 850, 600, 120, 3, 10); } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = '#080c1c'; rrect(x, 840, 1500, 500, 700, 80); x.fill(); } },
        ], cam, env.t);
        bluePost(ctx, env);
      },
    },
    { // N12 second note plays: pinky CU in bed, phone light
      start: 'o2', lead: 0.3, grade: ['#2a48b0', 0.15],
      draw(ctx, env) {
        const cam = camPush(env, 1.04, 1.22, 0, 0, 0, -40);
        composeLayers(ctx, [
          { z: 3, blur: 14, ...coldRoom },
          { z: 1, draw: (x) => { drawCharacter(x, pinky({ clothes: '#5a6a9a', eyes: { size: 1.12, iris: 13, lookY: 0.5 }, brows: 'worried', mouth: 'open', mouthOpen: 0.12, lightDir: 1 }), 540, 760, 3.0); glow(x, 540, 1250, 420, '120,160,255', 0.16); } },
          { z: 0.6, blur: 8, draw: (x) => { x.save(); x.translate(540, 1780); phone(x, 0, 0, 0.9, { items: [note2(prog('o2', env.t))] }); x.restore(); } },
        ], cam, env.t);
        bluePost(ctx, env, 0.18);
      },
    },
    { // N12b ECU the medicine strip, rack focus
      start: word('o2', 2), lead: 0.1, grade: ['#2a48b0', 0.18], vig: 0.92,
      draw(ctx, env) {
        const cam = camPush(env, 1.15, 1.35, 0, 0, 0, 0);
        const f = smooth(env.lt / 0.8);
        composeLayers(ctx, [
          { z: 2.2, blur: 14, draw: (x) => { x.fillStyle = '#2a1a10'; x.fillRect(-300, -300, W + 600, H + 600); wallClock(x, 820, 500, 150, 3, 10); } },
          { z: 1, blur: lerp(8, 0, f), draw: (x) => { x.fillStyle = '#5a3218'; x.fillRect(-300, 1000, W + 600, 1200); blister(x, 540, 1000, 1.9, { rot: -0.08 }); } },
          { z: 0.55, blur: 10, draw: (x) => { rrect(x, 760, 1300, 260, 600, 30); fillStroke(x, 'rgba(200,220,255,0.3)', OUT, 4); } },
        ], cam, env.t);
        bluePost(ctx, env, 0.12);
      },
    },
    phoneShot(word('o2', 5), (env) => ({ items: [...hist.slice(2), note1(1), { kind: 'sys', text: 'नानाजी ग्रुप में शामिल हुए  3:10 AM', alert: true }, note2(prog('o2', env.t))] }), { lead: 0.1, z0: 1.05, z1: 1.25, y1: -60 }),
    { // N13 the family at 3 am, every head turns to nani
      start: 'n6', grade: ['#60a080', 0.08],
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.12, 0, 0, 0, -20);
        const turn = smooth((env.t - word('n6', 1)) / 0.4);
        composeLayers(ctx, [
          { z: 2.6, blur: 4, ...greyRoom },
          { z: 1.3, draw: (x) => drawCharacter(x, nani({ eyes: { lids: 0.35, lookY: 0.6 }, mouth: 'neutral' }), 540, 900, 1.9) },
          { z: 1.0, draw: (x) => { drawCharacter(x, mama({ headRot: 0.12 * turn, eyes: { lids: 0.2, lookX: 0.9 * turn }, brows: 'worried' }), 160, 1080, 2.2); drawCharacter(x, pinky({ clothes: '#5a6a9a', headRot: -0.12 * turn, eyes: { lookX: -0.9 * turn }, brows: 'worried' }), 930, 1100, 2.2); } },
          { z: 0.6, blur: 9, draw: (x) => { x.fillStyle = 'rgba(20,26,24,0.9)'; rrect(x, -100, 1650, 1300, 500, 40); x.fill(); } },
        ], cam, env.t);
        greyPost(ctx, env);
      },
    },
    { // N14 nani CU: silent, then her eyes slide to mama
      start: 'n7', grade: ['#60a080', 0.08],
      draw(ctx, env) {
        const cam = camPush(env, 1.05, 1.2, 0, 0, 0, -30);
        const sl = smooth((env.t - word('n7', 3)) / 0.5);
        composeLayers(ctx, [
          { z: 3, blur: 14, ...greyRoom },
          { z: 1, draw: (x) => { drawCharacter(x, nani({ life: 0.4, eyes: { lids: 0.4, lookX: -0.9 * sl, lookY: 0.1, fixed: sl > 0.05, open: 1 }, brows: 'neutral', mouth: 'frown' }), 540, 760, 3.0); } },
          { z: 0.6, blur: 9, draw: (x) => drawCharacter(x, mama({ life: 0 }), -60, 1300, 2.6) },
        ], cam, env.t);
        greyPost(ctx, env);
      },
    },
    { // N15 mama CU, sweating, eyes dart
      start: word('n7', 4), lead: 0.1, grade: ['#60a080', 0.1],
      draw(ctx, env) {
        const cam = camPush(env, 1.1, 1.28, 0, 0, 0, -30);
        composeLayers(ctx, [
          { z: 3, blur: 14, ...greyRoom },
          { z: 1, draw: (x) => drawCharacter(x, mama({ brows: 'worried', sweat: [[-80, -60, 1], [70, -30, 0.8]], eyes: { lids: 0.1, iris: 14 }, mouth: 'frown' }), 540, 760, 3.0) },
          { z: 0.6, blur: 9, draw: (x) => { x.save(); x.translate(1000, 1350); x.scale(-1, 1); drawCharacter(x, nani({ life: 0 }), 0, 0, 2.6); x.restore(); } },
        ], cam, env.t);
        greyPost(ctx, env);
      },
    },
    { // N16 mama pulls nanaji's phone out of the almirah
      start: 'n8', grade: ['#2040a0', 0.16],
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.12, 40, -20, 0, -20);
        const pull = smooth((env.t - word('n8', 8)) / 0.8);
        composeLayers(ctx, [
          { z: 2.6, ...coldRoom },
          { z: 1.5, draw: (x) => almirah(x, 330, 1060, 1.0) },
          { z: 1.1, draw: (x) => { drawCharacter(x, mama({ headRot: -0.2, eyes: { lids: 0.2, lookX: -0.6 }, brows: 'angry', mouth: 'frown' }), 760, 900, 2.4); x.save(); x.translate(lerp(480, 640, pull), lerp(1060, 1120, pull)); x.rotate(-1.2); phone(x, 0, 0, 0.3, { off: true }); x.restore(); drawHand(x, lerp(480, 640, pull), lerp(1110, 1170, pull), 1.4, { skin: SKIN.brown, pose: 'fist' }); } },
          { z: 0.6, blur: 9, draw: (x) => { x.fillStyle = '#080c1c'; rrect(x, 860, 1400, 500, 800, 80); x.fill(); } },
        ], cam, env.t);
        bluePost(ctx, env);
      },
    },
    { // N16b low angle in the aangan: the phone smashes on the stone
      start: word('n8', 10), lead: 0.1, grade: ['#2040a0', 0.16],
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.1, 0, 0, 0, 20);
        const tHit = word('n8', 13) + 0.2;
        const fall = clamp((env.t - (tHit - 0.45)) / 0.45), after = Math.max(0, env.t - tHit);
        composeLayers(ctx, [
          { z: 4, ...aanganFar }, { z: 2.0, blur: 3, ...aanganMid },
          { z: 1.6, draw: (x) => { x.save(); x.translate(0, 300); x.drawImage(stoneFloor.canvas, stoneFloor.ox, stoneFloor.oy); x.restore(); } },
          { z: 1.0, draw: (x) => {
            if (after <= 0) { x.save(); x.translate(540, lerp(-200, 1540, fall * fall)); x.rotate(fall * 5); phone(x, 0, 0, 0.42, { off: true }); x.restore(); }
            else { x.save(); x.translate(540, 1560); x.rotate(0.15); x.scale(1, 0.45); phone(x, 0, 0, 0.44, { off: true }); x.restore(); x.strokeStyle = '#e8f0ff'; x.lineWidth = 4; for (let k = 0; k < 7; k++) { x.beginPath(); x.moveTo(540, 1560); x.lineTo(540 + Math.cos(k) * 150, 1560 + Math.sin(k * 2.1) * 60); x.stroke(); } const r = mulberry32(4); for (let k = 0; k < 14; k++) { const a = r() * Math.PI * 2, v = 300 + r() * 500; const px = 540 + Math.cos(a) * v * Math.min(after, 0.6), py = 1560 - 500 * Math.min(after, 0.6) + 900 * Math.min(after, 0.6) ** 2 + Math.sin(a) * 40; poly(x, [[px, py], [px + 20, py + 6], [px + 8, py + 22]]); fillStroke(x, '#1a1a24', '#9ab0e0', 2); } }
          } },
          { z: 0.55, blur: 10, draw: (x) => { x.fillStyle = '#0c1022'; for (let k = 0; k < 5; k++) { ellipse(x, 100 + k * 220, 1940, 140, 120); x.fill(); } } },
        ], cam, env.t);
        bluePost(ctx, env, 0.3);
      },
    },
    { // N17 third night: the clock again, faster push, red cast
      start: 'n9', grade: ['#6030a0', 0.18], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.1, 1.5, 0, 0, 0, -120);
        composeLayers(ctx, [
          { z: 2.4, ...coldRoom },
          { z: 1.3, draw: (x) => wallClock(x, 540, 760, 230, 3, 10, { seconds: (env.t - L.n9.start_s) * 1 }) },
          { z: 1.29, draw: (x) => { x.fillStyle = 'rgba(10,14,30,0.35)'; for (let i = 0; i < 4; i++) poly(x, [[200 + i * 150, 300], [260 + i * 150, 300], [140 + i * 190, 1900], [60 + i * 190, 1900]]), x.fill(); } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = '#080c1c'; rrect(x, 600, 1450, 700, 700, 80); x.fill(); } },
        ], cam, env.t);
        bluePost(ctx, env);
      },
    },
    phoneShot(word('n9', 13), (env) => ({ items: [note1(1), { kind: 'sys', text: 'नानाजी ग्रुप में शामिल हुए  3:10 AM', alert: true }, note2(1), note3(0)], pop: clamp((env.t - word('n9', 15)) / 0.35) }), { lead: 0.1, grade: ['#5030a0', 0.14] }),
    { // N18 pinky CU as mama's voice plays
      start: 'm1', lead: 0.3, grade: ['#3a3ab0', 0.16], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.08, 1.35, 0, 0, 0, -40);
        composeLayers(ctx, [
          { z: 3, blur: 14, ...coldRoom },
          { z: 1, draw: (x) => { drawCharacter(x, pinky({ clothes: '#5a6a9a', eyes: { mode: 'scared', size: 1.2, iris: 10, lookY: 0.5 }, brows: 'raised', mouth: 'open', mouthOpen: 0.35, lightDir: 1 }), 540, 760, 3.2); glow(x, 540, 1250, 420, '120,160,255', 0.16); } },
          { z: 0.6, blur: 8, draw: (x) => { x.save(); x.translate(540, 1800); phone(x, 0, 0, 0.9, { items: [note3(prog('m1', env.t))] }); x.restore(); } },
        ], cam, env.t);
        bluePost(ctx, env, 0.18);
      },
    },
    { // N19 morning: mama in nanaji's armchair, under his photo
      start: 'n10', lead: 0.2, grade: ['#a0b0c0', 0.1], vig: 0.8,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.15, 0, 0, 0, -40);
        composeLayers(ctx, [
          { z: 2.6, ...morningRoom },
          { z: 1.5, draw: (x) => armchair(x, 540, 1340, 1.25) },
          { z: 1.3, draw: (x) => { drawCharacter(x, mama({ life: 0, skin: '#a89484', eyes: { lids: 0.05, iris: 11, lookX: 0, lookY: -0.1, fixed: true, open: 1 }, mouth: 'open', mouthOpen: 0.1, brows: 'neutral', headRot: -0.08 }), 540, 860, 2.0); } },
          { z: 1.29, draw: (x) => lightShaft(x, { x0: 220, y0: 260, x1a: 300, x1b: 900, y1: 1900, color: '230,240,255', alpha: 0.16, t: env.t }) },
          { z: 0.55, blur: 10, draw: (x) => { x.fillStyle = '#2a2e36'; rrect(x, 840, 1300, 500, 900, 60); x.fill(); } },
        ], cam, env.t);
        fog(ctx, env.t, { color: '220,230,245', alpha: 0.1, y: 1100, n: 5 }); dust(ctx, env.t, { n: 50, seed: 2, color: '240,245,255', alpha: 0.45, bokeh: true });
      },
    },
    { // N19b his open eyes
      start: word('n10', 7), lead: 0.05, grade: ['#a0b0c0', 0.12], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.2, 1.4, 0, 0, -60, -90);
        composeLayers(ctx, [
          { z: 2.4, blur: 12, ...morningRoom },
          { z: 1.6, blur: 5, draw: (x) => armchair(x, 540, 1500, 2.0) },
          { z: 1, draw: (x) => drawCharacter(x, mama({ life: 0, skin: '#a89484', bags: true, eyes: { lids: 0.05, iris: 10, sclera: '#eef0f2', lookX: 0, lookY: -0.1, fixed: true, open: 1 }, mouth: 'open', mouthOpen: 0.12, brows: 'neutral' }), 540, 860, 3.6) },
        ], cam, env.t);
        dust(ctx, env.t, { n: 30, seed: 2, color: '240,245,255', alpha: 0.4, bokeh: true });
      },
    },
    { // N19c his hand on the armrest, phone still on, mama's note at 3:10
      start: word('n10', 9), lead: 0.05, capY: 1650, grade: ['#a0b0c0', 0.1], vig: 0.85,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.08, 0, 0, 0, -20);
        const hi = smooth((env.t - word('n11', 5)) / 0.4);
        composeLayers(ctx, [
          { z: 2.4, blur: 14, ...morningRoom },
          { z: 1.6, blur: 4, draw: (x) => { rrect(x, -100, 1250, 600, 200, 30); fillStroke(x, '#5a2e14', OUT, 6); } },
          { z: 1, draw: (x) => { heldPhone(x, 650, 760, 0.98, { items: [note1(1), { kind: 'sys', text: 'नानाजी ग्रुप में शामिल हुए  3:10 AM', alert: true }, note2(1), note3(1, hi)] }, '#a89484'); } },
          { z: 0.85, draw: (x) => { // the doctor's slip slides in beside the phone: time of death 2:30
            const sl = easeOut(clamp((env.t - word('n11', 0)) / 0.6)); if (sl <= 0) return;
            x.save(); x.translate(lerp(-260, 215, sl), 1180); x.rotate(-0.07);
            x.fillStyle = 'rgba(0,0,0,0.25)'; rrect(x, -165, -175, 340, 370, 8); x.fill();
            rrect(x, -175, -185, 340, 370, 8); fillStroke(x, '#f4efe2', OUT, 5);
            x.fillStyle = '#c8d2e0'; for (let k = 0; k < 4; k++) x.fillRect(-150, 60 + k * 30, 220 - k * 40, 6);
            txt(x, 'मृत्यु का समय', -5, -130, 34, '#3a3a4a', 'center');
            x.strokeStyle = '#9aa4b4'; x.lineWidth = 3; x.beginPath(); x.moveTo(-150, -100); x.lineTo(140, -100); x.stroke();
            txt(x, 'रात 2:30', -5, -30, 64, '#1a1a2a', 'center');
            if (hi > 0) { ellipse(x, -5, -30, 150, 54); x.strokeStyle = `rgba(220,40,40,${hi})`; x.lineWidth = 7; x.stroke(); }
            x.restore(); } },
          { z: 0.6, blur: 9, draw: (x) => { x.fillStyle = 'rgba(40,44,52,0.85)'; ellipse(x, -60, 1700, 300, 400); x.fill(); } },
        ], cam, env.t);
        dust(ctx, env.t, { n: 26, seed: 4, color: '240,245,255', alpha: 0.35, bokeh: true });
      },
    },
    { // N21 the phone in his dead hand lights up: nanaji is recording. Rack focus to the photo.
      start: 'o3', lead: 0.3, grade: ['#5060a0', 0.16], vig: 0.92,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.18, 0, 0, 0, -60);
        const rack = smooth((env.t - (L.o3.start_s + 0.4)) / 0.8);
        const look = smooth((env.t - (END + 0.2)) / 0.25);
        composeLayers(ctx, [
          { z: 2.2, blur: lerp(14, 0, rack), draw: (x) => { x.drawImage(morningRoom.canvas, morningRoom.ox, morningRoom.oy); x.fillStyle = 'rgba(20,24,40,0.45)'; x.fillRect(-300, -300, W + 600, H + 600); photoNanaji(x, 720, 560, 1.05, { look: -0.6 * look, lids: lerp(0.2, 0, look), smile: look < 0.5 }); } },
          { z: 1, blur: P.sharp_phone ? 0 : lerp(0, 10, rack), draw: (x) => { x.save(); x.translate(470, 1330); x.rotate(0.2); heldPhone(x, 0, 0, 0.75, { rec: env.t, items: [note2(1), note3(1)] }, '#a89484'); x.restore(); glow(x, 470, 1300, 380, '255,90,80', 0.12 + 0.08 * Math.sin(env.t * 9)); } },
          { z: 0.55, blur: 10, draw: (x) => { x.fillStyle = '#1a1c24'; rrect(x, 820, 1500, 500, 700, 60); x.fill(); } },
        ], cam, env.t);
        dust(ctx, env.t, { n: 22, seed: 6, color: '220,230,255', alpha: 0.3 });
      },
    },
  ];

  const SPEC = {
    duration: END + 2.6,
    shots,
    capY: 1270,
    keywords: { h1: ['तेरहवीं', 'वॉइस'], n1: ['बंद', 'स्विच'], o1: ['पिंकी...'], n2: ['पिंकी'], n3: ['हटा'], n4: ['तीन', 'दस'], n5: ['गुज़रे'], o2: ['दवाई', 'बदली'], n6: ['नानी'], n7: ['मामा'], n8: ['तोड़'], n9: ['मामा'], m1: ['बदली'], n10: ['कुर्सी', 'खुली।'], n11: ['ढाई'], o3: ['पिंकी...'] },
    hits: [
      { at: word('n4', 7), amt: 0.6, len: 0.7 },
      { at: L.o2.start_s, amt: 0.5, len: 0.6 },
      { at: word('n8', 13) + 0.2, amt: 1, len: 0.9 },
      { at: word('n9', 15), amt: 0.7, len: 0.7 },
      { at: L.m1.start_s, amt: 1, len: 1.0 },
      { at: word('n11', 5), amt: 0.6, len: 0.7 },
      { at: L.o3.start_s, amt: 0.7, len: 0.8 },
      { at: END + 0.25, amt: 1, len: 1.0 },
    ],
  };
  { // lights-off night grade on every shot (Love, Dec 11); day/dawn shots get a milder version
    const scares = (SPEC.hits || []).filter((h) => h.amt >= 0.5).map((h) => h.at);
    const PIN={pow:2.0,gain:2.1,side:{dir:'left',k:0.72,reach:0.7}}; const CLK={pow:2.0,gain:1.8};
    const PER = {3:PIN,4:PIN,12:PIN,13:PIN,22:PIN,9:CLK,20:{pow:1.8,gain:1.9},11:{side:{dir:'left',k:0.6}},16:{side:{dir:'right',k:0.55}},17:{side:{dir:'left',k:0.55}},23:{amb:0.34,pow:1.1,gain:1.5,tint:[0.9,0.94,1.0],vig:0.7},24:{amb:0.3,pow:1.1,gain:1.5,tint:[0.9,0.94,1.0],vig:0.75},25:{amb:0.3,pow:1.1,gain:1.5,tint:[0.9,0.94,1.0],vig:0.75},26:{amb:0.2,pow:1.3}};
    SPEC.nightDefaults = SPEC.shots.map((s, i) => ({ scares, amb: 0.15, gain: 2.3, ...(PER[i] || {}) }));  // index.mjs applies them under the plan's light
  }
  return SPEC;
}
