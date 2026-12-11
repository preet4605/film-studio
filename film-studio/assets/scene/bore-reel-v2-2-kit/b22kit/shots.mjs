// Boring reel v2.1 (NIGHT). Readable moonlit room (Love's part 1 look): blue moon key through the curtain gap, Aashu's phone
// as the one warm-cold source, darkness in the corners, never over the threat. The creature is seen big and clearly at every
// scare and comes closer each time: reel -> under the bed -> light pool -> bed foot -> bed edge -> behind her neck.
// Every shot names its light. Motion in every shot (2-4% zoom/s + idle twitch). Red lift only at the mimic, card 3, and the rise.
import { W, H, composeLayers, fog, glow, ellipse, rrect, poly, fillStroke, radial, linear, lerp, smooth, easeInOut, clamp, noise1, mulberry32, talkAmt, FONT, blink, vignette, grain } from '../kit/core.mjs';
import { lamp, keep, lightPost } from '../kit/light.mjs';
import { aashuHead, aashuUpper, aashuLying, aashuBack, terrorEyes, bow, gingham, AASHU_SKIN, PINK, PINK_D, HAIR } from './chars_aashu.mjs';
import { creatureCrawl, creatureStand, creatureFace, creatureArm, creatureHurt } from './creature.mjs';
import { cassetteRecorder, radioShelf } from './radio.mjs';
import { ruleCard } from './rulecard.mjs';
import { hanumanImpact } from './hanuman.mjs';
import { OUT, PHONE_C, wall, curtainWindow, poster, fairyLights, bedBack, pillow, phoneFront, screenUI, reelFrame, reelUI, sticker, glitch } from './sets.mjs';

const ease = easeInOut;
const MOON = '135,160,230';
// camera: slow push in every shot (~3%/s), shake only on hits
const cam = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => { const p = ease(env.p); return { x: lerp(x0, x1, p), y: lerp(y0, y1, p), zoom: lerp(z0, z1, p) * (1 + 0.04 * (env.hit || 0)), shakeX: env.shakeX, shakeY: env.shakeY }; };

// ---------- the room, side-on (new set: almirah left, shelf with Dadi's recorder, window right, bed with the dark gap under it) ----------
export function almirah(x, ax = 40, ay = 300, aw = 330, ah = 880) {
  rrect(x, ax, ay, aw, ah, 8); fillStroke(x, '#5a4a52', OUT, 6);
  rrect(x, ax + 14, ay + 14, aw / 2 - 20, ah - 60, 6); fillStroke(x, '#62525a', OUT, 4); rrect(x, ax + aw / 2 + 6, ay + 14, aw / 2 - 20, ah - 60, 6); fillStroke(x, '#62525a', OUT, 4);
  for (const hx of [ax + aw / 2 - 18, ax + aw / 2 + 18]) { rrect(x, hx - 5, ay + ah * 0.45, 10, 60, 4); x.fillStyle = '#b8a070'; x.fill(); }
  rrect(x, ax + 40, ay - 60, 120, 60, 6); fillStroke(x, '#4a3a2e', OUT, 4); // suitcase on top
}
export function roomWall(x, t, o = {}) {
  wall(x, { col: o.wallCol || '#626a8c' });
  curtainWindow(x, o.winX ?? 720, o.winY ?? 240, 300, 560, { gap: o.gap ?? 70, dawn: o.dawn || 0 });
  if (o.almirah !== false) almirah(x);
  poster(x, 430, 330, 150, 200, '#6a4a5a', '#8a7a6a');
  if (o.shelf !== false) { x.save(); x.translate(o.shelfX ?? 520, o.shelfY ?? 900); x.scale(0.72, 0.72); radioShelf(x, { t, state: o.tape || 'off', level: o.level || 0 }); x.restore(); }
  x.fillStyle = '#3e3448'; x.fillRect(-500, 1150, W + 1000, 40); // skirting
}
export function floor(x, y = 1190, col = '#4a4258') {
  poly(x, [[-600, y], [W + 600, y], [W + 900, H + 500], [-900, H + 500]]); x.fillStyle = col; x.fill();
  x.strokeStyle = 'rgba(0,0,0,0.28)'; x.lineWidth = 4; for (let i = -8; i < 16; i++) { x.beginPath(); x.moveTo(i * 120, y); x.lineTo(i * 260 - 700, H + 500); x.stroke(); }
}
// bed side-on: mattress top at y, the black gap underneath (where it lives), sheet edge hanging
export function bedSide(x, t, o = {}) {
  const y = o.y ?? 1240, x0 = o.x0 ?? -200, x1 = o.x1 ?? 860, slide = o.slide || 0;
  x.fillStyle = '#05060a'; x.fillRect(x0 + 20, y + 90, x1 - x0 - 40, 230); // the gap
  for (const lx of [x0 + 40, x1 - 60]) { rrect(x, lx, y + 90, 40, 240, 4); fillStroke(x, '#3a2a22', OUT, 4); }
  rrect(x, x0, y + 40, x1 - x0, 60, 6); fillStroke(x, '#4a3226', OUT, 5); // frame rail
  rrect(x, x0 + 10, y - 40, x1 - x0 - 20, 90, 20); fillStroke(x, '#7a6a90', OUT, 5); // mattress + sheet
  // sheet hanging over the side; slide (0..1) pulls it down toward the floor at the foot
  x.beginPath(); x.moveTo(x0 + 10, y + 30); x.lineTo(x1 - 10, y + 30);
  const hang = 70 + 260 * slide;
  for (let i = 10; i >= 0; i--) { const sx = x0 + 10 + (x1 - x0 - 20) * i / 10, k = i / 10; x.lineTo(sx, y + 30 + lerp(60, hang, k * k) + Math.sin(i * 1.7 + t * 0.6) * 8); }
  x.closePath(); x.fillStyle = '#6a5a80'; x.fill(); x.lineWidth = 4; x.strokeStyle = OUT; x.stroke();
  x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 5; for (let i = 1; i < 9; i++) { const sx = x0 + 10 + (x1 - x0 - 20) * i / 10; x.beginPath(); x.moveTo(sx, y + 36); x.lineTo(sx + 6, y + 30 + lerp(56, hang, (i / 10) ** 2)); x.stroke(); }
  if (o.pillow !== false) { ellipse(x, x0 + 150, y - 50, 120, 40); fillStroke(x, '#8a86a6', OUT, 4); }
}
const dust = (x, t, y0 = 700, h = 700, a = 0.35) => { x.fillStyle = `rgba(200,212,255,${a})`; for (let i = 0; i < 20; i++) { const qx = (i * 97 + t * 10 * (1 + (i % 3))) % (W + 200) - 100, qy = y0 + ((i * 53 + t * 7) % h); x.beginPath(); x.arc(qx, qy, 1.5 + (i % 3), 0, 6.28); x.fill(); } };
const moonBeam = (x, a = 0.55) => lamp(x, 760, 1350, 900, MOON, a, 'moon');
// Aashu sitting up in bed (side-on room, small): head origin
export function aashuSit(x, px, py, s, o = {}) { x.save(); x.translate(px, py); x.scale(s, s); aashuUpper(x, { arms: o.arms || 'phone' }); aashuHead(x, { t: o.t, eyes: o.eyes, brows: o.brows, mouth: o.mouth, mouthOpen: o.mouthOpen, tremble: o.tremble, handMouth: o.handMouth, tears: o.tears, sweat: o.sweat, bowShake: o.bowShake, pressed: o.pressed }); x.restore(); }

export function stickerText(ctx, a, text, sq = 1, liked = false) { // the comment-reply sticker; sq squashes it for the flip
  if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a; const x0 = 150, y0 = 300, w = 780, h = 190;
  ctx.translate(0, y0 + h / 2); ctx.scale(1, Math.max(0.02, sq)); ctx.translate(0, -(y0 + h / 2));
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 24; rrect(ctx, x0, y0, w, h, 34); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.shadowBlur = 0;
  ellipse(ctx, x0 + 60, y0 + 62, 30, 30); ctx.fillStyle = PINK; ctx.fill();
  ctx.save(); ctx.translate(x0 + 60, y0 + 78); ctx.scale(0.22, 0.22); bow(ctx, 0, -110, 1, 0.2); ctx.restore();
  ctx.font = `600 32px ${FONT}`; ctx.fillStyle = '#7a7a82'; ctx.fillText(liked ? 'aashu.raat_ko commented' : 'Reply to aashu.raat_ko\'s comment', x0 + 110, y0 + 72);
  ctx.font = `bold 50px ${FONT}, "Noto Color Emoji"`; ctx.fillStyle = '#111'; ctx.fillText(text, x0 + 50, y0 + 148);
  ctx.restore();
}

export default function spec(tl) {
  const L = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
  const word = (id, i) => { const ws = tl.words.filter((w) => w.line_id === id); return ws[Math.max(0, Math.min(i, ws.length - 1))].start_s; };
  const talk = (id, t) => talkAmt(tl, id, t);
  // key times (all from lines, so they follow the real voice)
  const C1 = word('n6', 0) + 0.45, C2 = word('n8', 5), C3 = word('n11', 10); // rule cards on "पहला नियम" / "दूसरा नियम" / "आख़िरी, तीसरा नियम"
  const SNAP = L.n6.end_s + 1.5, DRAG = L.n8.end_s + 0.3, BORE = word('m1', 2);
  // third rule + ending (v2.2): flashback on "उसी सबसे बोर रील से", PLAY pressed on "टेप", jam on "अटक", the rise, the slam, the retreat
  // v2.2 rule 3 (Love's wording): "...तब याद आया, आख़िरी, तीसरा नियम। उसी बोर रील से, जो उसने पूरी देखी थी। वो झटके से उठी, और दादी के टेप रिकॉर्डर की तरफ़ भागी।"
  const FB0 = word('n11', 13) - 0.1, FB1 = word('n11', 22) - 0.1, RUN = word('n11', 26) - 0.1, PRESS = word('n12', 0) - 0.05, JAM = word('n12', 1) + 0.1;
  const RISE0 = L.n12.end_s + 0.2, RISE = L.n12.end_s + 0.8, SLAM = RISE + 1.0, PLAY = SLAM + 0.12, HAN = PLAY + 0.2, RET = HAN + 0.7, GRAB = HAN + 0.95;
  // ending: she watches every reel to the end and likes it; then the tape runs out (cliffhanger)
  const FULL = word('n13', 8), FLIP = word('n13', 9), LIKE = word('n13', 12);
  const TAPE0 = L.a2.end_s + 0.25, TAPEEND = TAPE0 + 2.4, SCR = TAPEEND + 0.4, CUT = TAPEEND + 0.75, END = CUT + 0.5, FINAL = TAPEEND;
  const reelCreature = (env, kk, o = {}) => ({ z: 1.4, draw: (x) => { // in-reel: it crawls out from under the bed toward the lens
    x.save(); x.translate(lerp(o.x0 ?? 360, o.x1 ?? 560, kk), lerp(o.y0 ?? 1180, o.y1 ?? 1400, kk)); const s = lerp(o.s0 ?? 0.55, o.s1 ?? 1.05, kk); x.scale(s, s); creatureCrawl(x, { t: env.t, eye: 0.9 }); x.restore();
    lamp(x, 760, 1100, 700, MOON, 0.6, 'moon'); } });
  const inReelRoom = (env) => [ // her room as the reel shows it: a low, wide angle across the floor to the bed's dark gap
    { z: 4, draw: (x) => { roomWall(x, env.t, { shelf: false }); } },
    { z: 2.6, draw: (x) => { floor(x, 1190); } },
    { z: 2.0, draw: (x) => { bedSide(x, env.t, { y: 980, x0: -120, x1: 980 }); lamp(x, 820, 1300, 700, MOON, 0.55, 'moon'); } },
  ];

  function bareLeg(x, t) {
    // hem of the pink checked dress at the top, calf tapering to the ankle, heel and five toes; origin = the sole
    x.save();
    x.beginPath(); x.moveTo(-40, -560); x.bezierCurveTo(-58, -380, -40, -200, -26, -70); x.lineTo(24, -70); x.bezierCurveTo(34, -220, 50, -380, 44, -560); x.closePath(); fillStroke(x, AASHU_SKIN, '#2a1810', 5);
    x.beginPath(); x.moveTo(-34, -90); x.bezierCurveTo(-50, -30, -40, 0, -10, 4); x.lineTo(110, 6); x.bezierCurveTo(140, 2, 140, -30, 112, -40); x.bezierCurveTo(70, -52, 40, -70, 26, -100); x.closePath(); fillStroke(x, AASHU_SKIN, '#2a1810', 5);
    for (let k = 0; k < 5; k++) { ellipse(x, 118 + k * 5 - (k > 2 ? 10 : 0), -30 + k * 8, 13 - k * 1.5, 10 - k); fillStroke(x, AASHU_SKIN, '#2a1810', 3); }
    x.beginPath(); x.moveTo(-90, -640); x.lineTo(100, -640); x.lineTo(110, -540); for (let i = 0; i < 6; i++) x.lineTo(110 - i * 40, -540 + (i % 2) * 14); x.lineTo(-100, -540); x.closePath(); fillStroke(x, PINK, OUT, 5);
    x.save(); x.clip(); x.strokeStyle = PINK_D; x.lineWidth = 10; for (let i = -3; i < 6; i++) { x.beginPath(); x.moveTo(-100 + i * 40, -640); x.lineTo(-100 + i * 40, -520); x.stroke(); } x.beginPath(); x.moveTo(-110, -600); x.lineTo(120, -600); x.moveTo(-110, -560); x.lineTo(120, -560); x.stroke(); x.restore();
    x.restore();
  }
  const shots = [
    { // S1 0:00 HOOK. Her phone fills the foreground: a reel of the grey thing crawling out from under a bed; behind the phone, Aashu on
      // her stomach, lit cold-white from below. Light: the phone (and the reel's own moonlight inside it); moon gap behind her
      start: 0, vig: 0.7, over: (ctx, env) => sticker(ctx, smooth(env.t / 0.2) * (1 - smooth((env.t - 3.0) / 0.3))),
      draw(ctx, env) {
        const kk = clamp(env.t / 5);
        composeLayers(ctx, [
          { z: 4, draw: (x) => { roomWall(x, env.t, { shelf: false, almirah: false }); } },
          { z: 2.4, draw: (x) => { bedBack(x, 1150); pillow(x, 300, 1120, 1); } },
          { z: 1.8, draw: (x) => { x.save(); x.translate(560, 760); x.scale(1.25, 1.25); aashuLying(x, { t: env.t, eyes: { lids: 0.35, lidColor: '#c99070', lookY: 0.55, open: blink(env.t, 2) }, mouth: 'neutral', phone: false }); x.restore(); lamp(x, 560, 1000, 600, PHONE_C, 0.9); } },
          { z: 1.0, draw: (x) => { x.save(); x.translate(540, 1330); x.rotate(-0.04);
            rrect(x, -300, -520, 600, 1040, 50); fillStroke(x, '#101218', OUT, 8);
            x.save(); x.translate(-280, -500); screenUI(x, 560, 1000, { progress: 0.2 + 0.5 * kk, bg: '#3a4466', content: (c, w, h) => {
              c.save(); c.scale(w / W, h / H); c.fillStyle = '#5c6688'; c.fillRect(0, 0, W, H); c.fillStyle = '#45405c'; c.fillRect(0, 1000, W, 920);
              c.fillStyle = '#05060a'; c.fillRect(0, 760, W, 260); rrect(c, -20, 700, W + 40, 70, 10); c.fillStyle = '#6a5a80'; c.fill();
              c.save(); c.translate(lerp(380, 560, kk), lerp(1300, 1550, kk)); const s = lerp(1.1, 1.5, kk); c.scale(s, s); creatureCrawl(c, { t: env.t, eye: 1 }); c.restore();
              const g = c.createRadialGradient(700, 1200, 50, 700, 1200, 900); g.addColorStop(0, 'rgba(160,180,240,0.25)'); g.addColorStop(1, 'rgba(160,180,240,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore(); } }); x.restore();
            keep(x, 'rect', -280, -500, 560, 1000); x.restore(); lamp(x, 540, 1300, 1000, PHONE_C, 0.8); } },
          { z: 0.7, blur: 7, draw: (x) => { x.fillStyle = '#2a2232'; ellipse(x, 540, 2080, 900, 260); x.fill(); } },
        ], cam(env, 1.0, 1.12, 0, 0, 20, -10), env.t);
      },
    },
    { // S1b 0:05 INSIDE THE REEL, full frame: it crawls out of the dark gap toward the lens, face down, joints wrong. Light: moon through the curtain gap (reel's own)
      start: 'n2', vig: 0.75, reel: 0.6,
      draw(ctx, env) {
        const kk = ease(clamp(env.lt / env.dur));
        composeLayers(ctx, [...inReelRoom(env), reelCreature(env, kk, { x0: 300, x1: 520, y0: 1250, y1: 1560, s0: 0.7, s1: 1.25 })], cam(env, 1.0, 1.14, 0, 0, 0, 40), env.t);
        reelFrame(ctx, env);
      },
    },
    { // S2 0:09 PLANT. Another night: she sits up in bed and watches one reel to the end, scowling; behind her on the shelf, moonlit,
      // Dadi's cassette recorder (silver keys catch the light). Light: phone on her face, moon on the shelf
      start: 'n3', vig: 0.7, grade: ['#3a4250', 0.25],
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 4, draw: (x) => { roomWall(x, env.t, { almirah: false, shelfX: 300, shelfY: 760 }); lamp(x, 300, 640, 420, MOON, 0.75, 'moon'); } },
          { z: 2.4, draw: (x) => { bedBack(x, 1260); pillow(x, 760, 1200, 1); } },
          { z: 1.3, draw: (x) => { aashuSit(x, 640, 880, 1.15, { t: env.t, arms: 'phone', eyes: { lids: 0.28, lidColor: '#c99070', lookY: 0.6 }, brows: 'angry', mouth: 'frown' });
            x.save(); x.translate(640, 880); x.scale(1.15, 1.15); x.translate(0, 470); rrect(x, -60, -96, 120, 190, 16); fillStroke(x, '#1a1c24', '#2a1810', 5); x.restore();
            lamp(x, 640, 1300, 560, PHONE_C, 1.0); } },
        ], cam(env, 1.0, 1.1, -40, 20, 0, -30), env.t);
        ctx.save(); ctx.globalAlpha = 0.85; rrect(ctx, 300, 330, 480, 10, 5); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fill(); rrect(ctx, 300, 330, 480 * clamp(env.lt / (env.dur * 0.85)), 10, 5); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
      },
    },
    { // S3 0:15 IN THE REEL: her own room from the ceiling corner, the thing under her own bed. Light: moon (blue) through the curtain gap
      start: 'n4', vig: 0.75, reel: 0.45,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 3.4, draw: (x) => { roomWall(x, env.t, { shelfX: 560, shelfY: 760 }); } },
          { z: 2.6, draw: (x) => { floor(x, 1190); } },
          { z: 2.0, draw: (x) => { bedSide(x, env.t, { y: 1180, x0: 60, x1: 1060 });
            x.save(); x.translate(560, 1000); x.scale(0.6, 0.6); aashuUpper(x, { arms: 'phone' }); aashuHead(x, { t: env.t, eyes: { lookY: 0.6 }, mouth: 'neutral' }); x.restore(); lamp(x, 560, 1180, 300, PHONE_C, 0.8);
            x.save(); x.translate(380 + 40 * ease(env.p), 1530); x.scale(0.62, 0.62); creatureCrawl(x, { t: env.t, eye: 0.9 }); x.restore();
            moonBeam(x, 0.6); } },
        ], { ...cam(env, 1.0, 1.08, 0, 0, -40, 0), zoom: lerp(1.0, 1.08, ease(env.p)) }, env.t);
        reelFrame(ctx, env);
      },
    },
    { // S4 0:19 over her shoulder: she leans to look under the bed (empty floor, moonlit), back to the screen: it's closer.
      // REACTION in the same frame: mouth opens, no sound. Light: phone on her cheek, moon on the floor
      start: 'n4@end', lead: 0, vig: 0.72,
      draw(ctx, env) {
        const look = smooth((env.lt - 0.2) / 0.3) * (1 - smooth((env.lt - 1.1) / 0.3)), react = smooth((env.lt - 1.5) / 0.25);
        composeLayers(ctx, [
          { z: 3, draw: (x) => { roomWall(x, env.t, { shelf: false, almirah: false }); } },
          { z: 2.4, draw: (x) => { floor(x, 1350); x.fillStyle = '#05060a'; x.fillRect(-500, 1150, W + 1000, 200); lamp(x, 600, 1600, 700, MOON, 0.32, 'moon'); } },
          { z: 1.3, draw: (x) => { phoneFront(x, 700, 900, 2.1, { progress: 0.8, bg: '#3a4466', content: (c, w, h) => { c.save(); c.scale(w / W, h / H); c.fillStyle = '#56607e'; c.fillRect(0, 0, W, H); c.fillStyle = '#05060a'; c.fillRect(0, 600, W, 400); c.fillStyle = '#45405c'; c.fillRect(0, 1000, W, 920);
            c.save(); c.translate(560, 1450); c.scale(1.6, 1.6); creatureCrawl(c, { t: env.t, eye: 1 }); c.restore(); c.restore(); } }); } },
          { z: 0.9, draw: (x) => { x.save(); x.translate(330 - 60 * look, 1040 + 120 * look); x.scale(1.6, 1.6); x.rotate(0.25 * look); x.save(); x.rotate(-0.25 * look); aashuUpper(x, { arms: 'none' }); x.restore();
            aashuHead(x, { t: env.t, eyes: react > 0.5 ? terrorEyes(env.t, { lookX: 0.8 }) : { lookX: lerp(0.7, -0.3, look), lookY: lerp(0, 0.9, look) }, brows: 'worried', mouth: 'open', mouthOpen: 0.12 + 0.4 * react, tremble: 0.3 + 0.7 * react }); x.restore();
            lamp(x, 520, 1000, 500, PHONE_C, 0.8); } },
        ], cam(env, 1.0, 1.07, 0, -20, 0, -20), env.t);
      },
    },
    { // S5 0:21 close on her face pressed to the mattress; three scrapes come up through it, the bed shivers. Light: phone from below
      start: 'n5', vig: 0.75,
      draw(ctx, env) {
        const sc = [L.n5.end_s + 0.1, L.n5.end_s + 0.6, L.n5.end_s + 1.1].reduce((a, s) => Math.max(a, Math.exp(-Math.max(0, env.t - s) * 8) * (env.t > s ? 1 : 0)), 0);
        const jx = noise1(env.t * 40, 31) * 14 * sc, jy = noise1(env.t * 36, 32) * 10 * sc, fear = smooth((env.t - word('n5', 5)) / 0.4);
        composeLayers(ctx, [
          { z: 2.2, draw: (x) => { roomWall(x, env.t, { shelf: false }); bedBack(x, 1250); } },
          { z: 1.0, draw: (x) => { x.save(); x.translate(540 + jx, 980 + jy); x.scale(2.7, 2.7); aashuLying(x, { t: env.t, eyes: fear > 0.5 ? terrorEyes(env.t, { lookY: 0.6 }) : { lookY: 0.5 }, brows: 'worried', mouth: fear > 0.5 ? 'open' : 'neutral', mouthOpen: 0.25, tremble: 0.6 + sc, sweat: [[-74, -44, 0.8]], phone: false }); x.restore();
            lamp(x, 540, 1500, 700, PHONE_C, 1.0);
            x.strokeStyle = `rgba(20,16,26,${0.6 * sc})`; x.lineWidth = 6; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(300 + i * 40, 1760); x.lineTo(520 + i * 40, 1700); x.stroke(); } } },
          { z: 0.8, draw: (x) => { x.fillStyle = '#5c4c70'; x.fillRect(-300, 1680 + jy, W + 600, 600); x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = 6; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(i * 180 - 100, 1690 + jy); x.quadraticCurveTo(i * 180, 1800, i * 180 + 60, H + 100); x.stroke(); } } },
        ], cam(env, 1.0, 1.09, 0, 0, -40, -60), env.t);
      },
    },
    { // S6a 0:27 CARD 1 lands over this: her trembling hand at the bed edge, the phone tilting, its glow spilling off the edge onto the floor. Light: phone
      start: 'n6', vig: 0.74,
      draw(ctx, env) {
        const tilt = smooth((env.t - (L.n6.end_s - 0.6)) / 0.6), sh = noise1(env.t * 18, 33) * 8;
        composeLayers(ctx, [
          { z: 2.6, draw: (x) => { roomWall(x, env.t, { shelf: false }); floor(x, 1450); x.fillStyle = '#05060a'; x.fillRect(-500, 1180, W + 1000, 280); } },
          { z: 1.6, draw: (x) => { rrect(x, -300, 900, 900, 300, 30); fillStroke(x, '#7a6a90', OUT, 6); } },
          { z: 1.2, draw: (x) => { x.save(); x.translate(560 + sh, 1060); x.rotate(-0.3 + 0.7 * tilt);
            x.beginPath(); x.moveTo(-400, -60); x.quadraticCurveTo(-200, -40, -40, -20); x.lineTo(-40, 30); x.quadraticCurveTo(-200, 30, -400, 40); x.closePath(); fillStroke(x, AASHU_SKIN, '#2a1810', 5);
            rrect(x, -10, -70, 120, 200, 16); fillStroke(x, '#1a1c24', OUT, 5); for (let k = 0; k < 3; k++) { rrect(x, -20, -40 + k * 30, 40, 24, 10); fillStroke(x, AASHU_SKIN, '#2a1810', 3); }
            x.restore(); lamp(x, 640 + 200 * tilt, 1150 + 300 * tilt, 600 + 300 * tilt, PHONE_C, 0.9); } },
        ], cam(env, 1.0, 1.08, 0, 30, 0, 40), env.t);
      },
    },
    { // S6b 0:32 the glow pool on the floor: it is there, full body, face down, joints wrong; the light touches it and it SNAPS a
      // metre forward in one frame. Light: the phone glow pool from the bed edge above, moon from the right
      start: SNAP - 0.9, lead: 0, vig: 0.72, flash: '#2a3a70',
      draw(ctx, env) {
        const snapped = env.t >= SNAP, tw = snapped ? 1 : 0, pull = smooth((env.t - SNAP - 0.9) / 0.15);
        composeLayers(ctx, [
          { z: 2.4, draw: (x) => { wall(x, { col: '#5a6284' }); x.fillStyle = '#3e3448'; x.fillRect(-500, 760, W + 1000, 40); floor(x, 800, '#4c4460');
            x.fillStyle = '#05060a'; x.fillRect(-500, -500, W + 1000, 520); rrect(x, -500, 0, W + 1000, 70, 10); x.fillStyle = '#6a5a80'; x.fill(); // bed edge overhead
            lamp(x, 560, 1250, 820 * (1 - 0.8 * pull), PHONE_C, 1.0 * (1 - 0.85 * pull)); lamp(x, 1000, 1000, 800, MOON, 0.5, 'moon'); } },
          { z: 1.6, draw: (x) => { x.save(); x.translate(lerp(380, 520, tw), lerp(1380, 1500, tw)); x.scale(lerp(0.82, 1.02, tw), lerp(0.82, 1.02, tw)); creatureCrawl(x, { t: env.t, eye: 1, stride: snapped ? 0.5 : env.t * 0.4 }); x.restore(); } },
          { z: 1.1, draw: (x) => dust(x, env.t, 900, 900, 0.35) },
        ], cam(env, 1.0, 1.06, 0, 0, 0, 20), env.t);
      },
    },
    { // S6c 0:35 REACTION: she slaps the phone face down; moonlight only. Hand over her mouth, terror; the floor beside the bed, the thing
      // a dim grey shape in the moonlight. Light: moon through the curtain gap (room ~35 luma, never black)
      start: 'n7', vig: 0.72,
      draw(ctx, env) {
        const slap = smooth((env.t - L.n7.start_s + 0.1) / 0.08);
        composeLayers(ctx, [
          { z: 3.2, draw: (x) => { roomWall(x, env.t, { shelfX: 560, shelfY: 780 }); } },
          { z: 2.4, draw: (x) => { floor(x, 1190); bedSide(x, env.t, { y: 1120, x0: -200, x1: 720 });
            x.save(); x.translate(860, 1560); x.scale(0.62, 0.62); creatureCrawl(x, { t: env.t, eye: 0.8 }); x.restore(); moonBeam(x, 0.65); } },
          { z: 1.0, draw: (x) => { aashuSit(x, 330, 760, 1.55, { t: env.t, arms: 'none', eyes: terrorEyes(env.t, { lookX: 0.9, lookY: 0.6 }), brows: 'worried', pressed: true, handMouth: slap, tremble: 1.2, tears: 0.5, sweat: [[-78, -40, 0.8]], bowShake: 1 });
            lamp(x, 700, 600, 700, MOON, 0.45, 'moon'); } },
        ], cam(env, 1.0, 1.1, 0, 30, 0, -10), env.t);
      },
    },
    { // S7 0:40 moonlight through the curtain gap: its long silhouette rises at the foot of the bed, one eye glowing; Aashu in the
      // foreground with a blue rim, breath through her fingers. Light: moon behind it (rim), eye glow
      start: 'n7@end', lead: 0.05, vig: 0.72,
      draw(ctx, env) {
        const rise = ease(clamp((env.lt - 0.1) / 1.6));
        composeLayers(ctx, [
          { z: 3.2, draw: (x) => { roomWall(x, env.t, { winX: 620, gap: 110 }); floor(x, 1190); lamp(x, 770, 600, 900, MOON, 0.8, 'moon'); } },
          { z: 2.4, draw: (x) => { x.save(); x.filter = 'brightness(0.42) saturate(0.6)'; x.translate(760, 1300 + 400 * (1 - rise)); x.scale(0.8, 0.8); creatureStand(x, { t: env.t, eye: 0 }); x.restore(); x.filter = 'none'; // silhouette against the window: kept dark, eye shows
            x.save(); x.translate(760, 1300 + 400 * (1 - rise)); x.scale(0.8, 0.8); const ex = 14 + 0.78 * (40 * Math.cos(0.3) - 10 * Math.sin(0.3)), ey = -1190 + 0.78 * (40 * Math.sin(0.3) + 10 * Math.cos(0.3)); glow(x, ex, ey, 50, '235,240,225', 0.8 * rise); lamp(x, ex, ey, 120, '235,240,225', 0.6 * rise); ellipse(x, ex, ey, 11, 9); x.fillStyle = `rgba(240,245,230,${rise})`; x.fill(); keep(x, 'ellipse', ex, ey, 16, 14, '230,240,225'); x.restore(); } },
          { z: 1.9, draw: (x) => { bedSide(x, env.t, { y: 1330, x0: -300, x1: 1200, pillow: false }); } },
          { z: 0.9, draw: (x) => { aashuSit(x, 250, 1080, 1.9, { t: env.t, arms: 'none', eyes: terrorEyes(env.t, { lookX: 0.9, lookY: -0.2 }), brows: 'worried', pressed: true, handMouth: 1, tremble: 1.3, tears: 0.7 }); lamp(x, 520, 900, 500, MOON, 0.35, 'moon'); } },
        ], cam(env, 1.0, 1.08, 0, -20, 0, 0), env.t);
      },
    },
    { // S8 0:42 the sheet sliding off the bed foot toward the floor; grey fingers at the hem pulling. CARD 2 lands over it. Light: moon
      start: 'n8', vig: 0.72,
      draw(ctx, env) {
        const sl = ease(clamp((env.t - L.n8.start_s) / (L.n8.end_s - L.n8.start_s)));
        composeLayers(ctx, [
          { z: 3.2, draw: (x) => { roomWall(x, env.t, { shelf: false }); floor(x, 1190); } },
          { z: 2.0, draw: (x) => { bedSide(x, env.t, { y: 1080, x0: -500, x1: 900, slide: sl, pillow: false }); moonBeam(x, 0.7);
            x.save(); x.translate(820, 1450 + 60 * sl); x.rotate(-1.4); x.scale(1.2, 1.2); x.restore(); } },
          { z: 1.5, draw: (x) => { // its hand and forearm coming up out of the gap, fingers hooked on the hem
            x.save(); x.translate(780, 1380 + 120 * sl); x.scale(1.5, 1.5);
            creatureArm(x, { a: [60, 420], j: [-70, 200], b: [-10, 10], ha: -1.75, w: 44, s: 1.15, curl: 0.45 + 0.1 * Math.sin(env.t * 3) });
            x.restore(); lamp(x, 780, 1300, 380, MOON, 0.5, 'moon'); } },
        ], cam(env, 1.0, 1.1, 0, 20, 0, 40), env.t);
      },
    },
    { // S9a 0:47 she grips the sheet a second too long: the grey arm and head rise over the bed edge, the hand closes on her ankle
      // and drags her half a metre (DRAG). Light: moon across the bed
      start: 'n8@end', lead: 0.0, vig: 0.72,
      draw(ctx, env) {
        const rise = ease(clamp((env.t - L.n8.end_s) / (DRAG - L.n8.end_s + 0.05))), d = ease(clamp((env.t - DRAG) / 0.35));
        composeLayers(ctx, [
          { z: 3.2, draw: (x) => { roomWall(x, env.t, { shelf: false, almirah: false }); } },
          { z: 2.0, draw: (x) => { rrect(x, -400, 980, W + 800, 160, 20); fillStroke(x, '#7a6a90', OUT, 6); x.fillStyle = '#4a3226'; x.fillRect(-400, 1140, W + 800, 60); x.fillStyle = '#05060a'; x.fillRect(-400, 1200, W + 800, 300); floor(x, 1500); moonBeam(x, 0.75); lamp(x, 540, 1700, 700, MOON, 0.5, 'moon'); } },
          { z: 1.6, draw: (x) => { // her legs on the mattress (pink dress hem), ankle at the edge; dragged toward the right edge
            x.save(); x.translate(-120 * d, 0); x.beginPath(); x.moveTo(-200, 1000); x.lineTo(340, 1000); x.lineTo(340, 1090); x.lineTo(-200, 1100); x.closePath(); x.save(); x.clip(); gingham(x, -220, 980, 360, 1120, 22); x.restore(); x.lineWidth = 5; x.strokeStyle = OUT; x.stroke();
            for (const yy of [1020, 1070]) { rrect(x, 330, yy - 18, 420, 40, 20); fillStroke(x, AASHU_SKIN, '#2a1810', 5); ellipse(x, 760, yy + 4, 34, 26); fillStroke(x, AASHU_SKIN, '#2a1810', 4); }
            x.restore(); } },
          { z: 1.4, draw: (x) => { // its head + arm over the bed edge on the right
            x.save(); x.translate(930, lerp(1380, 1060, rise)); x.scale(1.1, 1.1); creatureFace(x, { t: env.t, eye: 0.9, mouth: 0.3 + 0.4 * d, part: 0.6 }); x.restore();
            const hx = lerp(1100, 780, rise) - 120 * d, hy = lerp(1300, 1060, rise);
            x.lineCap = 'round'; x.beginPath(); x.moveTo(1180, 1400); x.quadraticCurveTo(1060, 1000, hx, hy); x.lineWidth = 60; x.strokeStyle = OUT; x.stroke(); x.lineWidth = 48; x.strokeStyle = '#9a9f98'; x.stroke();
            for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(hx, hy - 20 + k * 14); x.quadraticCurveTo(hx - 70, hy - 40 + k * 18 - 30 * rise, hx - 90 + 40 * rise, hy + k * 16); x.lineWidth = 20; x.strokeStyle = OUT; x.stroke(); x.lineWidth = 13; x.strokeStyle = '#9a9f98'; x.stroke(); }
            lamp(x, 900, 1100, 500, MOON, 0.55, 'moon'); } },
        ], cam(env, 1.0, 1.1, 0, 0, 0, 20), env.t);
      },
    },
    { // S9b 0:49 REACTION: a choked scream into her own palm; she lets go. The arm still at the frame edge. Light: moon side-light
      start: DRAG + 1.6, lead: 0, vig: 0.74,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 2.6, draw: (x) => { roomWall(x, env.t, { shelf: false }); } },
          { z: 1.0, draw: (x) => { x.save(); x.translate(500, 900); x.scale(3.0, 3.0); aashuHead(x, { t: env.t, eyes: terrorEyes(env.t, { lookY: 0.7, lookX: 0.5 }), brows: 'worried', pressed: true, handMouth: 1, tremble: 1.5, tears: 1, sweat: [[-78, -40, 0.9], [80, -30, 0.7]], bowShake: 1 }); x.restore();
            lamp(x, 900, 700, 800, MOON, 0.7, 'moon'); } },
          { z: 0.8, draw: (x) => { const r = 120 * ease(env.p); creatureArm(x, { a: [1250, 2050], j: [1060, 1800 - r * 0.5], b: [930, 1600 - r], ha: -2.2, w: 70, s: 1.6, curl: 0.4 }); } },
        ], cam(env, 1.0, 1.08, 0, 0, 0, -30), env.t);
      },
    },
    { // S10 0:51 low under the bed: the sheet slithers into the black; a voice gets ready. Light: phone glow through the sheet (dim)
      start: 'n9', vig: 0.74,
      draw(ctx, env) {
        const sl = ease(clamp(env.lt / 2.5));
        composeLayers(ctx, [
          { z: 3, draw: (x) => { x.fillStyle = '#2a2c40'; x.fillRect(-400, -400, W + 800, H + 800); } },
          { z: 2.2, draw: (x) => { x.fillStyle = '#26283a'; x.fillRect(-400, 500, W + 800, 780); x.strokeStyle = 'rgba(12,12,20,0.6)'; x.lineWidth = 10; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(-200 + i * 180, 540); x.lineTo(-260 + i * 200, 1280); x.stroke(); } lamp(x, 560, 900, 800, PHONE_C, 0.3);
            x.beginPath(); x.moveTo(-400, -400); x.lineTo(W + 400, -400); x.lineTo(W + 400, 540); for (let i = 14; i >= 0; i--) x.lineTo(-400 + i * 140, 540 + Math.sin(i * 1.7 + env.t * 0.6) * 16); x.closePath(); x.fillStyle = '#6a5a80'; x.fill(); lamp(x, 560, 300, 700, PHONE_C, 0.55);
            floor(x, 1280); lamp(x, 560, 1500, 700, MOON, 0.45, 'moon'); } },
          { z: 1.6, draw: (x) => { x.beginPath(); x.moveTo(lerp(1300, 300, sl), 1300); x.quadraticCurveTo(lerp(1300, 600, sl), 1250, W + 400, 1260); x.lineTo(W + 400, 1380); x.quadraticCurveTo(lerp(1300, 700, sl), 1400, lerp(1300, 300, sl), 1380); x.closePath(); x.fillStyle = '#5c4c70'; x.fill(); x.strokeStyle = OUT; x.lineWidth = 4; x.stroke(); } },
          { z: 1.2, draw: (x) => { const e = smooth((env.lt - 2.5) / 0.6); if (e <= 0) return; x.save(); x.translate(520, 1000); x.scale(0.9, 0.9); x.globalAlpha = e; creatureFace(x, { t: env.t, eye: e, mouth: 0.2, glow: 0.5 * e }); x.restore(); x.fillStyle = `rgba(4,5,9,${0.2})`; x.fillRect(200, 600, 680, 700); } },
          { z: 1.0, draw: (x) => dust(x, env.t, 700, 600, 0.3) },
        ], cam(env, 1.0, 1.12, 0, 0, 0, 30), env.t);
      },
    },
    { // S10b 0:56 THE MIMIC: its face under the bed, big, lit by the phone's last glow through the sheet; lurch on "बोर" (RED LIFT). Light: phone spill
      start: 'm1', lead: 0.05, vig: 0.74, flash: '#601010', red: 1,
      draw(ctx, env) {
        const m = talk('m1', env.t), lurch = smooth((env.t - BORE) / 0.08);
        composeLayers(ctx, [
          { z: 3, draw: (x) => { x.fillStyle = '#3a3048'; x.fillRect(-400, -400, W + 800, H + 800); x.strokeStyle = 'rgba(20,14,26,0.6)'; x.lineWidth = 10; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(-200 + i * 180, 420); x.lineTo(-260 + i * 200, 1500); x.stroke(); } lamp(x, 540, 900, 900, PHONE_C, 0.55); x.beginPath(); x.moveTo(-400, -400); x.lineTo(W + 400, -400); x.lineTo(W + 400, 420); for (let i = 14; i >= 0; i--) x.lineTo(-400 + i * 140, 420 + Math.sin(i * 1.7 + env.t * 0.6) * 16); x.closePath(); x.fillStyle = '#6a5a80'; x.fill(); lamp(x, 560, 250, 700, PHONE_C, 0.7); floor(x, 1400, '#3a3448'); } },
          { z: 1.4, draw: (x) => { x.save(); x.translate(540, 980 - 40 * lurch); const s = 1.9 + 0.5 * lurch; x.scale(s, s); creatureFace(x, { t: env.t, eye: 1, mouth: 0.2 + 0.6 * m + 0.3 * lurch, part: 0.8, glow: 0.8, hairLen: 210 }); x.restore();
            lamp(x, 600, 820, 620, PHONE_C, 0.75); lamp(x, 540, 1300, 600, MOON, 0.3, 'moon'); } },
        ], { ...cam(env, 1.04, 1.2, 0, 0, 0, 20) }, env.t);
      },
    },
    { // S11 0:58 the face-down phone glows once through the sheet, then dies. Light: the phone, then moonlight only
      start: 'n10', vig: 0.72,
      draw(ctx, env) {
        const off = smooth((env.t - word('n10', 4)) / 0.15), pulse = off < 1 ? 0.6 + 0.4 * Math.sin(env.t * 9) : 0;
        composeLayers(ctx, [
          { z: 2.4, draw: (x) => { roomWall(x, env.t, { shelf: false }); } },
          { z: 1.4, draw: (x) => { rrect(x, -300, 1050, W + 600, 1200, 40); fillStroke(x, '#6a5a80', OUT, 6); x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 8; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(i * 220 - 100, 1100); x.quadraticCurveTo(i * 220, 1400, i * 220 + 40, H + 100); x.stroke(); }
            x.save(); x.translate(560, 1420); x.rotate(0.1); rrect(x, -130, -220, 260, 440, 30); x.fillStyle = '#2a2436'; x.fill(); x.restore();
            lamp(x, 560, 1420, 520, PHONE_C, 0.9 * pulse * (1 - off)); glow(x, 560, 1420, 300, PHONE_C, 0.25 * pulse * (1 - off)); lamp(x, 900, 1100, 900, MOON, 0.55, 'moon'); } },
        ], cam(env, 1.0, 1.08), env.t);
      },
    },
    { // S12 1:04 CARD 3, the biggest slam: dust shaken off the ceiling, red pulse. Behind the card, the wide room: Aashu tiny on her bed
      // at left, Dadi's recorder on the far shelf at right, the grey thing crawling on the floor between them. Light: moon pool on the floor, moon on the shelf (RED LIFT)
      start: 'n11', lead: 0.05, vig: 0.68, red: 1,
      draw(ctx, env) {
        const crawl = env.lt / 2.4;
        composeLayers(ctx, [
          { z: 3.0, draw: (x) => { roomWall(x, env.t, { almirah: false, shelfX: 860, shelfY: 1060, winX: 430, gap: 110 }); floor(x, 1190); lamp(x, 860, 960, 420, MOON, 0.9, 'moon'); lamp(x, 560, 1500, 700, MOON, 0.7, 'moon'); } },
          { z: 2.0, draw: (x) => { bedSide(x, env.t, { y: 1210, x0: -400, x1: 330 }); aashuSit(x, 120, 1030, 0.5, { t: env.t, arms: 'down', eyes: terrorEyes(env.t, { lookX: 0.8 }), brows: 'worried', mouth: 'open', mouthOpen: 0.4, tremble: 1 }); lamp(x, 120, 1060, 260, MOON, 0.5, 'moon'); } },
          { z: 1.5, draw: (x) => { x.save(); x.translate(lerp(360, 470, crawl), 1640); x.scale(0.62, 0.62); creatureCrawl(x, { t: env.t, stride: env.t * 1.3, eye: 1 }); x.restore(); } },
          { z: 1.0, draw: (x) => { const k = Math.exp(-env.lt * 1.6); x.fillStyle = `rgba(210,200,190,${0.55 * k})`; for (let i = 0; i < 70; i++) { const r = mulberry32(i * 7 + 3), qx = r() * W, qy = -50 + (env.lt * (300 + 500 * r()) + r() * 300); x.beginPath(); x.arc(qx, qy, 2 + 4 * r(), 0, 6.29); x.fill(); } } },
        ], cam(env, 1.0, 1.08, 0, 0, 0, 20), env.t);
      },
    },
    { // S12b 1:06 FLASHBACK on "उसी सबसे बोर रील से": the plant shot again (her scowling at the one reel she watched to the end, the
      // recorder behind her), washed grey with a tape-rewind tear in and out. Light: phone on her face, moon on the shelf (as at 0:09)
      start: FB0, lead: 0, vig: 0.72,
      over: (ctx, env) => {
        ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = 'rgba(128,128,128,0.75)'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,200,140,0.35)'; ctx.fillRect(0, 0, W, H); ctx.restore();
        const edge = Math.max(1 - env.lt / 0.22, 1 - (env.dur - env.lt) / 0.18, 0);
        if (edge > 0) { const r = mulberry32(Math.floor(env.t * 40)); for (let i = 0; i < 9; i++) { const y = r() * H, h = 8 + r() * 40; ctx.drawImage(ctx.canvas, 0, y, W, h, (r() - 0.5) * 120 * edge, y, W, h); ctx.fillStyle = `rgba(255,255,255,${0.25 * edge * r()})`; ctx.fillRect(0, y, W, 3); } }
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (const ox of [70, 118]) { ctx.beginPath(); ctx.moveTo(ox + 44, 104); ctx.lineTo(ox, 130); ctx.lineTo(ox + 44, 156); ctx.closePath(); ctx.fill(); }
      },
      draw(ctx, env) { const s2 = shots.find((s) => s.start === 'n3'); s2.draw(ctx, env); },
    },
    { // S12c 1:08 back in the dark, "चालीसा बजाना। ज़ोर से।": her face close, eyes cut to the recorder on the far shelf; on the floor between,
      // the thing's head turns to her. Light: moon from the curtain gap on her face (side), moon on the shelf
      start: FB1, lead: 0, vig: 0.7,
      draw(ctx, env) {
        const look = smooth((env.lt - 0.15) / 0.2), jolt = smooth((env.lt - 0.05) / 0.12);
        composeLayers(ctx, [
          { z: 3.2, draw: (x) => { roomWall(x, env.t, { almirah: false, shelfX: 800, shelfY: 840, winX: 900, gap: 90 }); floor(x, 1190); lamp(x, 800, 740, 420, MOON, 0.95, 'moon'); } },
          { z: 2.0, draw: (x) => { x.save(); x.translate(760, 1560); x.scale(-0.66, 0.66); creatureCrawl(x, { t: env.t, stride: 0.2 + env.t * 0.3, eye: 1 }); x.restore(); lamp(x, 640, 1450, 420, MOON, 0.6, 'moon'); } },
          { z: 1.2, draw: (x) => { x.save(); x.translate(330, 1080 - 140 * jolt); x.scale(1.5, 1.5); aashuUpper(x, { arms: 'none' }); aashuHead(x, { t: env.t, eyes: terrorEyes(env.t, { lookX: lerp(0.2, 1, look), lookY: -0.1 }), brows: 'worried', mouth: 'open', mouthOpen: 0.25, tremble: 1.2, ld: 1, tears: 0.3 }); x.restore(); lamp(x, 420, 960, 520, MOON, 0.7, 'moon'); } },
          { z: 0.8, draw: (x) => { x.fillStyle = '#3a3048'; x.beginPath(); x.moveTo(-300, 1780); x.quadraticCurveTo(400, 1700, W + 300, 1800); x.lineTo(W + 300, H + 300); x.lineTo(-300, H + 300); x.closePath(); x.fill(); x.lineWidth = 5; x.strokeStyle = OUT; x.stroke(); } },
        ], cam(env, 1.0, 1.1, 0, -30, 0, -20), env.t);
      },
    },
    { // S13 1:11 FLOOR CROSSING, camera on the floor: her bare foot comes down off the bed; she runs for the shelf; the thing's head
      // slides out of the gap after her and a grey hand snaps shut on her heel and misses. Light: moon pool across the floor
      start: RUN, lead: 0, vig: 0.7,
      draw(ctx, env) {
        const lt = env.lt, step = smooth((lt - 0.1) / 0.35), run = clamp((lt - 0.55) / 1.45), follow = ease(clamp((lt - 0.4) / 1.0));
        const snapT = 1.2, reach = smooth((lt - 0.9) / 0.3), shut = smooth((lt - snapT) / 0.08);
        composeLayers(ctx, [
          { z: 3.0, draw: (x) => { wall(x, { col: '#5e6688' }); x.fillStyle = '#3e3448'; x.fillRect(-500, 900, W + 1000, 40); x.save(); x.translate(900, 560); x.scale(0.8, 0.8); radioShelf(x, { t: env.t, state: 'off' }); x.restore(); lamp(x, 900, 440, 380, MOON, 0.85, 'moon'); floor(x, 940, '#4c4460'); moonBeam(x, 0.8); } },
          { z: 2.0, draw: (x) => { bedSide(x, env.t, { y: 760, x0: -400, x1: 420, pillow: false });
            // head and neck sliding out of the gap after her, then the snapping arm
            x.save(); x.translate(lerp(80, 300, follow), 1060); x.scale(0.55, 0.55); x.rotate(-0.15); creatureFace(x, { t: env.t, eye: 1, mouth: 0.5, hairLen: 260, tilt: -0.3 }); x.restore(); lamp(x, lerp(80, 300, follow), 1060, 260, MOON, 0.8, 'moon');
            const hp = [lerp(330, 720, reach), lerp(1050, 1400, reach)]; creatureArm(x, { a: [200, 1060], j: [lerp(260, 470, reach), lerp(980, 1040, reach)], b: hp, ha: lerp(0.4, 0.15, reach), w: 40, s: 1.15, spread: lerp(0.32, 0.08, shut), curl: lerp(0.2, 1.1, shut) }); } },
          { z: 1.3, draw: (x) => { // two legs: the first steps down, then both run left to right
            for (const k of [0, 1]) { const ph = run * 5 + k * 0.5, lift = run > 0 && run < 1 ? Math.max(0, Math.sin(ph * Math.PI)) : 0;
              const px = lerp(360 + k * 60, 1250 + k * 60, run) + (run > 0 ? Math.cos(ph * Math.PI) * 70 : 0), py = lerp(k ? 880 : 920, 1420, k ? step * smooth((lt - 0.45) / 0.2) : step) - 90 * lift;
              x.save(); x.translate(px, py); x.rotate(0.12 - 0.2 * lift); bareLeg(x, env.t); x.restore(); } } },
          { z: 1.0, draw: (x) => dust(x, env.t, 900, 600, 0.3) },
        ], cam(env, 1.0, 1.06, 0, 20, 0, 0), env.t);
      },
    },
    { // S14 1:13 RECORDER CLOSE: her shaking finger presses PLAY ("टेप"); the reels turn, then stop dead on "अटक"; tape spills out of
      // the window in loops; static. Light: moon from the left, the red LED and the amber dial
      start: PRESS - 0.35, lead: 0, vig: 0.68,
      draw(ctx, env) {
        const t = env.t, playing = t >= PRESS && t < JAM, spill = smooth((t - JAM) / 0.9), st = t < PRESS ? 'off' : playing ? 'play' : 'static';
        const fy = t < PRESS ? lerp(300, 650, smooth((t - (PRESS - 0.35)) / 0.33)) : t < JAM + 0.5 ? 668 : 668 - 260 * smooth((t - JAM - 0.5) / 0.3) + (t > JAM + 0.9 && t < JAM + 1.2 ? 260 * Math.sin((t - JAM - 0.9) / 0.3 * Math.PI) : 0);
        composeLayers(ctx, [
          { z: 2.5, draw: (x) => { wall(x, { col: '#565e80' }); lamp(x, 200, 600, 900, MOON, 0.8, 'moon'); } },
          { z: 1.4, draw: (x) => { x.save(); x.translate(540, 1000); x.scale(2.1, 2.1); x.translate(0, 125); rrect(x, -300, 0, 600, 28, 4); fillStroke(x, '#6b4630', OUT, 5); x.translate(0, -125);
              cassetteRecorder(x, { t: playing ? t : JAM, state: st, level: playing ? 0.3 : 0 });
              if (spill > 0) { x.lineCap = 'round'; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(60 + k * 30, 56); const L2 = 40 + 260 * spill; x.bezierCurveTo(30 + k * 40 + Math.sin(t * 3 + k) * 20, 56 + L2 * 0.5, 160 - k * 50, 56 + L2 * 0.7, 90 + k * 25 + Math.sin(t * 2 + k) * 30, 56 + L2); x.lineWidth = 9; x.strokeStyle = OUT; x.stroke(); x.lineWidth = 6; x.strokeStyle = '#6a3a1c'; x.stroke(); } }
              x.restore(); lamp(x, 940, 800, 300, '255,60,40', st === 'off' ? 0 : 0.45); } },
          { z: 1.0, draw: (x) => { // her index finger from the top, trembling
              const j = noise1(t * 28, 81) * 6; x.save(); x.translate(402 + j, fy); x.rotate(-0.08);
              rrect(x, -34, -700, 68, 700, 34); fillStroke(x, AASHU_SKIN, '#2a1810', 5); ellipse(x, 0, -20, 22, 14); x.fillStyle = 'rgba(255,230,220,0.8)'; x.fill();
              rrect(x, -120, -900, 240, 330, 80); fillStroke(x, AASHU_SKIN, '#2a1810', 5); x.restore(); } },
        ], cam(env, 1.0, 1.07, 0, 0, 0, 10), env.t);
      },
    },
    { // S14b 1:15 THE RISE: from the shelf, her face lit red by the LED from below; behind her the thing unfolds in three snaps to full
      // height, front-on and centred (~60% of the frame), eye turning red; she turns her head. Light: moon backlight from the curtain gap, red LED on her face (RED LIFT)
      start: RISE0, lead: 0, vig: 0.7, red: 1, flash: '#601010',
      draw(ctx, env) {
        const t = env.t, sn = (a, d = 0.08) => smooth((t - a) / d), rise = 0.12 + 0.3 * sn(RISE - 0.7) + 0.3 * sn(RISE - 0.35) + 0.28 * sn(RISE), turn = smooth((t - RISE - 0.25) / 0.35);
        composeLayers(ctx, [
          { z: 3.2, draw: (x) => { roomWall(x, t, { shelf: false, almirah: false, winX: 390, gap: 200 }); floor(x, 1190); lamp(x, 540, 700, 1000, MOON, 0.9, 'moon'); } },
          { z: 2.2, draw: (x) => { x.save(); x.translate(540, 1560 + 760 * (1 - rise)); x.scale(0.95, 0.95); creatureStand(x, { t, eye: 0.7 + 0.3 * rise, red: sn(RISE, 0.2), lean: 0 }); x.restore(); } },
          { z: 1.2, draw: (x) => { x.save(); x.translate(560, 1330); x.scale(1.6, 1.6); aashuUpper(x, { arms: 'none' });
              aashuHead(x, { t, rot: -0.28 * turn, eyes: terrorEyes(t, { lookX: -1.1 * turn, lookY: 0.15 - 0.3 * turn }), brows: 'worried', mouth: 'open', mouthOpen: 0.35 + 0.4 * sn(RISE, 0.15), tremble: 1.4, tears: 0.5, ld: -1 }); x.restore();
              lamp(x, 560, 1700, 700, '255,70,50', 0.55); } },
          { z: 0.8, draw: (x) => { x.save(); x.translate(540, 1960); x.scale(1.9, 1.9); cassetteRecorder(x, { t, state: 'static' }); x.restore(); } },
        ], cam(env, 1.0, 1.1, 0, 0, 0, -30), env.t);
      },
    },
    { // S14c 1:17 THE SLAM: back to the recorder; her palm slams down on it; it jumps, the tape snaps back in, the reels turn and the
      // chalisa plays LOUD: rings pulse out of the speaker. Light: amber dial + red LED, moon from the left
      start: SLAM - 0.15, lead: 0, vig: 0.66,
      draw(ctx, env) {
        const t = env.t, hitk = t > SLAM ? Math.exp(-(t - SLAM) * 14) : 0, py = t < SLAM ? lerp(-500, 560, Math.pow(clamp((t - SLAM + 0.15) / 0.15), 2)) : 560 - 200 * smooth((t - SLAM - 0.25) / 0.3);
        const st = t >= PLAY ? 'play' : 'static';
        composeLayers(ctx, [
          { z: 2.5, draw: (x) => { wall(x, { col: '#565e80' }); lamp(x, 200, 600, 900, MOON, 0.8, 'moon'); } },
          { z: 1.4, draw: (x) => { x.save(); x.translate(540, 1000 + 10 * hitk); x.scale(2.1, 2.1); x.translate(0, 125); rrect(x, -300, 0, 600, 28, 4); fillStroke(x, '#6b4630', OUT, 5); x.translate(0, -125 - 6 * hitk);
              cassetteRecorder(x, { t, state: st, level: 1, dial: 1 }); x.restore();
              if (t >= PLAY) { const sx = 540 - 100 * 2.1, sy = 1000 + 20 * 2.1; for (let k = 0; k < 4; k++) { const u = ((t - PLAY) / 0.7 + k / 4) % 1; if (t - PLAY < k * 0.175) continue; x.beginPath(); x.arc(sx, sy, 170 + 700 * u, 0, 6.29); x.lineWidth = 16 * (1 - u) + 2; x.strokeStyle = `rgba(255,205,130,${0.7 * (1 - u)})`; x.stroke(); } lamp(x, sx, sy, 600, '255,190,110', 0.7); }
              x.fillStyle = `rgba(200,190,180,${0.6 * hitk})`; for (let i = 0; i < 30; i++) { const r = mulberry32(i * 5 + 1), a = r() * 6.28, d = (t - SLAM) * (300 + 500 * r()); x.beginPath(); x.arc(540 + Math.cos(a) * d * 1.6, 900 + Math.sin(a) * d * 0.6, 3 + 4 * r(), 0, 6.29); x.fill(); } } },
          { z: 1.0, draw: (x) => { // her flat palm from above
              x.save(); x.translate(470 + noise1(t * 30, 83) * 5, py); rrect(x, -150, -900, 300, 760, 120); fillStroke(x, AASHU_SKIN, '#2a1810', 6);
              for (let k = 0; k < 4; k++) { rrect(x, -130 + k * 66, -200, 58, 220, 29); fillStroke(x, AASHU_SKIN, '#2a1810', 5); }
              x.save(); x.translate(160, -260); x.rotate(-0.7); rrect(x, -30, -40, 60, 170, 30); fillStroke(x, AASHU_SKIN, '#2a1810', 5); x.restore(); x.restore(); } },
        ], cam(env, 1.0, 1.06, 0, 0, 0, 0), env.t);
      },
    },
    { // S14d THE REVEAL: Hanuman ji impact frame on the first chalisa line (the chalisa is first heard at PLAY). Light: the divine burst itself
      start: HAN, lead: 0, vig: 0.15,
      draw(ctx, env) { hanumanImpact(ctx, { t: env.t, k: env.lt }); },
    },
    { // S15 1:18 THE RETREAT, wide: the rings from the recorder hit it; it clutches its head, folds down joint by joint in snaps, then
      // drags itself backwards under the bed, its nails cutting four scratches into the floor. Light: amber from the recorder, moon
      start: RET, lead: 0, vig: 0.68,
      over: (ctx, env) => { const k = Math.exp(-env.lt * 5); if (k > 0.02) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `rgba(255,190,90,${0.55 * k})`; ctx.fillRect(0, 0, W, H); ctx.restore(); } },
      draw(ctx, env) {
        const t = env.t, sn = (a, d = 0.07) => smooth((t - a) / d);
        const clutch = sn(GRAB, 0.18), fold = 0.4 * sn(GRAB + 0.25) + 0.3 * sn(GRAB + 0.5) + 0.3 * sn(GRAB + 0.75), drag = ease(clamp((t - (GRAB + 0.95)) / 0.8));
        const recoil = Math.exp(-Math.max(0, t - GRAB) * 5) * (t > GRAB ? 1 : 0);
        const cx = lerp(640, 1180, drag), sx = 250, sy = 940;
        composeLayers(ctx, [
          { z: 3.0, draw: (x) => { roomWall(x, t, { shelf: false, almirah: false, winX: 640, gap: 120 }); floor(x, 1190); lamp(x, 680, 1400, 800, MOON, 0.7, 'moon');
              if (drag > 0) { x.lineCap = 'round'; for (let k = 0; k < 4; k++) { const y = 1560 - k * 16; x.beginPath(); x.moveTo(600, y); x.lineTo(lerp(600, cx - 120, drag), y + 6); x.lineWidth = 7; x.strokeStyle = 'rgba(15,12,20,0.75)'; x.stroke(); x.lineWidth = 2.5; x.strokeStyle = 'rgba(220,215,230,0.6)'; x.stroke(); } } } },
          { z: 2.2, draw: (x) => { x.save(); x.translate(sx, sy); x.scale(0.95, 0.95); radioShelf(x, { t, state: 'play', level: 1 }); x.restore(); lamp(x, sx, sy - 120, 420, '255,190,110', 0.75);
              aashuSit(x, 230, 1180, 0.55, { t, arms: 'down', eyes: terrorEyes(t, { lookX: 1 }), brows: 'worried', mouth: 'open', mouthOpen: 0.3, tremble: 1, tears: 0.4 });
              const ox = sx - 100 * 0.95 * 0.9, oy = sy - 125 * 0.95 * 0.9 + 18; for (let k = 0; k < 4; k++) { const u = ((t - HAN) / 0.8 + k / 4) % 1; x.beginPath(); x.arc(ox, oy, 120 + 1000 * u, -0.9, 0.9); x.lineWidth = 18 * (1 - u) + 2; x.strokeStyle = `rgba(255,214,120,${0.75 * (1 - u)})`; x.stroke(); } } },
          { z: 1.8, draw: (x) => { x.save(); x.translate(cx, 1580);
              if (drag <= 0) { x.scale(0.8, 0.8); x.translate(noise1(t * 30, 90) * 12 * recoil, 0); creatureHurt(x, { t, fold, clutch, recoil, eye: 1 - 0.6 * clutch }); }
              else { x.scale(-0.6, 0.6); x.rotate(0.05); creatureCrawl(x, { t, stride: -t * 2.2, eye: 0.3 * (1 - drag) }); }
              x.restore(); } },
          { z: 1.6, draw: (x) => bedSide(x, t, { y: 1250, x0: 1010, x1: 1700, pillow: false }) },
        ], cam(env, 1.0, 1.06, 0, 20, 0, 0), env.t);
      },
    },
    { // S18 1:17 "उस रात के बाद...": another night, lights off; she lies on her stomach with a reel playing; Dadi's recorder now sits by her
      // pillow, playing low. The progress bar runs to the very end; on "लाइक" a heart pops; her old comment sticker flips to "poori dekhi ❤️".
      // Light: the phone (cold) on her face, the recorder's amber dial, moon gap behind
      start: 'n13', lead: 0.05, vig: 0.68,
      over: (ctx, env) => { const t = env.t, f = clamp((t - FLIP) / 0.24), sq = Math.abs(Math.cos(f * Math.PI)); stickerText(ctx, smooth(env.lt / 0.25), f < 0.5 ? 'ye kya boring reel 😴' : 'poori dekhi ❤️', sq, f >= 0.5); },
      draw(ctx, env) {
        const t = env.t, prog = t < FULL ? lerp(0.55, 1, clamp((t - L.n13.start_s) / (FULL - L.n13.start_s))) : 1;
        const lk = t - LIKE, pop = lk < 0 ? 0 : lk < 0.12 ? lk / 0.12 * 1.35 : lerp(1.35, 1, clamp((lk - 0.12) / 0.15));
        composeLayers(ctx, [
          { z: 4, draw: (x) => { roomWall(x, t, { shelf: false, almirah: false }); } },
          { z: 2.4, draw: (x) => { bedBack(x, 1150); pillow(x, 300, 1120, 1);
              x.save(); x.translate(170, 1000); x.scale(0.62, 0.62); cassetteRecorder(x, { t, state: 'play', level: 0.5, dial: 1, tape: 0.3 }); x.restore(); lamp(x, 200, 1010, 300, '255,190,110', 0.6); } },
          { z: 1.8, draw: (x) => { x.save(); x.translate(560, 820); x.scale(1.35, 1.35); aashuLying(x, { t, eyes: { lids: 0.3, lidColor: '#c99070', lookY: 0.6, lookX: 0.25, open: blink(t, 3) }, brows: 'neutral', mouth: lk > 0.05 || t > FULL ? 'smile' : 'neutral', phone: false }); x.restore(); lamp(x, 560, 1000, 620, PHONE_C, 0.9); } },
          { z: 1.0, draw: (x) => { x.save(); x.translate(700, 1480); x.rotate(-0.07); x.scale(0.72, 0.72);
            rrect(x, -290, -500, 580, 1000, 50); fillStroke(x, '#101218', OUT, 8);
            x.save(); x.translate(-270, -480); screenUI(x, 540, 960, { progress: prog, bg: '#2a3048', content: (c, w, h) => {
              const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6a78a4'); g.addColorStop(1, '#2a3048'); c.fillStyle = g; c.fillRect(0, 0, w, h);
              c.fillStyle = '#141626'; rrect(c, w * 0.3, h * 0.2, w * 0.4, h * 0.55, 6); c.fill(); c.fillStyle = 'rgba(255,210,140,0.85)'; c.fillRect(w * 0.49, h * 0.2, w * 0.02, h * 0.55); // a door left ajar
              c.fillStyle = 'rgba(230,240,255,0.9)'; for (const ex of [0.44, 0.56]) { c.beginPath(); c.arc(w * ex, h * 0.42, 5, 0, 6.29); c.fill(); }
              c.fillStyle = '#2a2232'; c.fillRect(0, h * 0.75, w, h * 0.25); } }); x.restore();
            keep(x, 'rect', -270, -480, 540, 960);
            if (lk > 0) { // the like: rail heart turns red, a big heart pops over the screen
              x.save(); x.translate(205, -480 + 960 * 0.55); x.fillStyle = '#ff2d55'; x.beginPath(); x.arc(0, 0, 21, 0, 6.29); x.fill(); x.restore();
              const a = 1 - smooth((lk - 0.9) / 0.4);
              x.save(); x.globalAlpha = a; x.translate(0, -60 - 40 * clamp((lk - 0.3) / 1)); x.scale(pop * 2.6, pop * 2.6); x.fillStyle = '#ff2d55'; x.strokeStyle = '#fff'; x.lineWidth = 3;
              x.beginPath(); x.moveTo(0, 24); x.bezierCurveTo(-52, -12, -30, -48, 0, -22); x.bezierCurveTo(30, -48, 52, -12, 0, 24); x.fill(); x.stroke(); x.restore();
              if (lk < 0.5) { x.save(); x.strokeStyle = `rgba(255,120,150,${1 - lk / 0.5})`; x.lineWidth = 6; x.lineCap = 'round'; for (let i = 0; i < 8; i++) { const an = i * 0.785, r0 = 120 + 260 * lk, r1 = r0 + 50; x.beginPath(); x.moveTo(Math.cos(an) * r0, -60 + Math.sin(an) * r0); x.lineTo(Math.cos(an) * r1, -60 + Math.sin(an) * r1); x.stroke(); } x.restore(); }
            }
            x.restore(); lamp(x, 700, 1480, 800, PHONE_C, 0.7); } },
          { z: 0.7, blur: 7, draw: (x) => { x.fillStyle = '#2a2232'; ellipse(x, 540, 2080, 900, 260); x.fill(); } },
        ], cam(env, 1.0, 1.08, 0, 0, 10, -10), env.t);
      },
    },
    { // S19 1:23 "तुम भी, रील पूरी देखना।": close, her cheek on the pillow, blanket to her chin, looking into the lens with a small smile;
      // the recorder on the pillow beside her, still playing. Light: moon from the curtain gap (side), the recorder's amber dial
      start: 'a2', lead: 0.1, vig: 0.66,
      draw(ctx, env) {
        const t = env.t, m = talk('a2', t) * 0.7;
        composeLayers(ctx, [
          { z: 4, draw: (x) => { roomWall(x, t, { shelf: false, almirah: false, winX: 760, gap: 90 }); } },
          { z: 2.0, draw: (x) => { ellipse(x, 600, 1180, 560, 220); fillStroke(x, '#8a86a6', OUT, 6); } },
          { z: 1.5, draw: (x) => { x.save(); x.translate(250, 1230); x.scale(1.05, 1.05); x.rotate(-0.08); cassetteRecorder(x, { t, state: 'play', level: 0.45, dial: 1, tape: 0.12 }); x.restore(); lamp(x, 280, 1250, 420, '255,190,110', 0.7); } },
          { z: 1.2, draw: (x) => { x.save(); x.translate(640, 1010); x.rotate(0.22); x.scale(1.85, 1.85); aashuHead(x, { t, eyes: { lids: 0.25, lidColor: '#c99070', open: blink(t, 4) }, brows: 'neutral', mouth: m > 0.05 ? 'talk' : 'smile', mouthOpen: m, bowRot: 0.4 }); x.restore();
              x.beginPath(); x.moveTo(-300, 1330); x.quadraticCurveTo(560, 1240, W + 300, 1300); x.lineTo(W + 300, H + 300); x.lineTo(-300, H + 300); x.closePath(); x.fillStyle = '#6a5a80'; x.fill(); x.lineWidth = 6; x.strokeStyle = OUT; x.stroke();
              lamp(x, 760, 980, 520, MOON, 0.8, 'moon'); } },
        ], cam(env, 1.0, 1.06, 0, 0, 0, -20), env.t);
      },
    },
    { // S20 1:25 CLIFFHANGER (no creature, no text, no narration): a slow, tight push-in on the cassette window as the last of the tape winds
      // off; Aashu asleep, soft, behind. At TAPEEND the tape stops with a click, the PLAY key pops up, the reels stand still. Near-silence; the
      // bedsheet's edge at the bottom of frame twitches once; hard cut to black. Light: the recorder's amber dial and red LED, moon on her face
      start: TAPE0, lead: 0, vig: 0.72,
      over: (ctx, env) => { if (env.t >= CUT) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); } },
      draw(ctx, env) {
        const t = env.t, run = clamp((t - TAPE0) / (TAPEEND - TAPE0)), on = t < TAPEEND, tw = t > SCR ? Math.sin(clamp((t - SCR) / 0.22) * Math.PI) : 0;
        const tt = Math.min(t, TAPEEND), rr = clamp((tt - TAPE0) / (TAPEEND - TAPE0)), spin = 5 * tt - 0.9 * (tt - TAPE0) * rr; // reels ease down a little as the tape thins, then stand still
        composeLayers(ctx, [
          { z: 4, blur: 7, draw: (x) => { roomWall(x, t, { shelf: false, almirah: false, winX: 760, gap: 90 }); ellipse(x, 500, 900, 700, 260); fillStroke(x, '#8a86a6', OUT, 6);
              x.save(); x.translate(400, 380); x.rotate(0.22); x.scale(1.5, 1.5); aashuHead(x, { t, eyes: { lids: 1, lidColor: '#c99070', open: 0 }, brows: 'neutral', mouth: 'smile', bowRot: 0.4 }); x.restore(); lamp(x, 400, 380, 520, MOON, 0.8, 'moon'); } },
          { z: 1.6, draw: (x) => { x.save(); x.translate(540 - 100 * 2.4, 990 - 24 * 2.4); x.scale(2.4, 2.4); cassetteRecorder(x, { t, state: on ? 'play' : 'stopped', level: on ? 0.4 : 0, dial: on ? 1 : 0, tape: lerp(0.22, 0, Math.pow(run, 0.8)), spin, window: '#cfc8b8', pack: '#3a2216' }); x.restore();
              lamp(x, 540, 1060, 620, '255,190,110', on ? 0.55 : 0.12); } },
          { z: 1.1, draw: (x) => { // bedsheet edge hanging into the bottom of frame; it twitches once in the silence
              x.beginPath(); x.moveTo(-300, 1600); for (let i = 0; i <= 12; i++) { const sx = -300 + i * 140, k = Math.exp(-Math.pow((sx - 700) / 260, 2)); x.lineTo(sx, 1600 + Math.sin(i * 1.3) * 10 + 34 * tw * k); }
              x.lineTo(W + 300, H + 300); x.lineTo(-300, H + 300); x.closePath(); x.fillStyle = '#5e5074'; x.fill(); x.lineWidth = 6; x.strokeStyle = OUT; x.stroke(); x.strokeStyle = 'rgba(0,0,0,0.22)'; x.lineWidth = 6; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(i * 220 - 120, 1660); x.quadraticCurveTo(i * 220 - 80, 1800, i * 220 - 60, H + 40); x.stroke(); } } },
        ], { ...cam(env, 1.0, 1.0), zoom: lerp(1.0, 2.0, ease(clamp((t - TAPE0) / (TAPEEND - TAPE0 + 0.75)))), x: 0, y: lerp(0, -40, ease(clamp((t - TAPE0) / 3.1))) }, env.t);
      },
    },
  ];

  // ---------- light map: a readable moonlit room (creature shots ~40-55 luma); red lift at the 3 biggest moments ----------
  const NIGHT = 'saturate(0.7) contrast(1.15) brightness(1.04)';
  const RED = 'saturate(0.85) contrast(1.2) brightness(1.04)';
  const amb = (v) => v; // ambient sets the moonlit floor of the frame
  const LIGHT = {
    0: { gain: 1.8, ambient: '#4a5476' }, n2: { gain: 1.8, ambient: '#566088' }, n3: { gain: 1.8, ambient: '#4a5274' }, n4: { gain: 1.8, ambient: '#566088' },
    'n4@end': { gain: 1.6, ambient: '#3a4262' }, n5: { gain: 1.8, ambient: '#424a6a' }, n6: { gain: 1.8, ambient: '#424a6a' }, [String(SNAP - 0.9)]: { gain: 1.9, ambient: '#4a5476' },
    n7: { gain: 1.7, ambient: '#3e4664' }, 'n7@end': { gain: 1.8, ambient: '#4a5276' }, n8: { gain: 1.8, ambient: '#4a5276' }, 'n8@end': { gain: 2.0, ambient: '#525c80' },
    [String(DRAG + 1.6)]: { gain: 1.8, ambient: '#424a6a' }, n9: { gain: 1.8, ambient: '#3e4664' }, m1: { gain: 1.9, ambient: '#4a4a66' }, n10: { gain: 1.7, ambient: '#3a4260' },
    n11: { gain: 1.8, ambient: '#4a5276' }, [String(RUN)]: { gain: 2.0, ambient: '#525c80' }, [String(FB0)]: { gain: 1.8, ambient: '#4a5274' }, [String(FB1)]: { gain: 1.9, ambient: '#4a5276' },
    [String(PRESS - 0.35)]: { gain: 1.8, ambient: '#4a5276' }, [String(RISE0)]: { gain: 2.0, ambient: '#525a80' }, [String(SLAM - 0.15)]: { gain: 1.8, ambient: '#4a5276' }, [String(HAN)]: { gain: 0, ambient: '#ffffff', filter: 'none' }, [String(RET)]: { gain: 1.9, ambient: '#4a5276' },
    n13: { gain: 1.8, ambient: '#4a5276' }, a2: { gain: 1.8, ambient: '#4e5678' }, [String(TAPE0)]: { gain: 1.9, ambient: '#465072' },
  };
  for (const [k, v] of Object.entries(LIGHT)) { const sh = shots.find((x) => String(x.start) === k); if (!sh) throw new Error('light: no shot ' + k); sh.light = { filter: sh.red ? RED : NIGHT, ...amb(v) }; if (v.filter) sh.light.filter = v.filter; }
  const unlit = shots.filter((s) => !s.light); if (unlit.length) throw new Error('unlit shot ' + unlit.map((s) => s.start));

  const CARDS = [
    { at: C1, n: 1, title: 'PEHLA NIYAM', text: 'Woh rengey, toh roshni | uski taraf mat karna', keys: ['roshni'], until: L.n7.end_s },
    { at: C2, n: 2, title: 'DOOSRA NIYAM', text: 'Chaadar kheenche, | toh chhod dena', keys: ['Chaadar', 'chhod'], until: DRAG + 3 },
    { at: C3, n: 3, title: 'TEESRA NIYAM', pre: 'AAKHRI,', text: '', until: SLAM - 0.3, hold: FB0 - C3 - 0.15 }, // no rule text: it stays a mystery until the tape plays
  ];
  const FLICK = [SNAP, DRAG, BORE, RISE];
  const REDS = [BORE, C3 + 0.3, RISE];
  const flick = (t) => { for (const f of FLICK) { const d = f - t; if (d > 0 && d < 0.5) { const r = mulberry32(Math.floor(t * 30) * 13 + 5)(); return r < 0.4 ? 0.25 + 0.3 * r : 0; } } return 0; };
  return {
    post(ctx, env, shot, canvas) {
      lightPost(ctx, env, shot, canvas); const t = env.t;
      fog(ctx, t, { color: '130,150,200', alpha: 0.06, y: 1150, h: 1300, n: 6, speed: 14, seed: 9 });
      const fl = flick(t); if (fl > 0) { ctx.fillStyle = `rgba(0,0,0,${fl})`; ctx.fillRect(0, 0, W, H); }
      if (shot.reel) reelUI(ctx, env, shot.reel);
      if (shot.red) { const rk = Math.max(...REDS.map((r) => Math.exp(-Math.abs(t - r) * 0.9))); ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = `rgba(190,20,16,${0.5 * rk})`; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.72); g.addColorStop(0, 'rgba(120,0,0,0)'); g.addColorStop(1, `rgba(120,0,0,${0.45 * rk})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }
      for (const c of CARDS) ruleCard(ctx, { t: t - c.at, n: c.n, hold: c.hold, title: c.title, pre: c.pre, text: c.text, keys: c.keys, until: c.until - c.at, canvas, y: c.n === 3 ? 700 : 860 });
      if (shot.over) shot.over(ctx, env, canvas);
    },
    duration: END,
    shots,
    capY: 1600,
    fadeIn: 0.1,
    noCaptions: [[HAN, RET], [CUT, 999]],
    keywords: { n1: ['aadha'], n2: ['do', 'sach'], n3: ['aadhi', '"boring."', 'poori'], n4: ['apna', 'kamra'], n5: ['seene', 'khurcha.'], n6: ['Pehla', 'roshni', 'skip'], n7: ['tez'], n8: ['chaadar', 'Doosra', 'chhod', 'skip'], n9: ['Aashu', 'awaaz'], m1: ['boring'], n10: ['bujh'], n11: ['aakhri,', 'teesra', 'boring', 'bhaagi.'], n12: ['atak'], n13: ['aakhir', 'like'], a2: ['poori'] },
    // 8 big hits only (shake ~8-10 px for 0.3 s; amt 0.55-0.65 x 16 px)
    hits: [
      { at: C1, amt: 0.5, len: 0.3 }, { at: SNAP, amt: 0.6, len: 0.35 }, { at: C2, amt: 0.5, len: 0.3 }, { at: DRAG, amt: 0.6, len: 0.35 },
      { at: BORE, amt: 0.62, len: 0.35 }, { at: C3, amt: 0.78, len: 0.42 }, { at: RISE, amt: 0.62, len: 0.35 }, { at: SLAM, amt: 0.35, len: 0.2 }, { at: HAN, amt: 0.6, len: 0.3 },
    ],
    times: { C1, C2, C3, SNAP, DRAG, BORE, FB0, FB1, RUN, PRESS, JAM, RISE0, RISE, SLAM, PLAY, HAN, RET, GRAB, FULL, FLIP, LIKE, TAPE0, TAPEEND, SCR, CUT, END },
  };
}
