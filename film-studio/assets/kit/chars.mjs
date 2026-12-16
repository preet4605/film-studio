// Kispe-look 2D cartoon characters. Head centre at (0,0), head ~ 190 px wide at scale 1.
import { ellipse, fillStroke, rrect, poly, radial, linear, mulberry32, noise1 } from './core.mjs';

// ---- life: idle breathing, head sway, eye darts, auto blinks, recoil on scare hits ----
// film.mjs sets globalThis.__life = { t, hit }. A character opts down with c.life (0 = dead still).
export function seedOf(c) { const k = `${c.clothes}|${c.hair}|${c.skin}|${c.type}`; let h = 7; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h / 97; }
export function lifeOf(c) {
  const L = globalThis.__life; const a = c.life ?? 1;
  if (!L || !a) return null;
  return { a, t: L.t, hit: L.hit || 0, s: seedOf(c) };
}
export function autoBlink(t, s) { const every = 3.1 + (s % 1.7); const ph = (t + s * 1.37) % every; return ph < 0.13 ? Math.abs(ph - 0.065) / 0.065 : 1; }

const OUT = '#2a1810';
const LW = 5;

// ---- whole bodies (Love, Dec 16: "many places characters body is Missing") ----
// Every reel up to Dec 16 built shots from a lone drawHead (a face on a pillow or a slab), a lone drawHand (a mitten with no
// arm) or a drawCharacter whose torso stopped at local y 720, mid-frame, because drawBody had no legs. Now: drawBody draws
// legs and feet (c.legs === false to leave them off), drawArm draws a sleeve from a shoulder or the frame edge to the hand,
// drawSleeper draws a body under a blanket. While globalThis.__charAudit is an array (render.mjs --chars), every lone head,
// lone hand and body that ends mid-frame is logged with its place on the canvas; the ship gate fails the ones the plan's
// `crops` doesn't declare.
let WHOLE = 0;
export function charAudit(ctx, kind, c, lx = 0, ly = 0, extra = {}) {
  const A = globalThis.__charAudit; if (!Array.isArray(A)) return;
  const m = ctx.getTransform(); const X = m.a * lx + m.c * ly + m.e, Y = m.b * lx + m.d * ly + m.f;
  const W = (ctx.canvas && ctx.canvas.width) || 1080, H = (ctx.canvas && ctx.canvas.height) || 1920;
  const who = c ? (c.name || c.role || [c.hair, c.clothes, c.skin, c.type].filter(Boolean).join('/') || 'person') : '';
  A.push({ kind, who, x: Math.round(X), y: Math.round(Y), s: +Math.hypot(m.a, m.b).toFixed(3), W, H, inFrame: X > -40 && X < W + 40 && Y > -40 && Y < H + 40, ...extra });
}

export const SKIN = { brown: '#c48a5a', light: '#d9a477', old: '#c99a72', pale: '#b9b3ad', dead: '#a9a39a' };

export function eye(ctx, x, y, e, side) {
  const rx = 30 * (e.size || 1), ry = 35 * (e.size || 1);
  const open = e.open ?? 1;
  if (e.mode === 'closed' || open < 0.08) {
    ctx.beginPath();
    ctx.moveTo(x - rx, y + 2); ctx.quadraticCurveTo(x, y + 14, x + rx, y + 2);
    fillStroke(ctx, null, OUT, LW);
    // lashes for closed eyes (subtle)
    return;
  }
  ctx.save();
  ellipse(ctx, x, y, rx, ry * open);
  ctx.fillStyle = e.sclera || '#fbf7f0'; ctx.fill();
  ctx.clip();
  const ir = (e.iris ?? 17) * (e.size || 1);
  const lx = x + (e.lookX || 0) * rx * 0.45, ly = y + (e.lookY || 0) * ry * 0.4;
  ellipse(ctx, lx, ly, ir, ir); ctx.fillStyle = e.irisColor || '#7a4a22'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#3a2210'; ctx.stroke();
  ellipse(ctx, lx, ly, ir * 0.55, ir * 0.55); ctx.fillStyle = e.pupilColor || '#140b06'; ctx.fill();
  if (e.glowPupil) { ctx.fillStyle = e.glowPupil; ellipse(ctx, lx, ly, ir * 0.35, ir * 0.35); ctx.fill(); }
  ellipse(ctx, lx - ir * 0.35, ly - ir * 0.4, ir * 0.3, ir * 0.3); ctx.fillStyle = '#fff'; ctx.fill();
  ellipse(ctx, lx + ir * 0.35, ly + ir * 0.3, ir * 0.13, ir * 0.13); ctx.fill();
  // upper lid shade
  ctx.fillStyle = 'rgba(120,70,40,0.18)'; ctx.fillRect(x - rx, y - ry * open, rx * 2, ry * 0.35);
  ctx.restore();
  ellipse(ctx, x, y, rx, ry * open); fillStroke(ctx, null, OUT, LW);
  if (e.lids && e.lids > 0) { // heavy lids (old / sinister)
    ctx.save(); ellipse(ctx, x, y, rx, ry * open); ctx.clip();
    ctx.fillStyle = e.lidColor || '#a86f45'; ctx.fillRect(x - rx - 2, y - ry - 2, rx * 2 + 4, ry * 2 * e.lids);
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(x - rx, y - ry + ry * 2 * e.lids); ctx.lineTo(x + rx, y - ry + ry * 2 * e.lids);
    fillStroke(ctx, null, OUT, 4);
  }
}

export function brow(ctx, x, y, kind, side, color = OUT, thick = 7) {
  ctx.beginPath();
  const s = side; // -1 left, 1 right
  if (kind === 'worried') { ctx.moveTo(x - 24 * s, y - 16); ctx.quadraticCurveTo(x, y - 14, x + 22 * s, y + 2); }
  else if (kind === 'angry') { ctx.moveTo(x - 24 * s, y + 6); ctx.quadraticCurveTo(x, y - 6, x + 22 * s, y - 12); }
  else if (kind === 'raised') { ctx.moveTo(x - 24, y - 6); ctx.quadraticCurveTo(x, y - 26, x + 24, y - 6); }
  else { ctx.moveTo(x - 24, y - 4); ctx.quadraticCurveTo(x, y - 14, x + 24, y - 4); }
  ctx.lineWidth = thick; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.stroke();
}

export function mouth(ctx, c) {
  const k = c.mouth || 'neutral', open = c.mouthOpen ?? 0.5, y = 58, x = 2;
  ctx.save();
  if (k === 'smile') { ctx.beginPath(); ctx.moveTo(x - 26, y - 4); ctx.quadraticCurveTo(x, y + 16, x + 26, y - 4); fillStroke(ctx, null, OUT, LW); }
  else if (k === 'neutral') { ctx.beginPath(); ctx.moveTo(x - 18, y + 2); ctx.quadraticCurveTo(x, y + 6, x + 18, y + 2); fillStroke(ctx, null, OUT, LW); }
  else if (k === 'frown') { ctx.beginPath(); ctx.moveTo(x - 20, y + 8); ctx.quadraticCurveTo(x, y - 4, x + 20, y + 8); fillStroke(ctx, null, OUT, LW); }
  else if (k === 'talk' || k === 'open' || k === 'scream') {
    const w = k === 'scream' ? 26 : 24, h = (k === 'scream' ? 40 : 10 + 22 * open);
    ctx.beginPath();
    if (k === 'scream') ellipse(ctx, x, y + 14, w, h);
    else { ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y - 4, x + w, y); ctx.quadraticCurveTo(x + w * 0.6, y + h, x, y + h); ctx.quadraticCurveTo(x - w * 0.6, y + h, x - w, y); }
    ctx.fillStyle = '#5a1c14'; ctx.fill();
    ctx.save(); ctx.clip();
    ellipse(ctx, x + 4, y + h * 0.95, w * 0.7, h * 0.45); ctx.fillStyle = '#d0605a'; ctx.fill();
    ctx.fillStyle = '#f4efe6'; ctx.fillRect(x - w, y - 6, w * 2, 7); // teeth
    ctx.restore();
    fillStroke(ctx, null, OUT, LW);
  } else if (k === 'grin') { // sinister wide
    ctx.beginPath(); ctx.moveTo(x - 46, y - 10); ctx.quadraticCurveTo(x, y + 34, x + 46, y - 10); ctx.quadraticCurveTo(x, y + 10, x - 46, y - 10);
    ctx.fillStyle = '#1a0a08'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#ece6da';
    for (let i = -5; i <= 5; i++) { poly(ctx, [[x + i * 8 - 4, y - 6], [x + i * 8 + 4, y - 6], [x + i * 8, y + 6]]); ctx.fill(); }
    ctx.restore(); fillStroke(ctx, null, OUT, 4);
  }
  ctx.restore();
}

export function hairBack(ctx, c) {
  const col = c.hairColor || '#1d120c';
  if (c.hair === 'braid' || c.hair === 'open_long') {
    ctx.beginPath(); ctx.moveTo(-100, -30); ctx.quadraticCurveTo(-130, 140, -110, 300); ctx.lineTo(110, 300); ctx.quadraticCurveTo(130, 140, 100, -30); ctx.closePath();
    if (c.hair === 'open_long') fillStroke(ctx, col, OUT, LW);
  }
  if (c.hair === 'bun_white') { ellipse(ctx, 0, -108, 58, 44); fillStroke(ctx, c.hairColor || '#d9d6d0', OUT, LW); }
}

export function hairFront(ctx, c) {
  const col = c.hairColor || '#1d120c';
  const hl = 'rgba(255,255,255,0.18)';
  if (c.hair === 'short') {
    ctx.beginPath(); ctx.moveTo(-96, -10); ctx.quadraticCurveTo(-104, -120, -10, -118); ctx.quadraticCurveTo(90, -122, 98, -12);
    ctx.quadraticCurveTo(80, -70, 20, -78); ctx.quadraticCurveTo(-20, -60, -60, -74); ctx.quadraticCurveTo(-88, -50, -96, -10); ctx.closePath();
    fillStroke(ctx, col, OUT, LW);
    ctx.beginPath(); ctx.moveTo(-40, -104); ctx.quadraticCurveTo(0, -112, 40, -102); ctx.lineWidth = 6; ctx.strokeStyle = hl; ctx.stroke();
  } else if (c.hair === 'curly') {
    const r = mulberry32(5);
    for (let i = 0; i < 26; i++) { const a = Math.PI * (1.02 + i / 26 * 0.96); const rr = 100 + r() * 14; ellipse(ctx, Math.cos(a) * rr, Math.sin(a) * rr * 1.05 - 14, 34, 32); fillStroke(ctx, col, OUT, 4); }
    ellipse(ctx, 0, -86, 92, 46); ctx.fillStyle = col; ctx.fill();
  } else if (c.hair === 'bald_white') {
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 92, -40); ctx.quadraticCurveTo(s * 116, -10, s * 98, 40); ctx.quadraticCurveTo(s * 86, 0, s * 80, -30); ctx.closePath(); fillStroke(ctx, c.hairColor || '#e8e4dc', OUT, 4); }
    ctx.beginPath(); ctx.moveTo(-50, -92); ctx.quadraticCurveTo(-10, -104, 30, -96); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.stroke();
  } else if (c.hair === 'shaved') { // freshly shaved scalp: grey-blue shadow + stubble + nicks
    ctx.save();
    ctx.beginPath(); ctx.moveTo(-98, 10); ctx.quadraticCurveTo(-110, -118, 0, -120); ctx.quadraticCurveTo(110, -118, 98, 10);
    ctx.quadraticCurveTo(86, -60, 4, -70); ctx.quadraticCurveTo(-86, -60, -98, 10); ctx.closePath();
    ctx.fillStyle = 'rgba(70,80,95,0.45)'; ctx.fill(); ctx.clip();
    const r = mulberry32(91); ctx.fillStyle = 'rgba(25,20,22,0.55)';
    for (let i = 0; i < 420; i++) ctx.fillRect((r() - 0.5) * 210, -125 + r() * 130, 2.5, 2.5);
    ctx.restore();
    ctx.strokeStyle = 'rgba(150,40,40,0.75)'; ctx.lineWidth = 3;
    for (const [x, y, l] of [[-40, -96, 22], [30, -84, 16], [62, -50, 12]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y + l * 0.3); ctx.stroke(); }
  } else if (c.hair === 'bun_white' || c.hair === 'braid' || c.hair === 'open_long') {
    const col2 = c.hair === 'bun_white' ? (c.hairColor || '#d9d6d0') : col;
    ctx.beginPath(); ctx.moveTo(-98, 10); ctx.quadraticCurveTo(-110, -118, 0, -120); ctx.quadraticCurveTo(110, -118, 98, 10);
    ctx.quadraticCurveTo(86, -60, 4, -70); ctx.quadraticCurveTo(-86, -60, -98, 10); ctx.closePath();
    fillStroke(ctx, col2, OUT, LW);
    ctx.beginPath(); ctx.moveTo(4, -118); ctx.lineTo(4, -72); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.stroke(); // parting
    if (c.sindoor) { ctx.beginPath(); ctx.moveTo(4, -116); ctx.lineTo(4, -74); ctx.lineWidth = 6; ctx.strokeStyle = '#d0141a'; ctx.stroke(); }
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 20, -110); ctx.quadraticCurveTo(s * 70, -100, s * 86, -40); ctx.lineWidth = 4; ctx.strokeStyle = hl; ctx.stroke(); }
  }
  if (c.dupatta) { // head covering (ghunghat edge)
    ctx.beginPath(); ctx.moveTo(-118, 60); ctx.quadraticCurveTo(-130, -140, 0, -138); ctx.quadraticCurveTo(130, -140, 118, 60); ctx.quadraticCurveTo(110, -100, 0, -104); ctx.quadraticCurveTo(-110, -100, -118, 60); ctx.closePath();
    fillStroke(ctx, c.dupatta, OUT, LW);
    ctx.beginPath(); ctx.moveTo(-104, -40); ctx.quadraticCurveTo(0, -150, 104, -40); ctx.lineWidth = 6; ctx.strokeStyle = c.dupattaBorder || '#e0b040'; ctx.stroke();
  }
}

export function drawHead(ctx, c) {
  if (!WHOLE && !c.__inLife) charAudit(ctx, 'lone-head', c);
  const lf = lifeOf(c);
  if (lf && !c.__inLife) {
    const { a, t, hit, s } = lf;
    const e0 = c.eyes || {};
    const e = { ...e0 };
    if (e.open === undefined && e.mode !== 'closed' && !e.fixed) e.open = autoBlink(t, s);
    if (!e.fixed && e.mode !== 'closed') { // darting eyes: hold, then snap to a new spot
      const k = Math.floor(t * 0.75 + s); const f = Math.min(1, ((t * 0.75 + s) % 1) * 8);
      const nx = (j) => noise1(j * 3.1, Math.round(s * 10)) * 0.22, ny = (j) => noise1(j * 2.3, Math.round(s * 10) + 4) * 0.12;
      e.lookX = (e.lookX || 0) + a * (nx(k - 1) + (nx(k) - nx(k - 1)) * f);
      e.lookY = (e.lookY || 0) + a * (ny(k - 1) + (ny(k) - ny(k - 1)) * f);
      if (hit > 0.05) e.size = (e.size || 1) * (1 + 0.07 * hit * a);
    }
    ctx.save();
    const breath = Math.sin(t * 1.75 + s);
    ctx.translate(noise1(t * 0.35, Math.round(s * 7)) * 5 * a, breath * 2.5 * a - 10 * hit * a);
    ctx.rotate(a * (0.032 * noise1(t * 0.45, Math.round(s * 13)) + 0.012 * Math.sin(t * 0.9 + s)) - 0.05 * hit * a);
    drawHead(ctx, { ...c, eyes: e, __inLife: true });
    ctx.restore();
    return;
  }
  const skin = c.skin || SKIN.brown;
  if (c.latherOnly) { // just the shaving foam, floating where a face should be
    ctx.save();
    ctx.beginPath(); ctx.moveTo(0, -112);
    ctx.bezierCurveTo(70, -112, 100, -60, 98, 10); ctx.bezierCurveTo(96, 80, 56, 118, 0, 120);
    ctx.bezierCurveTo(-56, 118, -96, 80, -98, 10); ctx.bezierCurveTo(-100, -60, -70, -112, 0, -112); ctx.closePath(); ctx.clip();
    const r = mulberry32(31); ctx.fillStyle = '#f5f4f0';
    for (let i = 0; i < 40; i++) { const a = r() * Math.PI, rr = 40 + r() * 70; const x = Math.cos(a) * rr * 1.1, y = 40 + Math.sin(a) * rr * 0.75; ellipse(ctx, x, y, 18 + r() * 14, 14 + r() * 10); ctx.fill(); }
    ctx.fillStyle = 'rgba(160,170,190,0.35)'; for (let i = 0; i < 12; i++) { const x = (r() - 0.5) * 180, y = 50 + r() * 60; ellipse(ctx, x, y, 6, 4); ctx.fill(); }
    ctx.restore();
    // the foam's own edge, so the jaw shape reads
    ctx.beginPath(); ctx.moveTo(-98, 14); ctx.bezierCurveTo(-96, 80, -56, 118, 0, 120); ctx.bezierCurveTo(56, 118, 96, 80, 98, 14);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(120,130,150,0.6)'; ctx.stroke();
    return;
  }
  hairBack(ctx, c);
  // ears
  for (const s of [-1, 1]) { ellipse(ctx, s * 94, 8, 16, 24); fillStroke(ctx, skin, OUT, LW); }
  // head
  ctx.beginPath(); ctx.moveTo(0, -112);
  ctx.bezierCurveTo(70, -112, 100, -60, 98, 10); ctx.bezierCurveTo(96, 80, 56, 118, 0, 120);
  ctx.bezierCurveTo(-56, 118, -96, 80, -98, 10); ctx.bezierCurveTo(-100, -60, -70, -112, 0, -112); ctx.closePath();
  fillStroke(ctx, skin, OUT, LW);
  // face shading (light side opposite c.lightDir)
  ctx.save(); ctx.clip();
  const ld = c.lightDir ?? -1;
  ctx.fillStyle = linear(ctx, -100 * ld, 0, 100 * ld, 0, [[0, 'rgba(255,230,190,0.18)'], [0.55, 'rgba(0,0,0,0)'], [1, 'rgba(60,20,10,0.28)']]);
  ctx.fillRect(-110, -130, 220, 260);
  if (c.beard) { // short white beard; halfShaved keeps only the right half (viewer's right)
    ctx.save();
    if (c.halfShaved) { ctx.beginPath(); ctx.rect(2, -200, 300, 400); ctx.clip(); }
    ctx.beginPath(); ctx.moveTo(-104, 0); ctx.quadraticCurveTo(-70, 52, -34, 44); ctx.quadraticCurveTo(0, 36, 34, 44); ctx.quadraticCurveTo(70, 52, 104, 0); ctx.lineTo(104, 150); ctx.lineTo(-104, 150); ctx.closePath();
    ctx.fillStyle = c.beard; ctx.fill();
    const rb = mulberry32(55); ctx.strokeStyle = 'rgba(120,110,100,0.45)'; ctx.lineWidth = 2;
    for (let i = 0; i < 70; i++) { const x = (rb() - 0.5) * 200, y = 50 + rb() * 70; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rb() - 0.5) * 6, y + 9); ctx.stroke(); }
    ctx.restore();
    if (c.halfShaved) { // raw shaved skin side + razor nick line
      ctx.fillStyle = 'rgba(255,190,170,0.18)'; ctx.fillRect(-104, 40, 104, 110);
      ctx.beginPath(); ctx.moveTo(2, 30); ctx.lineTo(2, 130); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(90,60,50,0.5)'; ctx.stroke();
    }
  }
  if (c.lather) { // shaving foam on lower face; halfShaved clears left cheek
    ctx.fillStyle = '#f5f4f0';
    const r = mulberry32(31);
    for (let i = 0; i < 40; i++) { const a = r() * Math.PI, rr = 40 + r() * 70; const x = Math.cos(a) * rr * 1.1, y = 40 + Math.sin(a) * rr * 0.75; if (c.halfShaved && x < 0) continue; ellipse(ctx, x, y, 18 + r() * 14, 14 + r() * 10); ctx.fill(); }
    ctx.fillStyle = 'rgba(160,170,190,0.35)'; for (let i = 0; i < 12; i++) { const x = (r() - 0.5) * 180, y = 50 + r() * 60; if (c.halfShaved && x < 0) continue; ellipse(ctx, x, y, 6, 4); ctx.fill(); }
  }
  if (c.stubble) { // white stubble dots
    const r = mulberry32(77); ctx.fillStyle = c.stubble;
    for (let i = 0; i < 320; i++) { const a = r() * Math.PI, rr = 50 + r() * 64; const x = Math.cos(a) * rr * 1.05, y = 46 + Math.sin(a) * rr * 0.7; if (c.halfShaved && x < 0) continue; if (c.lather && !(c.halfShaved && x < 0)) continue; ctx.fillRect(x, y, 3, 3); }
  }
  if (c.halfShaved && !c.lather) { // the beard line down the middle
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(-100, 20, 100, 110);
  }
  ctx.restore();
  // blush
  if (c.blush !== false) { for (const s of [-1, 1]) { ellipse(ctx, s * 58, 40, 18, 11); ctx.fillStyle = c.blushColor || 'rgba(235,110,110,0.45)'; ctx.fill(); } }
  // eyes
  const e = c.eyes || {};
  eye(ctx, -40, -4, e, -1); eye(ctx, 40, -4, e, 1);
  if (c.bags) { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 40 - 22, 32); ctx.quadraticCurveTo(s * 40, 40, s * 40 + 22, 32); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(70,35,20,0.6)'; ctx.stroke(); } }
  // brows
  const bc = c.browColor || OUT;
  brow(ctx, -42, -48 - (e.mode === 'scared' ? 8 : 0), c.brows || 'neutral', -1, bc, c.browThick || 7);
  brow(ctx, 42, -48 - (e.mode === 'scared' ? 8 : 0), c.brows || 'neutral', 1, bc, c.browThick || 7);
  // nose
  ctx.beginPath(); ctx.moveTo(-4, 14); ctx.quadraticCurveTo(-14, 30, 0, 34); ctx.quadraticCurveTo(8, 34, 10, 28); fillStroke(ctx, null, 'rgba(60,30,15,0.85)', 4);
  if (c.mole) { ellipse(ctx, c.mole[0], c.mole[1], 5, 5); ctx.fillStyle = '#3a2016'; ctx.fill(); }
  mouth(ctx, c);
  if (c.mustache) {
    const mc = c.mustacheColor || '#ece8e0';
    if (c.mustache === 'bushy') {
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 4, 40); ctx.quadraticCurveTo(s * 40, 30, s * 62, 58); ctx.quadraticCurveTo(s * 40, 52, s * 4, 56); ctx.closePath(); fillStroke(ctx, mc, OUT, 4); }
    } else { ctx.beginPath(); ctx.moveTo(-26, 44); ctx.quadraticCurveTo(0, 36, 26, 44); ctx.lineWidth = 6; ctx.strokeStyle = mc; ctx.stroke(); }
  }
  if (c.glasses) {
    for (const s of [-1, 1]) { ellipse(ctx, s * 40, -4, 36, 36); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = c.glasses; ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(6, -8); ctx.lineWidth = 7; ctx.stroke();
  }
  hairFront(ctx, c);
  if (c.tilak) { rrect(ctx, -5, -78, 10, 26, 5); ctx.fillStyle = c.tilak; ctx.fill(); }
  if (c.bindi) { ellipse(ctx, 0, -60, 7, 7); ctx.fillStyle = c.bindi; ctx.fill(); }
  if (c.sweat) {
    for (const [x, y, s] of c.sweat) {
      ctx.beginPath(); ctx.moveTo(x, y - 16 * s); ctx.quadraticCurveTo(x + 11 * s, y + 4 * s, x, y + 10 * s); ctx.quadraticCurveTo(x - 11 * s, y + 4 * s, x, y - 16 * s);
      fillStroke(ctx, 'rgba(150,200,240,0.9)', '#3a6a90', 3);
      ellipse(ctx, x - 3 * s, y, 2.5 * s, 4 * s); ctx.fillStyle = '#fff'; ctx.fill();
    }
  }
}

export function drawBody(ctx, c) {
  const col = c.clothes || '#d8a32a';
  const skin = c.skin || SKIN.brown;
  // neck
  rrect(ctx, -30, 90, 60, 70, 16); fillStroke(ctx, skin, OUT, LW);
  // arms (behind torso edges)
  if (!c.noArms && c.type !== 'barber_cloth') for (const sd of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sd * 105, 185); ctx.quadraticCurveTo(sd * 175, 260, sd * 168, 520); ctx.lineTo(sd * 118, 525); ctx.quadraticCurveTo(sd * 120, 300, sd * 80, 230); ctx.closePath();
    fillStroke(ctx, c.sleeve || col, OUT, LW);
    ellipse(ctx, sd * 145, 548, 30, 34); fillStroke(ctx, skin, OUT, LW);
  }
  // legs and feet (drawn before the torso so the kurta hem covers the top); c.legs === false leaves them off
  if (c.legs !== false && c.type !== 'barber_cloth') drawLegs(ctx, c, col, skin);
  // torso
  ctx.beginPath(); ctx.moveTo(-50, 140); ctx.quadraticCurveTo(-120, 150, -128, 230); ctx.lineTo(-135, 720); ctx.lineTo(135, 720); ctx.lineTo(128, 230); ctx.quadraticCurveTo(120, 150, 50, 140); ctx.closePath();
  fillStroke(ctx, col, OUT, LW);
  ctx.save(); ctx.clip();
  ctx.fillStyle = linear(ctx, -190, 0, 190, 0, [[0, 'rgba(255,230,190,0.12)'], [1, 'rgba(40,10,0,0.3)']]); ctx.fillRect(-200, 130, 400, 620);
  if (c.type === 'saree') {
    ctx.beginPath(); ctx.moveTo(-135, 250); ctx.lineTo(80, 140); ctx.lineTo(140, 190); ctx.lineTo(-135, 400); ctx.closePath(); ctx.fillStyle = c.pallu || '#2f7a4a'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-135, 285); ctx.lineTo(120, 150); ctx.lineWidth = 12; ctx.strokeStyle = c.border || '#e0b040'; ctx.stroke();
  } else if (c.type === 'shawl') {
    ctx.beginPath(); ctx.moveTo(-140, 190); ctx.quadraticCurveTo(0, 320, 140, 190); ctx.lineTo(140, 720); ctx.lineTo(-140, 720); ctx.closePath(); ctx.fillStyle = c.shawl || '#6b4a3a'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-140, 200); ctx.quadraticCurveTo(0, 330, 140, 200); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,220,160,0.35)'; ctx.stroke();
  } else { // kurta placket
    ctx.beginPath(); ctx.moveTo(0, 150); ctx.lineTo(0, 330); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(60,30,10,0.5)'; ctx.stroke();
    for (let i = 0; i < 4; i++) { ellipse(ctx, 10, 180 + i * 40, 5, 5); ctx.fillStyle = '#f1e6c8'; ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(-40, 150); ctx.lineTo(0, 190); ctx.lineTo(40, 150); ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.stroke();
  }
  ctx.restore();
  if (c.type === 'barber_cloth') {
    ctx.beginPath(); ctx.moveTo(-60, 150); ctx.quadraticCurveTo(-250, 240, -260, 720); ctx.lineTo(260, 720); ctx.quadraticCurveTo(250, 240, 60, 150); ctx.closePath(); fillStroke(ctx, c.cloth || '#e9e6de', OUT, LW);
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.2)'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 30, 200); ctx.quadraticCurveTo(i * 70, 450, i * 90, 720); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.moveTo(60,150); ctx.quadraticCurveTo(250,240,260,720); ctx.lineTo(120,720); ctx.closePath(); ctx.fill();
  }
}

function drawLegs(ctx, c, col, skin) {
  const pants = c.pants || (c.type === 'saree' ? col : '#3b3a52'), foot = c.feet || skin;
  if (c.type === 'saree' || c.skirt) { // one long skirt to the ankles, feet under the hem
    for (const sd of [-1, 1]) { ellipse(ctx, sd * 48, 1158, 52, 24); fillStroke(ctx, foot, OUT, LW); }
    ctx.beginPath(); ctx.moveTo(-132, 640); ctx.lineTo(-165, 1140); ctx.quadraticCurveTo(0, 1165, 165, 1140); ctx.lineTo(132, 640); ctx.closePath(); fillStroke(ctx, c.skirt || pants, OUT, LW);
    ctx.beginPath(); ctx.moveTo(-163, 1112); ctx.quadraticCurveTo(0, 1137, 163, 1112); ctx.lineWidth = 12; ctx.strokeStyle = c.border || '#e0b040'; ctx.stroke();
    return;
  }
  for (const sd of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sd * 8, 690); ctx.lineTo(sd * 128, 690); ctx.lineTo(sd * 112, 1130); ctx.lineTo(sd * 30, 1130); ctx.closePath(); fillStroke(ctx, pants, OUT, LW);
    ellipse(ctx, sd * 76, 1150, 58, 26); fillStroke(ctx, foot, OUT, LW);
    ctx.beginPath(); ctx.moveTo(sd * 30, 1146); ctx.lineTo(sd * 122, 1146); ctx.lineWidth = 7; ctx.strokeStyle = c.chappal || '#5a3a22'; ctx.stroke();
  }
}

// An arm from a shoulder (or a point off the frame edge) to the hand: use this instead of a lone drawHand. w = sleeve width at
// the shoulder in canvas px; the hand is sized to the sleeve and turned to point along the arm.
export function drawArm(ctx, x0, y0, x1, y1, w = 70, { sleeve = '#d8a32a', skin = SKIN.brown, pose = 'open', item = null, bend = 0 } = {}) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const mx = (x0 + x1) / 2 + nx * bend * L, my = (y0 + y1) / 2 + ny * bend * L, we = w * 0.42;
  charAudit(ctx, 'arm', null, x1, y1, { from: [Math.round(x0), Math.round(y0)] });
  ctx.beginPath(); ctx.moveTo(x0 + nx * w / 2, y0 + ny * w / 2); ctx.quadraticCurveTo(mx + nx * w * 0.45, my + ny * w * 0.45, x1 + nx * we, y1 + ny * we);
  ctx.lineTo(x1 - nx * we, y1 - ny * we); ctx.quadraticCurveTo(mx - nx * w * 0.45, my - ny * w * 0.45, x0 - nx * w / 2, y0 - ny * w / 2); ctx.closePath(); fillStroke(ctx, sleeve, OUT, LW);
  WHOLE++; try { drawHand(ctx, x1 + dx / L * w * 0.25, y1 + dy / L * w * 0.25, w / 110, { skin, pose, item, rot: Math.atan2(dy, dx) + Math.PI / 2 }); } finally { WHOLE--; }
}

// Someone asleep or lying in bed, seen from above: head at (x, y), the body under a blanket running down from it (rot turns the
// whole person, e.g. Math.PI / 2 to lie across the frame). opts.armOut lays one sleeved arm over the blanket.
export function drawSleeper(ctx, c, x, y, scale = 1, { blanket = '#5b4f7a', len = 1050, rot = 0, armOut = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(scale, scale);
  charAudit(ctx, 'sleeper', c, 0, 0);
  const lf = lifeOf(c); const br = lf ? Math.sin(lf.t * 1.75 + lf.s) * lf.a : 0;
  rrect(ctx, -150, 60, 300, 140, 60); fillStroke(ctx, c.clothes || '#d8a32a', OUT, LW); // shoulders
  ctx.beginPath(); ctx.moveTo(-215, 150); ctx.quadraticCurveTo(-245 - 6 * br, len * 0.55, -170, len); ctx.quadraticCurveTo(-60, len + 70, 0, len + 30);
  ctx.quadraticCurveTo(60, len + 70, 170, len); ctx.quadraticCurveTo(245 + 6 * br, len * 0.55, 215, 150); ctx.closePath(); fillStroke(ctx, blanket, OUT, LW);
  ctx.save(); ctx.clip(); ctx.fillStyle = linear(ctx, -240, 0, 240, 0, [[0, 'rgba(255,240,220,0.10)'], [1, 'rgba(0,0,0,0.32)']]); ctx.fillRect(-260, 140, 520, len + 120);
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.22)'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-150 + i * 120, 260 + i * 40); ctx.quadraticCurveTo(-90 + i * 110, len * 0.6, -120 + i * 120, len - 40); ctx.stroke(); }
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(-210, 175); ctx.quadraticCurveTo(0, 215, 210, 175); ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.stroke(); // folded hem
  WHOLE++;
  try {
    if (armOut) drawArm(ctx, 150, 150, 120, 520, 70, { sleeve: c.sleeve || c.clothes || '#d8a32a', skin: c.skin || SKIN.brown, pose: 'fist', bend: 0.08 });
    ctx.save(); ctx.translate(c.headX || 0, c.headY || 0); ctx.rotate(c.headRot || 0); drawHead(ctx, c); ctx.restore();
  } finally { WHOLE--; }
  ctx.restore();
}

export function drawCharacter(ctx, c, x, y, scale = 1, opts = {}) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(scale, scale);
  if (opts.rot) ctx.rotate(opts.rot);
  if (opts.headOnly) charAudit(ctx, 'lone-head', c);
  else if (c.legs === false) { const m = ctx.getTransform(), H = (ctx.canvas && ctx.canvas.height) || 1920, Y = m.b * 0 + m.d * 720 + m.f; if (Y < H - 30) charAudit(ctx, 'body-ends-mid-frame', c, 0, 720); else charAudit(ctx, 'character', c); }
  else { const m = ctx.getTransform(), H = (ctx.canvas && ctx.canvas.height) || 1920, Y = m.d * 1170 + m.f; charAudit(ctx, 'character', c, 0, 0, { feetY: Math.round(Y), feetInFrame: Y < H }); }
  WHOLE++;
  try {
  const lf = lifeOf(c);
  const br = lf ? Math.sin(lf.t * 1.75 + lf.s) * lf.a : 0;
  if (!opts.headOnly) { ctx.save(); ctx.translate(0, 720); ctx.scale(1 + 0.006 * br, 1 + 0.014 * br); ctx.translate(0, -720); drawBody(ctx, c); ctx.restore(); }
  ctx.save();
  ctx.translate(c.headX || 0, (c.headY || 0) - 6 * br); ctx.rotate(c.headRot || 0);
  drawHead(ctx, c);
  ctx.restore();
  } finally { WHOLE--; }
  ctx.restore();
}

// Hand (mitten with fingers), pointing up/forward
export function drawHand(ctx, x, y, s, { skin = SKIN.brown, rot = 0, pose = 'open', item = null } = {}) {
  if (!WHOLE) charAudit(ctx, 'lone-hand', null, x, y);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  rrect(ctx, -46, -20, 92, 90, 34); fillStroke(ctx, skin, OUT, LW);
  if (pose === 'open') { for (let i = 0; i < 4; i++) { rrect(ctx, -44 + i * 23, -86, 21, 80, 10); fillStroke(ctx, skin, OUT, 4); } }
  else if (pose === 'point') { rrect(ctx, -12, -100, 24, 96, 12); fillStroke(ctx, skin, OUT, 4); for (let i = 0; i < 3; i++) { ellipse(ctx, -30 + i * 30, -18, 14, 12); fillStroke(ctx, skin, OUT, 4); } }
  else { for (let i = 0; i < 4; i++) { ellipse(ctx, -34 + i * 23, -20, 13, 14); fillStroke(ctx, skin, OUT, 4); } }
  ellipse(ctx, -52, 10, 18, 30, -0.4); fillStroke(ctx, skin, OUT, 4); // thumb
  if (item === 'razor') {
    ctx.save(); ctx.translate(10, -40); ctx.rotate(-0.5);
    rrect(ctx, -12, -10, 24, 150, 8); fillStroke(ctx, '#3a2418', OUT, 4);
    poly(ctx, [[-10, -10], [80, -150], [100, -140], [14, -6]]); fillStroke(ctx, '#d8dde4', OUT, 4);
    ctx.beginPath(); ctx.moveTo(84, -146); ctx.lineTo(10, -14); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

// Faceless entity silhouette (Kispe/Ginti): dark navy with a light rim, tall and thin
export function drawSilhouette(ctx, x, y, s, { color = '#0d1630', rim = 'rgba(170,200,255,0.9)', eyes = null } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, -520); ctx.bezierCurveTo(55, -520, 70, -470, 66, -410); ctx.bezierCurveTo(62, -350, 30, -330, 26, -310);
  ctx.bezierCurveTo(110, -290, 150, -240, 150, -120); ctx.lineTo(160, 300); ctx.lineTo(130, 520); ctx.lineTo(-130, 520); ctx.lineTo(-160, 300); ctx.lineTo(-150, -120);
  ctx.bezierCurveTo(-150, -240, -110, -290, -26, -310); ctx.bezierCurveTo(-30, -330, -62, -350, -66, -410); ctx.bezierCurveTo(-70, -470, -55, -520, 0, -520); ctx.closePath();
  ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = rim; ctx.stroke();
  if (eyes) { for (const sx of [-1, 1]) { ellipse(ctx, sx * 22, -430, 9, 6); ctx.fillStyle = eyes; ctx.fill(); } }
  ctx.restore();
}
