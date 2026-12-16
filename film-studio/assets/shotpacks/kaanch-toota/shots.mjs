// काँच टूटा, बला टली (Dec 16 2026, doomsday_penguin, DAY slot ~4 PM): Mummy smiles at every broken glass. Six broke this
// month; in each shard a long wet-haired woman stands closer, until she bends over Chhotu's bed. Mummy turns every mirror,
// misses the bathroom one; next morning the hand closes on Chhotu's throat and Mummy smashes it with a belan. She breaks the
// glass the bala is about to come through, and the bala comes through glass someone stared at: now the viewer's screen.
// Shots anchored to l01..l61 (/channel_private/scripts/2026-12-16-kaanch-toota-bala-tali.md). DAY look: a bright warm home;
// the only dark is inside reflections.
import { W, H, composeLayers, cached, dust, lightShaft, glow, ellipse, rrect, poly, fillStroke, linear, lerp, smooth, easeInOut, easeOut, clamp, talkAmt, blink, mulberry32, noise1, FONT } from '../../kit/core.mjs';
import { drawCharacter, drawHead, drawHand, SKIN } from '../../kit/chars.mjs';

const OUT = '#1a1210';
const GLASS_IN = '#1c2a36'; // the world inside a reflection: dim blue-grey

export default function spec(tl) {
  const say = (id, t) => talkAmt(tl, id, t);
  const L = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
  const Wd = (id) => tl.words.filter((w) => w.line_id === id);
  const word = (id, i) => { const w = Wd(id); return w[Math.min(i, w.length - 1)].start_s; };
  const st = (id) => L[id].start_s, en = (id) => L[id].end_s;
  const END = L.l61.end_s;

  const mummy = (o = {}) => ({ hair: 'braid', skin: SKIN.light, clothes: '#3a8a7a', sleeve: '#3a8a7a', type: 'saree', pallu: '#e0a040', border: '#f4d060', bindi: true, blush: false, brows: 'neutral', mouth: 'smile', ...o });
  const chhotu = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#4a90d0', sleeve: '#4a90d0', blush: true, eyes: { size: 1.15 }, brows: 'neutral', mouth: 'neutral', ...o });
  const cam = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => ({ x: lerp(x0, x1, easeInOut(env.p)), y: lerp(y0, y1, easeInOut(env.p)), zoom: lerp(z0, z1, easeInOut(env.p)), shakeX: env.shakeX, shakeY: env.shakeY });
  const sun = (ctx, env, x0 = 980) => { lightShaft(ctx, { x0, y0: -60, x1a: x0 - 820, x1b: x0 - 160, y1: 1950, color: '255,228,176', alpha: 0.14, t: env.t, flicker: 0.04 }); dust(ctx, env.t, { n: 36, seed: 8, color: '255,236,200', alpha: 0.38, bokeh: true }); };
  const person = (x, px, py, s, c, opts = {}) => drawCharacter(x, c, px, py, s, opts);

  // ---------- sets ----------
  const floor = () => cached('kt-floor', (x) => {
    x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#efe2c6'], [1, '#d9c49e']]); x.fillRect(-300, -300, W + 600, H + 600);
    x.strokeStyle = 'rgba(140,110,70,0.25)'; x.lineWidth = 3;
    for (let i = -8; i < 16; i++) { x.beginPath(); x.moveTo(i * 150, -300); x.lineTo(i * 150 + 200, H + 300); x.stroke(); }
    for (let j = 0; j < 14; j++) { x.beginPath(); x.moveTo(-300, j * 170); x.lineTo(W + 300, j * 170 + 60); x.stroke(); }
  });
  const wall = (key, top, bot) => cached(key, (x) => {
    x.fillStyle = linear(x, 0, 0, 0, H, [[0, top], [1, bot]]); x.fillRect(-300, -300, W + 600, H + 600);
    x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(-300, 1380, W + 600, 14);
    x.fillStyle = linear(x, 0, 1394, 0, H + 300, [[0, '#d8c49e'], [1, '#c4ab80']]); x.fillRect(-300, 1394, W + 600, H);
  });
  const bathroom = () => cached('kt-bath', (x) => {
    x.fillStyle = '#e8f0f4'; x.fillRect(-300, -300, W + 600, H + 600);
    x.strokeStyle = 'rgba(120,150,170,0.35)'; x.lineWidth = 3;
    for (let i = -4; i < 14; i++) { x.beginPath(); x.moveTo(i * 120, -300); x.lineTo(i * 120, H + 300); x.stroke(); }
    for (let j = -2; j < 22; j++) { x.beginPath(); x.moveTo(-300, j * 120); x.lineTo(W + 300, j * 120); x.stroke(); }
    // tube light
    rrect(x, 290, 150, 500, 26, 12); x.fillStyle = '#ffffff'; x.fill(); glow(x, 540, 163, 300, '255,255,255', 0.35);
    // sink
    ellipse(x, 540, 1460, 330, 70); fillStroke(x, '#ffffff', '#8aa0b0', 5); rrect(x, 470, 1490, 140, 420, 20); fillStroke(x, '#f4f8fa', '#8aa0b0', 5);
    rrect(x, 520, 1350, 40, 90, 8); fillStroke(x, '#c8d0d8', '#6a7a88', 4);
  });

  // ---------- the bala: tall, very thin, neck bent sideways, long wet hair; o.s scale; o.reach arm toward (rx, ry) ----------
  function bala(x, cx, cy, s, t, o = {}) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    const sway = Math.sin(t * 0.9) * 0.03;
    x.rotate(sway);
    // body: a long pale-grey dress
    poly(x, [[-40, 0], [40, 0], [70, 620], [-70, 620]]); fillStroke(x, '#b8bcc0', '#0c1014', 4);
    x.strokeStyle = 'rgba(40,50,60,0.35)'; x.lineWidth = 3; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(-20 + i * 14, 40); x.lineTo(-40 + i * 26, 600); x.stroke(); }
    // arms, too long
    for (const sd of [-1, 1]) {
      if (o.reach && sd === 1) continue;
      x.strokeStyle = '#0c1014'; x.lineWidth = 22; x.lineCap = 'round'; x.beginPath(); x.moveTo(sd * 36, 20); x.quadraticCurveTo(sd * 60, 300, sd * 50, 560); x.stroke();
      x.strokeStyle = '#d8d6d0'; x.lineWidth = 16; x.stroke();
    }
    // neck bent hard to one side, head hanging
    x.save(); x.translate(0, -10); x.rotate(-0.55);
    x.strokeStyle = '#0c1014'; x.lineWidth = 34; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -110); x.stroke(); x.strokeStyle = '#d8d6d0'; x.lineWidth = 26; x.stroke();
    x.translate(0, -160);
    ellipse(x, 0, 0, 52, 62); fillStroke(x, '#d8d6d0', '#0c1014', 4);
    // wet hair over the face, hanging straight down (counter-rotate so it falls)
    x.save(); x.rotate(0.55);
    // the face shows in a gap between two wet curtains of hair: a dark open mouth, one eye (Dec 16 review: the hidden face read as a towel)
    ellipse(x, 8, 44, 13, 24); x.fillStyle = '#120a0a'; x.fill();
    ellipse(x, -18, 2, 9, 5); x.fillStyle = 'rgba(20,24,30,0.55)'; x.fill();
    x.fillStyle = '#06080a';
    for (const [a, b] of [[-64, -8], [30, 66]]) { x.beginPath(); x.moveTo(a, -50); x.quadraticCurveTo((a + b) / 2, -96, b, -50);
      for (let i = 0; i <= 5; i++) { const hx = b - i * (b - a) / 5; x.lineTo(hx + Math.sin(t * 0.7 + i) * 3, 300 + (i % 2) * 40 + Math.sin(i * 2.3 + a) * 30); } x.closePath(); x.fill(); }
    x.beginPath(); x.moveTo(-64, -50); x.quadraticCurveTo(0, -100, 66, -50); x.lineTo(40, -30); x.quadraticCurveTo(0, -52, -40, -30); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(160,190,210,0.25)'; x.lineWidth = 2; for (const i of [0, 1, 2, 3, 8, 9]) { x.beginPath(); x.moveTo(-58 + i * 13, -40); x.lineTo(-60 + i * 13.5, 290); x.stroke(); }
    // drips
    const rr = mulberry32(4); for (let i = 0; i < 4; i++) { const ph = (t * 0.8 + rr()) % 1; x.fillStyle = 'rgba(180,210,230,0.7)'; ellipse(x, -40 + rr() * 80, 320 + ph * 260, 3, 6); x.fill(); }
    // one eye between the strands
    ellipse(x, 12, 0, 13, 9); x.fillStyle = '#f2eee2'; x.fill(); ellipse(x, 14, 1, 5, 6); x.fillStyle = '#000'; x.fill(); x.strokeStyle = 'rgba(255,255,255,0.0)';
    x.restore(); x.restore();
    if (o.reach) { // her long arm toward a point (in her local space)
      const [rx, ry] = o.reach;
      x.strokeStyle = '#0c1014'; x.lineWidth = 22; x.lineCap = 'round'; x.beginPath(); x.moveTo(36, 20); x.quadraticCurveTo(rx * 0.5 + 80, ry * 0.3, rx, ry); x.stroke(); x.strokeStyle = '#d8d6d0'; x.lineWidth = 16; x.stroke();
      paleHand(x, rx, ry, 1.0, o.grip || 0, 0.4);
    }
    x.restore();
  }
  // long pale hand with cracks running from the fingertips; grip 0..1 curls the fingers
  function paleHand(x, hx, hy, s, grip, rot = 0) {
    x.save(); x.translate(hx, hy); x.rotate(rot); x.scale(s, s);
    ellipse(x, 0, 0, 30, 24); fillStroke(x, '#d8d6d0', '#0c1014', 3);
    for (let i = 0; i < 4; i++) { const a = -0.6 + i * 0.4; x.save(); x.rotate(a); x.strokeStyle = '#0c1014'; x.lineWidth = 13; x.lineCap = 'round';
      x.beginPath(); x.moveTo(0, -10); x.lineTo(0, -60); x.quadraticCurveTo(0, -60 - 40 * (1 - grip), 30 * grip, -70 - 30 * (1 - grip) + 20 * grip); x.stroke(); x.strokeStyle = '#d8d6d0'; x.lineWidth = 8; x.stroke(); x.restore(); }
    x.restore();
  }
  // a glass shard: polygon pts (local), filled with the reflection world; inner(x) draws inside the clip
  function shard(x, cx, cy, s, rot, pts, inner) {
    x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s);
    poly(x, pts); x.fillStyle = linear(x, -100, -100, 100, 100, [[0, '#2c3c4a'], [1, GLASS_IN]]); x.fill();
    x.save(); poly(x, pts); x.clip(); if (inner) inner(x);
    x.fillStyle = 'rgba(255,255,255,0.12)'; poly(x, [[-200, -200], [-120, -200], [200, 120], [200, 200]]); x.fill(); x.restore();
    poly(x, pts); x.lineWidth = 5; x.strokeStyle = 'rgba(230,245,255,0.9)'; x.stroke(); x.lineWidth = 2; x.strokeStyle = 'rgba(40,60,80,0.8)'; x.stroke();
    x.restore();
  }
  const SH = [[[-80, -120], [70, -100], [95, 60], [-20, 130], [-90, 20]], [[-60, -130], [90, -80], [60, 110], [-90, 90]], [[-90, -90], [80, -120], [70, 100], [-50, 120]],
    [[-70, -110], [100, -60], [40, 130], [-100, 60]], [[-100, -70], [60, -130], [90, 80], [-40, 110]], [[-80, -130], [80, -110], [100, 40], [0, 130], [-100, 60]]];
  // what the bala is near in each shard (k = 0 far .. 5 at Chhotu's bed)
  function shardScene(x, k, t) {
    x.fillStyle = GLASS_IN; x.fillRect(-200, -200, 400, 400);
    x.fillStyle = '#2a3a48'; x.fillRect(-200, 40, 400, 200); // floor inside
    if (k === 5) { rrect(x, -110, 20, 220, 70, 10); x.fillStyle = '#5a6a80'; x.fill(); x.save(); x.translate(-70, 30); x.scale(0.18, 0.18); drawHead(x, chhotu({ eyes: { open: 0.05 }, mouth: 'neutral' })); x.restore(); }
    const s = [0.16, 0.22, 0.3, 0.4, 0.5, 0.42][k], xx = [40, 20, 0, -10, -20, 10][k], y = (k === 5 ? -40 : -10) + 175 * s; /* head lands near the shard's middle so it is never clipped */
    bala(x, xx, y, s, t, k === 5 ? { reach: [-120, 300], grip: 0.3 } : {});
  }

  // ---------- the bathroom mirror, Chhotu brushing; o: hand 0..1, grip 0..1, pull 0..1 (forehead to the glass), crack 0..1, smash 0..1 ----------
  function mirrorScene(x, t, o = {}) {
    x.drawImage(bathroom(), 0, 0);
    const MX = 190, MY = 280, MW = 700, MH = 900;
    rrect(x, MX - 16, MY - 16, MW + 32, MH + 32, 10); fillStroke(x, '#b8c4cc', '#6a7a88', 5);
    x.save(); rrect(x, MX, MY, MW, MH, 6); x.clip();
    x.fillStyle = linear(x, 0, MY, 0, MY + MH, [[0, '#a8bcc8'], [1, '#7e94a2']]); x.fillRect(MX, MY, MW, MH); // the reflected bathroom, a little dimmer
    x.strokeStyle = 'rgba(80,100,120,0.3)'; x.lineWidth = 3; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(MX + i * 120, MY); x.lineTo(MX + i * 120, MY + MH); x.stroke(); }
    const pull = o.pull || 0, cs = 1.0 + 0.55 * pull;
    // Chhotu's reflection, brushing; the bala behind him in the glass
    if ((o.hand || 0) > 0) { x.save(); x.globalAlpha = clamp(o.hand * 1.6); bala(x, 330, MY + 330, 0.95, t, {}); x.restore(); }
    x.save(); x.translate(540, 760); x.scale(cs, cs); x.translate(-540, -760);
    const brush = Math.sin(t * 14) * 14 * (1 - (o.grip || 0));
    person(x, 540, 560, 0.85, chhotu({ mouth: (o.grip || 0) > 0.2 ? 'scream' : 'round', mouthOpen: 0.5, eyes: { size: 1.15 + 0.4 * (o.grip || 0), lookX: (o.grip || 0) > 0.2 ? 0.0 : 0.1, open: (o.grip || 0) > 0 ? 1 : blink(t, 3) }, brows: (o.grip || 0) > 0.2 ? 'worried' : 'neutral', sweat: (o.grip || 0) > 0.4 ? [[50, -40, 1]] : undefined }));
    x.save(); x.translate(470 + brush, 690); x.rotate(-1.2); rrect(x, -8, -100, 16, 120, 6); fillStroke(x, '#e04040', OUT, 3); rrect(x, -10, -118, 20, 26, 4); fillStroke(x, '#ffffff', OUT, 2); x.restore();
    ellipse(x, 476 + brush, 690, 16, 10); x.fillStyle = '#ffffff'; x.fill();
    // the hand on his shoulder, then on his throat
    if ((o.hand || 0) > 0) {
      const g = o.grip || 0, hx = lerp(700, 560, g), hy = lerp(760, 700, g);
      x.strokeStyle = '#0c1014'; x.lineWidth = 26; x.lineCap = 'round'; x.beginPath(); x.moveTo(820, 380); x.quadraticCurveTo(820, 620, hx + 30, hy + 10); x.stroke(); x.strokeStyle = '#d8d6d0'; x.lineWidth = 19; x.stroke();
      x.save(); x.globalAlpha = clamp(o.hand * 2); paleHand(x, hx, hy, 1.3, 0.3 + 0.7 * g, -1.4 - 0.6 * g); x.restore();
    }
    x.restore();
    // the crack: from the hand outward, then a frame round his face
    const c = o.crack || 0;
    if (c > 0) {
      const rr = mulberry32(11); x.strokeStyle = 'rgba(240,250,255,0.95)'; x.lineWidth = 3.5;
      for (let i = 0; i < 9; i++) { const a = rr() * Math.PI * 2, len = 120 + rr() * 360; x.beginPath(); let px = 560, py = 620; x.moveTo(px, py);
        const n = 6; for (let j = 1; j <= n * c; j++) { px += Math.cos(a + (rr() - 0.5) * 0.7) * len / n; py += Math.sin(a + (rr() - 0.5) * 0.7) * len / n; x.lineTo(px, py); } x.stroke(); }
      if (c > 0.5) { x.beginPath(); x.ellipse(540, 600, 260 * cs, 300 * cs, 0, 0, Math.PI * 2 * smooth((c - 0.5) / 0.5)); x.stroke(); }
    }
    x.restore();
    // the back of his head in the foreground (the real Chhotu), moving toward the glass
    const by = lerp(1640, 1300, pull), bs = lerp(1, 0.8, pull);
    ellipse(x, 560, by, 170 * bs, 190 * bs); fillStroke(x, '#1a1410', '#000', 5);
    ellipse(x, 400 + 60 * pull, by + 10, 34 * bs, 50 * bs); fillStroke(x, SKIN.brown, OUT, 4); ellipse(x, 720 - 60 * pull, by + 10, 34 * bs, 50 * bs); fillStroke(x, SKIN.brown, OUT, 4);
    rrect(x, 400, by + 150, 320, 400, 60); fillStroke(x, '#4a90d0', OUT, 5);
  }

  function belan(x, cx, cy, s, rot) { x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s); rrect(x, -26, -230, 52, 380, 26); fillStroke(x, '#c8945a', OUT, 5); rrect(x, -12, -300, 24, 80, 10); fillStroke(x, '#a87440', OUT, 4); rrect(x, -12, 140, 24, 80, 10); fillStroke(x, '#a87440', OUT, 4); x.restore(); }
  function hud(ctx, lines, x0, y0, a = 1) {
    ctx.save(); ctx.globalAlpha = a; ctx.font = `bold 46px ${FONT}`;
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 60;
    rrect(ctx, x0, y0, w, 30 + lines.length * 62, 14); ctx.fillStyle = 'rgba(10,12,16,0.72)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.stroke();
    ctx.textBaseline = 'middle'; lines.forEach((l, i) => { ctx.fillStyle = i === lines.length - 1 ? '#ffd23a' : '#fff'; ctx.fillText(l, x0 + 30, y0 + 46 + i * 62); });
    ctx.restore();
  }
  // the six things that broke this month, each one drawn whole or broken; i: 0 glass, 1 photo frame, 2 dressing table mirror, 3 Papa's specs
  function brokenThing(x, i, t, o = {}) {
    const b = o.broken ?? 1, cx = 540, cy = 980;
    if (i === 0) { x.drawImage(floor(), 0, 0); for (let k = 0; k < 7; k++) { const rr = mulberry32(20 + k); shard(x, cx - 260 + rr() * 520, cy + 80 + rr() * 260, 0.45 + rr() * 0.3, rr() * 6, SH[k % 6], (xx) => { xx.fillStyle = '#4a6070'; xx.fillRect(-200, -200, 400, 400); }); }
      ellipse(x, cx, cy - 60, 110, 40); fillStroke(x, '#c8ccd2', OUT, 6); x.fillStyle = 'rgba(255,255,255,0.4)'; ellipse(x, cx - 30, cy - 70, 40, 10); x.fill(); }
    else if (i === 1) { x.drawImage(wall('kt-wall1', '#f2e2c4', '#e4cca4'), 0, 0); rrect(x, cx - 220, cy - 300, 440, 560, 10); fillStroke(x, '#8a5a32', OUT, 6); x.fillStyle = '#d8c0a0'; x.fillRect(cx - 190, cy - 270, 380, 500);
      x.save(); x.translate(cx - 70, cy - 80); x.scale(0.6, 0.6); drawHead(x, mummy({ mouth: 'smile' })); x.restore(); x.save(); x.translate(cx + 80, cy - 70); x.scale(0.6, 0.6); drawHead(x, { hair: 'short', skin: SKIN.brown, mustache: true, mustacheColor: '#1a1210', glasses: true, mouth: 'smile' }); x.restore();
      if (b > 0) { x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 4; const rr = mulberry32(5); for (let k = 0; k < 7; k++) { x.beginPath(); x.moveTo(cx + 40, cy - 40); x.lineTo(cx + 40 + (rr() - 0.5) * 420, cy - 40 + (rr() - 0.5) * 520); x.stroke(); } } }
    else if (i === 2) { x.drawImage(wall('kt-wall2', '#f0dcd0', '#e0c4b0'), 0, 0); rrect(x, cx - 330, cy + 220, 660, 300, 10); fillStroke(x, '#a06a3a', OUT, 6);
      ellipse(x, cx, cy - 120, 260, 340); fillStroke(x, '#7a8a96', '#8a5a32', 22); for (let k = 0; k < 4; k++) { rrect(x, cx - 260 + k * 120, cy + 170, 50, 60, 8); fillStroke(x, ['#e06080', '#60a0e0', '#e0c040', '#80c080'][k], OUT, 3); }
      if (b > 0) { x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 4; const rr = mulberry32(9); for (let k = 0; k < 8; k++) { x.beginPath(); x.moveTo(cx - 30, cy - 160); x.lineTo(cx - 30 + (rr() - 0.5) * 500, cy - 160 + (rr() - 0.5) * 640); x.stroke(); } } }
    else { x.drawImage(wall('kt-wall3', '#e8e0d0', '#d8ccb4'), 0, 0); rrect(x, cx - 400, cy + 120, 800, 60, 8); fillStroke(x, '#9a6a40', OUT, 5);
      for (const sd of [-1, 1]) { ellipse(x, cx + sd * 130, cy, 110, 80); fillStroke(x, 'rgba(200,220,240,0.6)', '#202020', 12); }
      x.strokeStyle = '#202020'; x.lineWidth = 12; x.beginPath(); x.moveTo(cx - 20, cy - 10); x.quadraticCurveTo(cx, cy - 40, cx + 20, cy - 10); x.stroke();
      if (b > 0) { x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx + 70, cy - 60); x.lineTo(cx + 140, cy + 10); x.lineTo(cx + 120, cy + 70); x.moveTo(cx + 140, cy + 10); x.lineTo(cx + 220, cy - 10); x.stroke(); } }
  }

  const tally = (ctx, n, a = 1) => { if (n > 0) hud(ctx, [`TOOTA: ${n}`], 640, 210, a); };
  const breaksSaid = (t) => (t >= st('l06') ? 6 : t >= word('l05', 4) ? 5 : t >= word('l05', 2) ? 4 : t >= st('l05') ? 3 : t >= st('l04') ? 2 : 1);

  const shots = [
    { // S1 bright kitchen floor: a broken steel-rimmed glass; Mummy's broom comes in; her smile (hook + cover)
      grade: ['#ffd8a0', 0.05], vig: 0.55,
      draw(ctx, env) {
        const br = smooth((env.t - st('l02')) / 1.0), sm = say('l03', env.t);
        composeLayers(ctx, [
          { z: 1.6, draw: (x) => { brokenThing(x, 0, env.t); } },
          { z: 1.0, draw: (x) => {
            // the broom from the right
            x.save(); x.translate(lerp(1300, 900, br), 1300); x.rotate(-0.5 + Math.sin(env.t * 5) * 0.08 * br);
            rrect(x, -10, -900, 20, 900, 8); fillStroke(x, '#c8a060', OUT, 4); for (let i = 0; i < 26; i++) { x.strokeStyle = i % 2 ? '#d8b070' : '#b89050'; x.lineWidth = 6; x.beginPath(); x.moveTo(-40 + i * 3, 0); x.lineTo(-110 + i * 9, 260); x.stroke(); } x.restore();
          } },
        ], cam(env, 1.04, 1.12, 0, 0, 0, 40), env.t);
        if (env.t >= st('l03') - 0.2) { // Mummy, broom in hand, smiling: "चलो, बला टल गई।"
          composeLayers(ctx, [{ z: 1, draw: (x) => { x.drawImage(wall('kt-wall1', '#f2e2c4', '#e4cca4'), 0, 0); person(x, 520, 520, 1.15, mummy({ mouth: sm > 0.05 ? 'talk' : 'smile', mouthOpen: sm * 0.5, eyes: { lookY: 0.6, lids: 0.2, open: blink(env.t, 5) } }));
            x.save(); x.translate(760, 1500); x.rotate(-0.25); rrect(x, -10, -900, 20, 900, 8); fillStroke(x, '#c8a060', OUT, 4); for (let i = 0; i < 26; i++) { x.strokeStyle = i % 2 ? '#d8b070' : '#b89050'; x.lineWidth = 6; x.beginPath(); x.moveTo(-40 + i * 3, 0); x.lineTo(-110 + i * 9, 260); x.stroke(); } x.restore(); } }], cam(env, 1.06, 1.1), env.t);
        }
        sun(ctx, env);
      },
    },
    { // S2 the six breaks, quick and bright; Mummy smiles each time; the tally counts
      grade: ['#ffd8a0', 0.05], vig: 0.55,
      draw(ctx, env) {
        const ids = [[st('l04'), 0], [st('l05'), 0], [word('l05', 2), 1], [word('l05', 4), 2], [st('l06'), 3], [st('l07'), -1]];
        let k = 0; for (let i = 0; i < ids.length; i++) if (env.t >= ids[i][0]) k = i;
        const what = ids[k][1];
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          if (what >= 0) brokenThing(x, what, env.t);
          else { x.drawImage(wall('kt-wall1', '#f2e2c4', '#e4cca4'), 0, 0); person(x, 540, 560, 1.1, mummy({ mouth: 'smile', eyes: { lids: 0.2, open: blink(env.t, 5) } })); }
        } }], cam(env, 1.02, 1.1), env.t);
        sun(ctx, env); tally(ctx, breaksSaid(env.t));
      },
    },
    { // S3 your hand picks up the shards; in one, a woman
      grade: ['#ffd8a0', 0.05], vig: 0.62,
      draw(ctx, env) {
        const lift = smooth((env.t - st('l08')) / 1.2), see = smooth((env.t - st('l09')) / 0.8);
        composeLayers(ctx, [
          { z: 2, blur: 6, draw: (x) => x.drawImage(floor(), 0, 0) },
          { z: 1, draw: (x) => {
            x.save(); x.translate(540, lerp(1300, 980, lift)); x.rotate(0.2);
            shard(x, 0, 0, 2.2, 0.1, SH[2], (xx) => { xx.fillStyle = '#4a6070'; xx.fillRect(-200, -200, 400, 400); if (see > 0) { xx.save(); xx.globalAlpha = see; shardScene(xx, 2, env.t); xx.restore(); } });
            drawHand(x, -150, 160, 1.6, { rot: 0.5, pose: 'fist' }); drawHand(x, 160, 200, 1.6, { rot: -0.4, pose: 'fist' });
            x.restore();
          } },
        ], cam(env, 1.0, 1.15, 0, 0, 0, -40), env.t);
        sun(ctx, env);
      },
    },
    { // S4 (AUDIT window) six shards in a row on the floor; push along: far, nearer, nearer, at Chhotu's bed
      grade: ['#ffd8a0', 0.05], vig: 0.66,
      draw(ctx, env) {
        const ks = [st('l14'), st('l15'), word('l15', 2), st('l16'), word('l17', 0), word('l17', 2)];
        let k = 0; for (let i = 0; i < 6; i++) if (env.t >= ks[i]) k = i;
        const focus = env.t < st('l14') ? -1 : k;
        const cx = focus < 0 ? 540 : 200 + focus * 136, z4 = focus < 0 ? lerp(1.0, 1.2, env.p) : (focus === 5 ? 2.6 : 2.1), lim = 540 * (1 - 1 / z4);
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          x.drawImage(floor(), 0, 0);
          for (let i = 0; i < 6; i++) shard(x, 200 + i * 136, 1000 + (i % 2) * 40, 0.72, (i - 2.5) * 0.15, SH[i], (xx) => shardScene(xx, i, env.t));
          const labels = ['6 m', '5 m', '4 m', '3 m', '2 m', 'PALANG'];
          x.font = `bold 34px ${FONT}`; x.textAlign = 'center'; for (let i = 0; i <= Math.max(0, focus); i++) if (focus >= 0) { x.fillStyle = i === 5 ? '#d4201a' : '#3a2a20'; x.fillText(labels[i], 200 + i * 136, 890 + (i % 2) * 40); } x.textAlign = 'left';
        } }], { x: clamp(cx - 540, -lim, lim), y: 40, zoom: z4, shakeX: env.shakeX, shakeY: env.shakeY }, env.t);
        sun(ctx, env);
      },
    },
    { // S5 Mummy looks once, sweeps the row into the dustbin; "किरचों में देर तक मत देखा कर।"
      grade: ['#ffd8a0', 0.05], vig: 0.58,
      draw(ctx, env) {
        const sweep = smooth((env.t - st('l20')) / 1.0), m = say('l21', env.t);
        composeLayers(ctx, [
          { z: 2, draw: (x) => { x.drawImage(wall('kt-wall1', '#f2e2c4', '#e4cca4'), 0, 0); } },
          { z: 1.3, draw: (x) => { person(x, 420, 460, 1.1, mummy({ mouth: m > 0.05 ? 'talk' : 'neutral', mouthOpen: m * 0.5, brows: env.t >= st('l19') ? 'worried' : 'neutral', eyes: { lookY: 0.8, lookX: 0.3, open: blink(env.t, 6) } })); } },
          { z: 1, draw: (x) => {
            rrect(x, 700, 1350, 220, 280, 16); fillStroke(x, '#5a8a5a', OUT, 5); ellipse(x, 810, 1350, 110, 24); fillStroke(x, '#2a3a2a', OUT, 4);
            for (let i = 0; i < 6; i++) { const px = lerp(120 + i * 90, 810, sweep), py = lerp(1560 + (i % 2) * 30, 1340, sweep); if (sweep < 0.98) shard(x, px, py, 0.32, i, SH[i], (xx) => shardScene(xx, i, env.t)); }
          } },
        ], cam(env, 1.0, 1.08, 0, 0, 0, 30), env.t);
        sun(ctx, env);
      },
    },
    { // S6 that night, warm lamp: Mummy turns every mirror to the wall; the bathroom one, set in the wall, is left
      grade: ['#ffb870', 0.08], vig: 0.66,
      draw(ctx, env) {
        const ph = env.t < st('l24') ? 0 : env.t < st('l25') ? 1 : 2;
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          if (ph < 2) {
            x.drawImage(wall('kt-wall4', '#f0c888', '#d8a868'), 0, 0); glow(x, 200, 300, 600, '255,210,140', 0.5);
            const turn = smooth((env.t - (ph === 0 ? st('l23') : st('l24'))) / 0.8);
            // a wardrobe mirror turning to the wall
            x.save(); x.translate(620, 860); x.scale(Math.cos(turn * Math.PI) || 0.001, 1); rrect(x, -200, -450, 400, 900, 10);
            if (turn < 0.5) { fillStroke(x, '#6a7c88', '#7a4a2a', 16); x.fillStyle = 'rgba(255,255,255,0.2)'; x.fillRect(-160, -420, 60, 840); } else fillStroke(x, '#8a5a32', '#5a3a1a', 16);
            x.restore();
            person(x, 260, 520, 1.05, mummy({ mouth: 'frown', brows: 'worried', eyes: { lookX: 0.8, open: blink(env.t, 2) } }));
            if (ph === 1) { // the car's rear-view mirror, too
              x.save(); x.translate(820, 300); rrect(x, -160, -50, 320, 100, 40); fillStroke(x, '#202428', '#000', 6); x.restore(); }
          } else { // the bathroom mirror set in the wall, left as it is
            x.drawImage(bathroom(), 0, 0); rrect(x, 174, 264, 732, 932, 10); fillStroke(x, '#b8c4cc', '#6a7a88', 5); rrect(x, 190, 280, 700, 900, 6); x.fillStyle = linear(x, 0, 280, 0, 1180, [[0, '#a8bcc8'], [1, '#7e94a2']]); x.fill();
            x.fillStyle = 'rgba(255,255,255,0.25)'; poly(x, [[240, 280], [380, 280], [190, 900], [190, 600]]); x.fill();
          }
        } }], cam(env, 1.0, 1.1, 0, 0, 0, 0), env.t);
        sun(ctx, env, 300);
      },
    },
    { // S7 morning, Chhotu brushing; in the mirror a hand rests on his shoulder
      grade: ['#ffffff', 0.0], vig: 0.6,
      draw(ctx, env) {
        const hand = smooth((env.t - st('l30')) / 0.6);
        composeLayers(ctx, [{ z: 1, draw: (x) => mirrorScene(x, env.t, { hand }) }], cam(env, 1.0, 1.18, 0, 0, 0, -60), env.t);
      },
    },
    { // S8 hard moment: a crack runs, the hand closes on his throat, he is pulled to the glass, the crack frames his face
      // (the grip tremble is slow noise: a 50 rad/s sine flipped the tiled wall +-6 px every frame, frame change 15.1 > 14 at 69.3 s;
      // the pull to the glass now runs over l34-l35, his forehead touching it as l35 says, not in 1.6 s)
      grade: ['#ffc0a0', 0.06], vig: 0.66,
      draw(ctx, env) {
        const crack = smooth((env.t - st('l32')) / Math.max(1, en('l36') - st('l32'))), grip = smooth((env.t - st('l33')) / 0.6), pull = smooth((env.t - st('l34')) / Math.max(1.6, en('l35') - st('l34')));
        composeLayers(ctx, [{ z: 1, draw: (x) => mirrorScene(x, env.t, { hand: 1, grip, pull, crack }) }],
          { x: noise1(env.t * 12, 3) * 5 * grip, y: lerp(-60, -120, pull), zoom: lerp(1.18, 1.5, pull), shakeX: env.shakeX, shakeY: env.shakeY }, env.t);
      },
    },
    { // S9 Mummy swings the belan; the mirror shatters
      grade: ['#ffd0b0', 0.05], vig: 0.6, flash: '#ffffff',
      draw(ctx, env) {
        const sw = smooth((env.t - st('l38')) / 0.25), sm = env.t >= st('l38') + 0.2;
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          mirrorScene(x, env.t, { hand: sm ? 0 : 1, grip: 1, pull: sm ? 0.3 : 1, crack: 1 });
          if (sm) { const k = clamp((env.t - st('l38') - 0.2) / 1.2); const rr = mulberry32(31);
            for (let i = 0; i < 26; i++) { const sx = 190 + rr() * 700, sy = 280 + rr() * 900; shard(x, sx + (rr() - 0.5) * 300 * k, sy + 900 * k * k * (0.5 + rr()), 0.35 + rr() * 0.3, rr() * 6 + k * 4 * (rr() - 0.5), SH[i % 6], (xx) => { xx.fillStyle = '#8aa0b0'; xx.fillRect(-200, -200, 400, 400); }); } }
          person(x, 980, 560, 1.15, mummy({ mouth: 'scream', brows: 'angry', eyes: { lookX: -0.8, size: 1.2 } }));
          belan(x, lerp(1000, 520, sw), lerp(260, 600, sw), 1.3, lerp(-0.9, -2.2, sw));
        } }], cam(env, 1.06, 1.12, 0, 0, 0, 0), env.t);
      },
    },
    { // S10 Chhotu on the floor coughing, five thin red lines on his neck; Mummy sweeps with shaking hands: "बला टल गई।"
      grade: ['#ffd8b0', 0.05], vig: 0.62,
      draw(ctx, env) {
        const lines = smooth((env.t - st('l40')) / 0.6), m = say('l43', env.t), mum = env.t >= st('l41');
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          x.drawImage(bathroom(), 0, 0);
          if (!mum) {
            x.save(); x.translate(540, 520); x.scale(2.4, 2.4); drawHead(x, chhotu({ mouth: 'open', mouthOpen: 0.4 + 0.3 * Math.abs(Math.sin(env.t * 9)), eyes: { open: 0.4, lookY: 0.5 }, brows: 'worried' }));
            x.restore();
            rrect(x, 470, 730, 140, 200, 30); fillStroke(x, SKIN.brown, OUT, 5);
            x.save(); x.globalAlpha = lines; x.strokeStyle = '#c8281e'; x.lineWidth = 6; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(480, 770 + i * 26); x.quadraticCurveTo(540, 782 + i * 26, 600, 770 + i * 26); x.stroke(); } x.restore();
            rrect(x, 320, 900, 440, 700, 80); fillStroke(x, '#4a90d0', OUT, 6);
          } else {
            for (let i = 0; i < 18; i++) { const rr = mulberry32(50 + i); shard(x, 120 + rr() * 840, 1450 + rr() * 300, 0.3 + rr() * 0.2, rr() * 6, SH[i % 6], (xx) => { xx.fillStyle = '#8aa0b0'; xx.fillRect(-200, -200, 400, 400); }); }
            person(x, 540, 520, 1.15, mummy({ mouth: m > 0.05 ? 'talk' : 'neutral', mouthOpen: m * 0.3, brows: 'worried', eyes: { lookY: 0.9, lids: 0.3 } }));
            x.save(); x.translate(760 + Math.sin(env.t * 24) * 4, 1300); x.rotate(-0.4); rrect(x, -10, -700, 20, 700, 8); fillStroke(x, '#c8a060', OUT, 4); x.restore();
          }
        } }], cam(env, 1.04, 1.12, 0, 0, 0, 20), env.t);
      },
    },
    { // S11 the reveal: each break again, and now Mummy's hand does it, a split second before the reflection moves
      grade: ['#ffa080', 0.08], vig: 0.66,
      draw(ctx, env) {
        const seg = Math.max(2.4, (st('l51') - st('l45')) / 4), i = clamp(Math.floor((env.t - st('l45')) / seg), 0, 3), lt = (env.t - st('l45')) - i * seg;
        const show = env.t >= st('l45'), hit = smooth((lt - 0.9) / 0.15);
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          if (!show) { x.drawImage(wall('kt-wall1', '#f2e2c4', '#e4cca4'), 0, 0); person(x, 540, 560, 1.1, mummy({ mouth: 'neutral', brows: 'worried', eyes: { lookX: 0, lids: 0.4 } })); return; }
          brokenThing(x, i, env.t, { broken: hit });
          // in the glass she leans out, just before the blow
          const lean = smooth(lt / 0.9) * (1 - hit);
          if (lean > 0.01) { x.save(); x.globalAlpha = 0.85 * lean; bala(x, 540 + 30 * lean, 900 - 120 * lean, 0.55 + 0.2 * lean, env.t, {}); x.restore(); }
          // Mummy's hand with bangles, striking
          const hx = lerp(1150, 620, smooth(lt / 0.95)), hy = lerp(1500, 1000, smooth(lt / 0.95));
          x.save(); x.translate(hx, hy); x.rotate(-0.7); drawHand(x, 0, 0, 1.6, { skin: SKIN.light, pose: 'fist' }); for (let b = 0; b < 4; b++) { ellipse(x, 0, 110 + b * 16, 60, 14); x.lineWidth = 7; x.strokeStyle = ['#d4201a', '#f0c040', '#d4201a', '#30a050'][b]; x.stroke(); } x.restore();
        } }], cam(env, 1.04, 1.12, 0, 0, 0, 0), env.t);
        sun(ctx, env);
      },
    },
    { // S12 "she comes through the glass someone stares at": the shard row again, your eyes over it
      grade: ['#ffb090', 0.07], vig: 0.7,
      draw(ctx, env) {
        composeLayers(ctx, [
          { z: 2, draw: (x) => { x.drawImage(floor(), 0, 0); for (let i = 0; i < 6; i++) shard(x, 140 + i * 160, 1300 + (i % 2) * 40, 0.62, (i - 2.5) * 0.15, SH[i], (xx) => shardScene(xx, Math.min(5, i + 1), env.t)); } },
          { z: 1, draw: (x) => { x.save(); x.translate(540, 560); x.scale(2.2, 2.2); drawHead(x, { hair: 'open_long', skin: SKIN.brown, eyes: { lookY: 0.9, size: 1.1, open: 1 }, brows: 'worried', mouth: 'neutral', blush: false }); x.restore(); } },
        ], cam(env, 1.0, 1.14, 0, 0, 0, 80), env.t);
        sun(ctx, env);
      },
    },
    { // S13 now there is no glass left in the house: empty frames, a frame with no mirror
      grade: ['#ffd8a0', 0.05], vig: 0.6,
      draw(ctx, env) {
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          x.drawImage(wall('kt-wall1', '#f2e2c4', '#e4cca4'), 0, 0);
          for (const [fx, fy, fw, fh] of [[120, 300, 300, 380], [560, 260, 400, 520], [200, 820, 240, 300]]) { rrect(x, fx, fy, fw, fh, 10); x.lineWidth = 22; x.strokeStyle = '#8a5a32'; x.stroke(); x.fillStyle = '#e8d4b4'; x.fillRect(fx + 11, fy + 11, fw - 22, fh - 22); x.fillStyle = 'rgba(0,0,0,0.25)'; ellipse(x, fx + fw / 2, fy + 20, 8, 8); x.fill(); }
          x.save(); x.translate(760, 1150); ellipse(x, 0, 0, 70, 26); fillStroke(x, '#c8ccd2', OUT, 5); ellipse(x, 0, -6, 60, 16); x.fillStyle = '#8a9096'; x.fill(); x.restore(); // a steel tumbler, no glass
        } }], cam(env, 1.04, 1.12, 0, 40, 0, 0), env.t);
        sun(ctx, env);
      },
    },
    { // S14 your screen is glass too: the frame becomes a phone; she shows faintly in it; a hairline crack draws itself from the corner
      grade: ['#e8eef4', 0.04], vig: 0.6,
      draw(ctx, env) {
        const face = smooth((env.t - st('l57')) / 1.4) * 0.5, crack = smooth((env.t - st('l59')) / Math.max(1, END - st('l59')));
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          x.fillStyle = '#d8dee4'; x.fillRect(-300, -300, W + 600, H + 600);
          rrect(x, 60, 80, 960, 1760, 90); fillStroke(x, '#0c0e10', '#000', 8);
          x.save(); rrect(x, 90, 110, 900, 1700, 70); x.clip();
          x.drawImage(floor(), 0, 0); for (let i = 0; i < 6; i++) shard(x, 180 + i * 150, 1000, 0.55, (i - 2.5) * 0.15, SH[i], (xx) => shardScene(xx, i, env.t));
          if (face > 0) { x.save(); x.globalAlpha = face; bala(x, 600, 560, 1.2, env.t, {}); x.restore(); }
          x.fillStyle = 'rgba(255,255,255,0.08)'; poly(x, [[90, 110], [400, 110], [90, 900]]); x.fill();
          if (crack > 0) { x.strokeStyle = 'rgba(255,255,255,0.9)'; x.lineWidth = 2.5; const rr = mulberry32(77); x.beginPath(); let px = 990, py = 1800; x.moveTo(px, py);
            for (let j = 0; j < 40 * crack; j++) { px -= 11 + rr() * 6; py -= 18 + rr() * 10; px += (rr() - 0.5) * 16; x.lineTo(px, py); } x.stroke(); }
          // the reel's progress bar running out
          x.fillStyle = '#ffffff'; x.fillRect(90, 1780, 900 * clamp(env.t / END), 8);
          x.restore();
        } }], cam(env, 1.0, 1.12, 0, 0, 0, 0), env.t);
      },
    },
    { // S15 black
      grade: ['#000000', 0], vig: 0,
      draw(ctx) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); },
    },
  ];

  return { duration: END + 3.6, shots, capY: 1330, keywords: {}, hits: [] };
}
