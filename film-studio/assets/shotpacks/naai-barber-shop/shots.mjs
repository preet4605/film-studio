// Naai ki dukaan shot pack: the drawing code from the Dec 11 v2 build (anchored to script line ids h1..n13).
// index.mjs wraps it as a library shot pack; timing, light, hits and captions come from the reel's plan.json.
import { W, H, composeLayers, cached, dust, fog, lightShaft, glow, wash, ellipse, rrect, poly, fillStroke, radial, linear, lerp, smooth, easeInOut, easeOut, clamp, noise1, talkAmt, blink, rimLight, off, mulberry32 } from '../../kit/core.mjs';
import { autoNight } from '../../kit/night.mjs';
import { drawCharacter, drawHead, drawHand, drawSilhouette, SKIN } from '../../kit/chars.mjs';
import { nightSky, rooftops, road, pole, amberWall, tileFloor, hangingBulb, lantern, wallClock, framedPicture, devText, marigoldGarland, diya } from '../../kit/sets.mjs';

const OUT = '#24150c';

export default function spec(tl) {
  const say = (id, t) => talkAmt(tl, id, t);
  const word = (id, i) => tl.words.filter((w) => w.line_id === id)[i].start_s;
  const n13end = tl.lines.find((l) => l.id === 'n13').end_s;
  const K = [word('n2', 6), word('n2', 7), word('n2', 8)];
  const KF = [n13end + 0.35, n13end + 0.8, n13end + 1.25];

  // ---------- characters ----------
  const sonu = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#3d6ea3', mustache: 'thin', mustacheColor: '#24160c', eyes: { lookX: 0, lookY: 0 }, brows: 'neutral', mouth: 'neutral', ...o });
  const dada = (o = {}) => ({ hair: 'bald_white', skin: SKIN.old, clothes: '#ece4d0', type: 'shawl', shawl: '#7a5236', eyes: { lids: 0.28 }, brows: 'neutral', browColor: '#ece8e0', mustache: 'bushy', beard: '#e4e0d8', mole: [54, 16], bags: true, ...o });
  const ghost = (o = {}) => dada({ life: 0.25, skin: SKIN.dead, eyes: { mode: 'closed' }, blush: false, lightDir: 1, ...o });

  // ---------- sets ----------
  const laneFar = cached('laneFar', (x) => { nightSky(x, { moonX: 780, moonY: 360 }); rooftops(x, { y: 1150, color: '#2a3c72', seed: 8, lit: 0.25 }); });
  const laneMid = cached('laneMid', (x) => {
    rooftops(x, { y: 1250, color: '#1f2d5a', seed: 3, lit: 0.2 });
    // shop facade
    x.fillStyle = '#34447a'; x.fillRect(250, 640, 600, 900);
    x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(790, 640, 60, 900);
    rrect(x, 300, 700, 500, 110, 10); fillStroke(x, '#c9472b', OUT, 6);
    devText(x, 'गंगा हेयर सैलून', 550, 756, 62, '#ffe7a8', { stroke: '#5a160a' });
    // door with lit panes
    rrect(x, 400, 900, 300, 560, 6); fillStroke(x, '#5a3a22', OUT, 6);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { rrect(x, 425 + c * 135, 930 + r * 95, 115, 80, 4); x.fillStyle = '#f5b452'; x.fill(); }
    rrect(x, 425, 1230, 250, 200, 4); x.fillStyle = '#4a2e1a'; x.fill();
    x.fillStyle = 'rgba(255,190,90,0.5)'; x.fillRect(400, 1458, 300, 10);
    road(x, { y: 1460, color: '#30406e' });
  });
  const laneNear = cached('laneNear', (x) => { pole(x, 1010); });

  const shopWall = cached('shopWall', (x) => {
    amberWall(x, { band: 560 });
    // mirror frame + shelf
    rrect(x, 170, 640, 740, 640, 14); fillStroke(x, '#5a3218', OUT, 8);
    rrect(x, 200, 670, 680, 580, 8); x.fillStyle = linear(x, 200, 670, 880, 1250, [[0, '#a9c2cf'], [1, '#6e8794']]); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.25)'; poly(x, [[260, 670], [380, 670], [220, 1150], [200, 1150]]); x.fill();
    rrect(x, 150, 1290, 780, 40, 6); fillStroke(x, '#4a2a14', OUT, 6);
    const cols = ['#3a8a5a', '#c0392b', '#2e5aa8', '#e0a030', '#8e44ad'];
    cols.forEach((c, i) => { rrect(x, 190 + i * 70, 1220, 44, 74, 10); fillStroke(x, c, OUT, 4); });
    framedPicture(x, 990, 820, 150, 190, { inner: '#d07a30' });
    wallClock(x, 990, 420, 70, 3, 59);
  });
  const shopFloor = cached('shopFloor', (x) => tileFloor(x, { y: 1420 }));

  // barber chair (front view)
  function chair(x, cx, cy, s = 1) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -190, -380, 380, 460, 40); fillStroke(x, '#8f1d1d', OUT, 6);
    x.fillStyle = 'rgba(255,255,255,0.12)'; rrect(x, -160, -350, 80, 400, 30); x.fill();
    rrect(x, -250, 40, 500, 90, 30); fillStroke(x, '#8f1d1d', OUT, 6);
    rrect(x, -270, -40, 70, 200, 20); fillStroke(x, '#b7bcc4', OUT, 5); rrect(x, 200, -40, 70, 200, 20); fillStroke(x, '#b7bcc4', OUT, 5);
    rrect(x, -30, 130, 60, 220, 10); fillStroke(x, '#b7bcc4', OUT, 5);
    ellipse(x, 0, 360, 200, 40); fillStroke(x, '#9aa0a8', OUT, 5);
    x.restore();
  }
  const camPush = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => ({ x: lerp(x0, x1, easeInOut(env.p)), y: lerp(y0, y1, easeInOut(env.p)), zoom: lerp(z0, z1, easeInOut(env.p)), shakeX: env.shakeX, shakeY: env.shakeY });
  const amberPost = (ctx, env, shaft = true) => {
    if (shaft) lightShaft(ctx, { x0: 860, y0: -40, x1a: 260, x1b: 760, y1: 1900, color: '255,200,130', alpha: 0.10, t: env.t, flicker: 0.3 });
    fog(ctx, env.t, { color: '255,190,120', alpha: 0.07, y: 1100, h: 900, n: 5, speed: 6 });
    dust(ctx, env.t, { n: 46, seed: 3, alpha: 0.4, bokeh: true });
  };
  const bluePost = (ctx, env) => { fog(ctx, env.t, { y: 1350, alpha: 0.25 }); dust(ctx, env.t, { n: 30, seed: 9, color: '200,220,255', alpha: 0.35 }); };

  // knocks -> door rattle amount
  const knockEnv = (t, list) => { let v = 0; for (const k of list) { const d = t - k; if (d >= 0 && d < 0.35) v = Math.max(v, 1 - d / 0.35); } return v; };

  const shots = [
    { // S1 lane exterior hook
      start: 0, grade: ['#2040a0', 0.15],
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.16, 0, 0, 0, 60);
        composeLayers(ctx, [
          { z: 4, ...laneFar }, { z: 1.4, ...laneMid },
          { z: 1.2, draw: (x) => { glow(x, 550, 1180, 360, '255,170,80', 0.35 + 0.05 * noise1(env.t * 4, 2)); } },
          { z: 1.1, draw: (x) => fog(x, env.t, { y: 1500, alpha: 0.3 }) },
          { z: 0.55, blur: 7, ...laneNear },
        ], cam, env.t);
        bluePost(ctx, env);
      },
    },
    { // S2 clock CU 3:59 (rule)
      start: 'h2', grade: ['#ff9a40', 0.12],
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.1);
        composeLayers(ctx, [
          { z: 3, blur: 10, ...shopWall },
          { z: 1, draw: (x) => { x.fillStyle = 'rgba(30,15,5,0.35)'; x.fillRect(-300, -300, W + 600, H + 600);
            wallClock(x, 540, 820, 300, 3, 59 + clamp(env.p * 1.2 - 0.15) * 0.98, { seconds: (env.lt * 1) % 60 + 50 });
            // pendulum box
            const a = Math.sin(env.t * Math.PI) * 0.22;
            x.save(); x.translate(540, 1180); x.rotate(a); x.fillStyle = '#c9a040'; rrect(x, -8, 0, 16, 360, 8); x.fill(); ellipse(x, 0, 380, 60, 60); fillStroke(x, '#d8b040', OUT, 5); x.restore(); } },
          { z: 0.6, blur: 9, draw: (x) => hangingBulb(x, 200, 160, env.t) },
        ], cam, env.t);
        amberPost(ctx, env);
      },
    },
    { // S3 dada CU giving the rule
      start: 'd1', grade: ['#ff9a40', 0.1],
      draw(ctx, env) {
        const cam = camPush(env, 1.02, 1.12, 0, 0, 0, -40);
        const m = say('d1', env.t);
        composeLayers(ctx, [
          { z: 3, blur: 14, ...shopWall },
          { z: 2, blur: 8, draw: (x) => hangingBulb(x, 820, 300, env.t) },
          { z: 1, draw: (x) => {
            drawCharacter(x, dada({ mouth: m > 0.05 ? 'talk' : 'neutral', mouthOpen: m, eyes: { lids: 0.3, lookX: 0.1, open: blink(env.t, 2) }, brows: 'angry', lightDir: -1 }), 520, 820, 2.3);
            drawHand(x, 880, 1330, 1.5, { pose: 'point', skin: SKIN.old, rot: -0.1 });
          } },
          { z: 0.55, blur: 12, draw: (x) => { x.fillStyle = '#2a170b'; rrect(x, -200, 1500, 400, 700, 40); x.fill(); } },
        ], cam, env.t);
        glow(ctx, 200, 500, 500, '255,180,90', 0.18);
        amberPost(ctx, env);
      },
    },
    { // S4 bedroom: dada sick, sonu takes the key
      start: 'n1', grade: ['#ff8a30', 0.12],
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.08, -30, 20);
        const cough = Math.max(0, Math.sin(env.t * 9)) * (env.lt % 2.2 < 0.6 ? 1 : 0);
        composeLayers(ctx, [
          { z: 3, blur: 6, draw: (x) => { amberWall(x, { band: 640, top: '#9b6334', bottom: '#5e3518' }); framedPicture(x, 300, 520, 170, 210); } },
          { z: 1.2, draw: (x) => {
            // charpai + quilt, dada big on the pillow
            rrect(x, -100, 1260, 1300, 120, 10); fillStroke(x, '#6a3f1e', OUT, 6);
            ellipse(x, 300, 1210, 230, 80); fillStroke(x, '#e9e2d0', OUT, 5);
            x.save(); x.translate(300, 1120 - cough * 8); x.rotate(-0.25); x.scale(1.45, 1.45); drawHead(x, dada({ eyes: { mode: 'closed' }, mouth: cough > 0.2 ? 'open' : 'frown', mouthOpen: 0.4, brows: 'worried' })); x.restore();
            x.beginPath(); x.moveTo(380, 1250); x.quadraticCurveTo(700, 1130, 1200, 1180); x.lineTo(1200, 1330); x.lineTo(330, 1330); x.closePath(); fillStroke(x, '#8c2f3a', OUT, 6);
            x.strokeStyle = 'rgba(255,210,150,0.35)'; x.lineWidth = 4; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(460 + i * 110, 1190); x.lineTo(440 + i * 110, 1320); x.stroke(); }
          } },
          { z: 0.9, draw: (x) => { drawCharacter(x, sonu({ eyes: { lookX: -0.7, lookY: 0.4, open: blink(env.t, 4) }, brows: 'worried', mouth: 'frown' }), 830, 820, 1.5); } },
          { z: 0.6, blur: 8, draw: (x) => lantern(x, 140, 380, 1.6) },
        ], cam, env.t);
        amberPost(ctx, env);
      },
    },
    { // S5 shop at night, sonu asleep on bench, clock towards 4
      start: 'n1@end', lead: -0.05, grade: ['#3050a0', 0.2], vig: 0.85,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.14, 0, 0, 0, 40);
        composeLayers(ctx, [
          { z: 2.4, draw: (x) => { x.drawImage(shopWall.canvas, shopWall.ox, shopWall.oy); x.fillStyle = 'rgba(8,10,30,0.55)'; x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 2.4, draw: (x) => x.drawImage(shopFloor.canvas, shopFloor.ox, shopFloor.oy) },
          { z: 1.3, draw: (x) => { chair(x, 540, 1260, 0.9); x.fillStyle = 'rgba(8,10,30,0.4)'; x.fillRect(200, 800, 700, 900); } },
          { z: 1, draw: (x) => {
            rrect(x, -40, 1500, 760, 60, 10); fillStroke(x, '#4a2a14', OUT, 6);
            x.save(); x.translate(240, 1440); x.rotate(-1.35); drawHead(x, sonu({ eyes: { mode: 'closed' }, mouth: 'neutral' })); x.restore();
            x.beginPath(); x.moveTo(300, 1440); x.quadraticCurveTo(500, 1360, 760, 1430); x.lineTo(760, 1505); x.lineTo(300, 1505); x.closePath(); fillStroke(x, '#5b4a72', OUT, 6);
          } },
          { z: 0.6, draw: (x) => { glow(x, 540, 1560, 300, '120,150,255', 0.12); } },
        ], cam, env.t);
        ctx.save(); ctx.globalCompositeOperation = 'screen'; lightShaft(ctx, { x0: 980, y0: -50, x1a: 520, x1b: 900, y1: 1900, color: '140,170,255', alpha: 0.12, t: env.t }); ctx.restore();
        dust(ctx, env.t, { n: 30, color: '170,190,255', alpha: 0.3 });
      },
    },
    { // S5b CU sonu eyes snap open on first knock
      start: K[0], lead: 0.02, grade: ['#3050a0', 0.2],
      draw(ctx, env) {
        const cam = { x: lerp(-30, 30, env.p), y: 0, zoom: 1.05 + 0.08 * env.p, shakeX: env.shakeX, shakeY: env.shakeY };
        const open = smooth(env.lt / 0.18);
        composeLayers(ctx, [
          { z: 3, blur: 12, draw: (x) => { x.fillStyle = '#1a1830'; x.fillRect(-300, -300, W + 600, H + 600); glow(x, 900, 300, 600, '120,150,255', 0.25); } },
          { z: 1.6, blur: 4, draw: (x) => { lightShaft(x, { x0: 980, y0: -40, x1a: 500, x1b: 900, y1: 1900, color: '150,175,255', alpha: 0.14, t: env.t }); } },
          { z: 0.6, blur: 14, draw: (x) => { x.fillStyle = '#4a3a6a'; ellipse(x, 60, 1800, 420, 380); x.fill(); x.fillStyle = '#2a2240'; ellipse(x, 1100, 1700, 300, 500); x.fill(); } },
          { z: 1, draw: (x) => { x.save(); x.translate(540, 900); x.rotate(-0.08); x.scale(3.4, 3.4); drawHead(x, sonu({ eyes: { open, iris: 9, size: 1.12, lookX: 0.6, lookY: -0.1 }, brows: 'raised', mouth: 'open', mouthOpen: 0.15, sweat: [[100, -50, 1], [-96, 10, 0.8]], lightDir: 1 })); x.restore(); } },
        ], cam, env.t);
        wash(ctx, '#203070', 0.25, 'multiply');
      },
    },
    { // S5c the door from inside, knocks rattle it
      start: K[1], lead: 0.08, grade: ['#3050a0', 0.2], vig: 0.85,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.1);
        const rat = knockEnv(env.t, K);
        composeLayers(ctx, [
          { z: 2.5, draw: (x) => { amberWall(x, { band: 560, dark: 0.6 }); } },
          { z: 1, draw: (x) => {
            x.save(); x.translate(rat * 6 * Math.sin(env.t * 90), 0);
            rrect(x, 260, 360, 560, 1260, 8); fillStroke(x, '#4c2e1a', OUT, 8);
            for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { rrect(x, 300 + c * 250, 400 + r * 170, 230, 150, 6); x.fillStyle = '#6a8ad0'; x.fill(); x.lineWidth = 6; x.strokeStyle = OUT; x.stroke(); }
            rrect(x, 300, 930, 480, 640, 6); x.fillStyle = '#3e2414'; x.fill();
            rrect(x, 740, 980, 40, 120, 8); fillStroke(x, '#9aa0a8', OUT, 4);
            x.restore();
            x.fillStyle = 'rgba(150,180,255,0.6)'; x.fillRect(260, 1620, 560, 12); // light under door
            // shadow of feet under door
            x.fillStyle = '#05060f'; x.fillRect(420, 1616, 70, 16); x.fillRect(560, 1616, 70, 16);
          } },
          { z: 0.7, draw: (x) => { if (rat > 0) dust(x, env.t * 4, { n: 30, seed: Math.floor(env.t * 3), color: '200,200,200', alpha: 0.5 * rat }); } },
        ], cam, env.t);
      },
    },
    { // S6 door opens: old man, eyes closed
      start: 'n3', grade: ['#2a4aa0', 0.2],
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.18, 0, 0, 0, -80);
        const doorOpen = easeOut(clamp(env.lt / 1.2));
        composeLayers(ctx, [
          { z: 4, ...laneFar },
          { z: 2.5, draw: (x) => { road(x, { y: 1450 }); fog(x, env.t, { y: 1300, alpha: 0.4, n: 9 }); } },
          { z: 1, draw: (x) => {
            const c = ghost({ clothes: '#e9e7e0', shawl: '#c9c6bd', eyes: { mode: 'closed' }, mouth: 'neutral' });
            drawCharacter(x, c, 540, 860, 1.45);
            glow(x, 540, 700, 380, '255,190,110', 0.22);
          } },
          { z: 0.8, draw: (x) => { // door frame + opening slab (inside, amber spill)
            x.fillStyle = '#2b1a0e'; x.fillRect(-300, -300, 300 + 180, H + 600); x.fillRect(900, -300, 600, H + 600); x.fillRect(-300, -300, W + 600, 300 + 200);
            x.save(); x.translate(900, 0); x.scale(1 - doorOpen * 0.9, 1); rrect(x, -720, 200, 720, 1720, 6); fillStroke(x, '#4c2e1a', OUT, 8); x.restore();
          } },
        ], cam, env.t);
        bluePost(ctx, env);
        glow(ctx, 540, 1900, 700, '255,170,80', 0.15);
      },
    },
    { // S7 he sits in the chair (mirror POV), sonu ties the cloth
      start: 'n4', grade: ['#ff9a40', 0.08],
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.08, 30, -20);
        composeLayers(ctx, [
          { z: 3, blur: 8, draw: (x) => { amberWall(x, { band: 520 }); rrect(x, 320, 650, 440, 700, 10); fillStroke(x, '#3a2414', OUT, 6); x.fillStyle = 'rgba(160,200,255,0.25)'; x.fillRect(340, 670, 400, 660); } },
          { z: 3, ...shopFloor },
          { z: 1.1, draw: (x) => chair(x, 540, 1360, 1.0) },
          { z: 1.05, draw: (x) => drawCharacter(x, sonu({ eyes: { lookX: -0.4, lookY: 0.5, open: blink(env.t, 1) }, brows: 'neutral', mouth: 'neutral' }), 820, 720, 1.05) },
          { z: 1, draw: (x) => drawCharacter(x, ghost({ type: 'barber_cloth', eyes: { mode: 'closed' } }), 520, 920, 1.15) },
          { z: 0.55, blur: 10, draw: (x) => { x.fillStyle = 'rgba(40,24,12,0.9)'; rrect(x, -100, 1640, 1300, 500, 30); x.fill(); hangingBulb(x, 980, 220, env.t); } },
        ], cam, env.t);
        amberPost(ctx, env);
      },
    },
    { // S8 lather + razor; his eyes go to the mirror
      start: 'n5', grade: ['#ff9a40', 0.08],
      draw(ctx, env) {
        const cam = camPush(env, 1.04, 1.14, 0, 0, 20, -20);
        const brush = env.lt < 1.6;
        const lookUp = smooth((env.t - (word('n5', 6) - 0.2)) / 0.3);
        composeLayers(ctx, [
          { z: 3, blur: 14, ...shopWall },
          { z: 1.2, draw: (x) => drawCharacter(x, sonu({ eyes: { lookX: lerp(-0.6, 0.1, lookUp), lookY: lerp(0.6, -0.6, lookUp), open: 1 }, brows: lookUp > 0.5 ? 'worried' : 'neutral', mouth: 'neutral' }), 820, 560, 1.25) },
          { z: 1, draw: (x) => {
            drawCharacter(x, ghost({ type: 'barber_cloth', lather: 1 }), 440, 900, 1.7);
            if (brush) { const bx = 360 + Math.sin(env.t * 10) * 50, by = 1030 + Math.cos(env.t * 10) * 20; x.save(); x.translate(bx, by); x.rotate(0.5); rrect(x, -18, -10, 36, 150, 10); fillStroke(x, '#8a4a20', OUT, 4); ellipse(x, 0, -30, 34, 40); fillStroke(x, '#f4f2ea', OUT, 4); x.restore(); }
            else { const lift = easeOut(clamp((env.lt - 1.6) / 0.6)); drawHand(x, 680, 1200 - lift * 160, 1.1, { item: 'razor', rot: -0.3 }); glow(x, 760, 1000 - lift * 160, 90, '255,255,255', 0.5 * lift * (0.6 + 0.4 * Math.sin(env.t * 8))); }
          } },
          { z: 0.55, blur: 10, draw: (x) => { x.fillStyle = 'rgba(40,24,12,0.85)'; ellipse(x, 1060, 1700, 300, 500); x.fill(); } },
        ], cam, env.t);
        amberPost(ctx, env);
      },
    },
    { // S9 over-shoulder into the mirror: chair EMPTY
      start: 'n6', grade: ['#ff9a40', 0.05],
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.12, 0, 0, -30, -60);
        composeLayers(ctx, [
          { z: 2.2, draw: (x) => { amberWall(x, { band: 300 }); } },
          { z: 1.6, draw: (x) => { // mirror reflecting the shop: Sonu alone, chair empty
            rrect(x, 90, 330, 900, 1180, 14); fillStroke(x, '#5a3218', OUT, 10);
            x.save(); rrect(x, 120, 360, 840, 1120, 8); x.clip();
            amberWall(x, { band: 640, top: '#a87448', bottom: '#6a4426' });
            hangingBulb(x, 300, 420, env.t);
            rrect(x, 660, 520, 240, 640, 6); fillStroke(x, '#4c2e1a', OUT, 6);
            tileFloor(x, { y: 1260 });
            chair(x, 430, 1210, 0.82);
            drawCharacter(x, sonu({ eyes: { lookX: -0.4, iris: 10, size: 1.1, open: 1 }, brows: 'raised', mouth: 'open', mouthOpen: 0.35, sweat: [[100, -40, 1]] }), 760, 770, 0.95);
            drawHand(x, 600, 980, 0.62, { item: 'razor', rot: -0.2 });
            x.fillStyle = 'rgba(170,200,230,0.18)'; x.fillRect(0, 0, W, H);
            x.fillStyle = 'rgba(255,255,255,0.13)'; poly(x, [[180, 360], [330, 360], [120, 1000], [120, 800]]); x.fill();
            x.restore();
          } },
          { z: 0.7, blur: 3, draw: (x) => { // the real customer, from behind, in the foreground: sharp enough to read
            x.fillStyle = '#e9e6de'; x.beginPath(); x.moveTo(60, 2100); x.quadraticCurveTo(140, 1600, 430, 1560); x.quadraticCurveTo(720, 1600, 800, 2100); x.closePath(); x.fill(); x.lineWidth = 6; x.strokeStyle = OUT; x.stroke();
            x.save(); x.translate(430, 1420); x.scale(2.0, 2.0);
            ellipse(x, 0, 0, 100, 112); fillStroke(x, '#9c978f', OUT, 5);
            for (const sd of [-1, 1]) { ellipse(x, sd * 96, 18, 20, 48); fillStroke(x, '#e8e4dc', OUT, 4); ellipse(x, sd * 100, -6, 12, 22); fillStroke(x, '#9c978f', OUT, 4); }
            x.fillStyle = 'rgba(255,255,255,0.18)'; ellipse(x, -30, -60, 40, 22); x.fill();
            x.restore();
          } },
          { z: 0.55, blur: 10, draw: (x) => { x.fillStyle = '#2f5a88'; ellipse(x, 1120, 1450, 240, 560); x.fill(); } },
        ], cam, env.t);
        amberPost(ctx, env, false);
      },
    },
    { // S10 in the mirror: the foam hangs in the air in the shape of his face, the cloth sits on nobody
      start: 'n7', grade: ['#4060a0', 0.14], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.25, 0, 0, -20, -120);
        const bob = Math.sin(env.t * 1.7) * 8;
        composeLayers(ctx, [
          { z: 2.0, draw: (x) => { amberWall(x, { band: 520, top: '#9a6c48', bottom: '#5a3c26' }); x.fillStyle = 'rgba(150,185,220,0.2)'; x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1.3, draw: (x) => chair(x, 540, 1560, 1.25) },
          { z: 1, draw: (x) => {
            // empty barber cloth hanging as if over shoulders
            x.save(); x.translate(540, 1060 + bob * 0.5);
            x.beginPath(); x.moveTo(-70, 0); x.quadraticCurveTo(-290, 90, -300, 620); x.lineTo(300, 620); x.quadraticCurveTo(290, 90, 70, 0); x.quadraticCurveTo(0, 40, -70, 0); x.closePath(); fillStroke(x, '#e9e6de', OUT, 6);
            x.lineWidth = 4; x.strokeStyle = 'rgba(0,0,0,0.18)'; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(i * 30, 40); x.quadraticCurveTo(i * 80, 300, i * 105, 620); x.stroke(); }
            ellipse(x, 0, 4, 66, 22); x.fillStyle = '#1b130e'; x.fill(); // empty neck hole
            x.restore();
            // the face is almost not there; the foam is solid
            x.save(); x.translate(540, 820 + bob); x.scale(2.7, 2.7);
            x.globalAlpha = 0.2 + 0.07 * Math.sin(env.t * 3);
            drawHead(x, ghost({ life: 0, skin: '#c8d4e8', hairColor: '#e8eef8', beard: null, mustache: null, mole: null, eyes: { open: 1, sclera: '#dfe8f8', iris: 0.01, fixed: true }, brows: 'neutral', mouth: 'neutral' }));
            x.globalAlpha = 1;
            drawHead(x, ghost({ latherOnly: true }));
            x.restore();
            // mirror frame: we are looking into the shop mirror; the wall covers what is outside it
            x.save(); x.beginPath(); x.rect(-400, -400, W + 800, H + 800); x.roundRect(150, 330, 780, 1060, 24);
            x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#7a5434'], [1, '#3e2816']]); x.fill('evenodd');
            x.fillStyle = 'rgba(255,190,120,0.10)'; x.fill('evenodd'); x.restore();
            x.save(); x.lineWidth = 34; x.strokeStyle = '#4a2a16'; rrect(x, 150, 330, 780, 1060, 24); x.stroke(); x.lineWidth = 6; x.strokeStyle = '#c89a5a'; rrect(x, 168, 348, 744, 1024, 18); x.stroke();
            x.globalAlpha = 0.12; x.fillStyle = '#ffffff'; poly(x, [[180, 360], [420, 360], [180, 760]]); x.fill(); x.restore();
            glow(x, 540, 900, 320, '220,235,255', 0.16);
          } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = '#5a3218'; x.fillRect(-300, -300, 250, H + 600); x.fillRect(W + 50, -300, 300, H + 600); x.fillRect(-300, -300, W + 600, 330); } },
        ], cam, env.t);
        dust(ctx, env.t, { n: 24, color: '220,230,255', alpha: 0.3 });
      },
    },
    { // S11 razor stopped on half the cheek, trembling
      start: 'n8', grade: ['#ff9a40', 0.05],
      draw(ctx, env) {
        const cam = { x: 0, y: 0, zoom: 1.08 + 0.05 * env.p, shakeX: env.shakeX + Math.sin(env.t * 40) * 3, shakeY: env.shakeY };
        composeLayers(ctx, [
          { z: 3, blur: 16, ...shopWall },
          { z: 1, draw: (x) => { x.save(); x.translate(560, 760); x.scale(4.0, 4.0); drawHead(x, ghost({ lather: 1, halfShaved: true })); x.restore(); } },
          { z: 0.8, draw: (x) => drawHand(x, 400 + Math.sin(env.t * 37) * 6, 1380, 1.9, { item: 'razor', rot: -0.5 }) },
        ], cam, env.t);
        amberPost(ctx, env);
      },
    },
    { // S12 he speaks, eyes closed, cold light
      start: 'c1', grade: ['#3050b0', 0.35], flash: '#c0d0ff', vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.06, 1.2, 0, 0, 0, -30);
        const m = say('c1', env.t);
        composeLayers(ctx, [
          { z: 3, blur: 16, draw: (x) => { x.drawImage(shopWall.canvas, shopWall.ox, shopWall.oy); x.fillStyle = 'rgba(20,30,70,0.6)'; x.fillRect(-300, -300, W + 600, H + 600); } },
          { z: 1.5, blur: 5, draw: (x) => fog(x, env.t, { y: 1300, alpha: 0.3, color: '150,175,230' }) },
          { z: 1, draw: (x) => { x.save(); x.translate(540, 840); x.scale(3.4, 3.4); drawHead(x, ghost({ lather: 1, halfShaved: true, mouth: m > 0.05 ? 'talk' : 'neutral', mouthOpen: m * 0.7, skin: '#9aa3ad' })); x.restore(); } },
          { z: 0.55, blur: 12, draw: (x) => { x.fillStyle = '#e9e6de'; ellipse(x, 540, 2000, 620, 330); x.fill(); x.fillStyle = '#5a3218'; x.fillRect(-300, -300, 220, H + 600); } },
        ], cam, env.t);
        glow(ctx, 540, 300, 600, '150,180,255', 0.2);
      },
    },
    { // S13 razor hits the floor, sonu runs out
      start: 'n9', grade: ['#4060a0', 0.12],
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.1);
        const fall = easeOut(clamp(env.lt / 0.45));
        const run = clamp((env.lt - 0.5) / 1.4);
        composeLayers(ctx, [
          { z: 2.5, draw: (x) => { amberWall(x, { band: 300, dark: 0.3 }); rrect(x, 380, 200, 320, 900, 6); x.fillStyle = '#9ab4e8'; x.fill(); fog(x, env.t, { y: 900, alpha: 0.4, color: '200,215,255' }); } },
          { z: 1.6, draw: (x) => tileFloor(x, { y: 1000 }) },
          { z: 1.3, draw: (x) => { // running legs silhouette toward door
            if (run > 0 && run < 1) { const r2 = easeOut(run); const sc = lerp(2.3, 0.62, r2); x.save(); x.translate(lerp(760, 540, r2), lerp(1900, 1060, r2) + Math.abs(Math.sin(env.t * 16)) * -30 * sc); x.rotate(Math.sin(env.t * 16) * 0.08); drawSilhouette(x, 0, 0, sc * 0.9, { color: '#121a30', rim: 'rgba(150,185,255,0.95)' }); x.restore(); }
          } },
          { z: 0.8, draw: (x) => { x.save(); x.translate(540, lerp(900, 1520, fall)); x.rotate(env.lt * 6 * (1 - clamp(env.lt / 1.5)) + 0.4); drawHand; rrect(x, -14, -10, 28, 170, 8); fillStroke(x, '#3a2418', OUT, 4); poly(x, [[-12, -10], [90, -170], [112, -158], [16, -6]]); fillStroke(x, '#d8dde4', OUT, 4); x.restore(); } },
        ], cam, env.t);
      },
    },
    { // S14 dawn: crying from the house, sonu frozen in the doorway
      start: 'n10', grade: ['#6a7aa0', 0.2],
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.1, 0, 0, 0, -30);
        composeLayers(ctx, [
          { z: 3, blur: 4, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#8a9bbf'], [1, '#c7b8a6']]); x.fillRect(-300, -300, W + 600, H + 600); rooftops(x, { y: 1100, color: '#6b7a9c', seed: 11, lit: 0 }); } },
          { z: 1.8, blur: 3, draw: (x) => { // house front, open door, women inside
            x.fillStyle = '#a58a6c'; x.fillRect(-200, 600, W + 400, 1500);
            rrect(x, 300, 800, 480, 900, 6); x.fillStyle = '#3a2a20'; x.fill();
            for (const [px, s] of [[400, 0.5], [560, 0.55], [690, 0.48]]) { x.save(); x.translate(px, 1250); x.scale(s, s); x.fillStyle = '#e8e2d6'; ellipse(x, 0, -200, 70, 80); x.fill(); rrect(x, -110, -130, 220, 500, 60); x.fill(); x.restore(); }
          } },
          { z: 1, draw: (x) => drawCharacter(x, sonu({ eyes: { iris: 11, lookX: -0.3, open: blink(env.t, 3) }, brows: 'raised', mouth: 'open', mouthOpen: 0.25, sweat: [[-96, -30, 1]], lightDir: 1 }), 540, 860, 1.5) },
          { z: 0.6, blur: 8, draw: (x) => { x.fillStyle = '#4a3a30'; x.fillRect(-300, -300, 300 + 120, H + 600); marigoldGarland(x, [[-100, 200], [400, 330], [900, 200], [1300, 330]], 24); } },
        ], cam, env.t);
        dust(ctx, env.t, { n: 20, color: '255,240,220', alpha: 0.25 });
      },
    },
    { // S15 top-down: the body on a mat, lamps around, crane down from feet to head
      start: 'n11', grade: ['#ff9a40', 0.06], vig: 0.88,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.18, 0, 0, 240, -80);
        composeLayers(ctx, [
          { z: 1.25, draw: (x) => { // woven chatai floor seen from above
            x.fillStyle = '#7a5a36'; x.fillRect(-300, -300, W + 600, H + 600);
            x.strokeStyle = 'rgba(40,24,10,0.35)'; x.lineWidth = 4;
            for (let yy = -300; yy < H + 300; yy += 28) { x.beginPath(); x.moveTo(-300, yy); x.lineTo(W + 300, yy); x.stroke(); }
            x.strokeStyle = 'rgba(255,220,160,0.10)'; for (let xx = -300; xx < W + 300; xx += 56) { x.beginPath(); x.moveTo(xx, -300); x.lineTo(xx, H + 300); x.stroke(); }
            const r = mulberry32(7); for (let i = 0; i < 40; i++) { x.fillStyle = r() < 0.5 ? '#f0a020' : '#e86a1a'; ellipse(x, r() * W, r() * H, 12, 12); x.fill(); }
          } },
          { z: 1, draw: (x) => {
            x.fillStyle = 'rgba(0,0,0,0.2)'; ellipse(x, 545, 1350, 300, 820); x.fill(); // contact shadow
            rrect(x, 400, 520, 280, 150, 40); fillStroke(x, '#e9e1cf', OUT, 5); // pillow
            x.save(); x.translate(540, 640); x.scale(1.25, 1.25); drawHead(x, ghost({ halfShaved: true })); x.restore();
            x.fillStyle = 'rgba(25,12,4,0.45)'; ellipse(x, 540, 640, 160, 175); x.fill();
            x.beginPath(); x.moveTo(330, 2150); x.quadraticCurveTo(300, 1200, 400, 820); x.quadraticCurveTo(540, 760, 680, 820); x.quadraticCurveTo(780, 1200, 750, 2150); x.closePath(); fillStroke(x, '#f1eee6', OUT, 6);
            x.strokeStyle = 'rgba(0,0,0,0.12)'; x.lineWidth = 5; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(420 + i * 50, 860); x.quadraticCurveTo(430 + i * 45, 1500, 380 + i * 80, 2150); x.stroke(); }
            marigoldGarland(x, [[420, 880], [540, 1060], [660, 880]], 20, 5);
          } },
          { z: 0.75, draw: (x) => { for (const [dx, dy] of [[230, 700], [850, 700], [200, 1400], [880, 1400]]) { diya(x, dx, dy, 1.3, env.t + dx); glow(x, dx, dy - 30, 180, '255,170,70', 0.35); } } },
          { z: 0.5, blur: 12, draw: (x) => { x.fillStyle = 'rgba(30,18,8,0.9)'; ellipse(x, -40, 1700, 260, 420); x.fill(); ellipse(x, 1120, 300, 240, 380); x.fill(); } },
        ], cam, env.t);
        fog(ctx, env.t, { color: '255,200,140', alpha: 0.08, y: 800, h: 1200, n: 4, speed: 5 });
        dust(ctx, env.t, { n: 30, seed: 5, alpha: 0.35, bokeh: true });
      },
    },
    { // S16 reveal: half his beard is shaved
      start: 'n12', grade: ['#7088a8', 0.1], vig: 0.88,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.28, 0, 0, 0, 40);
        composeLayers(ctx, [
          { z: 3, blur: 14, draw: (x) => { x.fillStyle = '#4a3020'; x.fillRect(-300, -300, W + 600, H + 600); diya(x, 200, 1500, 2, env.t); } },
          { z: 1, draw: (x) => { x.save(); x.translate(540, 860); x.scale(3.6, 3.6); drawHead(x, ghost({ halfShaved: true, skin: '#9da29c' })); x.restore(); marigoldGarland(x, [[-60, 1500], [300, 1640], [780, 1640], [1140, 1500]], 34, 9); } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = '#efece4'; ellipse(x, 540, 2050, 700, 300); x.fill(); } },
        ], cam, env.t);
        glow(ctx, 200, 1500, 500, '255,170,70', 0.25);
        dust(ctx, env.t, { n: 26, alpha: 0.35 });
      },
    },
    { // S17 next 4 am: the shop door again, knocking (loops to frame 1)
      start: 'n13', grade: ['#2040a0', 0.18], vig: 0.85,
      draw(ctx, env) {
        const cam = camPush(env, 1.12, 1.45, 0, 0, 40, 160);
        const rat = knockEnv(env.t, KF);
        composeLayers(ctx, [
          { z: 4, ...laneFar }, { z: 1.4, draw: (x) => { x.save(); x.translate(rat * 5 * Math.sin(env.t * 90), 0); x.drawImage(laneMid.canvas, laneMid.ox, laneMid.oy); x.restore(); } },
          { z: 1.2, draw: (x) => glow(x, 550, 1180, 360, '255,170,80', 0.3 + 0.25 * rat) },
          { z: 1.1, draw: (x) => fog(x, env.t, { y: 1500, alpha: 0.32 }) },
          { z: 0.55, blur: 7, ...laneNear },
        ], cam, env.t);
        bluePost(ctx, env);
      },
    },
  ];

  const SPEC = {
    duration: n13end + 2.9,
    shots,
    capY: 1270,
    keywords: { h1: ['नियम'], h2: ['चार', 'खोल'], d1: ['पूरी', 'कभी'], n1: ['सोनू'], n2: ['चार', 'खट।'], n3: ['आँखें', 'बंद।'], n4: ['कुर्सी'], n5: ['शीशे'], n6: ['खाली'], n7: ['चेहरे'], n8: ['आधे'], c1: ['पूरा'], n9: ['भाग'], n10: ['गुज़र'], n11: ['आख़िरी'], n12: ['आधी', 'दाढ़ी'], n13: ['फिर'] },
    hits: [
      ...K.map((k) => ({ at: k, amt: 0.5, len: 0.3 })),
      { at: word('n6', 3), amt: 1, len: 0.9 },
      { at: word('c1', 3), amt: 0.7, len: 0.6 },
      { at: word('n12', 5), amt: 1, len: 1.1 },
      ...KF.map((k, i) => ({ at: k, amt: 0.5 + i * 0.25, len: 0.35 })),
    ],
    sfx: { knocks: K, finalKnocks: KF },
  };
  { // lights-off night grade on every shot (Love, Dec 11); day/dawn shots get a milder version
    const scares = (SPEC.hits || []).filter((h) => h.amt >= 0.5).map((h) => h.at);
    const DK={pow:2.1,gain:1.6,side:{dir:'right',k:0.6,reach:0.7}};
    const PER = {1:{pow:2.0,gain:1.5},2:{pow:1.9,side:{dir:'left',k:0.5}},3:{pow:1.9,side:{dir:'left',k:0.5}},4:{amb:0.2,gain:2.4,extra:[{x:540,y:760,r:900,i:0.35}]},5:{amb:0.2,gain:2.4,extra:[{x:540,y:480,r:700,i:0.4}]},8:DK,9:DK,12:DK,10:{pow:2.0,gain:1.7},11:{pow:2.0,gain:1.6},13:{pow:2.0,gain:1.5,side:{dir:'left',k:0.55}},15:{amb:0.34,pow:1.1,gain:1.5,tint:[0.9,0.94,1.0],vig:0.7},16:{amb:0.3,pow:1.15,gain:1.6,vig:0.75},17:{amb:0.3,pow:1.15,gain:1.6,vig:0.75}};
    // the plan names each shot's light; these are the approved v2 defaults it starts from (index.mjs applies them)
    SPEC.nightDefaults = SPEC.shots.map((s, i) => ({ scares, ...(PER[i] || {}) }));
  }
  return SPEC;
}
