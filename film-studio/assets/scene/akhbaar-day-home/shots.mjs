// Kal ka akhbaar: shot list (anchored to script line ids). DAY reel: warm sun, calm, wrong.
import { W, H, FONT, composeLayers, cached, dust, fog, lightShaft, glow, wash, ellipse, rrect, poly, fillStroke, radial, linear, lerp, smooth, easeInOut, easeOut, clamp, noise1, mulberry32 } from '../kit/core.mjs';
import { drawCharacter, drawHand, SKIN } from '../kit/chars.mjs';
import { framedPicture, devText, marigoldGarland } from '../kit/sets.mjs';
import { almirah, armchair } from '../assetpack/props.mjs';
import { nanaji as nanajiPreset, maa as maaPreset, bunty as buntyPreset } from '../assetpack/cast.mjs';

const OUT = '#24150c';

export default function spec(tl) {
  const word = (id, i) => tl.words.filter((w) => w.line_id === id)[i].start_s;
  const L = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
  const END = L.n15.end_s;
  const prog = (id, t) => clamp((t - L[id].start_s) / (L[id].end_s - L[id].start_s));

  // ---------- characters (from the asset library, restyled) ----------
  const dadaji = (o = {}) => nanajiPreset({ clothes: '#efe6d2', ...o });
  const mummy = (o = {}) => maaPreset({ clothes: '#c0502a', pallu: '#d86a3a', border: '#e8c050', ...o });
  const boy = (o = {}) => buntyPreset({ clothes: '#3f7fb0', mouth: 'neutral', blush: false, ...o });
  const DATE_T = '12 दिसंबर 2026', DATE_A = '11 दिसंबर 2026';

  // ---------- props ----------
  function newspaper(x, cx, cy, s, { date = DATE_T, head = 'शहर में ठंड बढ़ी', photo = false, red = 0, rot = 0, fold = false, kal = 0, blast = false } = {}) {
    x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s);
    const w = 620, h = fold ? 420 : 820;
    rrect(x, -w / 2, -h / 2, w, h, 6); fillStroke(x, '#efe8d4', OUT, 5);
    x.fillStyle = 'rgba(120,100,70,0.10)'; x.fillRect(-w / 2, -h / 2, w, h);
    devText(x, 'दैनिक प्रभात', 0, -h / 2 + 60, 64, '#1a1410', { stroke: 'rgba(0,0,0,0)', lw: 0 });
    x.fillStyle = '#1a1410'; x.fillRect(-w / 2 + 24, -h / 2 + 100, w - 48, 4);
    devText(x, date, -w / 2 + 30, -h / 2 + 128, 30, kal ? '#c81e1e' : '#3a3026', { stroke: 'rgba(0,0,0,0)', lw: 0, align: 'left' });
    if (kal) { x.save(); x.strokeStyle = `rgba(200,30,30,${kal})`; x.lineWidth = 6; ellipse(x, -w / 2 + 140, -h / 2 + 128, 130, 30, -0.05); x.stroke(); x.restore(); }
    x.fillStyle = '#3a3026'; x.fillRect(-w / 2 + 24, -h / 2 + 150, w - 48, 3);
    devText(x, head, 0, -h / 2 + 210, blast ? 50 : 54, '#14100c', { stroke: 'rgba(0,0,0,0)', lw: 0 });
    if (photo) {
      rrect(x, -w / 2 + 40, -h / 2 + 260, w - 80, 260, 4); fillStroke(x, '#b8ae98', OUT, 4);
      const fam = [mummy({ eyes: { lids: 0.1 } }), dadaji(), boy({ mouth: 'smile' }), { hair: 'short', skin: SKIN.brown, clothes: '#7a6a5a', mustache: 'thin', mustacheColor: '#24160c', mouth: 'smile', eyes: {} }];
      x.save(); x.beginPath(); x.rect(-w / 2 + 40, -h / 2 + 260, w - 80, 260); x.clip();
      fam.forEach((c, i) => drawCharacter(x, { ...c, life: 0 }, -210 + i * 140, -h / 2 + 360, 0.55));
      x.fillStyle = 'rgba(80,70,50,0.25)'; x.fillRect(-w / 2 + 40, -h / 2 + 260, w - 80, 260);
      x.restore();
    }
    const y0 = photo ? -h / 2 + 560 : -h / 2 + 270;
    x.fillStyle = 'rgba(40,32,24,0.55)';
    for (let c = 0; c < 2; c++) for (let i = 0; i < (fold ? 5 : 10); i++) x.fillRect(-w / 2 + 40 + c * 290, y0 + i * 26, 250 - ((i * 37 + c * 11) % 60), 9);
    if (red > 0) { // red pen strike + नहीं
      x.save(); x.strokeStyle = '#c81e1e'; x.lineWidth = 9; x.lineCap = 'round';
      x.beginPath(); x.moveTo(-w / 2 + 40, -h / 2 + 214); x.lineTo(-w / 2 + 40 + (w - 80) * clamp(red * 1.6), -h / 2 + 206); x.stroke();
      if (red > 0.6) devText(x, 'नहीं', 120, photo ? -h / 2 + 400 : -h / 2 + 330, 110, `rgba(205,28,28,${clamp((red - 0.6) / 0.3)})`, { stroke: 'rgba(0,0,0,0)', lw: 0 });
      x.restore();
    }
    x.restore();
  }
  function caneChair(x, cx, cy, s) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -230, -420, 460, 520, 60); fillStroke(x, '#b8864a', OUT, 7);
    x.strokeStyle = 'rgba(90,56,24,0.55)'; x.lineWidth = 4;
    for (let i = -6; i <= 6; i++) { x.beginPath(); x.moveTo(i * 34, -400); x.lineTo(i * 34, 80); x.stroke(); }
    for (let j = 0; j < 14; j++) { x.beginPath(); x.moveTo(-220, -390 + j * 34); x.lineTo(220, -390 + j * 34); x.stroke(); }
    rrect(x, -290, 40, 580, 110, 40); fillStroke(x, '#a87438', OUT, 7);
    for (const sd of [-1, 1]) { rrect(x, sd * 250 - 26, 120, 52, 300, 20); fillStroke(x, '#8a5a28', OUT, 6); }
    x.restore();
  }
  function chai(x, cx, cy, s, t) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    poly(x, [[-46, -70], [46, -70], [36, 70], [-36, 70]]); fillStroke(x, '#c8ccd2', OUT, 5);
    x.fillStyle = '#b07a46'; poly(x, [[-42, -56], [42, -56], [40, -40], [-40, -40]]); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.45)'; x.lineWidth = 7; x.lineCap = 'round';
    for (let k = 0; k < 2; k++) { x.beginPath(); x.moveTo(-14 + k * 26, -80); for (let j = 1; j < 9; j++) x.lineTo(-14 + k * 26 + Math.sin(t * 1.6 + j * 0.7 + k * 2) * 14 * j / 4, -80 - j * 26); x.stroke(); }
    x.restore();
  }
  function redPen(x, cx, cy, s, rot = -0.6) {
    x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s);
    rrect(x, -14, -160, 28, 200, 10); fillStroke(x, '#c81e1e', OUT, 5);
    poly(x, [[-14, 40], [14, 40], [0, 80]]); fillStroke(x, '#e8d8c0', OUT, 4);
    x.restore();
  }
  function diary(x, cx, cy, s, { lines = 0, shaky = 0 } = {}) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -440, -300, 880, 620, 16); fillStroke(x, '#6a3a22', OUT, 6);
    rrect(x, -420, -284, 410, 588, 6); fillStroke(x, '#f1e8cf', OUT, 3); rrect(x, 10, -284, 410, 588, 6); fillStroke(x, '#f4ecd6', OUT, 3);
    x.strokeStyle = 'rgba(80,90,140,0.35)'; x.lineWidth = 2;
    for (let i = 0; i < 12; i++) for (const ox of [-410, 20]) { x.beginPath(); x.moveTo(ox, -240 + i * 44); x.lineTo(ox + 390, -240 + i * 44); x.stroke(); }
    x.fillStyle = 'rgba(30,30,70,0.6)';
    const r = mulberry32(5);
    for (let i = 0; i < 11; i++) { const wob = shaky * (i / 11); x.save(); x.translate(-400, -250 + i * 44); x.rotate((r() - 0.5) * 0.06 * (1 + wob * 4)); x.fillRect(0, 0, 200 + r() * 160, 6 + wob * 3); x.restore(); }
    const L = ['हर "नहीं" के बदले', 'एक याद जाती है।', '', 'आज... पोते का नाम।'];
    L.slice(0, lines).forEach((s2, i) => devText(x, s2, 215, -230 + i * 66, 38, '#2a2a5a', { stroke: 'rgba(0,0,0,0)', lw: 0 }));
    x.restore();
  }

  // ---------- sets ----------
  const verandah = cached('verandah', (x) => {
    x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#f2d9a8'], [1, '#d6a86a']]); x.fillRect(-300, -300, W + 600, H + 600);
    x.fillStyle = '#e8c88e'; x.fillRect(-300, 1380, W + 600, 900);
    x.strokeStyle = 'rgba(150,100,50,0.25)'; x.lineWidth = 4; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(-300, 1400 + i * i * 14); x.lineTo(W + 300, 1400 + i * i * 14); x.stroke(); }
    rrect(x, 640, 220, 380, 600, 8); fillStroke(x, '#fff6dc', OUT, 6); // doorway to the bright lane
    x.fillStyle = '#9ac07a'; for (let k = 0; k < 18; k++) { ellipse(x, 700 + (k * 53) % 300, 300 + (k * 97) % 360, 40, 26, k); x.fill(); }
  });
  const jaali = cached('jaali', (x) => { // carved screen foreground occluder, with holes
    x.fillStyle = '#7a4a26';
    x.beginPath(); x.rect(-300, -300, 520, H + 600);
    for (let r = 0; r < 26; r++) for (let c = 0; c < 4; c++) { const cx = -220 + c * 110 + (r % 2) * 55, cy = -200 + r * 90; x.moveTo(cx + 34, cy); x.ellipse(cx, cy, 34, 34, 0, 0, Math.PI * 2, true); }
    x.fill('evenodd'); x.lineWidth = 5; x.strokeStyle = OUT; x.stroke();
  });
  const lane = cached('lane', (x) => {
    x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#bfe0f2'], [0.5, '#f1e7cf'], [1, '#f1e7cf']]); x.fillRect(-300, -300, W + 600, H + 600);
    const cols = ['#e8b8a8', '#bcd8c0', '#f0d898', '#c8c0e8', '#f0c8a0'];
    for (let i = 0; i < 6; i++) { rrect(x, -260 + i * 280, 420 + (i % 2) * 60, 270, 900, 6); fillStroke(x, cols[i % 5], OUT, 5); for (let k = 0; k < 2; k++) { rrect(x, -220 + i * 280 + k * 120, 560 + (i % 2) * 60, 80, 120, 6); fillStroke(x, '#5a6a7a', OUT, 4); } }
    x.fillStyle = '#c8b898'; x.fillRect(-300, 1320, W + 600, 900);
    x.fillStyle = '#4a7a3a'; for (let k = 0; k < 40; k++) { ellipse(x, 820 + (k * 41) % 400, 240 + (k * 73) % 300, 60, 40, k); x.fill(); } // neem
    x.fillStyle = '#5a3a22'; x.fillRect(960, 380, 50, 1000);
  });
  const drawingRoom = cached('drawingRoom', (x) => {
    x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#e6c79a'], [1, '#b98a5a']]); x.fillRect(-300, -300, W + 600, H + 600);
    framedPicture(x, 190, 380, 200, 250, { inner: '#d89a5a' });
    x.fillStyle = '#7a4a2a'; x.fillRect(-300, 1260, W + 600, 900);
  });
  const hospital = cached('hospitalDay', (x) => {
    x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#dfe8ea'], [1, '#aebcc0']]); x.fillRect(-300, -300, W + 600, H + 600);
    rrect(x, 560, 200, 420, 560, 8); fillStroke(x, '#fbfdf6', OUT, 6); x.fillStyle = 'rgba(160,190,200,0.6)'; x.fillRect(765, 200, 10, 560); x.fillRect(560, 470, 420, 10);
    x.fillStyle = '#8fa4aa'; x.fillRect(-300, 1350, W + 600, 900);
  });
  const doorstep = cached('doorstep', (x) => {
    x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#f0dcae'], [1, '#c99a62']]); x.fillRect(-300, -300, W + 600, H + 600);
    rrect(x, 240, 120, 600, 1250, 10); fillStroke(x, '#8a5a32', OUT, 8); rrect(x, 290, 170, 500, 1150, 6); fillStroke(x, '#a06c3c', OUT, 5);
    x.fillStyle = '#cdb48a'; x.fillRect(-300, 1370, W + 600, 900);
    rrect(x, 250, 1470, 580, 200, 14); fillStroke(x, '#9a3a2a', OUT, 6); devText(x, 'स्वागतम', 540, 1570, 60, '#e8c060', { stroke: '#5a1a10', lw: 5 });
  });
  const shelfDark = cached('almirahInside', (x) => {
    x.fillStyle = '#3a2a1c'; x.fillRect(-300, -300, W + 600, H + 600);
    for (const y of [520, 1040, 1560]) { x.fillStyle = '#5a4026'; x.fillRect(-300, y, W + 600, 26); }
    const r = mulberry32(9);
    for (const y of [520, 1040, 1560]) for (let k = 0; k < 16; k++) { const hh = 14 + r() * 8; rrect(x, 80 + r() * 40, y - (k + 1) * hh, 860 + r() * 60, hh, 3); fillStroke(x, `hsl(45,${30 + r() * 20}%,${70 + r() * 12}%)`, OUT, 2); x.fillStyle = 'rgba(200,30,30,0.7)'; x.fillRect(600 + r() * 200, y - (k + 1) * hh + 4, 60, 4); }
  });

  const camPush = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => ({ x: lerp(x0, x1, easeInOut(env.p)), y: lerp(y0, y1, easeInOut(env.p)), zoom: lerp(z0, z1, easeInOut(env.p)), shakeX: env.shakeX, shakeY: env.shakeY });
  const sunPost = (ctx, env, a = 0.16) => { lightShaft(ctx, { x0: 980, y0: -60, x1a: 200, x1b: 720, y1: 1900, color: '255,226,160', alpha: a, t: env.t }); dust(ctx, env.t, { n: 50, seed: 3, color: '255,236,190', alpha: 0.5, bokeh: true }); };
  const roomPost = (ctx, env) => { fog(ctx, env.t, { color: '255,220,170', alpha: 0.05, y: 1200, n: 4 }); dust(ctx, env.t, { n: 30, seed: 8, color: '255,230,180', alpha: 0.4 }); };
  const blink = (t, s = 1) => { const ph = (t + s * 1.37) % 3.6; return ph < 0.12 ? 0.9 : 0.15; };

  const shots = [
    { // 1 verandah: dadaji reads with chai, sun through the jaali
      start: 0, grade: ['#ffb050', 0.05], vig: 0.6, capY: 1300,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.14, 0, 0, 20, -30);
        composeLayers(ctx, [
          { z: 3, blur: 6, ...verandah },
          { z: 1.6, draw: (x) => caneChair(x, 560, 1180, 1.25) },
          { z: 1.45, draw: (x) => { drawCharacter(x, dadaji({ eyes: { lids: blink(env.t), lookY: 0.7, lookX: 0.1 }, mouth: 'neutral' }), 560, 640, 1.35); newspaper(x, 560, 1180, 0.85, { rot: -0.04 }); drawHand(x, 330, 1100, 1.2, { skin: SKIN.old, pose: 'fist' }); drawHand(x, 790, 1100, 1.2, { skin: SKIN.old, pose: 'fist' }); } },
          { z: 1.0, draw: (x) => { rrect(x, 700, 1560, 300, 40, 10); fillStroke(x, '#8a5a32', OUT, 5); chai(x, 860, 1480, 1.0, env.t); } },
          { z: 0.55, blur: 8, ...jaali },
        ], cam, env.t);
        sunPost(ctx, env);
      },
    },
    { // 1b macro: the masthead date is tomorrow
      start: word('h1', 4), lead: 0.1, grade: ['#ffb050', 0.05], vig: 0.7, capY: 1520,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.22, 0, -70, 0, -40);
        composeLayers(ctx, [
          { z: 2.4, blur: 12, ...verandah },
          { z: 1, draw: (x) => newspaper(x, 660, 980, 2.0, { rot: -0.03, kal: smooth((env.t - word('h1', 5)) / 0.4) }) },
          { z: 0.6, blur: 10, draw: (x) => chai(x, 160, 1500, 2.4, env.t) },
        ], cam, env.t);
        sunPost(ctx, env, 0.1);
      },
    },
    { // 2 lane: the paperwala throws two papers
      start: 'n1', grade: ['#ffc060', 0.04], vig: 0.6,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.08, 40, -20, 0, -20);
        const p = env.p;
        const arc = (k) => { const q = clamp((p - 0.2 - k * 0.12) / 0.45); return [lerp(860, 400 + k * 160, q), lerp(1020, 1500, q) - Math.sin(q * Math.PI) * 360, q * 9]; };
        composeLayers(ctx, [
          { z: 3.2, blur: 3, ...lane },
          { z: 1.8, draw: (x) => { // cycle + paperwala
            const cx = lerp(1000, 760, p); x.save(); x.translate(cx, 1260);
            for (const wx of [-150, 150]) { ellipse(x, wx, 120, 90, 90); x.lineWidth = 10; x.strokeStyle = OUT; x.stroke(); }
            x.lineWidth = 12; x.beginPath(); x.moveTo(-150, 120); x.lineTo(0, 0); x.lineTo(150, 120); x.moveTo(0, 0); x.lineTo(-40, -90); x.stroke();
            rrect(x, 100, -40, 120, 90, 8); fillStroke(x, '#c8b080', OUT, 5); x.restore();
            drawCharacter(x, { hair: 'short', skin: SKIN.brown, clothes: '#e8e0c8', mustache: 'thin', mustacheColor: '#24160c', mouth: 'neutral', eyes: { lookX: -0.6 } }, cx - 30, 880, 0.75);
          } },
          { z: 1.2, draw: (x) => { for (let k = 0; k < 2; k++) { const [ax, ay, r] = arc(k); x.save(); x.translate(ax, ay); x.rotate(r); rrect(x, -60, -24, 120, 48, 6); fillStroke(x, '#efe6cc', OUT, 4); x.restore(); } } },
          { z: 0.55, blur: 9, draw: (x) => { x.fillStyle = '#3a3a3a'; for (let i = 0; i < 7; i++) x.fillRect(-60 + i * 50, -300, 18, H + 600); x.fillRect(-300, 1640, 700, 30); } },
        ], cam, env.t);
        sunPost(ctx, env, 0.1);
      },
    },
    { // 2b two papers on the doormat; the second one says tomorrow
      start: word('n1', 5), lead: 0.1, grade: ['#ffb050', 0.05], vig: 0.7, capY: 1660,
      draw(ctx, env) {
        const cam = camPush(env, 1.05, 1.2, 0, 80, 0, 30);
        composeLayers(ctx, [
          { z: 2, ...doorstep },
          { z: 1.1, draw: (x) => { newspaper(x, 330, 1180, 0.88, { fold: true, date: DATE_A, rot: -0.12 }); newspaper(x, 760, 1170, 0.88, { fold: true, rot: 0.1, kal: smooth((env.t - word('n1', 8)) / 0.3) }); } },
          { z: 0.55, blur: 8, draw: (x) => { x.fillStyle = 'rgba(60,40,20,0.8)'; ellipse(x, 1100, 1900, 300, 260); x.fill(); } },
        ], cam, env.t);
        sunPost(ctx, env, 0.08);
      },
    },
    { // 3 over-shoulder: red pen strikes the headline
      start: 'n2', grade: ['#ffb050', 0.05], vig: 0.7, capY: 1600,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.1, 0, 0, 0, -20);
        const red = clamp((env.t - word('n2', 6)) / 1.2);
        composeLayers(ctx, [
          { z: 2.6, blur: 10, ...verandah },
          { z: 1, draw: (x) => { newspaper(x, 560, 960, 1.45, { red: red * 0.62, head: 'बस हादसा: आठ पंद्रह', rot: 0.02 }); redPen(x, 300 + 600 * clamp(red * 1.6), 820, 1.4); drawHand(x, 340 + 600 * clamp(red * 1.6), 940, 1.5, { skin: SKIN.old, pose: 'fist' }); } },
          { z: 0.6, blur: 9, draw: (x) => { drawCharacter(x, dadaji({ life: 0 }), 980, 260, 1.9, { headOnly: true }); x.fillStyle = 'rgba(241,234,216,0.95)'; ellipse(x, 1020, 1900, 420, 700); x.fill(); } },
        ], cam, env.t);
        sunPost(ctx, env, 0.1);
      },
    },
    { // 3b mummy at the gate with the lunch bag, stops
      start: word('n2', 13), lead: 0.1, grade: ['#ffc060', 0.04], vig: 0.6,
      draw(ctx, env) {
        const cam = camPush(env, 1.02, 1.12, 0, 0, 0, -20);
        const turn = smooth((env.t - word('n2', 14)) / 0.3);
        composeLayers(ctx, [
          { z: 3, blur: 4, ...lane },
          { z: 1.3, draw: (x) => { drawCharacter(x, mummy({ eyes: { lookX: -0.5 * turn, size: 1 + 0.1 * turn }, brows: turn > 0.5 ? 'raised' : 'neutral', mouth: turn > 0.5 ? 'open' : 'smile', mouthOpen: 0.2 }), 600, 760, 1.55); rrect(x, 760, 1380, 120, 150, 20); fillStroke(x, '#3a6a9a', OUT, 5); } },
          { z: 0.55, blur: 9, draw: (x) => { x.fillStyle = '#4a4a4a'; for (let i = 0; i < 6; i++) x.fillRect(-100 + i * 60, -300, 22, H + 600); } },
        ], cam, env.t);
        sunPost(ctx, env, 0.1);
      },
    },
    { // 4 TV news: the 8:15 bus in the nullah; mummy's hand over her mouth
      start: 'n3', grade: ['#ffb060', 0.05], vig: 0.75,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.12, 0, 0, 0, -30);
        composeLayers(ctx, [
          { z: 3, blur: 6, ...drawingRoom },
          { z: 1.6, draw: (x) => { // TV
            rrect(x, 160, 420, 760, 520, 20); fillStroke(x, '#1c1c22', OUT, 8);
            x.save(); x.beginPath(); x.rect(190, 450, 700, 400); x.clip();
            x.fillStyle = '#9ec4dc'; x.fillRect(190, 450, 700, 400); x.fillStyle = '#5a7a4a'; x.fillRect(190, 690, 700, 160); x.fillStyle = '#4a6a7a'; x.fillRect(190, 760, 700, 90);
            x.save(); x.translate(540, 720); x.rotate(0.35); rrect(x, -200, -70, 400, 140, 16); fillStroke(x, '#e8a030', OUT, 5); for (let i = 0; i < 5; i++) { rrect(x, -180 + i * 72, -50, 56, 50, 6); fillStroke(x, '#9cc8e0', OUT, 3); } x.restore();
            x.fillStyle = '#c81e1e'; x.fillRect(190, 800, 700, 50); devText(x, 'ब्रेकिंग: आठ पंद्रह की बस नाले में', 540, 826, 30, '#ffffff', { stroke: 'rgba(0,0,0,0)', lw: 0 });
            x.restore();
          } },
          { z: 1, draw: (x) => { drawCharacter(x, mummy({ eyes: { size: 1.12, iris: 13, lookX: -0.3, lookY: -0.4 }, brows: 'raised', mouth: 'open', mouthOpen: 0.4 }), 760, 1240, 1.5); drawHand(x, 770, 1430, 0.95, { skin: SKIN.light, pose: 'open' }); } },
          { z: 0.55, blur: 10, draw: (x) => { x.fillStyle = 'rgba(70,40,20,0.9)'; rrect(x, -200, 1500, 520, 700, 60); x.fill(); } },
        ], cam, env.t);
        roomPost(ctx, env);
      },
    },
    { // 5 dadaji looks up at the boy, kind blank smile: "what's your name, beta?"
      start: 'n4', grade: ['#ffb050', 0.05], vig: 0.65,
      draw(ctx, env) {
        const cam = camPush(env, 1.02, 1.16, 0, 0, 0, -40);
        const ask = smooth((env.t - word('n4', 7)) / 0.3);
        composeLayers(ctx, [
          { z: 3, blur: 8, ...verandah },
          { z: 1.5, draw: (x) => { caneChair(x, 600, 1450, 1.2); drawCharacter(x, dadaji({ eyes: { lids: 0.25, lookX: -0.5, lookY: -0.2 }, mouth: ask > 0.5 ? 'smile' : 'neutral', brows: 'neutral' }), 600, 900, 1.45); } },
          { z: 0.75, blur: 5, draw: (x) => drawCharacter(x, boy({ eyes: { lookX: 0.6 } }), 190, 1330, 1.5) },
        ], cam, env.t);
        sunPost(ctx, env);
      },
    },
    { // 6 mummy shakes her head lovingly, the boy sighs
      start: 'n5', grade: ['#ffb050', 0.05], vig: 0.65,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.1, 0, 0, 0, -20);
        const shake = Math.sin(env.t * 5) * 0.06 * clamp(env.p * 3);
        composeLayers(ctx, [
          { z: 3, blur: 8, ...drawingRoom },
          { z: 1.3, draw: (x) => drawCharacter(x, mummy({ headRot: shake, mouth: 'smile', eyes: { lids: 0.3, lookX: 0.4 } }), 720, 760, 1.5) },
          { z: 1, draw: (x) => drawCharacter(x, boy({ eyes: { lids: 0.35, lookY: 0.5 }, mouth: 'frown' }), 330, 980, 1.55) },
        ], cam, env.t);
        roomPost(ctx, env);
      },
    },
    { // 7 hospital, daylight: dadaji asleep with a drip
      start: 'n6', grade: ['#c0d8e0', 0.08], vig: 0.7,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.1, 0, 0, 0, -20);
        composeLayers(ctx, [
          { z: 3, blur: 5, ...hospital },
          { z: 1.6, draw: (x) => { x.strokeStyle = '#8a9aa0'; x.lineWidth = 10; x.beginPath(); x.moveTo(860, 1500); x.lineTo(860, 380); x.stroke(); rrect(x, 800, 380, 120, 180, 30); fillStroke(x, 'rgba(230,240,255,0.85)', OUT, 4); x.lineWidth = 4; x.beginPath(); x.moveTo(860, 560); x.quadraticCurveTo(820, 1000, 620, 1160); x.stroke(); } },
          { z: 1.3, draw: (x) => { rrect(x, 100, 1150, 860, 360, 30); fillStroke(x, '#e8eef0', OUT, 6); drawCharacter(x, dadaji({ life: 0, glasses: false, eyes: { mode: 'closed', lids: 1 }, mouth: 'neutral' }), 330, 1120, 1.0, { headOnly: true, rot: -0.25 }); x.fillStyle = '#c8d8e0'; rrect(x, 380, 1140, 560, 200, 60); x.fill(); } },
          { z: 0.55, blur: 10, draw: (x) => { x.fillStyle = 'rgba(150,170,180,0.9)'; x.fillRect(-300, -300, 260, H + 600); } },
        ], cam, env.t);
        dust(ctx, env.t, { n: 20, seed: 4, color: '240,250,255', alpha: 0.3 });
      },
    },
    { // 7b the boy alone at the door, picks up the second paper
      start: word('n6', 4), lead: 0.1, grade: ['#ffb050', 0.04], vig: 0.75,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.18, 0, 0, 0, 60);
        const pick = smooth((env.t - word('n6', 8)) / 0.6);
        composeLayers(ctx, [
          { z: 2.4, ...doorstep },
          { z: 1.2, draw: (x) => { drawCharacter(x, boy({ eyes: { lookY: 0.6 + 0.3 * pick }, mouth: 'neutral' }), 540, lerp(760, 900, pick), 1.3); newspaper(x, lerp(560, 600, pick), lerp(1520, 1240, pick), 0.62, { fold: true, rot: lerp(0.1, -0.1, pick) }); if (pick > 0.3) drawHand(x, 560, 1300, 1.0, { skin: SKIN.brown, pose: 'fist' }); } },
          { z: 0.55, blur: 9, draw: (x) => { x.fillStyle = 'rgba(70,44,22,0.9)'; x.fillRect(-300, -300, 330, H + 600); } },
        ], cam, env.t);
        sunPost(ctx, env, 0.08);
      },
    },
    { // 8 page three: our family photo. Date: tomorrow
      start: 'n7', lead: 0.25, grade: ['#ffc070', 0.04], vig: 0.8, capY: 1650,
      draw(ctx, env) {
        const cam = camPush(env, 1.05, 1.35, 0, -150, 0, -260);
        composeLayers(ctx, [
          { z: 2.2, blur: 12, ...doorstep },
          { z: 1, draw: (x) => newspaper(x, 540, 860, 1.6, { photo: true, blast: true, head: 'सिलेंडर फटा, चार की मौत', kal: smooth((env.t - word('n7', 15)) / 0.3) }) },
          { z: 0.6, blur: 8, draw: (x) => { drawHand(x, 80, 1500, 2.4, { skin: SKIN.brown, pose: 'fist' }); drawHand(x, 1000, 1500, 2.4, { skin: SKIN.brown, pose: 'fist' }); } },
        ], cam, env.t);
        sunPost(ctx, env, 0.06);
      },
    },
    { // 9 the almirah opens: eleven years of folded papers
      start: 'n8', grade: ['#c08040', 0.08], vig: 0.8,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.2, 0, 0, -80, 60);
        const open = smooth((env.t - L.n8.start_s - 0.2) / 1.0);
        composeLayers(ctx, [
          { z: 2.2, ...shelfDark },
          { z: 1.6, draw: (x) => { glow(x, 540, 900, 700, '255,200,130', 0.18); } },
          { z: 0.7, draw: (x) => { x.fillStyle = '#6a7684'; x.fillRect(-300 - 700 * open, -300, 840, H + 600); x.fillRect(540 + 700 * open, -300, 840, H + 600); x.strokeStyle = OUT; x.lineWidth = 8; x.strokeRect(-300 - 700 * open, -300, 840, H + 600); x.strokeRect(540 + 700 * open, -300, 840, H + 600); } },
          { z: 0.5, blur: 10, draw: (x) => drawCharacter(x, boy({ life: 0 }), 120, 1700, 2.2, { headOnly: true }) },
        ], cam, env.t);
        roomPost(ctx, env);
      },
    },
    { // 9b flip cards: every story, the same family, red नहीं
      start: 'n9', lead: 0.1, grade: ['#c08040', 0.06], vig: 0.8, capY: 1680,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.08, 0, 0, 0, 0);
        const k = Math.floor((env.t - L.n9.start_s) / 0.32);
        const heads = ['ट्रक ने स्कूटर को कुचला', 'छत गिरी, परिवार दबा', 'नदी में डूबे दो बच्चे', 'करंट से मौत', 'आग में घर खाक', 'बस हादसा: आठ पंद्रह'];
        const dates = ['3 मार्च 2016', '9 जुलाई 2018', '1 जून 2019', '17 अगस्त 2021', '5 जनवरी 2023', '14 मई 2025'];
        composeLayers(ctx, [
          { z: 2, blur: 10, ...shelfDark },
          { z: 1, draw: (x) => newspaper(x, 540 + ((k * 37) % 40) - 20, 900, 1.45, { photo: true, head: heads[k % 6], date: dates[k % 6], red: 1, rot: ((k * 13) % 9 - 4) * 0.012 }) },
          { z: 0.55, blur: 9, draw: (x) => { drawHand(x, 60, 1560, 2.6, { skin: SKIN.brown, pose: 'fist' }); x.fillStyle = 'rgba(58,36,20,0.92)'; x.fillRect(900, -300, 500, H + 600); } },
        ], cam, env.t);
        roomPost(ctx, env);
      },
    },
    { // 10 the diary at the bottom, shaky handwriting
      start: 'n10', grade: ['#d09050', 0.06], vig: 0.8, capY: 1640,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.25, 0, 120, 0, -60);
        const n = env.t < L.n11.start_s ? 0 : env.t < word('n11', 6) ? 2 : 4;
        composeLayers(ctx, [
          { z: 2.6, blur: 14, ...shelfDark },
          { z: 1, draw: (x) => { diary(x, 540, 980, 1.05, { lines: n, shaky: clamp(env.p * 1.4) }); drawHand(x, 70, 1260, 1.8, { skin: SKIN.brown, pose: 'fist' }); drawHand(x, 1010, 1260, 1.8, { skin: SKIN.brown, pose: 'fist' }); } },
          { z: 0.6, blur: 10, draw: (x) => { x.fillStyle = 'rgba(30,20,10,0.8)'; x.fillRect(-300, 1650, W + 600, 600); } },
        ], cam, env.t);
        lightShaft(ctx, { x0: 980, y0: -60, x1a: 400, x1b: 900, y1: 1900, color: '255,220,160', alpha: 0.1, t: env.t });
        dust(ctx, env.t, { n: 30, seed: 2, color: '255,230,180', alpha: 0.4, bokeh: true });
      },
    },
    { // 10b the boy reads, lips moving
      start: word('n11', 6), lead: 0.1, grade: ['#d09050', 0.06], vig: 0.85,
      draw(ctx, env) {
        const cam = camPush(env, 1.05, 1.15, 0, 0, 0, -20);
        const talk = (env.t >= L.n11.start_s && env.t <= L.n11.end_s) ? 0.3 + 0.3 * Math.abs(Math.sin(env.t * 13)) : 0;
        composeLayers(ctx, [
          { z: 2.6, blur: 14, ...shelfDark },
          { z: 1, draw: (x) => drawCharacter(x, boy({ eyes: { lookY: 0.7, size: 1.06 }, mouth: talk ? 'talk' : 'neutral', mouthOpen: talk, brows: 'sad', lightDir: -1 }), 540, 780, 2.6) },
          { z: 0.6, blur: 9, draw: (x) => diary(x, 540, 1820, 1.2, { lines: 4 }) },
        ], cam, env.t);
        dust(ctx, env.t, { n: 24, seed: 2, color: '255,230,180', alpha: 0.35 });
      },
    },
    { // 11 "it wasn't old age": hold on the boy, still; the sun dips
      start: 'n12', grade: ['#a08060', 0.1], vig: 0.9,
      draw(ctx, env) {
        const cam = camPush(env, 1.15, 1.3, 0, 0, -20, -40);
        composeLayers(ctx, [
          { z: 2.6, blur: 16, ...shelfDark },
          { z: 1, draw: (x) => drawCharacter(x, boy({ life: 0, eyes: { lookX: 0, lookY: 0, size: 1.12, iris: 13, fixed: true }, mouth: 'neutral', brows: 'neutral' }), 540, 840, 2.8) },
          { z: 0.55, blur: 10, draw: (x) => { x.fillStyle = '#6a7684'; x.fillRect(-300, -300, 330, H + 600); x.strokeStyle = OUT; x.lineWidth = 8; x.strokeRect(-300, -300, 330, H + 600); } },
        ], cam, env.t);
        ctx.save(); ctx.fillStyle = 'rgba(40,30,30,0.18)'; ctx.fillRect(0, 0, W, H); ctx.restore();
      },
    },
    { // 12 the red pen writes नहीं across the photo
      start: 'n13', lead: 0.2, grade: ['#c08050', 0.08], vig: 0.85, capY: 1650,
      draw(ctx, env) {
        const cam = camPush(env, 1.1, 1.25, 0, 0, 0, -40);
        const red = clamp((env.t - word('n13', 4)) / 1.1);
        composeLayers(ctx, [
          { z: 2.4, blur: 12, ...doorstep },
          { z: 1, draw: (x) => { newspaper(x, 540, 900, 1.6, { photo: true, blast: true, head: 'सिलेंडर फटा, चार की मौत', red }); redPen(x, 240 + 560 * clamp(red * 1.4), 760, 1.6); drawHand(x, 280 + 560 * clamp(red * 1.4), 880, 1.6, { skin: SKIN.brown, pose: 'fist' }); } },
          { z: 0.55, blur: 9, draw: (x) => chai(x, 960, 1640, 2.2, env.t) },
        ], cam, env.t);
        ctx.save(); ctx.fillStyle = 'rgba(40,30,30,0.12)'; ctx.fillRect(0, 0, W, H); ctx.restore();
      },
    },
    { // 13 next morning: two papers land on the doormat again
      start: 'n14', lead: 0.2, grade: ['#ffb050', 0.05], vig: 0.7,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.1, 0, 0, 0, 20);
        const q = (k) => clamp((env.t - L.n14.start_s - 0.15 - k * 0.3) / 0.4);
        composeLayers(ctx, [
          { z: 2, ...doorstep },
          { z: 1.1, draw: (x) => { newspaper(x, 330, lerp(600, 1180, easeOut(q(0))), 0.88, { fold: true, date: DATE_A, rot: -0.12 + (1 - q(0)) * 2 }); newspaper(x, 760, lerp(560, 1170, easeOut(q(1))), 0.88, { fold: true, rot: 0.1 - (1 - q(1)) * 2, date: '13 दिसंबर 2026' }); } },
          { z: 0.55, blur: 8, draw: (x) => { x.fillStyle = 'rgba(60,40,20,0.8)'; ellipse(x, 1100, 1900, 300, 260); x.fill(); } },
        ], cam, env.t);
        sunPost(ctx, env, 0.1);
      },
    },
    { // 14 the boy in dadaji's cane chair with chai and tomorrow's paper; looks up, dadaji's blank smile
      start: 'n15', lead: 0.2, grade: ['#ffb050', 0.05], vig: 0.7,
      draw(ctx, env) {
        const cam = camPush(env, 1.0, 1.32, 0, 0, 0, -220);
        const look = smooth((env.t - (END - 0.9)) / 0.5);
        composeLayers(ctx, [
          { z: 3, blur: 6, ...verandah },
          { z: 1.6, draw: (x) => caneChair(x, 560, 1180, 1.25) },
          { z: 1.45, draw: (x) => { drawCharacter(x, boy({ eyes: { lids: 0.25, lookY: lerp(0.7, 0, look), lookX: 0, fixed: look > 0.5 }, mouth: look > 0.5 ? 'smile' : 'neutral' }), 560, 700, 1.3); newspaper(x, 560, 1220, 0.78, { rot: -0.04, date: '13 दिसंबर 2026' }); redPen(x, 820, 1120, 0.9, 0.5); } },
          { z: 1.0, draw: (x) => { rrect(x, 700, 1560, 300, 40, 10); fillStroke(x, '#8a5a32', OUT, 5); chai(x, 860, 1480, 1.0, env.t); } },
          { z: 0.55, blur: 8, ...jaali },
        ], cam, env.t);
        sunPost(ctx, env);
      },
    },
  ];

  return {
    duration: END + 2.2,
    shots,
    capY: 1300,
    keywords: { h1: ['कल'], n1: ['दो', 'कल'], n2: ['लाल', 'आठ', 'पंद्रह'], n3: ['नाले'], n4: ['नाम'], n5: ['बुढ़ापा'], n6: ['दूसरा'], n7: ['फ़ोटो', 'कल'], n8: ['ग्यारह'], n9: ['नहीं।'], n10: ['डायरी'], n11: ['याद', 'नाम।'], n12: ['बुढ़ापा'], n13: ['नहीं।'], n14: ['कल'], n15: ['याद', 'किसे'] },
    hits: [
      { at: word('n7', 15), amt: 0.8, len: 0.8 },
      { at: L.n9.start_s + 1.2, amt: 0.4, len: 0.5 },
      { at: word('n11', 6), amt: 0.6, len: 0.7 },
      { at: L.n12.start_s, amt: 0.5, len: 0.6 },
      { at: END - 0.6, amt: 0.6, len: 0.8 },
    ],
  };
}
