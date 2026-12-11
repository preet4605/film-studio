// Saas ki choti: shot list (anchored to script line ids).
import { W, H, composeLayers, cached, dust, fog, lightShaft, glow, wash, ellipse, rrect, poly, fillStroke, radial, linear, lerp, smooth, easeInOut, easeOut, clamp, noise1, talkAmt, blink, mulberry32 } from '../kit/core.mjs';
import { drawCharacter, drawHead, drawHand, drawSilhouette, SKIN } from '../kit/chars.mjs';
import { lamp, keep, lightPost } from '../kit/light.mjs';
import { nightSky, rooftops, amberWall, tileFloor, lantern, framedPicture, devText, marigoldGarland, diya } from '../kit/sets.mjs';

const OUT = '#24150c';

export default function spec(tl) {
  const say = (id, t) => talkAmt(tl, id, t);
  const word = (id, i) => tl.words.filter((w) => w.line_id === id)[i].start_s;
  const L = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
  const END = L.x2.end_s;

  // ---------- characters ----------
  const saas = (o = {}) => ({ hair: 'bun_white', skin: SKIN.old, clothes: '#7a2a2a', type: 'saree', pallu: '#5a1a1a', border: '#c89a3a', glasses: '#3a2614', bindi: true, bags: true, blush: false, brows: 'neutral', browColor: '#d8d4cc', eyes: { lids: 0.25 }, mouth: 'neutral', ...o });
  const meera = (o = {}) => ({ hair: 'braid', skin: SKIN.light, clothes: '#b8202a', type: 'saree', pallu: '#d43a2a', border: '#e8b840', sindoor: true, bindi: true, blush: true, eyes: { lookX: 0, lookY: 0 }, brows: 'neutral', mouth: 'smile', ...o });
  const rahul = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#e8dcc0', mustache: 'thin', mustacheColor: '#24160c', eyes: { mode: 'closed' }, mouth: 'open', mouthOpen: 0.3, ...o });

  // ---------- props ----------
  function braid(x, x0, y0, len, ang = 0, w = 34, { color = '#1d120c', tie = '#d0141a', cut = false } = {}) {
    x.save(); x.translate(x0, y0); x.rotate(ang);
    const n = Math.floor(len / (w * 0.9));
    for (let i = 0; i < n; i++) { const yy = i * w * 0.9, ww = w * (1 - i / n * 0.45); ellipse(x, (i % 2 ? 1 : -1) * ww * 0.18, yy, ww * 0.62, w * 0.62, (i % 2 ? 0.5 : -0.5)); fillStroke(x, color, OUT, 4); x.fillStyle = 'rgba(255,255,255,0.12)'; ellipse(x, (i % 2 ? 1 : -1) * ww * 0.18 - 6, yy - 6, ww * 0.25, 6, (i % 2 ? 0.5 : -0.5)); x.fill(); }
    const ty = n * w * 0.9;
    rrect(x, -w * 0.4, ty - 8, w * 0.8, 16, 6); fillStroke(x, tie, OUT, 3);
    x.strokeStyle = color; x.lineWidth = 5; for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(k * 4, ty + 6); x.lineTo(k * 7, ty + 46); x.stroke(); }
    if (cut) { x.fillStyle = color; ellipse(x, 0, -w * 0.4, w * 0.7, w * 0.4); x.fill(); x.strokeStyle = color; x.lineWidth = 3; for (let k = -4; k <= 4; k++) { x.beginPath(); x.moveTo(k * 5, -w * 0.5); x.lineTo(k * 7, -w * 0.5 - 14 - (k % 2) * 6); x.stroke(); } }
    x.restore();
  }
  function comb(x, cx, cy, s = 1, rot = 0) {
    x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s);
    rrect(x, -90, -24, 180, 34, 10); fillStroke(x, '#8a5a2a', OUT, 4);
    for (let i = 0; i < 16; i++) { rrect(x, -84 + i * 11, 6, 6, 46, 3); fillStroke(x, '#8a5a2a', OUT, 2); }
    x.fillStyle = 'rgba(255,255,255,0.25)'; rrect(x, -80, -18, 160, 6, 3); x.fill();
    x.restore();
  }
  function thali(x, cx, cy, s = 1, { eaten = false } = {}) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    ellipse(x, 0, 0, 150, 62); fillStroke(x, '#c9ccd2', OUT, 5); ellipse(x, 0, -4, 128, 50); x.fillStyle = '#dfe2e8'; x.fill();
    for (const [kx, ky, c] of [[-70, -14, '#e0a020'], [-10, -26, '#9a3a1a'], [56, -14, '#f0ead8']]) { ellipse(x, kx, ky, 30, 14); fillStroke(x, '#b8bcc4', OUT, 3); ellipse(x, kx, ky - 2, 24, 9); x.fillStyle = c; x.fill(); }
    ellipse(x, 10, 18, 70, 22); x.fillStyle = eaten ? '#c8a060' : '#e8c27a'; x.fill(); // roti
    if (eaten) { x.fillStyle = '#dfe2e8'; ellipse(x, 50, 22, 34, 18); x.fill(); x.fillStyle = '#f0ead8'; for (let i = 0; i < 9; i++) { ellipse(x, -60 + i * 14, 30 + (i % 3) * 4, 4, 3); x.fill(); } }
    x.restore();
  }
  function trunk(x, cx, cy, s = 1, open = 1) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    x.save(); x.translate(0, -300); x.scale(1, lerp(0.2, 1, open)); rrect(x, -330, -260, 660, 260, 18); fillStroke(x, '#466a7c', OUT, 6); x.fillStyle = '#c89a3a'; rrect(x, -300, -40, 600, 16, 4); x.fill(); x.restore(); // open lid above
    rrect(x, -340, -300, 680, 560, 22); fillStroke(x, '#3a5a6a', OUT, 7);
    x.fillStyle = '#c89a3a'; for (const bx of [-330, 310]) { rrect(x, bx, -300, 20, 560, 4); x.fill(); }
    rrect(x, -300, -260, 600, 480, 12); x.fillStyle = '#5a1418'; x.fill(); // red cloth lining
    x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 6; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(-290, -200 + i * 120); x.quadraticCurveTo(0, -240 + i * 120, 290, -190 + i * 120); x.stroke(); }
    x.restore();
  }
  function photoBride(x, cx, cy, s, c, { garland = true, scratched = false } = {}) {
    framedPicture(x, cx, cy, 200 * s, 250 * s, { inner: '#c8a070' });
    x.save(); x.beginPath(); x.rect(cx - 82 * s, cy - 105 * s, 164 * s, 210 * s); x.clip();
    x.translate(cx, cy + 10 * s); x.scale(0.62 * s, 0.62 * s); drawHead(x, c); x.restore();
    x.fillStyle = 'rgba(120,90,50,0.25)'; x.fillRect(cx - 82 * s, cy - 105 * s, 164 * s, 210 * s);
    if (garland) marigoldGarland(x, [[cx - 100 * s, cy + 40 * s], [cx, cy + 150 * s], [cx + 100 * s, cy + 40 * s]], 11 * s, 3);
  }
  const bride1 = meera({ hair: 'open_long', skin: '#c99a72', mouth: 'neutral', blush: false, sindoor: true, eyes: { lookX: 0.2 } });
  const bride2 = meera({ hair: 'open_long', skin: '#b98a62', mouth: 'neutral', blush: false, sindoor: true, mole: [40, 20] });
  // the same two women today: heads shaved, alive, locked upstairs
  const shaved1 = (o = {}) => ({ ...bride1, hair: 'shaved', sindoor: false, skin: '#b39478', bags: true, clothes: '#cfc6b4', pallu: '#b2a894', border: '#8a7e68', brows: 'neutral', eyes: { lids: 0.3, lookX: 0.2 }, mouth: 'neutral', ...o });
  const shaved2 = (o = {}) => ({ ...bride2, hair: 'shaved', sindoor: false, skin: '#a68a70', bags: true, clothes: '#c4bca8', pallu: '#a89e88', border: '#80745e', brows: 'neutral', eyes: { lids: 0.2 }, mouth: 'neutral', ...o });

  // ---------- sets ----------
  const haveliFar = cached('hvFar', (x) => { nightSky(x, { moonX: 260, moonY: 300 }); rooftops(x, { y: 1180, color: '#283a70', seed: 21, lit: 0.15 }); });
  const haveliMid = cached('hvMid', (x) => {
    x.fillStyle = '#3a4a80'; x.fillRect(160, 560, 760, 1100); // two-storey house
    x.fillStyle = '#2c3a68'; poly(x, [[120, 580], [540, 420], [960, 580]]); x.fill();
    x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(860, 560, 60, 1100);
    rrect(x, 150, 1000, 780, 30, 6); fillStroke(x, '#2a365e', OUT, 5); // balcony ledge
    for (const [wx, wy] of [[260, 1150], [640, 1150]]) { rrect(x, wx, wy, 180, 240, 8); fillStroke(x, '#f2b050', OUT, 6); x.fillStyle = 'rgba(90,40,10,0.5)'; x.fillRect(wx + 86, wy, 8, 240); }
    rrect(x, 430, 1380, 220, 280, 8); fillStroke(x, '#5a3a22', OUT, 6);
    rrect(x, 455, 660, 170, 230, 8); fillStroke(x, '#1a2030', OUT, 6); // upstairs window (dark)
    x.fillStyle = '#2a3460'; x.fillRect(-300, 1660, W + 600, 600);
  });
  const roomWall = cached('roomWall', (x) => {
    amberWall(x, { band: 520, top: '#b07040', bottom: '#6c4020' });
    x.fillStyle = '#5a3418'; for (let i = 0; i < 4; i++) x.fillRect(-300 + i * 420, -300, 60, 260); // ceiling beams
    framedPicture(x, 900, 760, 170, 210, { inner: '#c87a3a' });
  });
  const photosWall = cached('photosWall', (x) => {
    amberWall(x, { band: 640, top: '#a86a3c', bottom: '#6a3e20' });
    photoBride(x, 330, 820, 1.25, bride1); photoBride(x, 760, 820, 1.25, bride2);
  });
  const photosNamed = cached('photosNamed', (x) => {
    x.drawImage(photosWall.canvas, photosWall.ox, photosWall.oy);
    devText(x, 'सुनीता', 330, 1060, 54, '#f6e2b0'); devText(x, 'रेखा', 760, 1060, 54, '#f6e2b0');
  });
  function stairs(x, { lit = 1 } = {}) {
    x.fillStyle = '#3a2416'; x.fillRect(-300, -300, W + 600, H + 600);
    for (let i = 0; i < 12; i++) { const y = 1900 - i * 130, xo = 80 + i * 55; poly(x, [[xo - 300, y], [xo + 640, y], [xo + 700, y - 130], [xo - 240, y - 130]]); fillStroke(x, i % 2 ? '#7a4a28' : '#6c4022', OUT, 5); x.fillStyle = 'rgba(255,200,140,0.12)'; x.fillRect(xo - 300, y - 14, 940, 14); }
    rrect(x, 520, -80, 320, 520, 8); fillStroke(x, '#4a2c18', OUT, 6); // upstairs door
    rrect(x, 650, 220, 60, 80, 10); fillStroke(x, '#c8a040', OUT, 5); ellipse(x, 680, 205, 22, 26); x.lineWidth = 8; x.strokeStyle = '#c8a040'; x.stroke(); // padlock
  }
  const stairsC = cached('stairs', (x) => stairs(x));

  const camPush = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => ({ x: lerp(x0, x1, easeInOut(env.p)), y: lerp(y0, y1, easeInOut(env.p)), zoom: lerp(z0, z1, easeInOut(env.p)), shakeX: env.shakeX, shakeY: env.shakeY });
  const amberPost = (ctx, env, shaft = true) => {
    if (shaft) lightShaft(ctx, { x0: 860, y0: -40, x1a: 260, x1b: 760, y1: 1900, color: '255,200,130', alpha: 0.10, t: env.t, flicker: 0.3 });
    fog(ctx, env.t, { color: '255,190,120', alpha: 0.07, y: 1100, h: 900, n: 5, speed: 6 });
    dust(ctx, env.t, { n: 46, seed: 3, alpha: 0.4, bokeh: true });
  };
  const bluePost = (ctx, env) => { fog(ctx, env.t, { y: 1350, alpha: 0.25 }); dust(ctx, env.t, { n: 30, seed: 9, color: '200,220,255', alpha: 0.35 }); };
  const combStroke = (t) => { // comb travel 0..1 with strokes on the two "धीरे" words and after
    const starts = [word('n4', 6) - 0.2, word('n4', 8) - 0.2, word('n4', 9) - 0.2, word('n4', 9) + 1.2];
    let v = 0; for (const s of starts) { const d = (t - s) / 1.3; if (d >= 0 && d < 1) v = easeInOut(d); } return v;
  };

  // ---------- shared bed, seen from above (C5 geometry): whole room, both bodies under the quilt ----------
  function ghostHead(x, { m = 0, eyes = 1, hair = true, shaved = false, rim = 'rgba(130,155,215,0.55)' } = {}) {
    // Kispe-style entity: navy face, light rim, small white eyes, no cartoon teeth; mouth is a dark slit that opens to speak
    if (hair) { x.fillStyle = '#05040a'; x.beginPath(); x.moveTo(-120, -40); x.quadraticCurveTo(-170, 160, -150, 420); x.lineTo(150, 420); x.quadraticCurveTo(170, 160, 120, -40); x.quadraticCurveTo(0, -170, -120, -40); x.fill(); }
    for (const sd of [-1, 1]) { ellipse(x, sd * 108, 6, 18, 30); x.fillStyle = '#121a2e'; x.fill(); x.lineWidth = 4; x.strokeStyle = rim; x.stroke(); }
    ellipse(x, 0, 0, 108, 128); x.fillStyle = '#121a2e'; x.fill(); x.lineWidth = 5; x.strokeStyle = rim; x.stroke();
    if (shaved) { x.save(); ellipse(x, 0, 0, 104, 124); x.clip(); x.fillStyle = 'rgba(160,170,200,0.10)'; const r = mulberry32(7); for (let i = 0; i < 260; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); const px = Math.cos(a) * 100 * d, py = -60 + Math.sin(a) * 70 * d; if (py < -10) x.fillRect(px, py, 3, 3); } x.strokeStyle = 'rgba(150,40,40,0.55)'; x.lineWidth = 4; for (const [a, b, c, d] of [[-50, -80, -20, -92], [20, -96, 56, -84]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); } x.restore(); }
    else { x.fillStyle = '#05040a'; x.beginPath(); x.moveTo(-108, 10); x.quadraticCurveTo(-90, -120, 0, -128); x.quadraticCurveTo(90, -120, 108, 10); x.quadraticCurveTo(60, -70, 0, -76); x.quadraticCurveTo(-60, -70, -108, 10); x.fill(); }
    for (const sd of [-1, 1]) { ellipse(x, sd * 38, -6, 30, 22, sd * 0.25); x.fillStyle = '#03030a'; x.fill(); if (eyes > 0) { keep(x, 'ellipse', sd * 38, -6, 14 * eyes, 9 * eyes, '190,205,255'); ellipse(x, sd * 38, -6, 12 * eyes, 7 * eyes, sd * 0.25); x.fillStyle = '#eef2ff'; x.fill(); x.fillStyle = '#03030a'; ellipse(x, sd * 38, -5, 3, 3); x.fill(); } }
    x.fillStyle = '#03030a'; ellipse(x, 0, 62, 26 + 6 * m, 3 + 22 * m); x.fill();
    x.fillStyle = 'rgba(0,0,0,0.35)'; ellipse(x, 0, 80, 90, 50); x.fill();
  }
  function bedLayers(ctx, env, cam, o) {
    const rs = (o.rahulSnore ?? 1) * (0.3 + 0.2 * Math.sin(env.t * 3));
    composeLayers(ctx, [
      { z: 1.3, draw: (x) => { x.fillStyle = '#1c1830'; x.fillRect(-300, -300, W + 600, H + 600); x.fillStyle = '#0b0914'; x.fillRect(-300, -300, W + 600, 560); rrect(x, 90, 300, 900, 1600, 30); fillStroke(x, '#5a3a5a', OUT, 6); x.fillStyle = '#3a2a48'; for (let i = 0; i < 9; i++) x.fillRect(90, 330 + i * 180, 900, 6); } },
      { z: 1.12, draw: (x) => { rrect(x, 60, 236, 960, 96, 18); fillStroke(x, '#3c2414', OUT, 6); x.fillStyle = 'rgba(255,220,180,0.10)'; x.fillRect(80, 248, 920, 12); for (const px of [70, 1010]) { ellipse(x, px, 284, 30, 30); fillStroke(x, '#4a2c18', OUT, 5); } } },
      { z: 1, draw: (x) => {
        rrect(x, 150, 420, 360, 200, 40); fillStroke(x, '#e8e0f0', OUT, 5); rrect(x, 570, 420, 360, 200, 40); fillStroke(x, '#e8e0f0', OUT, 5);
        // her open hair spread up over the pillow toward the headboard
        x.lineCap = 'round'; x.strokeStyle = '#1d120c'; for (let i = 0; i < 11; i++) { const a = Math.PI * (1.1 + i / 10 * 0.8); x.beginPath(); x.moveTo(330, 500); x.quadraticCurveTo(330 + Math.cos(a) * 150, 500 + Math.sin(a) * 110, 330 + Math.cos(a) * 230, 500 + Math.sin(a) * 175); x.lineWidth = 42; x.stroke(); }
        lamp(x, 400, 560, 400, '140,165,225', 0.95, 'moon'); lamp(x, 790, 600, 320, '120,145,210', 0.5, 'moon'); if (o.diya) lamp(x, 120, 1500, 700, '255,160,80', o.diya);
        x.save(); x.translate(330, 520); x.scale(1.2, 1.2); drawHead(x, meera({ hair: 'open_long', eyes: o.meeraEyes, brows: o.meeraBrows || 'neutral', mouth: o.meeraMouth || 'neutral', mouthOpen: 0.18, blush: false, sweat: o.sweat ? [[90, -50, o.sweat]] : null, lightDir: 1 })); x.restore();
        x.save(); x.translate(750, 520); x.scale(1.2, 1.2); x.rotate(0.15); drawHead(x, rahul({ mouthOpen: rs })); x.restore();
        devText(x, 'z z z', 880, 400 - (env.t * 30) % 60, 40, 'rgba(220,225,255,0.65)', { stroke: 'rgba(0,0,0,0)', lw: 0 });
        // quilt with the shape of two bodies under it, and her arm on top
        x.beginPath(); x.moveTo(110, 720); x.quadraticCurveTo(330, 640, 540, 700); x.quadraticCurveTo(750, 640, 970, 720); x.lineTo(990, 1900); x.lineTo(90, 1900); x.closePath(); fillStroke(x, '#8a2a3a', OUT, 6);
        x.fillStyle = 'rgba(255,200,200,0.08)'; ellipse(x, 330, 1150, 170, 420); x.fill(); ellipse(x, 750, 1150, 170, 420); x.fill();
        x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(536, 760, 10, 1100);
        x.strokeStyle = 'rgba(255,220,200,0.18)'; x.lineWidth = 5; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(140, 820 + i * 180); x.quadraticCurveTo(540, 780 + i * 180, 940, 820 + i * 180); x.stroke(); }
        x.beginPath(); x.moveTo(170, 760); x.quadraticCurveTo(250, 820, 330, 840); x.lineTo(330, 890); x.quadraticCurveTo(240, 870, 160, 810); x.closePath(); fillStroke(x, '#b8202a', OUT, 5); ellipse(x, 350, 864, 30, 26); fillStroke(x, SKIN.light, OUT, 5);
        // the arm over the headboard with the comb
        if (o.hand > 0) { const hp = o.handP || 0; const hx = lerp(250, 420, hp), hy = lerp(330, 410, hp);
          x.save(); x.globalAlpha = o.hand;
          x.fillStyle = '#9ea4b0'; x.strokeStyle = OUT; x.lineWidth = 4; x.beginPath(); x.moveTo(hx - 18, hy - 40); x.quadraticCurveTo(hx - 40, 220, hx - 90, 150); x.lineTo(hx - 50, 140); x.quadraticCurveTo(hx + 4, 220, hx + 20, hy - 46); x.closePath(); x.fill(); x.stroke();
          x.fillStyle = '#0b0914'; x.beginPath(); x.moveTo(hx - 110, -80); x.lineTo(hx - 30, -80); x.lineTo(hx - 40, 180); x.lineTo(hx - 100, 186); x.closePath(); x.fill();
          comb(x, hx, hy + 30, 0.55, 0.1); drawHand(x, hx, hy - 10, 0.6, { skin: '#b8bcc4', rot: Math.PI, pose: 'fist' }); x.restore(); }
        // the woman leaning in over the headboard, face upside down beside meera's ear
        if (o.ghost > 0) { const gy = lerp(200, 340, o.ghost); lamp(x, 560, gy - 60, 240, '150,170,235', 0.3 * o.ghost, 'moon');
          x.save(); x.globalAlpha = o.ghost; x.translate(530, gy + 30); x.rotate(Math.PI + 0.55); x.scale(0.85, 0.85);
          ghostHead(x, { m: o.ghostM || 0, eyes: 1, hair: true });
          x.restore(); }
      } },
      { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = 'rgba(20,16,36,0.9)'; ellipse(x, 1260, 1500, 200, 420); x.fill(); } },
    ], cam, env.t);
    lightShaft(ctx, { x0: 1080, y0: 0, x1a: 200, x1b: 700, y1: 1900, color: '150,180,255', alpha: 0.10, t: env.t });
  }

  const shots = [
    { // C1 house at night, upstairs window dark, push in
      start: 0, grade: ['#2040a0', 0.12], vig: 0.8,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.22, 0, 0, 0, -160);
        const flick = 0.5 + 0.5 * Math.sin(env.t * 2.3) * Math.sin(env.t * 5.1);
        composeLayers(ctx, [
          { z: 4, ...haveliFar }, { z: 1.4, ...haveliMid },
          { z: 1.39, draw: (x) => { glow(x, 540, 775, 140, '255,150,70', 0.12 + 0.12 * flick); for (const wx of [260, 640]) { keep(x, 'rect', wx, 1150, 180, 240); lamp(x, wx + 90, 1300, 330, '255,160,80', 0.55); } } },
          { z: 1.2, draw: (x) => fog(x, env.t, { y: 1600, alpha: 0.3 }) },
          { z: 0.55, blur: 6, draw: (x) => { x.strokeStyle = '#0c1022'; x.lineCap = 'round'; x.lineWidth = 40; x.beginPath(); x.moveTo(1250, -100); x.quadraticCurveTo(900, 200, 700, 260); x.stroke(); x.lineWidth = 18; x.beginPath(); x.moveTo(950, 160); x.quadraticCurveTo(880, 330, 820, 420); x.stroke(); x.fillStyle = '#0c1022'; for (let i = 0; i < 14; i++) { ellipse(x, 700 + i * 40, 250 + Math.sin(i) * 60, 26, 14, i); x.fill(); } } },
        ], cam, env.t);
        bluePost(ctx, env);
      },
    },
    { // C2 saas gives the rule: CU, lantern foreground
      start: 's1', grade: ['#ff9a40', 0.06],
      draw(ctx, env) {
        const cam = camPush(env, 1.04, 1.14, 0, 0, 0, -20);
        const m = say('s1', env.t);
        composeLayers(ctx, [
          { z: 3, blur: 14, ...roomWall },
          { z: 1, draw: (x) => drawCharacter(x, saas({ mouth: m > 0.05 ? 'talk' : 'frown', mouthOpen: m * 0.7, eyes: { lids: 0.35, lookX: -0.3, open: blink(env.t, 5) }, brows: 'angry' }), 560, 720, 3.0) },
          { z: 0.6, blur: 8, draw: (x) => { lantern(x, 150, 1500, 2.2, 1); glow(x, 150, 1480, 300, '255,170,70', 0.4); lamp(x, 150, 1420, 1250, '255,165,90', 1.0); } },
        ], cam, env.t);
        amberPost(ctx, env);
      },
    },
    { // C3 meera, new bride, under the photos of the two elder bahus
      start: 'n1', grade: ['#ff9a40', 0.05],
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.1, 30, -40, 40, 0);
        const ph = clamp((env.t - word('n1', 4)) / 1.5);
        composeLayers(ctx, [
          { z: 2.2, blur: lerp(8, 1, ph), ...photosWall },
          { z: 1, blur: lerp(0, 6, ph), draw: (x) => { drawCharacter(x, meera({ eyes: { lookX: lerp(0, -0.5, ph), lookY: lerp(0, -0.5, ph), open: blink(env.t, 2) }, mouth: ph > 0.5 ? 'neutral' : 'smile', dupatta: '#c8202a', dupattaBorder: '#e8b840' }), 540, 1180, 1.7); } },
          { z: 0.6, blur: 10, draw: (x) => marigoldGarland(x, [[-100, 1700], [540, 1850], [1180, 1700]], 30, 4) },
        ], cam, env.t);
        amberPost(ctx, env);
      },
    },
    { // C4 every night: two thalis up the stairs to the locked room (low angle)
      start: 'n2', grade: ['#ff8a30', 0.08], vig: 0.85,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.12, 0, 0, 120, -80);
        const climb = easeInOut(clamp((env.t - word('n2', 3)) / 5));
        composeLayers(ctx, [
          { z: 1.6, ...stairsC },
          { z: 1, draw: (x) => { const sx = lerp(420, 640, climb), sy = lerp(1560, 760, climb), sc = lerp(1.1, 0.75, climb);
            x.save(); x.translate(sx, sy); x.scale(sc, sc); drawCharacter(x, saas({ eyes: { lids: 0.4, lookX: 0.3, lookY: -0.4 } }), 0, 0, 1); thali(x, -150, 470, 0.7); thali(x, 150, 470, 0.7); lantern(x, 0, 330, 0.7, 1); lamp(x, 0, 300, 1050, '255,165,90', 1.05); x.restore();
            glow(x, sx, sy + 280 * sc, 380, '255,170,70', 0.35); } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = '#1e120a'; x.fillRect(-300, -300, 330, H + 600); for (let i = 0; i < 6; i++) { rrect(x, 0 + i * 0, 300 + i * 260, 120, 30, 6); x.fill(); } } },
        ], cam, env.t);
        amberPost(ctx, env, false);
      },
    },
    { // C5 the hot night: she opens the braid; top-down on the bed, rahul beside
      start: 'n3', grade: ['#3050a0', 0.18], vig: 0.85,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.15, 0, 0, 80, -40);
        const open = smooth((env.t - word('n3', 4)) / 1.2);
        composeLayers(ctx, [
          { z: 1.3, draw: (x) => { x.fillStyle = '#2a2440'; x.fillRect(-300, -300, W + 600, H + 600); rrect(x, 90, 300, 900, 1600, 30); fillStroke(x, '#5a3a5a', OUT, 6); x.fillStyle = '#3a2a48'; for (let i = 0; i < 9; i++) { x.fillRect(90, 330 + i * 180, 900, 6); } } },
          { z: 1, draw: (x) => {
            rrect(x, 150, 420, 360, 200, 40); fillStroke(x, '#e8e0f0', OUT, 5); rrect(x, 570, 420, 360, 200, 40); fillStroke(x, '#e8e0f0', OUT, 5);
            // meera head (left) with hair spreading open
            if (open > 0) { x.save(); x.globalAlpha = open; x.fillStyle = '#1d120c'; for (let i = 0; i < 9; i++) { const a = Math.PI * (0.65 + i / 8 * 1.7); x.beginPath(); x.moveTo(330, 520); x.quadraticCurveTo(330 + Math.cos(a) * 160, 520 + Math.sin(a) * 120, 330 + Math.cos(a) * 230 * open, 520 + Math.sin(a) * 170 * open); x.lineWidth = 46; x.strokeStyle = '#1d120c'; x.lineCap = 'round'; x.stroke(); } x.restore(); }
            if (open < 1) braid(x, 330, 600, 380, 0.15, 30);
            lamp(x, 420, 580, 460, '140,165,225', 0.95, 'moon'); lamp(x, 790, 600, 340, '120,145,210', 0.55, 'moon'); lamp(x, 140, 1500, 700, '255,160,80', 0.45);
            x.save(); x.translate(330, 520); x.scale(1.2, 1.2); drawHead(x, meera({ hair: open > 0.5 ? 'open_long' : 'braid', eyes: { mode: 'closed' }, mouth: 'neutral', lightDir: 1 })); x.restore();
            x.save(); x.translate(750, 520); x.scale(1.2, 1.2); x.rotate(0.15); drawHead(x, rahul()); x.restore();
            x.beginPath(); x.moveTo(110, 720); x.quadraticCurveTo(540, 660, 970, 720); x.lineTo(990, 1900); x.lineTo(90, 1900); x.closePath(); fillStroke(x, '#8a2a3a', OUT, 6); // quilt
            x.strokeStyle = 'rgba(255,220,200,0.2)'; x.lineWidth = 5; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(140, 820 + i * 180); x.quadraticCurveTo(540, 780 + i * 180, 940, 820 + i * 180); x.stroke(); }
          } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = 'rgba(20,16,36,0.9)'; ellipse(x, 1100, 300, 260, 500); x.fill(); } },
        ], cam, env.t);
        lightShaft(ctx, { x0: 1080, y0: 0, x1a: 200, x1b: 700, y1: 1900, color: '150,180,255', alpha: 0.12, t: env.t });
        bluePost(ctx, env);
      },
    },
    { // C6 top-down on the bed (closer): a pale arm reaches over the headboard from the dark and combs her open hair
      start: 'n4', grade: ['#3050a0', 0.22], vig: 0.9,
      draw(ctx, env) {
        const z = lerp(1.55, 1.75, easeInOut(env.p));
        const cam = { x: 380 - 540, y: 560 - 960, zoom: z, shakeX: env.shakeX, shakeY: env.shakeY };
        const handIn = smooth((env.t - word('n4', 3)) / 1.2);
        bedLayers(ctx, env, cam, { open: 1, meeraEyes: { mode: 'closed' }, hand: handIn, handP: combStroke(env.t), diya: 0.45 * (1 - smooth((env.t - word('n4', 3) - 0.1) / 0.5)) });
        bluePost(ctx, env);
      },
    },
    { // C7 her eyes open; she looks at rahul snoring beside her (pan), then up at the comb still moving in her hair
      start: 'n5', grade: ['#3050a0', 0.22], vig: 0.9,
      draw(ctx, env) {
        const toR = smooth((env.t - word('n5', 4)) / 0.8), back = smooth((env.t - word('n5', 10)) / 0.35);
        const px = lerp(lerp(380, 640, toR), 360, back), py = lerp(560, 520, back);
        const z = lerp(1.6, 1.5, toR) + 0.35 * back;
        const cam = { x: px - 540, y: py - 960, zoom: z, shakeX: env.shakeX, shakeY: env.shakeY };
        const lookUp = back;
        bedLayers(ctx, env, cam, { open: 1, meeraEyes: { mode: 'scared', open: smooth((env.t - word('n5', 0)) / 0.3), lookX: lerp(lerp(0, 0.9, toR), 0, back), lookY: lerp(0, -0.9, lookUp), iris: 11, fixed: true }, meeraBrows: 'raised', meeraMouth: back > 0.5 ? 'open' : 'neutral', hand: 1, handP: (Math.sin(env.t * 1.6) + 1) / 2, sweat: back });
        bluePost(ctx, env);
      },
    },
    { // C8 a woman leans over the headboard from the dark, her face hanging upside down at meera's ear
      start: 'n6', grade: ['#2840a0', 0.3], vig: 0.95,
      draw(ctx, env) {
        const app = smooth((env.t - word('n6', 0)) / 2.2);
        const z = lerp(1.7, 2.0, easeInOut(env.p));
        const cam = { x: 440 - 540, y: 470 - 960, zoom: z, shakeX: env.shakeX, shakeY: env.shakeY };
        bedLayers(ctx, env, cam, { open: 1, meeraEyes: { mode: 'scared', open: 1, lookX: 0.7, lookY: -0.6, iris: 10, fixed: true }, meeraBrows: 'raised', meeraMouth: 'open', hand: 0, ghost: app, ghostM: say('x1', env.t), sweat: 1 });
        glow(ctx, 540, 700, 340, '160,180,255', 0.10 * app);
      },
    },
    { // C9 morning: the cut braid on the pillow (top-down), then her chopped hair
      start: 'n7', grade: ['#ffb060', 0.06], vig: 0.8,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.2, 0, 0, 0, 60);
        composeLayers(ctx, [
          { z: 1.3, draw: (x) => { x.fillStyle = '#5a3a5a'; x.fillRect(-300, -300, W + 600, H + 600); rrect(x, 60, 560, 960, 700, 60); fillStroke(x, '#efe6f2', OUT, 6); x.strokeStyle = 'rgba(0,0,0,0.08)'; x.lineWidth = 6; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(120, 640 + i * 120); x.quadraticCurveTo(540, 600 + i * 120, 960, 650 + i * 120); x.stroke(); } } },
          { z: 1, draw: (x) => { x.fillStyle = 'rgba(0,0,0,0.25)'; ellipse(x, 560, 930, 140, 330, -0.5); x.fill(); braid(x, 380, 680, 520, -0.55, 40, { cut: true }); } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = '#8a2a3a'; x.beginPath(); x.moveTo(-300, 1500); x.quadraticCurveTo(540, 1350, 1400, 1520); x.lineTo(1400, 2300); x.lineTo(-300, 2300); x.closePath(); x.fill(); } },
        ], cam, env.t);
        lightShaft(ctx, { x0: -60, y0: -40, x1a: 300, x1b: 900, y1: 1900, color: '255,220,160', alpha: 0.18, t: env.t });
        dust(ctx, env.t, { n: 40, alpha: 0.45, bokeh: true });
      },
    },
    { // C9b her hand goes to the back of her head: hair chopped at the root
      start: 'n7@end', lead: 1.3, grade: ['#ffb060', 0.05],
      draw(ctx, env) {
        const cam = camPush(env, 1.06, 1.18, 0, 0, 0, -20);
        composeLayers(ctx, [
          { z: 3, blur: 14, ...roomWall },
          { z: 1, draw: (x) => { x.save(); x.translate(540, 900); x.scale(3.0, 3.0);
            x.fillStyle = '#1d120c'; for (let k = -5; k <= 5; k++) { x.beginPath(); x.moveTo(k * 18, 60); x.lineTo(k * 20 + (k % 2) * 6, 130 + (k % 3) * 10); x.lineTo(k * 18 + 10, 60); x.fill(); }
            drawHead(x, meera({ hair: 'short', hairColor: '#1d120c', eyes: { mode: 'scared', open: 1, lookX: 0, iris: 10 }, brows: 'raised', mouth: 'scream', mouthOpen: 0.6, blush: false, sweat: [[96, -50, 1.2], [-96, 0, 1]] })); x.restore();
            drawHand(x, 880, 760, 2.0, { skin: SKIN.light, rot: -0.4 }); } },
          { z: 0.55, blur: 12, draw: (x) => { lantern(x, 950, 1600, 2.0, 0); } },
        ], cam, env.t);
        amberPost(ctx, env);
      },
    },
    { // C10 saas picks it up, says nothing, climbs (silhouette on the stairs, braid hanging)
      start: 'n8', grade: ['#ff8a30', 0.1], vig: 0.88,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.1, 0, 0, 60, -60);
        const climb = easeInOut(clamp(env.lt / 4));
        composeLayers(ctx, [
          { z: 1.6, ...stairsC },
          { z: 1, draw: (x) => { const sx = lerp(420, 640, climb), sy = lerp(1500, 800, climb), sc = lerp(1.15, 0.8, climb);
            x.save(); x.translate(sx, sy); x.scale(sc, sc); drawSilhouette(x, 0, 0, 1, { color: '#1a0e08', rim: 'rgba(255,190,110,0.9)' }); braid(x, 170, 160, 380, 0.05, 30, { cut: true }); x.restore(); } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = '#1e120a'; x.fillRect(-300, -300, 330, H + 600); } },
        ], cam, env.t);
        lightShaft(ctx, { x0: 900, y0: -40, x1a: 400, x1b: 900, y1: 1900, color: '255,210,150', alpha: 0.15, t: env.t });
        dust(ctx, env.t, { n: 40, alpha: 0.4, bokeh: true });
      },
    },
    { // C11 afternoon: lock broken, door creaks open: two thalis, food half eaten
      start: 'n9', grade: ['#ffb060', 0.06], vig: 0.85,
      draw(ctx, env) {
        const inside = smooth((env.t - word('n9', 7)) / 0.8);
        const cam = camPush(env, 1.0, 1.25, 0, 0, inside * 80, inside * 160);
        composeLayers(ctx, [
          { z: 2.2, draw: (x) => { x.fillStyle = '#4a3020'; x.fillRect(-300, -300, W + 600, H + 600); x.fillStyle = '#6a4a30'; x.fillRect(-300, 1100, W + 600, 1200); lightShaft(x, { x0: 300, y0: -100, x1a: 300, x1b: 800, y1: 1500, color: '255,220,160', alpha: 0.25, t: env.t }); } },
          { z: 1.4, draw: (x) => { x.save(); x.globalAlpha = inside; thali(x, 380, 1320, 1.4, { eaten: true }); thali(x, 720, 1360, 1.4, { eaten: true }); x.restore(); } },
          { z: 1, draw: (x) => { // the door swings open (left edge hinge)
            const sw = lerp(1, 0.08, inside); x.save(); x.translate(160, 0); x.scale(sw, 1); rrect(x, 0, 120, 760, 1700, 8); fillStroke(x, '#5a341c', OUT, 8); x.fillStyle = 'rgba(0,0,0,0.15)'; for (let i = 0; i < 4; i++) x.fillRect(60, 260 + i * 400, 640, 20); x.restore();
            if (inside < 0.5) { rrect(x, 640, 860, 80, 100, 10); fillStroke(x, '#c8a040', OUT, 5); x.save(); x.translate(680, 850); x.rotate(0.6); x.beginPath(); x.arc(0, -20, 28, Math.PI, 0.2); x.lineWidth = 9; x.strokeStyle = '#c8a040'; x.stroke(); x.restore(); }
          } },
          { z: 0.55, blur: 10, draw: (x) => { x.fillStyle = '#2a1a0e'; x.fillRect(-300, -300, 300, H + 600); x.fillRect(W - 60, -300, 400, H + 600); } },
        ], cam, env.t);
        dust(ctx, env.t, { n: 70, alpha: 0.55, bokeh: true });
      },
    },
    { // C12 upstairs corner: two women sit on the floor beside the thalis; the light finds their shaved heads
      start: 'n11', grade: ['#ffa050', 0.06], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.3, -40, 40, 40, -60);
        const lit = smooth((env.t - word('n11', 5) + 0.3) / 0.8), turn = smooth((env.t - word('n11', 2)) / 1.4);
        composeLayers(ctx, [
          { z: 2.2, draw: (x) => { x.fillStyle = '#3a2416'; x.fillRect(-300, -300, W + 600, H + 600); x.fillStyle = '#5a3a22'; x.fillRect(-300, 1180, W + 600, 1200); x.fillStyle = '#2a1a10'; x.fillRect(560, -300, 14, 1500); } },
          { z: 1.6, draw: (x) => lightShaft(x, { x0: 900, y0: -100, x1a: 300, x1b: 760, y1: 1500, color: '255,215,150', alpha: 0.12 + 0.16 * lit, t: env.t }) },
          { z: 1.15, draw: (x) => {
            drawCharacter(x, shaved1({ headRot: lerp(-0.05, 0.12, turn), eyes: { lids: 0.35, lookX: lerp(-0.6, 0.3, turn), lookY: 0.3 } }), 330, 820, 0.95);
            drawCharacter(x, shaved2({ headRot: -0.1, eyes: { lids: 0.25, lookX: lerp(0.5, -0.2, turn), lookY: 0.2 } }), 760, 860, 0.95);
            glow(x, 540, 700, 360, '255,215,150', 0.12 * lit); lamp(x, 600, 760, 760, '255,210,160', 0.45 + 0.55 * lit, 'shaft');
          } },
          { z: 0.9, draw: (x) => { x.fillStyle = '#4a2e1a'; rrect(x, -300, 1290, W + 600, 900, 10); x.fill(); x.fillStyle = 'rgba(255,200,140,0.10)'; x.fillRect(-300, 1290, W + 600, 14); thali(x, 360, 1380, 1.2, { eaten: true }); thali(x, 720, 1400, 1.2, { eaten: true }); } },
          { z: 0.55, blur: 12, draw: (x) => { x.fillStyle = '#2a1a0e'; x.fillRect(-300, -300, 320, H + 600); x.fillRect(-300, -300, W + 600, 220); } },
        ], cam, env.t);
        dust(ctx, env.t, { n: 70, alpha: 0.5, bokeh: true });
      },
    },
    { // C13 CU: the one with the mole holds Meera's braid, sets it on her shaved head, combs it
      start: 'n12', grade: ['#ff9a40', 0.07], vig: 0.92,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.22, 0, 0, 0, -40);
        const lift = easeInOut(clamp((env.t - word('n12', 4)) / 1.3));
        const stroke = env.t > word('n12', 10) ? (((env.t - word('n12', 10)) / 1.4) % 1) : 0;
        const look = smooth((env.t - word('n12', 13)) / 0.5);
        composeLayers(ctx, [
          { z: 2.4, blur: 10, draw: (x) => { x.fillStyle = '#3a2214'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 880, 200, 600, '255,200,130', 0.25); } },
          { z: 1, draw: (x) => {
            drawCharacter(x, shaved2({ mouth: lift > 0.5 ? 'smile' : 'neutral', eyes: { lids: 0.15, lookX: lerp(0.1, 0, look), lookY: lerp(0.7, -0.05, look), iris: lerp(17, 12, look) }, brows: look > 0.5 ? 'raised' : 'neutral', lightDir: 1 }), 540, 800, 2.3);
            const bx = lerp(320, 700, lift), by = lerp(1330, 590, lift), ba = lerp(-1.5, -0.12, lift);
            braid(x, bx, by, 760, ba, 46, { cut: true });
            if (lift > 0.9) { const d = 220 + 420 * easeInOut(stroke); const cx = 700 + 0.12 * d, cy = 590 + 0.993 * d; comb(x, cx - 10, cy, 1.1, -0.12 + Math.PI / 2); drawHand(x, cx + 70, cy - 40, 1.3, { skin: '#a68a70', rot: 1.4, pose: 'fist' }); }
            else { drawHand(x, bx - 40, by + 20, 1.3, { skin: '#a68a70', rot: 0.4, pose: 'fist' }); }
          } },
          { z: 0.6, blur: 12, draw: (x) => { thali(x, 180, 1780, 2.2, { eaten: true }); } },
        ], cam, env.t);
        lightShaft(ctx, { x0: 900, y0: -100, x1a: 300, x1b: 800, y1: 1900, color: '255,215,150', alpha: 0.12, t: env.t });
        dust(ctx, env.t, { n: 50, alpha: 0.45, bokeh: true });
      },
    },
    { // C14 over meera's shoulder: saas in the doorway, backlit, glasses glint
      start: 's2', grade: ['#ff9a40', 0.05], vig: 0.92,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.12, 0, 0, 0, -40);
        composeLayers(ctx, [
          { z: 2.0, draw: (x) => { x.fillStyle = '#3a2416'; x.fillRect(-300, -300, W + 600, H + 600); rrect(x, 330, 260, 420, 1300, 6); x.fillStyle = '#f0c080'; x.fill(); keep(x, 'rect', 330, 260, 420, 1300); lamp(x, 540, 900, 760, '255,180,110', 0.6, 'door'); } },
          { z: 1.4, draw: (x) => { drawSilhouette(x, 540, 980, 1.25, { color: '#1a0e08', rim: 'rgba(255,200,120,0.9)' }); for (const s of [-1, 1]) { ellipse(x, 540 + s * 40, 410, 22, 18); x.fillStyle = `rgba(255,240,200,${0.5 + 0.4 * Math.sin(env.t * 2)})`; x.fill(); } } },
          { z: 1.3, draw: (x) => fog(x, env.t, { color: '255,200,140', alpha: 0.12, y: 1400 }) },
          { z: 0.6, blur: 8, draw: (x) => { x.save(); x.translate(260, 1480); x.scale(2.6, 2.6); drawHead(x, { ...meera({ hair: 'short' }), skin: '#3a2416', eyes: { mode: 'closed' } }); x.restore(); x.fillStyle = '#5a1010'; ellipse(x, 260, 2100, 520, 420); x.fill(); } },
        ], cam, env.t);
        dust(ctx, env.t, { n: 40, alpha: 0.4, bokeh: true });
      },
    },
    { // C15 saas CU, cold: "they didn't run away"
      start: word('s2', 4), grade: ['#3050b0', 0.28], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.08, 1.3, 0, 0, 0, -30);
        const m = say('s2', env.t);
        composeLayers(ctx, [
          { z: 3, blur: 14, draw: (x) => { x.drawImage(roomWall.canvas, roomWall.ox, roomWall.oy); x.fillStyle = 'rgba(20,30,70,0.6)'; x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1.6, blur: 5, draw: (x) => fog(x, env.t, { y: 1300, alpha: 0.28, color: '150,175,230' }) },
          { z: 1, draw: (x) => { x.save(); x.translate(540, 860); x.scale(3.4, 3.4); drawHead(x, saas({ skin: '#a8a29a', mouth: m > 0.05 ? 'talk' : 'frown', mouthOpen: m * 0.8, eyes: { lids: 0.15, lookX: 0, iris: 9, open: 1 }, brows: 'angry' })); x.restore(); } },
          { z: 0.55, blur: 12, draw: (x) => { x.fillStyle = '#5a1a1a'; ellipse(x, 540, 2050, 640, 330); x.fill(); } },
        ], cam, env.t);
        glow(ctx, 540, 300, 600, '150,180,255', 0.18);
      },
    },
    { // C15b saas, quieter: the rule was to protect her
      start: 's3', grade: ['#ff9a40', 0.08], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.15, 1.32, 0, 0, 0, -20);
        const m = say('s3', env.t);
        composeLayers(ctx, [
          { z: 3, blur: 14, draw: (x) => { x.drawImage(roomWall.canvas, roomWall.ox, roomWall.oy); x.fillStyle = 'rgba(40,20,10,0.45)'; x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1, draw: (x) => { x.save(); x.translate(540, 900); x.scale(3.2, 3.2); drawHead(x, saas({ mouth: m > 0.05 ? 'talk' : 'frown', mouthOpen: m * 0.7, eyes: { lids: 0.35, lookX: -0.2, lookY: 0.45, iris: 14 }, brows: 'worried' })); x.restore(); } },
          { z: 0.6, blur: 10, draw: (x) => { lantern(x, 940, 1650, 2.2, 1); glow(x, 940, 1630, 360, '255,170,70', 0.45); lamp(x, 940, 1560, 1250, '255,165,90', 1.0); } },
        ], cam, env.t);
        fog(ctx, env.t, { color: '255,190,120', alpha: 0.08, y: 1200, h: 900 });
        dust(ctx, env.t, { n: 36, alpha: 0.4, bokeh: true });
      },
    },
    { // C16 that night: top-down, meera sleeps with a dupatta tied over her chopped hair
      start: 'n14', grade: ['#3050a0', 0.18], vig: 0.88,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.18, 0, 0, 80, -40);
        composeLayers(ctx, [
          { z: 1.3, draw: (x) => { x.fillStyle = '#2a2440'; x.fillRect(-300, -300, W + 600, H + 600); rrect(x, 90, 300, 900, 1600, 30); fillStroke(x, '#5a3a5a', OUT, 6); x.fillStyle = '#3a2a48'; for (let i = 0; i < 9; i++) x.fillRect(90, 330 + i * 180, 900, 6); } },
          { z: 1, draw: (x) => {
            rrect(x, 150, 420, 360, 200, 40); fillStroke(x, '#e8e0f0', OUT, 5); rrect(x, 570, 420, 360, 200, 40); fillStroke(x, '#e8e0f0', OUT, 5);
            lamp(x, 420, 580, 460, '140,165,225', 0.95, 'moon'); lamp(x, 790, 600, 340, '120,145,210', 0.55, 'moon');
            x.save(); x.translate(330, 520); x.scale(1.2, 1.2); drawHead(x, meera({ hair: 'braid', dupatta: '#c0303a', eyes: { mode: 'closed' }, mouth: 'frown', blush: false, lightDir: 1 })); x.restore();
            x.save(); x.translate(750, 520); x.scale(1.2, 1.2); x.rotate(0.15); drawHead(x, rahul()); x.restore();
            x.beginPath(); x.moveTo(110, 720); x.quadraticCurveTo(540, 660, 970, 720); x.lineTo(990, 1900); x.lineTo(90, 1900); x.closePath(); fillStroke(x, '#8a2a3a', OUT, 6);
            x.strokeStyle = 'rgba(255,220,200,0.2)'; x.lineWidth = 5; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(140, 820 + i * 180); x.quadraticCurveTo(540, 780 + i * 180, 940, 820 + i * 180); x.stroke(); }
          } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = 'rgba(20,16,36,0.9)'; ellipse(x, 1100, 300, 260, 500); x.fill(); } },
        ], cam, env.t);
        lightShaft(ctx, { x0: 1080, y0: 0, x1a: 200, x1b: 700, y1: 1900, color: '150,180,255', alpha: 0.12, t: env.t });
        bluePost(ctx, env);
      },
    },
    { // C16b her face on the pillow, framed upright; a pale hand slides the dupatta back off her chopped hair
      start: word('n14', 6), grade: ['#2840a0', 0.24], vig: 0.92,
      draw(ctx, env) {
        const cam = camPush(env, 1.02, 1.2, 0, 0, 0, -30);
        const pull = easeInOut(clamp((env.t - word('n14', 11)) / 1.6));
        const hand = smooth((env.t - word('n14', 9)) / 0.8);
        composeLayers(ctx, [
          { z: 2.6, blur: 10, draw: (x) => { x.fillStyle = '#18142a'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 900, 300, 500, '110,130,220', 0.25); } },
          { z: 1.4, draw: (x) => { x.save(); x.translate(520, 800); x.rotate(-0.2); rrect(x, -440, -260, 880, 520, 200); fillStroke(x, '#d8d0e8', OUT, 6); x.restore(); } },
          { z: 1, draw: (x) => {
            x.save(); x.translate(500, 860); x.rotate(-0.2); x.scale(2.6, 2.6);
            drawHead(x, meera({ hair: 'braid', eyes: { mode: 'closed' }, mouth: 'frown', blush: false, lightDir: 1 }));
            // the dupatta, sliding up and away
            x.save(); x.translate(lerp(0, 60, pull), lerp(0, -230, pull)); x.rotate(lerp(0, 0.35, pull));
            x.beginPath(); x.moveTo(-118, 60); x.quadraticCurveTo(-130, -140, 0, -138); x.quadraticCurveTo(130, -140, 118, 60); x.quadraticCurveTo(110, -100, 0, -104); x.quadraticCurveTo(-110, -100, -118, 60); x.closePath(); fillStroke(x, '#c0303a', OUT, 5);
            x.fillStyle = '#c0303a'; x.beginPath(); x.moveTo(-104, -100); x.quadraticCurveTo(0, -170, 104, -100); x.lineTo(110, -60); x.quadraticCurveTo(0, -120, -110, -60); x.closePath(); x.fill();
            x.beginPath(); x.moveTo(-104, -40); x.quadraticCurveTo(0, -150, 104, -40); x.lineWidth = 6; x.strokeStyle = '#e0b040'; x.stroke();
            if (hand > 0) { x.globalAlpha = hand; drawHand(x, 40, -150, 0.55, { skin: '#a68a70', rot: 2.6, pose: 'fist' }); x.fillStyle = '#a68a70'; x.beginPath(); x.moveTo(60, -180); x.quadraticCurveTo(160, -300, 300, -420); x.lineTo(360, -360); x.quadraticCurveTo(200, -240, 90, -150); x.closePath(); x.fill(); }
            x.restore();
            x.restore();
          } },
          { z: 0.75, draw: (x) => { x.beginPath(); x.moveTo(-300, 1260); x.quadraticCurveTo(400, 1160, W + 300, 1240); x.lineTo(W + 300, H + 300); x.lineTo(-300, H + 300); x.closePath(); fillStroke(x, '#8a2a3a', OUT, 8); } },
          { z: 0.55, blur: 14, draw: (x) => { x.fillStyle = '#0c0a18'; x.fillRect(-300, -300, 300, H + 600); } },
        ], cam, env.t);
        bluePost(ctx, env);
      },
    },
    { // C17 her face on the pillow, eyes snapping open; the shaved bride, a dark shape with white eyes, is lying right behind her
      start: 'x2', lead: 0.25, grade: ['#2840a0', 0.3], vig: 0.97,
      draw(ctx, env) {
        const cam = camPush(env, 1.05, 1.3, 0, 30, 0, -30);
        const m = say('x2', env.t);
        const eyesOn = smooth((env.t - (L.x2.start_s - 0.2)) / 0.25);
        composeLayers(ctx, [
          { z: 2.6, blur: 10, draw: (x) => { x.fillStyle = '#0a0814'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 620, 640, 420, '90,110,200', 0.18); } },
          { z: 1.4, draw: (x) => { x.save(); x.translate(520, 900); x.rotate(-0.2); rrect(x, -460, -300, 920, 600, 220); fillStroke(x, '#a8a2bc', OUT, 6); x.restore(); } },
          { z: 1.15, draw: (x) => { x.save(); x.translate(640, 640); x.rotate(-0.12); x.scale(2.5, 2.5); ghostHead(x, { m, eyes: eyesOn, hair: false, shaved: true }); x.restore();
            x.fillStyle = '#121a2e'; x.beginPath(); x.moveTo(380, 860); x.quadraticCurveTo(640, 760, 980, 900); x.lineTo(1100, 1300); x.lineTo(500, 1200); x.closePath(); x.fill(); } },
          { z: 1, draw: (x) => { x.save(); x.translate(400, 1180); x.rotate(-0.2); x.scale(2.4, 2.4);
            drawHead(x, meera({ hair: 'short', hairColor: '#1d120c', eyes: { mode: 'scared', open: 1, iris: 9, lookX: 0.7, lookY: -0.4, fixed: true }, brows: 'raised', mouth: 'open', mouthOpen: 0.25, blush: false, sweat: [[90, -50, 1.2]], lightDir: 1 })); x.restore(); } },
          { z: 0.75, draw: (x) => { x.beginPath(); x.moveTo(-300, 1560); x.quadraticCurveTo(400, 1460, W + 300, 1540); x.lineTo(W + 300, H + 300); x.lineTo(-300, H + 300); x.closePath(); fillStroke(x, '#5a1a26', OUT, 8); } },
        ], cam, env.t);
        ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(40,40,80,0.35)'; ctx.fillRect(0, 0, W, H); ctx.restore();
        dust(ctx, env.t, { n: 14, color: '200,210,255', alpha: 0.2 });
      },
    },
  ];

  // ---------- lights off: motivated night lighting per shot (kit/light.mjs) ----------
  const NIGHT = 'saturate(0.55) contrast(1.25) brightness(1.02)', DAY = 'saturate(0.72) contrast(1.15) brightness(0.92)';
  const moonBeam = { x0: 1080, y0: 0, x1a: 300, x1b: 760, y1: 1920, a: 0.16 };
  const LIGHT = {
    0: { gain: 2.4, ambient: '#1e2846', pools: [{ x: 230, y: 260, r: 1150, c: '150,170,225', a: 0.8 }] },
    s1: { gain: 1.9, ambient: '#1a1214' },
    n1: { gain: 1.9, ambient: '#2a1e1a', filter: DAY, day: 1, pools: [{ x: 880, y: 1500, r: 1300, c: '255,170,100', a: 0.85, warm: 1 }, { x: 200, y: 500, r: 900, c: '150,165,210', a: 0.25 }] },
    'n1+3.4': { gain: 1.9, ambient: '#24181a', filter: DAY, day: 1, pools: [{ x: 540, y: 1500, r: 1250, c: '255,170,100', a: 0.95, warm: 1 }] },
    n2: { gain: 3.4, ambient: '#1a120e', pools: [{ x: 680, y: 240, r: 360, c: '130,155,215', a: 0.45 }] },
    n3: { gain: 3.6, ambient: '#1a2238', beam: moonBeam },
    n4: { gain: 3.6, ambient: '#182036', beam: moonBeam, flicker: [['n4-0.4', word('n4', 3) + 0.5, 0.55]] },
    n5: { gain: 3.6, ambient: '#182036', beam: moonBeam, flicker: [[word('n5', 9), word('n5', 12), 0.5]] },
    n6: { gain: 3.2, ambient: '#121729', flicker: [['n6-0.3', 'n6+1.1', 0.55]] },
    x1: { gain: 3.2, ambient: '#121729' },
    n7: { gain: 1.3, ambient: '#4a4448', filter: DAY, day: 1, pools: [{ x: 120, y: 0, r: 1500, c: '215,205,185', a: 0.75 }] },
    'n7@end': { gain: 1.6, ambient: '#3a3236', filter: DAY, day: 1, pools: [{ x: 950, y: 300, r: 1300, c: '215,200,180', a: 0.8 }] },
    n8: { gain: 3.2, ambient: '#2a1c1a', filter: DAY, day: 1, pools: [{ x: 900, y: 100, r: 1500, c: '240,200,150', a: 0.75 }] },
    n9: { gain: 3.2, ambient: '#30221c', filter: DAY, day: 1, pools: [{ x: 420, y: 200, r: 1400, c: '240,205,160', a: 0.8 }] },
    n11: { gain: 3.6, ambient: '#1c1412' },
    n12: { gain: 2.8, ambient: '#181010', pools: [{ x: 900, y: 250, r: 1450, c: '250,205,150', a: 0.95 }] },
    s2: { gain: 2.2, ambient: '#120c0c' },
    [word('s2', 4)]: { gain: 2.4, ambient: '#0e1222', pools: [{ x: 430, y: 1750, r: 1300, c: '165,180,225', a: 1.0 }] },
    s3: { gain: 2.1, ambient: '#160e0e' },
    n14: { gain: 3.8, ambient: '#1a2238', beam: moonBeam },
    [word('n14', 6)]: { gain: 3.0, ambient: '#0e1222', pools: [{ x: 760, y: 560, r: 950, c: '140,165,225', a: 0.95 }], flicker: [[word('n14', 9) - 0.6, word('n14', 11) + 0.2, 0.5]] },
    x2: { gain: 3.4, ambient: '#0c0f1c', pools: [{ x: 330, y: 1230, r: 820, c: '140,165,225', a: 1.0 }], flicker: [['x2-0.7', 'x2-0.05', 0.6]] },
  };
  const byStart = (st) => shots.find((x) => x.start === st);
  const variant = (base, start, camT) => ({ ...base, start, draw(ctx, env) { const e = { ...env, p: env.p }; base.draw(ctx, camT(e)); } });
  // C3b: the photos of the two elder bahus, closer
  shots.push({ start: 'n1+3.4', grade: ['#a08060', 0.12], draw(ctx, env) {
    const cam = camPush(env, 1.0, 1.12, 0, 0, 0, 0);
    ctx.save(); ctx.translate(540, 900); ctx.scale(1.45, 1.45); ctx.translate(-545, -830);
    composeLayers(ctx, [ { z: 1.3, ...photosWall }, { z: 0.9, blur: 3, draw: (x) => fog(x, env.t, { color: '255,200,140', alpha: 0.12, y: 1000 }) }, { z: 0.6, blur: 10, draw: (x) => marigoldGarland(x, [[-100, 1250], [540, 1330], [1180, 1250]], 26, 4) } ], cam, env.t);
    ctx.restore(); amberPost(ctx, env); } });
  // C8b: the woman's face speaks (closer)
  const c8 = byStart('n6');
  shots.push({ ...c8, start: 'x1', lead: 0.25, draw(ctx, env) { ctx.save(); ctx.translate(540, 960); ctx.scale(1.45, 1.45); ctx.translate(-600, -860); c8.draw(ctx, { ...env, p: 0.6 + 0.4 * env.p }); ctx.restore(); } });

  for (const [k, v] of Object.entries(LIGHT)) {
    const sh = shots.find((x) => String(x.start) === k); if (!sh) throw new Error('light: no shot ' + k);
    sh.light = { filter: NIGHT, ...v }; sh.vig = Math.max(sh.vig ?? 0.78, v.day ? 0.88 : 0.92);
  }
  return {
    post: lightPost,
    duration: END + 2.2,
    shots,
    capY: 1270,
    keywords: { h1: ['नियम'], s1: ['बाल', 'खोलकर'], n1: ['तीसरी', 'भाग'], n2: ['दो', 'थालियाँ'], n3: ['चोटी'], n4: ['धीरे'], n5: ['सामने'], n6: ['औरत'], x1: ['लंबे'], n7: ['जड़', 'कटी'], n8: ['ऊपर'], n9: ['ताला'], n11: ['मुँडे'], n12: ['चोटी', 'सिर'], s2: ['भागी', 'ताला'], s3: ['बाल', 'खोलकर'], n14: ['दुपट्टा'], x2: ['जड़ें'] },
    hits: [
      { at: word('n5', 12), amt: 1, len: 0.9 },
      { at: L.x1.start_s, amt: 0.5, len: 0.6 },
      { at: word('n7', 9), amt: 1, len: 0.9 },
      { at: word('n11', 6), amt: 0.7, len: 0.7 },
      { at: word('s2', 7), amt: 0.8, len: 0.9 },
      { at: L.x2.start_s, amt: 1, len: 1.0 },
      { at: END + 0.3, amt: 0.8, len: 1.0 },
    ],
  };
}
