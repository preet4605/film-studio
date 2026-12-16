// पैर मत हिलाओ (Dec 16 2026, horrorbypreet, DAY slot ~4 PM): the leg you shake under the table rocks a cloth jholi that a
// crouched woman holds in the dark under every desk; the rope is tied to your big toe. Stop it suddenly and the long thing in
// the jholi wakes. Shots anchored to l01..l44 (/channel_private/scripts/2026-12-16-pair-mat-hilao.md). DAY look: bright
// afternoon room, the only dark is under the table (front view of the desk, so the dark cavity is always framed by light).
import { W, H, composeLayers, cached, dust, lightShaft, glow, ellipse, rrect, poly, fillStroke, linear, radial, lerp, smooth, easeInOut, easeOut, clamp, talkAmt, blink, mulberry32, FONT } from '../../kit/core.mjs';
import { drawCharacter, drawHead, drawHand, SKIN } from '../../kit/chars.mjs';
import { ruleCard } from '../../kits/rule-card-slam/rulecard.mjs';

const OUT = '#1a1210';
const TEE = '#e07a3a', PANT = '#34425e';
const GREY = '#7a8086', GREY_D = '#41474d';
const HZ = 4.2; // leg-shake rhythm (said in line 12-13, shown on the HUD)

export default function spec(tl) {
  const say = (id, t) => talkAmt(tl, id, t);
  const L = Object.fromEntries(tl.lines.map((l) => [l.id, l]));
  const Wd = (id) => tl.words.filter((w) => w.line_id === id);
  const word = (id, i) => { const w = Wd(id); return w[Math.min(i, w.length - 1)].start_s; };
  const st = (id) => L[id].start_s, en = (id) => L[id].end_s;
  const END = L.l44.end_s;

  const me = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: TEE, sleeve: TEE, eyes: { size: 1.0 }, brows: 'neutral', mouth: 'neutral', blush: false, ...o });
  const mummy = (o = {}) => ({ hair: 'braid', skin: SKIN.light, clothes: '#e8b04a', sleeve: '#e8b04a', type: 'saree', pallu: '#a0306a', border: '#f0c040', bindi: true, blush: false, brows: 'angry', mouth: 'frown', ...o });
  const cam = (env, z0, z1, x0 = 0, x1 = 0, y0 = 0, y1 = 0) => ({ x: lerp(x0, x1, easeInOut(env.p)), y: lerp(y0, y1, easeInOut(env.p)), zoom: lerp(z0, z1, easeInOut(env.p)), shakeX: env.shakeX, shakeY: env.shakeY });
  const sun = (ctx, env, x0 = 980) => { lightShaft(ctx, { x0, y0: -60, x1a: x0 - 820, x1b: x0 - 160, y1: 1950, color: '255,228,176', alpha: 0.15, t: env.t, flicker: 0.04 }); dust(ctx, env.t, { n: 40, seed: 5, color: '255,236,200', alpha: 0.4, bokeh: true }); };
  const bounce = (t, amp = 1) => amp * Math.sin(2 * Math.PI * HZ * t);
  // how hard the leg shakes at time t: 1 normally, drops to 0 when you stop it (l26), comes back by itself at rule 3 (l38)
  const shakeAt = (t) => {
    if (t < st('l26') + 0.35) return 1;
    if (t < st('l38')) return 1 - smooth((t - st('l26') - 0.35) / 0.25);
    return smooth((t - st('l38')) / 0.8);
  };

  // ---------- the room, front view of the study desk ----------
  const DESK_Y = 960, CAV_Y = 1010, FLOOR_Y = 1560;
  const room = () => cached('pmh-room', (x) => {
    x.fillStyle = linear(x, 0, 0, 0, DESK_Y, [[0, '#f6e8cc'], [1, '#ecd6b0']]); x.fillRect(-300, -300, W + 600, DESK_Y + 300);
    // window with afternoon sky
    rrect(x, 640, 110, 380, 560, 8); x.fillStyle = linear(x, 0, 110, 0, 670, [[0, '#bfe0ff'], [1, '#eaf6ff']]); x.fill(); x.lineWidth = 18; x.strokeStyle = '#ffffff'; x.stroke();
    x.fillStyle = '#ffffff'; x.fillRect(822, 110, 14, 560); x.fillRect(640, 382, 380, 14);
    x.fillStyle = 'rgba(120,170,110,0.55)'; for (let i = 0; i < 5; i++) { ellipse(x, 690 + i * 70, 640 - (i % 2) * 30, 60, 46); x.fill(); }
    // a calendar and a timetable on the wall
    rrect(x, 90, 160, 230, 300, 6); x.fillStyle = '#ffffff'; x.fill(); x.fillStyle = '#d4402a'; x.fillRect(90, 160, 230, 60);
    x.fillStyle = 'rgba(40,40,40,0.25)'; for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) x.fillRect(104 + c * 35, 240 + r * 42, 24, 26);
    rrect(x, 380, 230, 200, 150, 6); x.fillStyle = '#fff6d8'; x.fill(); x.fillStyle = 'rgba(30,60,120,0.4)'; for (let r = 0; r < 5; r++) x.fillRect(396, 252 + r * 24, 150 - (r % 2) * 40, 10);
    // floor: warm tiles in afternoon sun
    x.fillStyle = linear(x, 0, FLOOR_Y, 0, H + 300, [[0, '#e6cfa8'], [1, '#d8bc90']]); x.fillRect(-300, FLOOR_Y - 20, W + 600, H - FLOOR_Y + 340);
    x.strokeStyle = 'rgba(120,90,60,0.25)'; x.lineWidth = 3; for (let i = -6; i < 14; i++) { x.beginPath(); x.moveTo(i * 110, FLOOR_Y); x.lineTo(i * 180 - 400, H + 300); x.stroke(); }
    for (let j = 0; j < 4; j++) { const yy = FLOOR_Y + 60 + j * j * 60; x.beginPath(); x.moveTo(-300, yy); x.lineTo(W + 300, yy); x.stroke(); }
  });
  // the shade under the desk (drawn after the room, before the legs and the woman). DAY reel: a warm shade (luma ~95-130) like real afternoon shade under a desk, not
  // black; the first build's near-black cavity put the reel's median at 93 (day gate >= 110, Dec 16). The grey thing reads by its outlines.
  function cavity(x) {
    x.fillStyle = linear(x, 0, CAV_Y, 0, FLOOR_Y + 40, [[0, '#6e604f'], [0.75, '#786854'], [1, '#9a8468']]); x.fillRect(110, CAV_Y, 860, FLOOR_Y - CAV_Y + 40);
    // sun bounce at the mouth of the cavity
    x.fillStyle = linear(x, 0, FLOOR_Y - 80, 0, FLOOR_Y + 40, [[0, 'rgba(120,90,60,0)'], [1, 'rgba(120,90,60,0.45)']]); x.fillRect(110, FLOOR_Y - 80, 860, 120);
  }
  function deskTop(x, o = {}) {
    // legs
    for (const lx of [70, 970]) { x.fillStyle = linear(x, lx, 0, lx + 40, 0, [[0, '#8a5a32'], [1, '#6a4224']]); x.fillRect(lx, DESK_Y + 20, 40, FLOOR_Y - DESK_Y + 10); }
    // top
    rrect(x, 40, DESK_Y, 1000, 52, 6); fillStroke(x, '#b9824e', OUT, 5);
    x.fillStyle = 'rgba(255,240,210,0.35)'; x.fillRect(48, DESK_Y + 6, 984, 8);
    x.fillStyle = '#7e5230'; x.fillRect(44, DESK_Y + 38, 992, 12);
    if (o.books !== false) { for (let i = 0; i < 3; i++) { rrect(x, 110 + i * 8, DESK_Y - 46 - i * 30, 190, 30, 4); fillStroke(x, ['#3a7ac0', '#c04040', '#40a070'][i], OUT, 3); } }
  }
  function laptopBack(x, cx) {
    x.save(); x.translate(cx, 0);
    poly(x, [[-210, DESK_Y + 2], [-196, DESK_Y - 250], [196, DESK_Y - 250], [210, DESK_Y + 2]]); fillStroke(x, '#c9ccd2', OUT, 5);
    x.fillStyle = 'rgba(255,255,255,0.35)'; poly(x, [[-190, DESK_Y - 240], [-120, DESK_Y - 240], [-170, DESK_Y - 10], [-200, DESK_Y - 10]]); x.fill();
    ellipse(x, 0, DESK_Y - 130, 20, 20); x.fillStyle = '#e8eaee'; x.fill();
    x.restore();
  }
  // one leg under the desk, front view: knee at (kx, ky), foot on the floor; b = vertical bounce (px); mark = red rope groove on the toe
  function leg(x, kx, ky, b, o = {}) {
    const fy = FLOOR_Y - 40 + b * 0.25, ay = FLOOR_Y - 90 + b;
    x.save();
    poly(x, [[kx - 52, ky + b], [kx + 52, ky + b], [kx + 44, ay], [kx - 44, ay]]); fillStroke(x, o.pant || PANT, OUT, 5);
    x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(kx - 40, ky + b + 10, 16, ay - ky - 20);
    rrect(x, kx - 46, ay - 20, 92, 26, 6); fillStroke(x, o.pant || PANT, OUT, 4); // hem
    foot(x, kx, fy, o.side || 1, { ...o, lift: b });
    x.restore();
  }
  // foot seen from the front: side +1 = right foot (big toe on the left, inner side)
  function foot(x, cx, cy, side, o = {}) {
    const skin = o.skin || SKIN.brown, s = o.s || 1;
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -40, -70, 80, 60, 24); fillStroke(x, skin, OUT, 4); // ankle
    ellipse(x, 0, 0, 62, 34); fillStroke(x, skin, OUT, 4);
    const toes = [[-side * 40, 26, 17, 15], [-side * 14, 30, 12, 11], [side * 8, 30, 11, 10], [side * 28, 27, 10, 9], [side * 45, 22, 9, 8]];
    toes.forEach(([tx, ty, rx, ry], i) => { ellipse(x, tx, ty, rx, ry); fillStroke(x, skin, OUT, 3); if (i === 0) { ellipse(x, tx, ty + 4, rx * 0.55, ry * 0.4); x.fillStyle = 'rgba(255,235,220,0.6)'; x.fill(); } });
    if (o.mark > 0) { x.save(); x.globalAlpha = o.mark; x.strokeStyle = '#c0281e'; x.lineWidth = 5; ellipse(x, -side * 40, 18, 18, 6); x.stroke(); x.restore(); }
    x.restore();
    return [cx - side * 40 * s, cy + 18 * s]; // big toe
  }
  // the cloth jholi slung under the desk top between ax and bx; swing = angle (rad); o.foot: grey adult foot out of the cloth (0..1)
  // o.empty: nothing inside; o.wake 0..1: the bundle lifts and bends. Returns the rope point at the right end.
  function jholi(x, ax, bx, y0, swing, o = {}) {
    const mx = (ax + bx) / 2, sag = o.sag ?? 300;
    x.save(); x.translate(mx, y0); x.rotate(swing); x.translate(-mx, -y0);
    x.strokeStyle = '#6a5a48'; x.lineWidth = 4; x.beginPath(); x.moveTo(ax, y0); x.lineTo(ax + 20, y0 + sag * 0.6); x.moveTo(bx, y0); x.lineTo(bx - 20, y0 + sag * 0.6); x.stroke();
    // the cloth (old saree, faded maroon with a gold border)
    x.beginPath(); x.moveTo(ax + 20, y0 + sag * 0.6); x.quadraticCurveTo(mx, y0 + sag * 1.35, bx - 20, y0 + sag * 0.6); x.quadraticCurveTo(mx, y0 + sag * 0.9, ax + 20, y0 + sag * 0.6); x.closePath();
    fillStroke(x, '#5a2430', '#140a0a', 4);
    x.strokeStyle = 'rgba(200,160,70,0.6)'; x.lineWidth = 5; x.beginPath(); x.moveTo(ax + 24, y0 + sag * 0.62); x.quadraticCurveTo(mx, y0 + sag * 1.3, bx - 24, y0 + sag * 0.62); x.stroke();
    if (!o.empty) {
      const w = o.wake || 0;
      // the long bundle: too long for a baby, sticks out past the left end
      x.save(); x.translate(mx - 10, y0 + sag * 0.86 - w * 30); x.rotate(-0.08 - w * 0.25);
      ellipse(x, -40, 0, 190, 34); fillStroke(x, '#8a7e70', '#140a0a', 4);
      x.strokeStyle = 'rgba(40,30,20,0.5)'; x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(-180 + i * 50, -28); x.quadraticCurveTo(-160 + i * 50, 0, -180 + i * 50, 28); x.stroke(); }
      if ((o.foot || 0) > 0) { x.save(); x.globalAlpha = o.foot; x.translate(-238, -4); x.rotate(0.15 + Math.sin(o.t * 1.3) * 0.04 * (1 + 3 * w));
        rrect(x, -70, -20, 80, 40, 18); fillStroke(x, GREY, '#0a0c0e', 4); // grey adult foot, sole out
        for (let i = 0; i < 5; i++) { ellipse(x, -78, -16 + i * 8, 10 - i, 6); fillStroke(x, GREY, '#0a0c0e', 2); }
        x.restore(); }
      x.restore();
    }
    const rp = [bx - 20 + Math.cos(swing) * 0, y0 + sag * 0.6];
    x.restore();
    // rope point after rotation
    const dx = rp[0] - mx, dy = rp[1] - y0;
    return [mx + dx * Math.cos(swing) - dy * Math.sin(swing), y0 + dx * Math.sin(swing) + dy * Math.cos(swing)];
  }
  function rope(x, a, b, slack = 60, w = 3.5) {
    x.strokeStyle = '#b8a888'; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo((a[0] + b[0]) / 2, Math.max(a[1], b[1]) + slack, b[0], b[1]); x.stroke();
    x.strokeStyle = 'rgba(255,240,210,0.35)'; x.lineWidth = w * 0.4; x.stroke();
  }
  // the woman folded small in the dark: knees at her ears, hair over her knees; one eye catches the light
  function crone(x, cx, by, s, t, o = {}) {
    const look = o.look ?? 0.6, head = o.head ?? 0;
    x.save(); x.translate(cx, by); x.scale(s, s);
    // feet with long toes
    for (const sd of [-1, 1]) { ellipse(x, sd * 70, -10, 52, 18); fillStroke(x, GREY_D, '#050505', 3); for (let i = 0; i < 4; i++) { ellipse(x, sd * (100 + i * 4), -2 + i * 3, 14, 5); x.fillStyle = GREY_D; x.fill(); } }
    // shins and knees up high
    for (const sd of [-1, 1]) { poly(x, [[sd * 44, -20], [sd * 96, -20], [sd * 82, -250], [sd * 30, -250]]); fillStroke(x, GREY_D, '#050505', 3); ellipse(x, sd * 56, -262, 46, 40); fillStroke(x, GREY, '#050505', 3); }
    // hair curtain from the head down over the knees
    x.save(); x.translate(0, -head * 40);
    x.beginPath(); x.moveTo(-95, -330); x.quadraticCurveTo(0, -430, 95, -330); for (let i = 0; i <= 12; i++) { const hx = 100 - i * (200 / 12); x.lineTo(hx + Math.sin(t * 0.8 + i) * 4, -120 + (i % 2) * 26 + Math.sin(i * 1.7) * 18); } x.closePath();
    x.fillStyle = '#050506'; x.fill();
    x.strokeStyle = 'rgba(120,110,100,0.25)'; x.lineWidth = 2; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(-80 + i * 12, -360); x.quadraticCurveTo(-84 + i * 12 + Math.sin(i) * 8, -240, -86 + i * 13, -130); x.stroke(); }
    x.strokeStyle = 'rgba(200,170,130,0.35)'; x.lineWidth = 4; x.beginPath(); x.moveTo(-95, -330); x.quadraticCurveTo(0, -430, 95, -330); x.stroke();
    // one eye between the strands
    if (look > 0) { x.save(); x.globalAlpha = look; ellipse(x, 22, -300, 20, 12); x.fillStyle = '#eee8d6'; x.fill(); ellipse(x, 24 + (o.eyeX || 0) * 6, -300, 7, 8.5); x.fillStyle = '#050505'; x.fill(); glow(x, 22, -300, 70, '240,230,210', 0.35 * look); x.restore(); }
    x.restore();
    x.restore();
  }
  // long grey arm from (sx, sy) to the hand at (hx, hy); fingers curl on what they hold
  function arm(x, sx, sy, hx, hy, w = 20) {
    x.strokeStyle = '#050505'; x.lineWidth = w + 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo((sx + hx) / 2, Math.min(sy, hy) - 40, hx, hy); x.stroke();
    x.strokeStyle = GREY; x.lineWidth = w; x.stroke();
    for (let i = 0; i < 4; i++) { x.strokeStyle = GREY; x.lineWidth = 7; x.beginPath(); x.moveTo(hx - 12 + i * 8, hy); x.quadraticCurveTo(hx - 8 + i * 9, hy + 26, hx - 18 + i * 9, hy + 34); x.stroke(); }
  }
  function person(x, px, py, s, c, opts = {}) { drawCharacter(x, c, px, py, s, opts); }

  // the full room at one moment: o = { swing amount, wake, foot, look, mark, mummy talk, fall (drag 0..1), noCrone, empty, tired }
  function scene(x, t, o = {}) {
    const k = o.shake ?? shakeAt(t), b = bounce(t, 16 * k);
    const sw = (o.swing ?? 0.14) * Math.sin(2 * Math.PI * HZ * t - 0.6) * k;
    const fall = o.fall || 0;
    x.drawImage(room(), 0, 0);
    cavity(x);
    // the crouched woman and the jholi (left part of the cavity)
    if (!o.noCrone) crone(x, 250, FLOOR_Y - 10, 1.0, t, { look: o.look ?? 0.7, head: o.wake || 0, eyeX: o.eyeX });
    const rp = o.noJholi ? null : jholi(x, 330, 560, CAV_Y + 2, sw, { foot: o.foot ?? 0.35, t, wake: o.wake, empty: o.empty });
    if (!o.noCrone && !o.empty && rp) arm(x, 290, FLOOR_Y - 280, 350 + sw * 120, CAV_Y + 210);
    // your legs (right part); the right one shakes
    if (fall > 0) { // dragged feet first under the desk: you lie on the floor, head toward the light
      const hx = lerp(1180, 860, easeOut(fall)), hy = FLOOR_Y - 150;
      person(x, hx, hy, 0.75, me({ ...(o.me || {}), noArms: false }), { rot: Math.PI / 2 });
      rope(x, rp, [hx - 0.75 * 720, hy + 10], 0);
      // the chair on its back behind you
      x.save(); x.translate(1010, FLOOR_Y + 40); x.rotate(-1.35 * smooth(fall * 2)); rrect(x, -20, -430, 40, 430, 8); fillStroke(x, '#5a4a3a', OUT, 4); rrect(x, -120, -40, 240, 40, 8); fillStroke(x, '#6a5a48', OUT, 4); x.restore();
    } else {
      const ky = CAV_Y + 30;
      leg(x, 660, ky, 0, { side: -1 });
      const fx = 800, fy = FLOOR_Y - 40 + b * 0.25;
      leg(x, fx, ky, b, { side: 1, mark: o.mark });
      if (rp) rope(x, rp, [fx - 40, fy + 18], o.taut ? 0 : 50 * (0.5 + 0.5 * k) + (o.slack || 0));
    }
    // you, behind the desk (body hidden below the top)
    if (!o.noMe && fall <= 0) {
      x.save(); x.beginPath(); x.rect(-300, -300, W + 600, DESK_Y + 310); x.clip();
      person(x, 700, 460, 0.95, me(o.me || { eyes: { lookY: 0.4, lookX: -0.1, open: blink(t, 2) }, mouth: 'neutral', brows: 'neutral' }));
      x.restore();
    }
    laptopBack(x, 700);
    deskTop(x);
  }

  // the rule tag top-left with three progress dots
  function tag(ctx, n) {
    ctx.save(); ctx.globalAlpha = 0.92;
    rrect(ctx, 40, 150, 270, 86, 18); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
    ctx.font = `bold 40px ${FONT}`; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('3 नियम', 62, 193);
    for (let i = 0; i < 3; i++) { ellipse(ctx, 222 + i * 30, 193, 10, 10); ctx.fillStyle = i < n ? '#ff3b2f' : 'rgba(255,255,255,0.35)'; ctx.fill(); }
    ctx.restore();
  }
  const rules = (t) => (t >= st('l37') ? 3 : t >= st('l22') ? 2 : t >= st('l15') ? 1 : 0);
  const card = (ctx, env) => {
    for (const [id, n, text, keys] of [['l15', 1, 'अँगूठे पर लाल निशान दिखे, तो मेज़ के नीचे मत झाँकना', ['झाँकना']], ['l22', 2, 'मम्मी डाँटे, तब भी पैर धीरे रोकना', ['धीरे']], ['l37', 3, 'पैर अपने आप हिले, तो सोना मत', ['सोना']]])
      ruleCard(ctx, { t: env.t - st(id), n, text, keys, y: 420, dur: 2.0, canvas: ctx.canvas, title: n === 3 ? 'तीसरा नियम' : undefined });
    if (env.t >= st('l04')) tag(ctx, rules(env.t));
  };
  function hud(ctx, lines, x0, y0, a = 1, hi = -1) {
    ctx.save(); ctx.globalAlpha = a; ctx.font = `bold 46px ${FONT}`;
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 60;
    rrect(ctx, x0, y0, w, 30 + lines.length * 62, 14); ctx.fillStyle = 'rgba(10,12,16,0.72)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.stroke();
    ctx.textBaseline = 'middle'; lines.forEach((l, i) => { ctx.fillStyle = i === hi ? '#ff5a40' : '#fff'; ctx.fillText(l, x0 + 30, y0 + 46 + i * 62); });
    ctx.restore();
  }
  // big macro of the right foot with the rope from the big toe into the dark (S4, S5 lower half, S6)
  function footMacro(x, t, o = {}) {
    const k = o.shake ?? shakeAt(t), b = bounce(t, 34 * k);
    x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#7a6a58'], [0.55, '#887560'], [0.72, '#b49670'], [1, '#f2dfb8']]); x.fillRect(-300, -300, W + 600, H + 600);
    // floor tiles where the sun comes in
    x.strokeStyle = 'rgba(120,90,60,0.3)'; x.lineWidth = 4; for (let i = -4; i < 10; i++) { x.beginPath(); x.moveTo(i * 200, 1380); x.lineTo(i * 320 - 600, H + 300); x.stroke(); }
    // shin
    poly(x, [[560, -200], [860, -200], [840, 1060 + b], [600, 1060 + b]]); fillStroke(x, PANT, OUT, 7);
    rrect(x, 590, 1020 + b, 260, 70, 14); fillStroke(x, PANT, OUT, 6);
    const toe = foot(x, 720, 1330 + b * 0.3, 1, { s: 2.6, mark: o.mark });
    if (o.ropeTo) rope(x, o.ropeTo, toe, o.slack ?? 80, 7);
    return toe;
  }

  const shots = [
    { // S1 bright desk, the foot shaking under it (hook + cover frame)
      grade: ['#ffd8a0', 0.05], vig: 0.55,
      draw(ctx, env) {
        composeLayers(ctx, [{ z: 1, draw: (x) => scene(x, env.t, { noCrone: true, noJholi: true }) }], cam(env, 1.02, 1.08, 0, 0, 0, 30), env.t);
        sun(ctx, env); card(ctx, env);
      },
    },
    { // S2 "3 नियम" + push toward the shadow under the table
      grade: ['#ffd8a0', 0.05], vig: 0.62,
      draw(ctx, env) {
        composeLayers(ctx, [{ z: 1, draw: (x) => scene(x, env.t, { noCrone: true, noJholi: true }) }], cam(env, 1.04, 1.28, 0, -150, 0, 240), env.t);
        sun(ctx, env); card(ctx, env);
      },
    },
    { // S3 under the table: someone crouched in the dark, one eye catching the light
      grade: ['#ffd0a0', 0.05], vig: 0.7,
      draw(ctx, env) {
        const eye = smooth((env.t - st('l08')) / 0.6);
        composeLayers(ctx, [{ z: 1, draw: (x) => scene(x, env.t, { look: eye, foot: 0.2, eyeX: 1 }) }], cam(env, 1.45, 1.65, -230, -260, 190, 210), env.t);
        sun(ctx, env, 1200); card(ctx, env);
      },
    },
    { // S4 macro: the rope from your big toe into the dark, where two grey hands rock the jholi in time (4.2 Hz HUD)
      grade: ['#ffd0a0', 0.04], vig: 0.7,
      draw(ctx, env) {
        const k = shakeAt(env.t), sw = 0.16 * Math.sin(2 * Math.PI * HZ * env.t - 0.6) * k;
        const tie = smooth((env.t - word('l11', 2)) / 0.5);
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          const toe = footMacro(x, env.t, { shake: k });
          // the jholi and the hands up-left in the dark
          x.save(); x.translate(60, 380); x.scale(1.7, 1.7);
          const rp = jholi(x, 120, 420, 120, sw, { foot: 0.3, t: env.t });
          x.restore();
          arm(x, -60, 1100, 60 + 1.7 * (160 + sw * 150), 380 + 1.7 * 330, 34); arm(x, -40, 1200, 60 + 1.7 * (230 + sw * 150), 380 + 1.7 * 350, 34);
          rope(x, [rp[0] * 1.7 + 60, rp[1] * 1.7 + 380], toe, 90, 7 * (0.4 + 0.6 * tie) + 0.1);
        } }], cam(env, 1.0, 1.1, 0, -30, 0, -40), env.t);
        if (env.t >= st('l12')) hud(ctx, ['PAIR:  4.2 Hz', 'JHOLI: 4.2 Hz'], 560, 300, smooth((env.t - st('l12')) / 0.3));
        card(ctx, env);
      },
    },
    { // S5 "हर क्लास, हर रील": top half cycles class / reels in bed / dinner, bottom half the same shaking foot and rope
      grade: ['#ffd8a0', 0.04], vig: 0.6,
      draw(ctx, env) {
        const i = Math.floor((env.t - st('l14')) / 0.45) % 3;
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          x.save(); x.translate(0, 560); footMacro(x, env.t, { ropeTo: [-200, 700], slack: 40 }); x.restore();
          x.save(); x.beginPath(); x.rect(-300, -300, W + 600, 1080); x.clip();
          if (i === 0) { // online class grid
            x.fillStyle = '#20242c'; x.fillRect(-300, -300, W + 600, 1100);
            for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { rrect(x, 70 + c * 320, 120 + r * 240, 300, 220, 10); x.fillStyle = '#3a4252'; x.fill(); x.save(); x.translate(220 + c * 320, 215 + r * 240); x.scale(0.28, 0.28); drawHead(x, me({ hair: ['short', 'open_long', 'curly'][(r + c) % 3], clothes: '#4a6a9a', eyes: { lookY: 0.3, open: blink(env.t, r * 3 + c) } })); x.restore(); }
          } else if (i === 1) { // lying in bed with a reel
            x.fillStyle = '#c8d8ec'; x.fillRect(-300, -300, W + 600, 1100); rrect(x, 60, 520, 960, 300, 30); x.fillStyle = '#f0f0f6'; x.fill();
            x.save(); x.translate(380, 470); x.rotate(-1.4); x.scale(0.9, 0.9); drawHead(x, me({ eyes: { lookX: 0.8 } })); x.restore();
            rrect(x, 560, 230, 200, 360, 26); fillStroke(x, '#101216', OUT, 5); x.fillStyle = '#e0503a'; x.fillRect(578, 260, 164, 300);
          } else { // dinner
            x.fillStyle = '#f2dcb8'; x.fillRect(-300, -300, W + 600, 1100); ellipse(x, 540, 640, 380, 120); fillStroke(x, '#e8e8ec', OUT, 6);
            for (const [dx, c] of [[-170, '#e0a020'], [0, '#a04020'], [170, '#f4f0e0']]) { ellipse(x, 540 + dx, 620, 80, 34); fillStroke(x, c, OUT, 4); }
            for (let j = 0; j < 3; j++) { ellipse(x, 300 + j * 30, 600 - j * 8, 70, 22); fillStroke(x, '#e8c080', OUT, 3); }
          }
          x.restore();
          x.fillStyle = '#000'; x.fillRect(-300, 780, W + 600, 10);
        } }], cam(env, 1.0, 1.04), env.t);
        sun(ctx, env); card(ctx, env);
      },
    },
    { // S6 rule 1: the red groove round your big toe; then you bend and look under the table
      grade: ['#ffd8a0', 0.04], vig: 0.66,
      draw(ctx, env) {
        const mark = smooth((env.t - st('l16')) / 0.8), bend = smooth((env.t - word('l19', 1)) / 0.7);
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          if (env.t < st('l18')) { footMacro(x, env.t, { mark, ropeTo: [-200, 500], slack: 60 }); return; }
          scene(x, env.t, { mark: 1, look: 0, foot: 0.3, me: { eyes: { lookY: 0.9, lookX: -0.4, open: 1, size: 1.1 }, brows: 'worried', mouth: 'round', headY: bend * 60, headRot: -0.25 * bend } });
        } }], env.t < st('l18') ? cam(env, 1.15, 1.35, 0, -40, -120, -200) : cam(env, 1.06, 1.22, 0, 60, 0, 200), env.t);
        sun(ctx, env); card(ctx, env);
      },
    },
    { // S7 POV under the table: the jholi up close, the long shape inside, a grey adult foot hanging out
      grade: ['#ffc890', 0.05], vig: 0.78, flash: '#fff4e0',
      draw(ctx, env) {
        const sw = 0.14 * Math.sin(2 * Math.PI * HZ * env.t - 0.6);
        const ft = smooth((env.t - st('l21')) / 0.5);
        composeLayers(ctx, [
          { z: 2.0, blur: 8, draw: (x) => { x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#7a6a58'], [0.7, '#887560'], [1, '#b49670']]); x.fillRect(-300, -300, W + 600, H + 600); x.fillStyle = '#e8d2aa'; x.fillRect(-300, 1640, W + 600, 600); } },
          { z: 1, draw: (x) => { x.save(); x.translate(-200, -2330); x.scale(2.6, 2.6); jholi(x, 330, 560, CAV_Y + 2, sw, { foot: 0.45 + 0.55 * ft, t: env.t }); x.restore(); } },
        ], cam(env, 1.0, 1.14, 0, -40, 0, 40), env.t);
        glow(ctx, 330, 980, 420, '255,220,170', 0.08); card(ctx, env);
      },
    },
    { // S8 rule 2; Mummy at the door scolds; your foot stops dead
      grade: ['#ffd8a0', 0.05], vig: 0.6,
      draw(ctx, env) {
        const m = say('l25', env.t), stop = env.t >= st('l26') + 0.35;
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          scene(x, env.t, { look: 0.25, foot: 0.3, me: { eyes: { lookX: -0.7, lookY: -0.1, open: 1 }, brows: stop ? 'raised' : 'neutral', mouth: stop ? 'worried' : 'neutral' } });
          // Mummy in the doorway on the left wall
          rrect(x, 30, 60, 300, 900, 6); x.fillStyle = '#d8c09a'; x.fill(); x.lineWidth = 14; x.strokeStyle = '#8a5a32'; x.stroke();
          person(x, 180, 300, 0.95, mummy({ mouth: m > 0.05 ? 'talk' : 'frown', mouthOpen: m * 0.7, eyes: { lookX: 0.8, open: blink(env.t, 4) } }));
          x.fillStyle = 'rgba(255,240,210,0.2)'; x.fillRect(30, 60, 300, 900);
          deskTop(x, { books: false });
        } }], cam(env, 1.0, 1.06, 0, -20, 0, 0), env.t);
        sun(ctx, env); card(ctx, env);
      },
    },
    { // S9 hard moment: the jholi stops, a wet cry, the rope snaps tight; the chair goes back and you're dragged half under
      grade: ['#ffb080', 0.06], vig: 0.7,
      draw(ctx, env) {
        const cry = smooth((env.t - st('l28')) / 0.4), pull = smooth((env.t - st('l29')) / 0.9), nails = env.t >= st('l32');
        if (nails) { // close: your fingernails scraping the bright floor, the dark under the table pulling
          const k = clamp((env.t - st('l32')) / Math.max(0.6, en('l32') - st('l32')));
          composeLayers(ctx, [{ z: 1, draw: (x) => {
            x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#6e604f'], [0.32, '#7a6a56'], [0.45, '#b89a70'], [1, '#ead4ae']]); x.fillRect(-300, -300, W + 600, H + 600);
            x.strokeStyle = 'rgba(120,90,60,0.3)'; x.lineWidth = 4; for (let i = -4; i < 10; i++) { x.beginPath(); x.moveTo(i * 200, 860); x.lineTo(i * 320 - 600, H + 300); x.stroke(); }
            for (const [hx, sd] of [[340, -1], [740, 1]]) {
              const y = lerp(1500, 900, easeOut(k)) + sd * 20;
              x.strokeStyle = 'rgba(120,60,40,0.55)'; x.lineWidth = 5; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(hx - 50 + i * 26, y - 90); x.lineTo(hx - 50 + i * 26, 1700); x.stroke(); }
              x.save(); x.translate(hx, y); x.rotate(Math.PI + sd * 0.1); drawHand(x, 0, 0, 1.6, { pose: 'open' }); x.restore();
              poly(x, [[hx - 70, y - 150], [hx + 70, y - 150], [hx + 60, y - 700], [hx - 60, y - 700]]); fillStroke(x, TEE, OUT, 6);
            }
          } }], cam(env, 1.02, 1.12, 0, 0, 0, -60), env.t);
          card(ctx, env); return;
        }
        const face = env.t >= st('l28') && env.t < st('l29');
        const shake = pull > 0 && pull < 1 ? Math.sin(env.t * 60) * 12 : 0;
        const meO = { eyes: { lookY: 0.6, lookX: -0.3, open: 1, size: 1.25 }, brows: 'worried', mouth: pull > 0.02 ? 'scream' : cry > 0.1 ? 'round' : 'worried', sweat: [[60, -40, 1]] };
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          scene(x, env.t, { look: 0.4 + 0.6 * cry, foot: 0.6 + 0.4 * cry, wake: cry, fall: pull, taut: pull > 0, shake: env.t < st('l27') ? shakeAt(env.t) : 0, me: meO });
        } }], face ? { x: 160, y: -420, zoom: lerp(1.9, 2.1, clamp((env.t - st('l28')) / 2)), shakeX: env.shakeX, shakeY: env.shakeY }
          : { x: shake, y: lerp(0, 200, pull), zoom: lerp(1.04, 1.3, pull), shakeX: env.shakeX, shakeY: env.shakeY }, env.t);
        sun(ctx, env); card(ctx, env);
      },
    },
    { // S10 twist: the jholi swinging empty under the table, the rope slack on the floor
      grade: ['#ff9a70', 0.08], vig: 0.74,
      draw(ctx, env) {
        const sw = 0.2 * Math.sin(env.t * 2.4) * Math.exp(-(env.t - st('l33')) * 0.12);
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          x.drawImage(room(), 0, 0); cavity(x);
          const rp = jholi(x, 330, 560, CAV_Y + 2, sw, { empty: true });
          rope(x, rp, [720, FLOOR_Y + 30], 30);
          x.strokeStyle = 'rgba(120,60,40,0.5)'; x.lineWidth = 5; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(700 + i * 26, FLOOR_Y + 260); x.lineTo(560 + i * 20, FLOOR_Y - 10); x.stroke(); }
          x.save(); x.translate(860, 1500); x.rotate(-1.4); rrect(x, -20, -420, 40, 420, 8); fillStroke(x, '#5a4a3a', OUT, 4); x.restore();
          laptopBack(x, 700); deskTop(x);
        } }], cam(env, 1.3, 1.45, 120, 80, 280, 300), env.t);
        sun(ctx, env); card(ctx, env);
      },
    },
    { // S11 rule 3: your leg shakes by itself, a cold grey hand on your knee, your eyelids heavy
      grade: ['#ffd0a0', 0.05], vig: 0.66,
      draw(ctx, env) {
        const sleepy = smooth((env.t - st('l41')) / 1.6), hand = smooth((env.t - st('l40')) / 0.8);
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          scene(x, env.t, { look: 0.6, foot: 0.5, me: { eyes: { lids: 0.35 + 0.55 * sleepy, lookY: 0.5, open: 1 - 0.2 * sleepy }, brows: 'worried', mouth: 'neutral', headRot: 0.12 * sleepy, headY: 30 * sleepy } });
          // the open textbook on the desk
          poly(x, [[420, DESK_Y + 4], [470, DESK_Y - 60], [930, DESK_Y - 60], [980, DESK_Y + 4]]); fillStroke(x, '#f6f2e6', OUT, 4);
          x.fillStyle = 'rgba(40,40,60,0.3)'; for (let r = 0; r < 4; r++) { x.fillRect(500, DESK_Y - 48 + r * 12, 170, 5); x.fillRect(730, DESK_Y - 48 + r * 12, 170, 5); }
          if (hand > 0) { x.save(); x.globalAlpha = hand; arm(x, 300, FLOOR_Y - 300, lerp(500, 770, hand), CAV_Y + 60, 22); x.restore(); }
        } }], cam(env, 1.06, 1.3, 0, 120, 0, 180), env.t);
        sun(ctx, env); card(ctx, env);
      },
    },
    { // S12 back to you: a viewer's foot shaking under a table while the phone plays this reel; one creak from under it
      grade: ['#fff0d8', 0.03], vig: 0.6,
      draw(ctx, env) {
        const k = 1;
        composeLayers(ctx, [{ z: 1, draw: (x) => {
          x.fillStyle = linear(x, 0, 0, 0, H, [[0, '#dfe9f2'], [0.5, '#cfdce8']]); x.fillRect(-300, -300, W + 600, H + 600);
          x.fillStyle = '#e9e0d0'; x.fillRect(-300, 1500, W + 600, 700);
          x.fillStyle = linear(x, 0, 1000, 0, 1540, [[0, '#6e604f'], [1, '#8e7a60']]); x.fillRect(80, 1000, 920, 540);
          rrect(x, 30, 950, 1020, 56, 8); fillStroke(x, '#f4f4f4', OUT, 5); for (const lx of [50, 990]) { x.fillStyle = '#9aa2aa'; x.fillRect(lx, 1006, 30, 520); }
          // the phone on the table playing this reel (a tiny desk and a dark gap)
          x.save(); x.translate(560, 720); x.rotate(-0.12); rrect(x, -120, -220, 240, 430, 28); fillStroke(x, '#111', OUT, 5);
          x.fillStyle = '#f4e2c2'; x.fillRect(-104, -196, 208, 380); x.fillStyle = '#b9824e'; x.fillRect(-104, -30, 208, 14); x.fillStyle = '#050505'; x.fillRect(-96, -16, 192, 90);
          x.fillStyle = '#e04a30'; x.fillRect(-104, 172, 208 * clamp(env.t / (END + 1)), 8); x.restore();
          const b = bounce(env.t, 18 * k);
          leg(x, 470, 1040, 0, { side: -1, pant: '#5a5a62' }); leg(x, 640, 1040, b, { side: 1, pant: '#5a5a62' });
          // something in the dark under it: just the gleam of a rope at the toe at the very end
          const g = smooth((env.t - st('l44')) / 1.2);
          if (g > 0) { x.save(); x.globalAlpha = g; rope(x, [260, 1100], [600, FLOOR_Y - 22 + b * 0.25], 70); x.restore(); }
        } }], cam(env, 1.0, 1.12, 0, 0, 0, 80), env.t);
        card(ctx, env);
      },
    },
    { // S13 black
      grade: ['#000000', 0], vig: 0,
      draw(ctx) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); },
    },
  ];

  const SPEC = { duration: END + 3.6, shots, capY: 880, keywords: {}, hits: [] };
  return SPEC;
}
