// नींद का झटका (Dec 16 2026, doomsday_penguin, NIGHT 9-10 PM): the jolt as you drop off is your body pulling you back
// before the grey thing lying face up inside your mattress slides into your place. Chhotu "sleeps like a log" and has
// never jolted. Shots anchored to l01..l42 (/channel_private/scripts/2026-12-16-neend-ka-jhatka.md). NIGHT look: lights
// off, moonlight from the window on the right, the plan's autoNight grade per shot.
import { W, H, composeLayers, cached, dust, lightShaft, glow, ellipse, rrect, poly, fillStroke, linear, radial, lerp, smooth, easeInOut, easeOut, clamp, talkAmt, blink, mulberry32, FONT } from '../../kit/core.mjs';
import { drawCharacter, drawHead, drawHand, SKIN } from '../../kit/chars.mjs';
import { wallClock } from '../../kit/sets.mjs';
import { ruleCard } from '../../kits/rule-card-slam/rulecard.mjs';

const OUT = '#0e0c14';
const GREY = '#8a9298', GREY_D = '#4a5258';
const SHEET = '#9aa6c8', BLANKET = '#3a5288';

export default function spec(tl) {
  const say = (id, t) => talkAmt(tl, id, t);
  const L = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
  const Wd = (id) => tl.words.filter((w) => w.line_id === id);
  const word = (id, i) => { const w = Wd(id); return w[Math.min(i, w.length - 1)].start_s; };
  const st = (id) => L[id].start_s, en = (id) => L[id].end_s;
  const me = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#5a6aa0', sleeve: '#5a6aa0', eyes: { size: 1.0, mode: 'closed' }, brows: 'neutral', mouth: 'neutral', blush: false, ...o });
  const chhotu = (o = {}) => ({ hair: 'curly', skin: SKIN.brown, clothes: '#b84a3a', sleeve: '#b84a3a', eyes: { size: 1.12, mode: 'closed' }, brows: 'neutral', mouth: 'open', mouthOpen: 0.2, blush: true, ...o });
  const mummy = (o = {}) => ({ hair: 'braid', skin: SKIN.light, clothes: '#6a3a7a', sleeve: '#6a3a7a', type: 'saree', pallu: '#8a4a9a', border: '#e0b040', bindi: true, mouth: 'smile', ...o });
  const cam = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => ({ x: lerp(x0, x1, easeInOut(env.p)), y: lerp(y0, y1, easeInOut(env.p)), zoom: lerp(z0, z1, easeInOut(env.p)), shakeX: env.shakeX, shakeY: env.shakeY });
  // the jolts: a sharp body jerk with a short decay (said on line 1, 13, 42)
  const jolt = (t, at) => { const d = t - at; return d < 0 || d > 0.6 ? 0 : Math.exp(-d * 9) * Math.sin(d * 40); };
  const J1 = word('l01', 3), J2 = st('l13'), J3 = st('l42') + 0.2;

  // ---------- the room: side view of your bed under the window ----------
  const room = () => cached('nj-room', (x) => {
    x.fillStyle = '#28345a'; x.fillRect(-300, -300, W + 600, H + 600);
    x.fillStyle = '#1e2644'; x.fillRect(-300, 1260, W + 600, 1200);
    // window, moon
    rrect(x, 620, 160, 380, 520, 10); fillStroke(x, '#5a6a9a', OUT, 10);
    x.fillStyle = linear(x, 0, 170, 0, 670, [[0, '#4a64a8'], [1, '#8aa6e0']]); x.fillRect(632, 172, 356, 496);
    ellipse(x, 880, 300, 52, 52); x.fillStyle = '#f0f4ff'; x.fill();
    x.strokeStyle = '#22263a'; x.lineWidth = 12; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(620 + i * 95, 160); x.lineTo(620 + i * 95, 680); x.stroke(); } x.beginPath(); x.moveTo(620, 420); x.lineTo(1000, 420); x.stroke();
    x.fillStyle = '#3a2e52'; x.beginPath(); x.moveTo(585, 140); x.quadraticCurveTo(640, 420, 590, 760); x.lineTo(540, 760); x.quadraticCurveTo(585, 420, 540, 140); x.closePath(); x.fill();
    // a poster and a shelf on the left wall
    rrect(x, 90, 260, 220, 290, 6); fillStroke(x, '#6a6070', OUT, 5); x.fillStyle = '#8a4a5a'; x.fillRect(110, 280, 180, 120);
    rrect(x, 60, 640, 360, 26, 4); fillStroke(x, '#5a3a24', OUT, 4);
  });
  // your bed from the side: head on the left; o.lift = ghost outline lift (0..1), o.bounce = mattress bounce, o.jolt = body jerk
  function bed(x, t, o = {}) {
    const bx = 70, bw = 940, by = 1120, j = o.jolt || 0, b = o.bounce || 0;
    rrect(x, bx, by + 70, bw, 110, 10); fillStroke(x, '#4a2e1c', OUT, 6);                // frame
    rrect(x, bx + 20, by - 10 + b * 10, bw - 40, 90, 18); fillStroke(x, SHEET, OUT, 5);    // mattress
    rrect(x, bx - 10, by - 330, 46, 520, 8); fillStroke(x, '#4a2e1c', OUT, 5);              // headboard
    rrect(x, 70, by - 60 + b * 10, 230, 70, 30); fillStroke(x, '#c8cce0', OUT, 5);          // pillow
    // you, lying on your back, head on the pillow
    x.save(); x.translate(200, by - 80 + b * 10 - j * 26); x.rotate(-Math.PI / 2 + j * 0.08); x.scale(0.55, 0.55);
    drawHead(x, me({ eyes: { mode: o.eyesOpen ? undefined : 'closed', open: o.eyesOpen || 0, size: 1.0 + 0.3 * (o.eyesOpen || 0) }, brows: o.eyesOpen ? 'worried' : 'neutral', mouth: o.mouth || 'neutral' }));
    x.restore();
    // blanket over the body
    x.beginPath(); x.moveTo(300, by - 10 + b * 10); x.quadraticCurveTo(420, by - 130 + b * 10 - j * 30, 560, by - 100 + b * 10 - j * 20); x.quadraticCurveTo(760, by - 80 + b * 10, 990, by - 40 + b * 10); x.lineTo(990, by + 80); x.lineTo(300, by + 80); x.closePath(); fillStroke(x, BLANKET, OUT, 6);
    x.strokeStyle = 'rgba(180,200,255,0.18)'; x.lineWidth = 5; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(360 + i * 130, by - 70); x.quadraticCurveTo(380 + i * 130, by - 10, 350 + i * 130, by + 70); x.stroke(); }
    // the ghost outline of you, slipping up out of the body
    const lf = o.lift || 0;
    if (lf > 0) {
      x.save(); x.globalAlpha = 0.55 * Math.min(1, lf * 3); x.translate(0, -lf * 90);
      x.strokeStyle = 'rgba(200,225,255,0.95)'; x.lineWidth = 5; x.setLineDash([14, 10]);
      ellipse(x, 200, by - 80, 70, 84); x.stroke();
      x.beginPath(); x.moveTo(280, by - 40); x.quadraticCurveTo(420, by - 140, 560, by - 110); x.quadraticCurveTo(760, by - 90, 980, by - 50); x.lineTo(980, by + 10); x.lineTo(280, by + 10); x.closePath(); x.stroke();
      x.setLineDash([]); x.restore();
      glow(x, 300, by - 80 - lf * 90, 260, '170,200,255', 0.12 * lf);
    }
  }
  // the grey thing: flat, man-length, face up; s = scale; o.face = how much of the face shows, o.fingers = 0..1 reaching up
  function gadde(x, cx, cy, s, t, o = {}) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    const breathe = Math.sin(t * 1.3) * 3;
    // flat body (head at left)
    x.beginPath(); x.moveTo(60, -40); x.quadraticCurveTo(300, -70 + breathe, 760, -46); x.quadraticCurveTo(800, 0, 760, 46); x.quadraticCurveTo(300, 70 - breathe, 60, 40); x.closePath(); fillStroke(x, GREY, OUT, 4);
    x.strokeStyle = 'rgba(40,46,52,0.45)'; x.lineWidth = 3; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(120 + i * 90, -40); x.quadraticCurveTo(140 + i * 90, 0, 110 + i * 90, 42); x.stroke(); } // ribs, wet paper creases
    // long arms down its sides, fingers past the hips
    for (const sd of [-1, 1]) { x.strokeStyle = OUT; x.lineWidth = 18; x.lineCap = 'round'; x.beginPath(); x.moveTo(120, sd * 44); x.quadraticCurveTo(320, sd * 62, 520, sd * 50); x.stroke(); x.strokeStyle = GREY; x.lineWidth = 12; x.stroke();
      for (let f = 0; f < 4; f++) { x.strokeStyle = OUT; x.lineWidth = 7; x.beginPath(); x.moveTo(520, sd * 50); x.lineTo(600 + f * 6, sd * (34 + f * 8) - (o.fingers || 0) * 60); x.stroke(); x.strokeStyle = GREY; x.lineWidth = 4; x.stroke(); } }
    // bald head, face up (seen from the side: profile turned to camera a little)
    ellipse(x, 0, 0, 74, 62); fillStroke(x, GREY, OUT, 4);
    const fa = o.face ?? 1;
    if (fa > 0) {
      x.save(); x.globalAlpha = fa;
      ellipse(x, -10, -18, 16, 11); x.fillStyle = '#f0ece0'; x.fill(); ellipse(x, -8, -18, 6, 7); x.fillStyle = '#000'; x.fill();
      ellipse(x, -12, 24, 15, 11); x.fillStyle = '#f0ece0'; x.fill(); ellipse(x, -10, 24, 6, 7); x.fillStyle = '#000'; x.fill();
      x.strokeStyle = OUT; x.lineWidth = 4; x.beginPath(); x.moveTo(-50, -16); x.quadraticCurveTo(-66, 0, -50, 16); x.stroke(); // mouth, a thin slit
      x.restore();
    }
    x.restore();
  }
  // thermal mattress cross-section; rise 0..1 = the grey body sliding up toward you
  function thermal(x, t, rise, o = {}) {
    x.fillStyle = '#221c48'; x.fillRect(-300, -300, W + 600, H + 600);
    // scanlines
    x.fillStyle = 'rgba(80,120,255,0.05)'; for (let y = 0; y < H; y += 8) x.fillRect(0, y, W, 3);
    // the mattress box
    rrect(x, 60, 760, 960, 560, 20); x.fillStyle = '#302868'; x.fill(); x.lineWidth = 4; x.strokeStyle = 'rgba(120,160,255,0.6)'; x.stroke();
    // you: warm body on top (lying, head left)
    const warm = (cx, cy, k) => { x.save(); x.translate(cx, cy); x.scale(k, k);
      const g = linear(x, -100, 0, 800, 0, [[0, '#ffd040'], [0.3, '#ff7a20'], [1, '#d82a40']]);
      ellipse(x, 0, 0, 80, 70); x.fillStyle = g; x.fill(); x.beginPath(); x.moveTo(70, -50); x.quadraticCurveTo(400, -90, 820, -50); x.quadraticCurveTo(860, 0, 820, 50); x.quadraticCurveTo(400, 80, 70, 50); x.closePath(); x.fill(); x.restore(); };
    warm(190, 700, 1.0);
    // the cold one: face up under you
    const cy = lerp(1120, 860, rise);
    x.save(); x.globalAlpha = 0.95;
    const cg = (cx, yy) => { x.save(); x.translate(cx, yy);
      const g = linear(x, -100, 0, 800, 0, [[0, '#40e0ff'], [0.5, '#2a6aff'], [1, '#3a20a0']]);
      ellipse(x, 0, 0, 80, 66); x.fillStyle = g; x.fill(); x.beginPath(); x.moveTo(70, -46); x.quadraticCurveTo(400, -84, 820, -46); x.quadraticCurveTo(860, 0, 820, 46); x.quadraticCurveTo(400, 74, 70, 46); x.closePath(); x.fill();
      for (const sd of [-1, 1]) for (let f = 0; f < 4; f++) { x.strokeStyle = '#40d8ff'; x.lineWidth = 7; x.beginPath(); x.moveTo(520, sd * 60); x.lineTo(610 + f * 6, sd * (40 + f * 8) - (o.fingers || 0) * 50); x.stroke(); }
      // its face: two dark eye holes looking up
      ellipse(x, -12, -20, 14, 10); x.fillStyle = '#04041a'; x.fill(); ellipse(x, -14, 22, 14, 10); x.fill();
      x.restore(); };
    cg(190, cy);
    x.restore();
    // labels
    hud(x, ['GADDA SCAN', `SHARIR: ${o.count ?? 2}`], 60, 300, 1, 1);
    x.font = `bold 34px ${FONT}`; x.fillStyle = '#ffd040'; x.fillText('तुम', 120, 620); x.fillStyle = '#40e0ff'; x.fillText('?', 120, Math.min(1300, cy + 140));
    // the distance between your faces
    const gap = Math.max(0, cy - 700 - 140);
    x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 3; x.setLineDash([8, 8]); x.beginPath(); x.moveTo(330, 700); x.lineTo(330, cy); x.stroke(); x.setLineDash([]);
    x.font = `bold 40px ${FONT}`; x.fillStyle = '#fff'; x.fillText(`${Math.round(5 + gap / 8)} cm`, 350, (700 + cy) / 2 + 14);
  }
  // heartbeat strip with a spike on each jolt
  function ecg(ctx, t, jolts, y0 = 1530) {
    ctx.save(); rrect(ctx, 60, y0 - 90, 960, 180, 16); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill(); ctx.strokeStyle = 'rgba(120,255,160,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#6dff9a'; ctx.lineWidth = 4; ctx.beginPath();
    for (let i = 0; i <= 920; i += 4) { const tt = t - (920 - i) / 300; let y = Math.sin(tt * 7.5) > 0.96 ? -40 : 0; for (const a of jolts) { const d = tt - a; if (d > 0 && d < 0.25) y = -80 * Math.sin(d * 50) * Math.exp(-d * 10); }
      const px = 80 + i, py = y0 + y; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke();
    if (jolts.some((a) => t - a > 0 && t - a < 1.2)) { ctx.font = `bold 40px ${FONT}`; ctx.fillStyle = '#ff4a3a'; ctx.fillText('JHATKA DETECTED', 330, y0 - 40); }
    ctx.restore();
  }
  function hud(ctx, lines, x0, y0, a = 1, hi = -1) {
    ctx.save(); ctx.globalAlpha = a; ctx.font = `bold 46px ${FONT}`;
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 60;
    rrect(ctx, x0, y0, w, 30 + lines.length * 62, 14); ctx.fillStyle = 'rgba(8,10,20,0.75)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(160,190,255,0.5)'; ctx.stroke();
    ctx.textBaseline = 'middle'; lines.forEach((l, i) => { ctx.fillStyle = i === hi ? '#ff5a4a' : '#fff'; ctx.fillText(l, x0 + 30, y0 + 46 + i * 62); });
    ctx.restore();
  }
  function tag(ctx, n) {
    ctx.save(); ctx.globalAlpha = 0.92;
    rrect(ctx, 40, 150, 270, 86, 18); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
    ctx.font = `bold 40px ${FONT}`; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('3 नियम', 62, 193);
    for (let i = 0; i < 3; i++) { ellipse(ctx, 222 + i * 30, 193, 10, 10); ctx.fillStyle = i < n ? '#ff3b2f' : 'rgba(255,255,255,0.35)'; ctx.fill(); }
    ctx.restore();
  }
  const rules = (t) => (t >= st('l34') ? 3 : t >= st('l19') ? 2 : t >= st('l15') ? 1 : 0);
  const card = (ctx, env) => {
    for (const [id, n, text, keys] of [['l15', 1, 'झटके के बाद आँख मत खोलना', ['आँख']], ['l19', 2, 'सोते हुए को हिलाकर मत जगाना', ['हिलाकर']], ['l34', 3, 'झटका न आए, तो ख़ुद को झटका देना', ['झटका']]])
      ruleCard(ctx, { t: env.t - st(id), n, text, keys, y: 640, dur: 2.0, canvas: ctx.canvas, title: n === 3 ? 'तीसरा नियम' : undefined });
    if (env.t >= st('l04')) tag(ctx, rules(env.t));
  };
  const moon = (ctx, env, a = 0.2) => { lightShaft(ctx, { x0: 820, y0: 420, x1a: 200, x1b: 900, y1: 1800, color: '150,180,255', alpha: a, t: env.t }); dust(ctx, env.t, { n: 24, seed: 3, color: '170,200,255', alpha: 0.25, bokeh: true }); };

  const shots = [
    { // S1 you in bed in moonlight; the body jerks on "झटका"; ECG spike (hook + cover frame)
      grade: ['#8aa0ff', 0.05], vig: 0.6,
      draw(ctx, env) {
        composeLayers(ctx, [{ z: 1.4, ...room() }, { z: 1, draw: (x) => bed(x, env.t, { jolt: jolt(env.t, J1) }) }], cam(env, 1.15, 1.25, -180, -160, 120, 100), env.t);
        moon(ctx, env); ecg(ctx, env.t, [J1]); card(ctx, env);
      },
    },
    { // S2 slow push on your closed eyes; the "3 नियम" tag arrives
      grade: ['#8aa0ff', 0.05], vig: 0.68,
      draw(ctx, env) {
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          x.fillStyle = '#1e2644'; x.fillRect(-300, -300, W + 600, H + 600);
          rrect(x, -100, 1000, 1300, 500, 60); fillStroke(x, '#c8cce0', OUT, 6);
          x.save(); x.translate(560, 860); x.rotate(-0.25); x.scale(2.2, 2.2); drawHead(x, me({ eyes: { mode: 'closed' } })); x.restore();
          glow(x, 900, 400, 500, '160,190,255', 0.12);
        } }], cam(env, 1.0, 1.18, 0, 0, 0, -30), env.t);
        moon(ctx, env, 0.16); card(ctx, env);
      },
    },
    { // S3 side cut: a pale outline of you lifts an inch off your body
      grade: ['#8aa0ff', 0.05], vig: 0.62,
      draw(ctx, env) {
        const lf = smooth((env.t - st('l08')) / 1.6);
        composeLayers(ctx, [{ z: 1.4, ...room() }, { z: 1, draw: (x) => bed(x, env.t, { lift: lf }) }], cam(env, 1.2, 1.3, -60, -60, 160, 140), env.t);
        moon(ctx, env); card(ctx, env);
      },
    },
    { // S4 (AUDIT window) thermal of the mattress: a second cold body under you, face to face; it slides up on l11
      grade: ['#6a7aff', 0.04], vig: 0.55,
      draw(ctx, env) {
        const appear = smooth((env.t - st('l10')) / 0.5), rise = smooth((env.t - st('l11')) / 1.6) * 0.75;
        composeLayers(ctx, [{ z: 1, draw: (x) => { thermal(x, env.t, rise, { count: appear > 0.5 ? 2 : 1, fingers: rise });
          if (appear < 1) { x.fillStyle = `rgba(6,4,26,${1 - appear})`; x.fillRect(60, 760 + 200, 960, 360); } } }], cam(env, 1.0, 1.12, 0, 0, 40, 20), env.t);
        card(ctx, env);
      },
    },
    { // S5 the outline snaps back, the bed bounces; "तुम्हें तो रोज़ लगता है ना?"
      grade: ['#8aa0ff', 0.05], vig: 0.62,
      draw(ctx, env) {
        const back = 1 - smooth((env.t - J2) / 0.2), lf = env.t < J2 ? 0.9 : back * 0.9;
        const bounce = Math.max(0, jolt(env.t, J2 + 0.15)) * 1.5;
        composeLayers(ctx, [{ z: 1.4, ...room() }, { z: 1, draw: (x) => {
          bed(x, env.t, { lift: lf, bounce, jolt: jolt(env.t, J2) });
          x.save(); x.beginPath(); x.rect(90, 1110, 900, 90); x.clip(); gadde(x, 210, 1160 - 30 * (1 - back), 0.6, env.t, { face: 0.7 }); x.restore();
        } }], cam(env, 1.25, 1.3, -60, -60, 160, 160), env.t);
        moon(ctx, env); ecg(ctx, env.t, [J2]); card(ctx, env);
      },
    },
    { // S6 rule 1: POV, eyes half open after the jolt: the sheet tented over a grey face 5 cm from yours
      grade: ['#7a90ff', 0.05], vig: 0.78,
      draw(ctx, env) {
        const near = smooth((env.t - st('l17')) / 2.0), eye = smooth((env.t - st('l16')) / 0.6);
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          x.fillStyle = '#121830'; x.fillRect(-300, -300, W + 600, H + 600);
          // the sheet over the face, lit at its edge by the window
          x.fillStyle = linear(x, 0, 0, 1080, 0, [[0, '#2a3458'], [1, '#5a6a9a']]); x.beginPath(); x.moveTo(-200, -200); x.lineTo(1300, -200); x.lineTo(1300, 2200); x.lineTo(-200, 2200); x.fill();
          // the face under the sheet (tented)
          const s = lerp(2.0, 3.0, near) + Math.sin(env.t * 2.4) * 0.06; // it breathes against the sheet (no frozen frame)
          x.save(); x.translate(540, 900); x.scale(s, s);
          ellipse(x, 0, 0, 130, 160); x.fillStyle = 'rgba(120,130,150,0.55)'; x.fill();
          ellipse(x, -48, -20, 30, 18); x.fillStyle = 'rgba(10,12,20,0.85)'; x.fill(); ellipse(x, 48, -20, 30, 18); x.fill();
          ellipse(x, 0, 70, 46, 12); x.fill();
          x.strokeStyle = 'rgba(190,210,255,0.45)'; x.lineWidth = 3; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * 60, -260); x.quadraticCurveTo(i * 40, 0, i * 70, 260); x.stroke(); }
          x.restore();
        } }], cam(env, 1.0, 1.05), env.t);
        // your eyelids, half open
        const lid = lerp(1, 0.35, eye) * H * 0.5;
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, lid * 0.9); ctx.fillRect(0, H - lid * 0.9, W, lid * 0.9);
        card(ctx, env);
      },
    },
    { // S7 rule 2: Chhotu asleep on the floor mattress, perfectly still; Mummy's line as a warm memory insert
      grade: ['#8aa0ff', 0.05], vig: 0.62,
      draw(ctx, env) {
        const mem = env.t >= st('l21') && env.t < en('l21') + 0.2, m = say('l21', env.t);
        if (!mem) {
          composeLayers(ctx, [{ z: 1.4, ...room() }, { z: 1, draw: (x) => {
            rrect(x, 80, 1220, 920, 120, 20); fillStroke(x, '#7a80a8', OUT, 5); rrect(x, 100, 1160, 220, 70, 30); fillStroke(x, '#c8cce0', OUT, 5);
            x.save(); x.translate(230, 1130); x.rotate(-1.35); x.scale(0.62, 0.62); drawHead(x, chhotu()); x.restore();
            x.beginPath(); x.moveTo(330, 1230); x.quadraticCurveTo(500, 1150 + Math.sin(env.t * 1.8) * 10, 980, 1200); // slow sleep breath x.lineTo(980, 1300); x.lineTo(330, 1300); x.closePath(); fillStroke(x, '#7a3a5a', OUT, 6);
          } }], cam(env, 1.3, 1.45, -120, -160, 220, 240), env.t);
          moon(ctx, env);
        } else {
          composeLayers(ctx, [{ z: 1, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#f0c890'], [1, '#c88a50']]); x.fillRect(-300, -300, W + 600, H + 600);
            person(x, 540, 520, 1.15, mummy({ mouth: m > 0.05 ? 'talk' : 'smile', mouthOpen: m * 0.5, eyes: { lids: 0.2, open: blink(env.t, 4) } })); } }], cam(env, 1.04, 1.1), env.t);
          ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = radial(ctx, 540, 900, 900, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(90,60,30,1)']]); ctx.fillRect(0, 0, W, H); ctx.restore();
        }
        card(ctx, env);
      },
    },
    { // S8 3 AM: you shake him; his eyes open with the pupils gone; his arm bends back and grips your wrist
      grade: ['#8aa0ff', 0.05], vig: 0.7,
      draw(ctx, env) {
        const clock = env.t < st('l23'), shake = env.t >= st('l23') && env.t < st('l24') ? Math.sin(env.t * 30) * 10 : 0;
        const open = smooth((env.t - st('l24')) / 0.4), arm = smooth((env.t - st('l26')) / 0.8), grip = smooth((env.t - word('l27', 2)) / 0.5);
        if (clock) {
          composeLayers(ctx, [{ z: 1, draw: (x) => { x.fillStyle = '#1a2240'; x.fillRect(-300, -300, W + 600, H + 600); wallClock(x, 540, 820, 300, 3, 0, { seconds: (env.t * 1) % 60 }); glow(x, 540, 820, 500, '160,190,255', 0.15 + 0.06 * Math.sin(env.t * 3)); } }], cam(env, 1.0, 1.12), env.t);
          hud(ctx, ['3:00 AM', 'CHHOTU: SAANS 0'], 300, 1420, 1, 1);
        } else {
          composeLayers(ctx, [{ z: 1, draw: (x) => {
            x.fillStyle = '#1a2240'; x.fillRect(-300, -300, W + 600, H + 600);
            rrect(x, -100, 1050, 1300, 600, 60); fillStroke(x, '#5a6080', OUT, 6);
            x.save(); x.translate(540 + shake, 760); x.scale(2.3, 2.3);
            drawHead(x, chhotu({ mouth: open > 0.5 ? 'open' : 'open', mouthOpen: 0.2 + 0.3 * grip, eyes: { mode: open > 0.05 ? undefined : 'closed', open, size: 1.15 } }));
            // pupils rolled back: paint the eye whites over the pupils
            if (open > 0.05) for (const sd of [-1, 1]) { ellipse(x, sd * 40, -8, 30, 33 * open); x.fillStyle = '#eceae0'; x.fill(); x.strokeStyle = OUT; x.lineWidth = 4; x.stroke(); x.strokeStyle = 'rgba(200,40,40,0.5)'; x.lineWidth = 1.5; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(sd * 40 + sd * 28, -8 + k * 6); x.lineTo(sd * 40 + sd * 10, -4 + k * 4); x.stroke(); } }
            x.restore();
            // your hand on his shoulder; his arm bends the wrong way and grips your wrist
            const wx = lerp(820, 760, grip), wy = lerp(1300, 1260, grip);
            drawHand(x, wx, wy, 1.6, { skin: SKIN.brown, rot: -2.4, pose: 'open' }); rrect(x, wx + 20, wy - 10, 400, 110, 50); fillStroke(x, '#5a6aa0', OUT, 6);
            if (arm > 0) {
              x.save(); x.strokeStyle = OUT; x.lineWidth = 64; x.lineCap = 'round';
              const ex = lerp(380, 620, arm), ey = lerp(1500, 1560, arm); // the elbow bends outward, the wrong way
              x.beginPath(); x.moveTo(260, 1380); x.lineTo(ex, ey); x.lineTo(wx - 20, wy + 40); x.stroke(); x.strokeStyle = '#b84a3a'; x.lineWidth = 52; x.stroke();
              x.strokeStyle = GREY; x.lineWidth = 9; for (let f = 0; f < 4; f++) { x.beginPath(); x.moveTo(wx - 30, wy + 40); x.quadraticCurveTo(wx - 10 + f * 18, wy - 60 * grip, wx + 30 + f * 20, wy - 20 + 60 * (1 - grip)); x.stroke(); } // grey fingers out of his sleeve
              x.restore();
            }
          } }], cam(env, 1.02, 1.14, 0, 0, 0, 40), env.t);
        }
        moon(ctx, env, 0.14); card(ctx, env);
      },
    },
    { // S9 thermal of Chhotu: a cold grey body inside his warm outline; jolt log 0 / 11 saal
      grade: ['#6a7aff', 0.04], vig: 0.55,
      draw(ctx, env) {
        const cold = smooth((env.t - st('l29')) / 1.6);
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          x.fillStyle = '#221c48'; x.fillRect(-300, -300, W + 600, H + 600); x.fillStyle = 'rgba(80,120,255,0.05)'; for (let y = 0; y < H; y += 8) x.fillRect(0, y, W, 3);
          // Chhotu sitting up, warm outline
          x.save(); x.translate(540, 560); x.scale(1.2, 1.2);
          const g = linear(x, 0, -200, 0, 700, [[0, '#ffd040'], [0.4, '#ff7a20'], [1, '#d82a40']]);
          ellipse(x, 0, 0, 120, 130); x.fillStyle = g; x.fill(); rrect(x, -170, 130, 340, 560, 90); x.fill();
          // the cold thing inside him
          x.globalAlpha = cold; const c = linear(x, 0, -200, 0, 700, [[0, '#40e0ff'], [1, '#3a20a0']]);
          ellipse(x, 0, 10, 92, 104); x.fillStyle = c; x.fill(); rrect(x, -120, 150, 240, 520, 60); x.fill();
          ellipse(x, -34, -6, 16, 11); x.fillStyle = '#04041a'; x.fill(); ellipse(x, 34, -6, 16, 11); x.fill();
          x.restore();
        } }], cam(env, 1.15, 1.0, 0, 0, 40, 0), env.t);
        hud(ctx, ['CHHOTU KE JHATKE', '0 / 11 saal'], 230, 1500, 1, 1);
        card(ctx, env);
      },
    },
    { // S10 the house from above: everyone asleep; who never jolts?
      grade: ['#8aa0ff', 0.05], vig: 0.6,
      draw(ctx, env) {
        const ask = smooth((env.t - st('l33')) / 0.8);
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          x.fillStyle = '#10162c'; x.fillRect(-300, -300, W + 600, H + 600);
          const rooms = [[120, 420, 400, 420, 'MUMMY-PAPA'], [560, 420, 400, 420, 'DADI'], [120, 880, 400, 420, 'TUM'], [560, 880, 400, 420, 'CHHOTU']];
          rooms.forEach(([rx, ry, rw, rh, nm], i) => {
            x.strokeStyle = '#8aa6e0'; x.lineWidth = 6; x.strokeRect(rx, ry, rw, rh); x.fillStyle = '#1a2444'; x.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);
            rrect(x, rx + 80, ry + 120, rw - 160, 200, 20); fillStroke(x, '#3a4a78', OUT, 4);
            ellipse(x, rx + 130, ry + 170, 34, 34); x.fillStyle = '#c8a070'; x.fill();
            x.font = `bold 32px ${FONT}`; x.fillStyle = '#cfe0ff'; x.fillText(nm, rx + 20, ry + 50);
            const never = i === 3 || (i === 1 && ask > 0.5);
            x.font = `bold 34px ${FONT}`; x.fillStyle = never ? '#ff5a4a' : '#6dff9a'; x.fillText(`JHATKA: ${never ? 0 : [3, 0, 4, 0][i] || 2}`, rx + 20, ry + rh - 30);
            if (never) { x.save(); x.globalAlpha = 0.25 + 0.15 * Math.sin(env.t * 4); x.fillStyle = '#ff3a3a'; x.fillRect(rx + 3, ry + 3, rw - 6, rh - 6); x.restore(); }
          });
        } }], cam(env, 1.0, 1.08), env.t);
        card(ctx, env);
      },
    },
    { // S11 rule 3: you sink through the mattress, pulled; above, your sleeping body turns on its side by itself
      grade: ['#ff6a6a', 0.06], vig: 0.7,
      draw(ctx, env) {
        const sink = smooth((env.t - st('l36')) / 4.0), turn = smooth((env.t - st('l39')) / 1.6);
        composeLayers(ctx, [{ z: 1.4, ...room() }, { z: 1, draw: (x) => {
          // the bed, cut open so we see under it
          x.fillStyle = '#0a0c1a'; x.fillRect(60, 1190, 960, 700);
          bed(x, env.t, {});
          // your body above turns on its side (drawn as a shifted blanket hump)
          if (turn > 0) { x.save(); x.globalAlpha = turn; x.beginPath(); x.moveTo(300, 1110); x.quadraticCurveTo(520, 900, 700, 1050); x.quadraticCurveTo(860, 1080, 990, 1080); x.lineTo(990, 1200); x.lineTo(300, 1200); x.closePath(); fillStroke(x, BLANKET, OUT, 6); x.restore(); }
          // you, the pale outline, pulled down under the bed by grey hands
          const y = lerp(1060, 1560, sink);
          x.save(); x.globalAlpha = 0.85; x.strokeStyle = 'rgba(200,225,255,0.95)'; x.lineWidth = 6; x.setLineDash([14, 10]);
          ellipse(x, 220, y, 70, 84); x.stroke(); x.beginPath(); x.moveTo(300, y - 40); x.quadraticCurveTo(600, y - 80, 960, y - 40); x.lineTo(960, y + 40); x.lineTo(300, y + 40); x.closePath(); x.stroke(); x.setLineDash([]); x.restore();
          for (let i = 0; i < 3; i++) { const hx = 260 + i * 260; x.strokeStyle = OUT; x.lineWidth = 22; x.beginPath(); x.moveTo(hx, 1900); x.lineTo(hx + 20, y + 40); x.stroke(); x.strokeStyle = GREY; x.lineWidth = 15; x.stroke();
            for (let f = 0; f < 4; f++) { x.strokeStyle = GREY; x.lineWidth = 6; x.beginPath(); x.moveTo(hx + 20, y + 40); x.lineTo(hx - 20 + f * 18, y - 10); x.stroke(); } }
          glow(x, 600, 1500, 500, '255,60,60', 0.18);
        } }], cam(env, 1.05, 1.15, 0, 0, 260, 320), env.t);
        moon(ctx, env, 0.14); card(ctx, env);
      },
    },
    { // S12 you in bed again, eyes shut, waiting; the last frame: your body jerks... cut to black
      grade: ['#8aa0ff', 0.05], vig: 0.66,
      draw(ctx, env) {
        composeLayers(ctx, [{ z: 1.4, ...room() }, { z: 1, draw: (x) => bed(x, env.t, { jolt: jolt(env.t, J3) }) }], cam(env, 1.2, 1.45, -180, -260, 120, 140), env.t);
        moon(ctx, env); ecg(ctx, env.t, [J3]); card(ctx, env);
      },
    },
    { // S13 black
      grade: ['#000000', 0], vig: 0,
      draw(ctx) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); },
    },
  ];
  function person(x, px, py, s, c, opts = {}) { drawCharacter(x, c, px, py, s, opts); }

  const keywords = {};
  return { duration: L.l42.end_s + 3.6, shots, capY: 1330, keywords, hits: [] };
}
