// नींबू-मिर्ची (Dec 16 2026, horrorbypreet, DAY slot). A society fines the nimbu-mirchi charm; homes that stop find fridge lemons
// sucked dry. Dadi's night lemon-eating is called old age; the phone camera shows a long yellow woman wringing Dadi's tongue
// like a lemon. The charm was her meal; Dadi fed her own tongue to keep her from the narrator's room.
// Shots anchored to l01..l61 of /channel_private/scripts/2026-12-16-nimbu-mirchi.md. DAY look; the night scenes are memories in
// the fridge's cold light and the phone's night vision.
import { W, H, composeLayers, cached, dust, fog, lightShaft, glow, ellipse, rrect, poly, fillStroke, linear, radial, lerp, smooth, easeInOut, clamp, talkAmt, blink, mulberry32, FONT } from '../../kit/core.mjs';
import { drawCharacter, drawHead, drawHand, SKIN } from '../../kit/chars.mjs';

const OUT = '#1a1210';
const LEMON = '#f2d23a', CHILLI = '#2f8a3a';

export default function spec(tl) {
  const say = (id, t) => talkAmt(tl, id, t);
  const L = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
  const st = (id) => L[id].start_s, en = (id) => L[id].end_s;
  const END = L.l61.end_s;

  const dadi = (o = {}) => ({ hair: 'bun_white', skin: SKIN.old, clothes: '#efe6d0', type: 'saree', saree: '#8a4a6a', bags: true, blush: false, bindi: true, browColor: '#d8d4cc', eyes: { lids: 0.3 }, mouth: 'smile', ...o });
  const papa = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#5a7a9a', sleeve: '#5a7a9a', mustache: true, mustacheColor: '#1a1210', eyes: {}, brows: 'neutral', mouth: 'neutral', ...o });
  const cam = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => ({ x: lerp(x0, x1, easeInOut(env.p)), y: lerp(y0, y1, easeInOut(env.p)), zoom: lerp(z0, z1, easeInOut(env.p)), shakeX: env.shakeX, shakeY: env.shakeY });
  const sun = (ctx, env, x0 = 900) => { lightShaft(ctx, { x0, y0: -60, x1a: x0 - 900, x1b: x0 - 200, y1: 1950, color: '255,226,170', alpha: 0.15, t: env.t, flicker: 0.05 }); dust(ctx, env.t, { n: 40, seed: 5, color: '255,236,200', alpha: 0.4, bokeh: true }); };
  const nv = (ctx, env, stamp) => { // phone night-vision: green-grey wash, scanlines, REC dot, timestamp
    ctx.save(); ctx.globalCompositeOperation = 'color'; ctx.fillStyle = 'rgba(120,200,140,0.85)'; ctx.fillRect(0, 0, W, H); ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.08; ctx.fillStyle = '#000'; for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2); ctx.restore();
    ctx.save(); ctx.font = `bold 44px ${FONT}`; ctx.textBaseline = 'middle';
    if (Math.floor(env.t * 2) % 2 === 0) { ellipse(ctx, 92, 300, 16, 16); ctx.fillStyle = '#ff3030'; ctx.fill(); }
    ctx.fillStyle = '#e8ffe8'; ctx.fillText('REC', 122, 300); ctx.font = `bold 38px ${FONT}`; ctx.fillText(stamp, 82, 356); ctx.restore();
  };

  // ---------- props ----------
  function lemon(x, cx, cy, s, o = {}) { // o.dry 0..1 (wrinkled, flat), o.bites n
    x.save(); x.translate(cx, cy); x.scale(s, s * (1 - 0.35 * (o.dry || 0))); x.rotate(o.rot || 0);
    ellipse(x, 0, 0, 60, 46); fillStroke(x, o.dry > 0.5 ? '#c8b040' : LEMON, OUT, 4);
    ellipse(x, 62, 0, 10, 8); fillStroke(x, o.dry > 0.5 ? '#c8b040' : LEMON, OUT, 3);
    x.fillStyle = 'rgba(255,255,255,0.45)'; ellipse(x, -18, -16, 16, 8, -0.3); x.fill();
    if (o.dry) { x.strokeStyle = `rgba(90,70,20,${0.6 * o.dry})`; x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(-44 + i * 16, -30); x.quadraticCurveTo(-38 + i * 16, 0, -46 + i * 16, 30); x.stroke(); } }
    if (o.bites) { const r = mulberry32(o.seed || 3); x.fillStyle = 'rgba(60,40,10,0.85)';
      for (let i = 0; i < o.bites; i++) { const a = r() * Math.PI * 2, d = 20 + r() * 26; for (let k = 0; k < 5; k++) { ellipse(x, Math.cos(a) * d + (k - 2) * 5, Math.sin(a) * d * 0.75 + Math.abs(k - 2) * 2, 2.2, 3.2); x.fill(); } } }
    x.restore();
  }
  function chilli(x, cx, cy, s, rot) { x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s); x.beginPath(); x.moveTo(-8, 0); x.quadraticCurveTo(-12, 60, 4, 110); x.quadraticCurveTo(14, 60, 8, 0); x.closePath(); fillStroke(x, CHILLI, OUT, 3); rrect(x, -7, -14, 14, 16, 4); fillStroke(x, '#5a7a2a', OUT, 3); x.restore(); }
  function charm(x, cx, cy, s, t = 0, sway = 1) { // thread, one lemon, seven chillies
    x.save(); x.translate(cx, cy); x.rotate(Math.sin(t * 1.4) * 0.06 * sway); x.scale(s, s);
    x.strokeStyle = '#e8e0d0'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -20); x.lineTo(0, 330); x.stroke();
    lemon(x, 0, 40, 0.9, { rot: Math.PI / 2 });
    for (let i = 0; i < 7; i++) chilli(x, (i % 2 ? 1 : -1) * 6, 110 + i * 30, 0.55, (i % 2 ? 1 : -1) * 0.25);
    x.restore();
  }
  function door(x, cx, cy, s, o = {}) { // flat front door, nail at the top, optional charm
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -260, -560, 520, 1180, 10); fillStroke(x, '#8a5a3a', OUT, 8);
    for (const [y, h] of [[-500, 420], [-40, 600]]) { rrect(x, -210, y, 420, h, 8); x.strokeStyle = 'rgba(40,20,10,0.5)'; x.lineWidth = 5; x.stroke(); }
    ellipse(x, 200, 60, 16, 16); fillStroke(x, '#d4b060', OUT, 4);
    rrect(x, -300, -620, 600, 60, 6); fillStroke(x, '#e8dccc', OUT, 6); // frame top
    ellipse(x, 0, -585, 7, 7); fillStroke(x, '#606060', OUT, 3); // the nail
    if (o.mark) { x.fillStyle = 'rgba(200,190,150,0.9)'; x.fillRect(-4, -578, 8, 12); }
    if (o.charm) charm(x, 0, -585, 0.85, o.t || 0);
    rrect(x, -90, -320, 180, 70, 8); fillStroke(x, '#e8d8b0', OUT, 4); x.font = `bold 40px ${FONT}`; x.fillStyle = '#3a2a1a'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.num || '704', 0, -285); x.textAlign = 'left';
    x.restore();
  }
  function fridge(x, cx, cy, s, o = {}) { // o.open 0..1, o.lock, o.light
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -230, -620, 460, 1240, 30); fillStroke(x, '#d8dee2', OUT, 8);
    if ((o.open || 0) > 0.02) {
      rrect(x, -210, -600, 420, 1200, 16); x.fillStyle = o.light ? '#f4fbff' : '#b8c4cc'; x.fill();
      for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(120,140,150,0.6)'; x.fillRect(-210, -380 + i * 240, 420, 8); }
      if (o.inside) o.inside(x);
      // door swung open to the left (foreshortened)
      x.save(); x.beginPath(); poly(x, [[-230, -620], [-230 - 300 * o.open, -580], [-230 - 300 * o.open, 580], [-230, 620]]); fillStroke(x, '#c8d0d6', OUT, 8); x.restore();
    } else {
      x.strokeStyle = 'rgba(60,70,80,0.5)'; x.lineWidth = 5; x.beginPath(); x.moveTo(-230, -180); x.lineTo(230, -180); x.stroke();
      rrect(x, 170, -500, 22, 260, 10); fillStroke(x, '#9aa4ac', OUT, 4); rrect(x, 170, -120, 22, 320, 10); fillStroke(x, '#9aa4ac', OUT, 4);
      if (o.lock) { // chain + padlock across both handles
        x.strokeStyle = '#7a7a70'; x.lineWidth = 10; x.beginPath(); x.moveTo(181, -260); x.quadraticCurveTo(250, -200, 181, -130); x.stroke();
        x.save(); x.translate(220, -190); x.rotate(Math.sin((o.t || 0) * 9) * 0.25 * (o.tug || 0));
        x.beginPath(); x.arc(0, -10, 26, Math.PI, 0); x.lineWidth = 9; x.strokeStyle = '#b0b0a8'; x.stroke(); rrect(x, -36, -10, 72, 62, 8); fillStroke(x, '#c8a030', OUT, 4); ellipse(x, 0, 18, 6, 8); x.fillStyle = OUT; x.fill(); x.restore();
      }
    }
    x.restore();
  }
  // खट्टी: very tall, thin, dry, yellow-grey pitted skin, puckered mouth with many small teeth, long yellowed fingers
  function khatti(x, cx, cy, s, t, o = {}) {
    x.save(); x.translate(cx, cy); x.scale(s, s); x.rotate(o.rot || 0);
    const skin = '#c8b060', dark = '#6a5a20';
    // long hair hanging
    x.fillStyle = '#14110c'; x.beginPath(); x.moveTo(-90, -40); x.quadraticCurveTo(-130, 300, -70, 620 + 20 * Math.sin(t)); x.lineTo(80, 620 + 20 * Math.sin(t + 1)); x.quadraticCurveTo(130, 300, 90, -40); x.closePath(); x.fill();
    // thin body
    if (!o.headOnly) { x.beginPath(); x.moveTo(-50, 120); x.quadraticCurveTo(-70, 500, -40, 900); x.lineTo(40, 900); x.quadraticCurveTo(70, 500, 50, 120); x.closePath(); fillStroke(x, '#8a7a5a', OUT, 5); }
    // head: long oval, pitted
    ellipse(x, 0, 0, 82, 120); fillStroke(x, skin, OUT, 6);
    const r = mulberry32(5); x.fillStyle = 'rgba(110,90,30,0.55)'; for (let i = 0; i < 26; i++) { ellipse(x, -60 + r() * 120, -90 + r() * 180, 3 + r() * 3, 3 + r() * 3); x.fill(); }
    // hollow eyes with a pinpoint
    for (const sd of [-1, 1]) { ellipse(x, sd * 32, -22, 22, 30); x.fillStyle = '#0a0804'; x.fill(); ellipse(x, sd * 30, -18, 3.5, 3.5); x.fillStyle = '#f8f0c0'; x.fill(); }
    // puckered mouth: a ring of tiny teeth
    const mo = o.mouth ?? 0.4; ellipse(x, 0, 66, 18 + 10 * mo, 12 + 16 * mo); x.fillStyle = '#2a0c08'; x.fill(); x.strokeStyle = dark; x.lineWidth = 3; x.stroke();
    x.fillStyle = '#f0e8c8'; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; x.save(); x.translate(Math.cos(a) * (15 + 10 * mo), 66 + Math.sin(a) * (10 + 16 * mo)); x.rotate(a + Math.PI / 2); poly(x, [[-3, 0], [3, 0], [0, 8]]); x.fill(); x.restore(); }
    for (let i = 0; i < 8; i++) { x.strokeStyle = 'rgba(80,60,20,0.6)'; x.lineWidth = 2; const a = i / 8 * Math.PI * 2; x.beginPath(); x.moveTo(Math.cos(a) * 30, 66 + Math.sin(a) * 26); x.lineTo(Math.cos(a) * 44, 66 + Math.sin(a) * 38); x.stroke(); }
    x.restore();
  }
  function longHand(x, x0, y0, x1, y1, s, t, o = {}) { // a thin arm from (x0,y0) to a hand at (x1,y1) with long yellowed fingers
    x.save(); x.strokeStyle = '#8a7a5a'; x.lineWidth = 26 * s; x.lineCap = 'round'; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo((x0 + x1) / 2 + 60 * s, (y0 + y1) / 2 - 80 * s, x1, y1); x.stroke();
    x.translate(x1, y1); x.rotate(o.rot || 0); x.scale(s, s);
    ellipse(x, 0, 0, 34, 26); fillStroke(x, '#c8b060', OUT, 4);
    const pinch = o.pinch ?? 0;
    for (let i = 0; i < 4; i++) { const a = -0.6 + i * 0.35 + pinch * (0.6 - i * 0.3), len = 120 + 20 * Math.sin(i * 2.3);
      x.save(); x.rotate(a); x.beginPath(); x.moveTo(-5, 0); x.quadraticCurveTo(-8 + 4 * Math.sin(t * 2 + i), len * 0.6, 0, len); x.quadraticCurveTo(8, len * 0.6, 5, 0); x.closePath(); fillStroke(x, '#d8c070', OUT, 3);
      ellipse(x, 0, len - 6, 5, 8); x.fillStyle = '#8a7020'; x.fill(); x.restore(); }
    x.restore();
  }
  const kitchen = (night) => cached(night ? 'nm-kitchen-n' : 'nm-kitchen-d', (x) => {
    x.fillStyle = night ? '#141c24' : linear(x, 0, 0, 0, H, [[0, '#f6e8cc'], [1, '#e0c8a0']]); x.fillRect(-300, -300, W + 600, H + 600);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) { x.strokeStyle = night ? 'rgba(80,100,120,0.25)' : 'rgba(150,120,80,0.25)'; x.lineWidth = 3; x.strokeRect(-200 + c * 170, 500 + r * 120, 170, 120); }
    x.fillStyle = night ? '#1c242c' : '#9a6a44'; x.fillRect(-300, 1220, W + 600, 900);
    x.fillStyle = night ? '#28323c' : '#d8c8b0'; x.fillRect(-300, 1180, W + 600, 50);
    if (!night) { rrect(x, -80, 140, 380, 320, 8); x.fillStyle = '#fff6dc'; x.fill(); x.strokeStyle = '#8a6a50'; x.lineWidth = 10; x.stroke(); }
  });
  const room = (night) => cached(night ? 'nm-room-n' : 'nm-room-d', (x) => {
    x.fillStyle = night ? '#121a20' : linear(x, 0, 0, 0, H, [[0, '#f0e0c4'], [1, '#d4b894']]); x.fillRect(-300, -300, W + 600, H + 600);
    x.fillStyle = night ? '#182028' : '#b08a64'; x.fillRect(-300, 1400, W + 600, 900);
  });

  function hud(ctx, lines, x0, y0, a = 1) {
    ctx.save(); ctx.globalAlpha = a; ctx.font = `bold 46px ${FONT}`;
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 60;
    rrect(ctx, x0, y0, w, 30 + lines.length * 62, 14); ctx.fillStyle = 'rgba(10,12,16,0.72)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.stroke();
    ctx.textBaseline = 'middle'; lines.forEach((l, i) => { ctx.fillStyle = i === lines.length - 1 ? '#ffd23a' : '#fff'; ctx.fillText(l, x0 + 30, y0 + 46 + i * 62); });
    ctx.restore();
  }
  function board(x, cx, cy, s) { // society notice board
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -300, -240, 600, 480, 14); fillStroke(x, '#3a5a3a', OUT, 8);
    rrect(x, -260, -200, 520, 400, 8); fillStroke(x, '#fbf6e8', OUT, 4);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1a1a1a';
    x.font = `bold 40px ${FONT}`; x.fillText('सूचना', 0, -150);
    x.font = `bold 46px ${FONT}`; x.fillText('नींबू-मिर्ची', 0, -60); x.fillText('टाँगना मना', 0, 4);
    x.fillStyle = '#c82020'; x.font = `bold 52px ${FONT}`; x.fillText('₹500 जुर्माना', 0, 90);
    x.fillStyle = '#555'; x.font = `32px ${FONT}`; x.fillText('— सेक्रेटरी', 120, 160); x.textAlign = 'left';
    ellipse(x, -240, -220, 10, 10); x.fillStyle = '#c82020'; x.fill(); ellipse(x, 240, -220, 10, 10); x.fill();
    x.restore();
  }

  const shots = [
    { // S1 bright corridor: the notice board and a clean door with an empty nail (hook + cover)
      grade: ['#ffb070', 0.05], vig: 0.6,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 2.4, blur: 8, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#f4ead8'], [1, '#d8c8ac']]); x.fillRect(-300, -300, W + 600, H + 600); x.fillStyle = '#b8a888'; x.fillRect(-300, 1560, W + 600, 700); } },
          { z: 1.3, draw: (x) => door(x, 800, 1060, 0.9, { mark: true }) },
          { z: 1, draw: (x) => board(x, 400, 690, 1.25) }, /* Dec 16: down 90 px so the cover's board text sits inside the y 420-1500 safe zone */
        ], cam(env, 1.0, 1.1, 0, 30, 0, -30), env.t);
        sun(ctx, env, 1000);
      },
    },
    { // S2 macro: a fridge lemon squeezed; peel whole, nothing inside; weight readout
      grade: ['#ffb070', 0.04], vig: 0.7,
      draw(ctx, env) {
        const sq = smooth((env.t - st('l04')) / 1.0);
        composeLayers(ctx, [
          { z: 2.2, blur: 14, ...kitchen(false) },
          { z: 1, draw: (x) => { lemon(x, 540, 980, 4.2, { dry: 0.3 + 0.7 * sq, rot: 0.1 }); drawHand(x, 380, 1150, 2.2, { rot: 0.5 + 0.2 * sq, pose: 'fist' }); drawHand(x, 720, 1150, 2.2, { rot: -0.5 - 0.2 * sq, pose: 'fist' }); } },
        ], cam(env, 1.0, 1.12, 0, 0, 0, 40), env.t);
        sun(ctx, env); hud(ctx, ['NIMBU', `48 g  से  ${Math.round(48 - 42 * sq)} g`], 600, 380, smooth((env.t - st('l03')) / 0.4));
      },
    },
    { // S3 warm memory: Dadi threading a lemon and seven chillies
      grade: ['#ffa050', 0.12], vig: 0.8,
      draw(ctx, env) {
        const m = say('l05', env.t);
        composeLayers(ctx, [
          { z: 2.4, blur: 14, ...room(false) },
          { z: 1, draw: (x) => { x.save(); x.translate(540, 820); x.scale(2.6, 2.6); drawHead(x, dadi({ mouth: 'smile', eyes: { lids: 0.45, lookY: 0.6, open: blink(env.t, 3) } })); x.restore();
            charm(x, 540, 1250, 1.3, env.t, 0.4); drawHand(x, 420, 1320, 1.4, { skin: SKIN.old, rot: 0.3, pose: 'fist' }); drawHand(x, 680, 1240, 1.4, { skin: SKIN.old, rot: -0.3, pose: 'point' }); } },
        ], cam(env, 1.04, 1.14, 0, 0, 0, -30), env.t);
        dust(ctx, env.t, { n: 30, alpha: 0.35, bokeh: true });
      },
    },
    { // S4 the secretary pulls the charm off the door; Dadi watches from the sofa
      grade: ['#ffb070', 0.05], vig: 0.66,
      draw(ctx, env) {
        const off = smooth((env.t - st('l06')) / 1.2);
        composeLayers(ctx, [
          { z: 2.4, blur: 10, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#f4ead8'], [1, '#d8c8ac']]); x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1.4, draw: (x) => door(x, 420, 980, 0.9, { charm: off < 0.4, t: env.t }) },
          { z: 1.1, draw: (x) => { drawCharacter(x, papa({ clothes: '#e8e8e8', sleeve: '#e8e8e8', glasses: true, mustache: true, mustacheColor: '#888', brows: 'angry', eyes: { lookX: -0.6 } }), 760, 820, 1.25); if (off >= 0.4) { charm(x, 640 + 60 * off, 1080, 0.8, env.t, 2); drawHand(x, 640 + 60 * off, 1090, 0.9, { rot: 0.2, pose: 'fist' }); } } },
          { z: 0.8, blur: 2, draw: (x) => { x.save(); x.translate(150, 1520); x.scale(1.6, 1.6); drawHead(x, dadi({ mouth: 'neutral', brows: 'worried', eyes: { lids: 0.3, lookX: 0.7, open: blink(env.t, 6) } })); x.restore(); } },
        ], cam(env, 1.0, 1.08, 0, 0, 0, 0), env.t);
        sun(ctx, env);
      },
    },
    { // S5 macro: lemons on the counter covered in tiny bite marks
      grade: ['#ffb070', 0.04], vig: 0.74,
      draw(ctx, env) {
        const b = env.t >= st('l08') ? 1 : 0, n = Math.round(lerp(0, 9, smooth((env.t - st('l08')) / 1.5)));
        composeLayers(ctx, [
          { z: 2.2, blur: 12, ...kitchen(false) },
          { z: 1, draw: (x) => { lemon(x, 330, 1050, 2.4, { dry: 0.8, bites: n, seed: 2 }); lemon(x, 720, 980, 2.8, { dry: 0.7, bites: n + 2, seed: 4, rot: 0.4 }); lemon(x, 560, 1300, 2.2, { dry: 0.9, bites: n, seed: 7, rot: -0.3 }); } },
        ], cam(env, 1.02, 1.3, 0, 60, 0, 40), env.t);
        sun(ctx, env); if (b) hud(ctx, ['DAANT KE NISHAAN', `${n * 5}+`], 120, 380, smooth((env.t - st('l08')) / 0.3));
      },
    },
    { // S6 night memory: the fridge open, cold light; a thin woman folded inside sucking a lemon (AUDIT window threat)
      grade: ['#80c0ff', 0.06], vig: 0.86,
      draw(ctx, env) {
        const op = smooth((env.t - st('l10')) / 0.7), see = smooth((env.t - st('l11')) / 0.8);
        composeLayers(ctx, [
          { z: 2.2, ...kitchen(true) },
          { z: 1, draw: (x) => { glow(x, 560, 960, 640, '220,240,255', 0.5 * op);
            fridge(x, 560, 960, 1.15, { open: op, light: true, inside: (y) => { if (see > 0) { y.save(); y.globalAlpha = see; khatti(y, 0, -260, 1.1, env.t, { rot: 0.5, mouth: 0.25 + 0.15 * Math.sin(env.t * 6), headOnly: false }); lemon(y, 40, -150, 0.9, { dry: 0.5 + 0.4 * Math.sin(env.t * 3) }); longHand(y, 40, -40, 30, -170, 0.9, env.t, { rot: Math.PI, pinch: 0.6 }); y.restore(); } } }); } },
        ], cam(env, 1.0, 1.18, 0, 0, 40, -40), env.t);
      },
    },
    { // S7 light on, fridge shut, Dadi in the kitchen with puckered lips (face reaction 40%+)
      grade: ['#ffb070', 0.05], vig: 0.78,
      draw(ctx, env) {
        const pk = smooth((env.t - st('l15')) / 0.8);
        composeLayers(ctx, [
          { z: 2.4, blur: 14, ...kitchen(false) },
          { z: 1.5, blur: 4, draw: (x) => fridge(x, 860, 900, 0.9, {}) },
          { z: 1, draw: (x) => { x.save(); x.translate(500, 860); x.scale(3.2, 3.2); drawHead(x, dadi({ mouth: pk > 0.3 ? 'round' : 'neutral', mouthOpen: 0.1, brows: 'neutral', eyes: { lids: 0.2, size: 1.05, lookX: 0.1, open: blink(env.t, 2) } })); x.restore();
            if (pk > 0) { x.strokeStyle = `rgba(90,50,30,${0.6 * pk})`; x.lineWidth = 4; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; x.beginPath(); x.moveTo(500 + Math.cos(a) * 50, 1050 + Math.sin(a) * 30); x.lineTo(500 + Math.cos(a) * 90, 1050 + Math.sin(a) * 55); x.stroke(); } } } },
        ], cam(env, 1.0, 1.16, 0, 0, 0, 60), env.t);
        sun(ctx, env);
      },
    },
    { // S8 the doctor says it is age; Papa padlocks the fridge, key into his pocket
      grade: ['#ffb070', 0.04], vig: 0.68,
      draw(ctx, env) {
        const lk = env.t >= st('l21'), turn = smooth((env.t - st('l21')) / 0.8);
        composeLayers(ctx, [
          { z: 2.4, blur: 12, ...kitchen(false) },
          { z: 1, draw: (x) => { fridge(x, 540, 960, 1.1, { lock: lk });
            if (lk) drawHand(x, 820 + 120 * smooth((env.t - st('l22')) / 0.8), 760 + 300 * smooth((env.t - st('l22')) / 0.8), 1.4, { rot: -0.4 + turn, pose: 'fist' });
            if (!lk) { x.save(); x.translate(860, 1500); x.scale(1.4, 1.4); drawHead(x, papa({ brows: 'worried', eyes: { lookX: -0.4 } })); x.restore(); } } },
        ], cam(env, 1.0, 1.1, 0, 0, 0, 0), env.t);
        sun(ctx, env);
      },
    },
    { // S9 three mornings: Dadi's mouth sinks a little more; she pushes the plate away
      grade: ['#ffb070', 0.05], vig: 0.74,
      draw(ctx, env) {
        const k = clamp((env.t - st('l23')) / Math.max(1, en('l27') - st('l23'))), day = Math.min(3, 1 + Math.floor(k * 3));
        composeLayers(ctx, [
          { z: 2.4, blur: 14, ...room(false) },
          { z: 1, draw: (x) => { x.save(); x.translate(540, 820); x.scale(3.0, 3.0); drawHead(x, dadi({ mouth: 'frown', brows: 'worried', headY: 0, eyes: { lids: 0.4 + 0.15 * k, lookY: 0.5, open: blink(env.t, 7) } }));
            x.fillStyle = `rgba(80,40,30,${0.25 + 0.4 * k})`; ellipse(x, -48, 58, 18, 26 * k + 4); x.fill(); ellipse(x, 48, 58, 18, 26 * k + 4); x.fill(); x.restore();
            ellipse(x, 540 + 160 * smooth((env.t - st('l26')) / 0.6), 1480, 230, 70); fillStroke(x, '#e8e8e8', OUT, 6); ellipse(x, 540 + 160 * smooth((env.t - st('l26')) / 0.6), 1470, 150, 40); x.fillStyle = '#d8a030'; x.fill(); } },
        ], cam(env, 1.02, 1.12, 0, 0, 0, 0), env.t);
        sun(ctx, env); hud(ctx, ['SUBAH', `दिन ${day}`], 90, 360, 1);
      },
    },
    { // S10 phone camera on a shelf, night vision: 3 AM, Dadi tugs the padlock, cries, lies back, opens her mouth
      grade: ['#60a070', 0.04], vig: 0.8,
      draw(ctx, env) {
        const lie = smooth((env.t - st('l32')) / 0.8), tug = env.t > st('l30') && env.t < st('l31') + 1 ? 1 : 0, mo = smooth((env.t - st('l33')) / 0.6);
        composeLayers(ctx, [
          { z: 2.2, ...room(true) },
          { z: 1.4, draw: (x) => fridge(x, 830, 860, 0.8, { lock: true, tug, t: env.t }) },
          { z: 1, draw: (x) => { rrect(x, 60, 1360, 960, 240, 30); fillStroke(x, '#3a3a44', OUT, 6); // the bed
            if (lie < 1) { x.save(); x.globalAlpha = 1 - lie; drawCharacter(x, dadi({ mouth: 'frown', brows: 'worried', eyes: { lids: 0.5 } }), 640, 820, 1.05); x.restore(); }
            if (lie > 0) { x.save(); x.globalAlpha = lie; x.translate(380, 1340 + Math.sin(env.t * 2.2) * 6); x.rotate(-Math.PI / 2 + Math.sin(env.t * 1.3) * 0.015); x.scale(1.3, 1.3); drawHead(x, dadi({ mouth: mo > 0.2 ? 'open' : 'neutral', mouthOpen: 0.3 + 0.6 * mo + 0.06 * Math.sin(env.t * 2.2), eyes: { lids: 0.7 } })); x.restore(); } } },
        ], cam(env, 1.0, 1.06, 0, 0, 0, 0), env.t);
        const s = Math.floor(14 + (env.t - st('l28')));
        nv(ctx, env, `03:00:${String(Math.max(14, s) % 60).padStart(2, '0')}`);
      },
    },
    { // S11 the hard moment: she comes down from the ceiling and wrings Dadi's tongue like a lemon; Dadi stays still
      grade: ['#60a070', 0.04], vig: 0.86,
      draw(ctx, env) {
        const down = smooth((env.t - st('l34')) / 1.4), grab = smooth((env.t - st('l36')) / 0.6), wring = smooth((env.t - st('l37')) / 0.8);
        composeLayers(ctx, [
          { z: 2.2, ...room(true) },
          { z: 1, draw: (x) => { x.save(); x.translate(540, 1320); x.scale(2.6, 2.6); x.rotate(-Math.PI / 2); drawHead(x, dadi({ mouth: 'open', mouthOpen: 0.9, eyes: { lids: 0.85 } })); x.restore();
            // tongue pulled out
            if (grab > 0) { x.save(); x.translate(720, 1320); x.rotate(Math.sin(env.t * 10) * 0.12 * wring); rrect(x, 0, -18, 50 + 120 * grab, 36, 18); fillStroke(x, '#c87070', OUT, 4); x.restore(); }
            khatti(x, 820, lerp(-500, 520, down), 2.2, env.t, { rot: Math.PI, mouth: 0.6, headOnly: true });
            longHand(x, 820, lerp(-700, 300, down), 900 + 120 * grab, lerp(400, 1300, down), 1.6, env.t, { rot: -Math.PI / 2 + wring * Math.sin(env.t * 6) * 0.6, pinch: grab }); } },
        ], cam(env, 1.04, 1.24, 0, 80, -40, 60), env.t);
        nv(ctx, env, '03:02:41');
      },
    },
    { // S12 the reveal: the empty nail on the door, the padlock; Dadi pressing the narrator's door shut at night
      grade: ['#ffb070', 0.04], vig: 0.78,
      draw(ctx, env) {
        const fridgeBeat = env.t >= st('l47') && env.t < st('l48'), shut = env.t >= st('l48');
        composeLayers(ctx, [
          { z: 2.4, blur: 8, ...(shut ? room(true) : kitchen(false)) },
          { z: 1, draw: (x) => {
            if (shut) { door(x, 540, 1000, 1.0, { num: 'मेरा कमरा' }); drawHand(x, 470, 900, 1.5, { skin: SKIN.old, rot: -0.2, pose: 'open' }); drawHand(x, 610, 1060, 1.5, { skin: SKIN.old, rot: 0.2, pose: 'open' }); }
            else if (fridgeBeat) fridge(x, 540, 960, 1.15, { lock: true });
            else door(x, 540, 1000, 1.05, { mark: true }); } },
        ], cam(env, 1.0, 1.16, 0, 0, -20, 40), env.t);
        if (!shut) sun(ctx, env);
      },
    },
    { // S13 morning: the fine paid, a fresh nimbu-mirchi on the door; Dadi tastes dal and smiles
      grade: ['#ffb070', 0.05], vig: 0.62,
      draw(ctx, env) {
        const dal = env.t >= st('l53');
        composeLayers(ctx, [
          { z: 2.4, blur: 10, ...(dal ? room(false) : { draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#f4ead8'], [1, '#d8c8ac']]); x.fillRect(-300, -300, W + 600, H + 600); } }) },
          { z: 1, draw: (x) => { if (!dal) { door(x, 540, 1000, 1.0, { charm: env.t >= st('l52'), t: env.t }); if (env.t < st('l52')) hud(x, ['JURMANA', '₹500  PAID'], 120, 330, 1); }
            else { x.save(); x.translate(540, 840); x.scale(3.0, 3.0); drawHead(x, dadi({ mouth: say('l54', env.t) > 0.05 ? 'talk' : 'smile', mouthOpen: say('l54', env.t) * 0.5, eyes: { lids: 0.35, open: blink(env.t, 9) } })); x.restore(); ellipse(x, 540, 1500, 200, 60); fillStroke(x, '#c0c0c8', OUT, 6); ellipse(x, 540, 1490, 150, 36); x.fillStyle = '#e0b040'; x.fill(); } } },
        ], cam(env, 1.0, 1.1, 0, 0, 0, -30), env.t);
        sun(ctx, env);
      },
    },
    { // S14 the narrator's window with a lemon on a string; last image: a pillow in morning light with rows of tiny bite marks
      grade: ['#ffb070', 0.04], vig: 0.72,
      draw(ctx, env) {
        const pil = env.t >= st('l60');
        composeLayers(ctx, [
          { z: 2.4, blur: 10, ...room(false) },
          { z: 1, draw: (x) => {
            if (!pil) { rrect(x, 200, 300, 680, 900, 10); x.fillStyle = '#fff6dc'; x.fill(); x.strokeStyle = '#8a6a50'; x.lineWidth = 14; x.stroke(); x.fillStyle = '#8a6a50'; x.fillRect(532, 300, 16, 900); x.fillRect(200, 742, 680, 16);
              x.strokeStyle = '#e8e0d0'; x.lineWidth = 3; x.beginPath(); x.moveTo(540, 300); x.lineTo(540, 560); x.stroke(); lemon(x, 540, 600, 1.4, { rot: Math.PI / 2 + Math.sin(env.t) * 0.1, dry: env.t >= st('l58') ? 0.6 : 0 }); }
            else { rrect(x, 120, 700, 840, 560, 90); fillStroke(x, '#f6f2ea', OUT, 6); x.fillStyle = 'rgba(200,190,170,0.4)'; ellipse(x, 540, 980, 300, 160); x.fill();
              const n = Math.round(lerp(1, 6, smooth((env.t - st('l61')) / 1.2))), r = mulberry32(11); x.fillStyle = 'rgba(120,60,40,0.8)';
              for (let i = 0; i < n; i++) { const cx = 300 + r() * 480, cy = 820 + r() * 320; for (const sd of [-1, 1]) for (let k = 0; k < 11; k++) { const a = k / 10 * Math.PI; ellipse(x, cx + Math.cos(a) * 58, cy + sd * Math.sin(a) * 30, 5, 9, a); x.fill(); } } } } },
        ], cam(env, 1.0, 1.2, 0, 0, 0, 40), env.t);
        sun(ctx, env);
      },
    },
    { // S15 black
      grade: ['#000000', 0], vig: 0,
      draw(ctx) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); },
    },
  ];
  return { duration: END + 3.6, shots, capY: 1330, keywords: {}, hits: [] };
}
