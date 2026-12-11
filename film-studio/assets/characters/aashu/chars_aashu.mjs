// Aashu (आशु): small pink checked dress, pink bow on her head, black bob. Drawn from scratch for "Boring reel".
// Head centre at (0,0), same scale as kit drawHead (head ~190 px wide at scale 1).
import { ellipse, rrect, poly, fillStroke, linear, radial, clamp, noise1 } from '../../kit/core.mjs';
import { drawHead, SKIN } from '../../kit/chars.mjs';

const OUT = '#2a1810';
export const PINK = '#f3a0c2', PINK_D = '#d45f8e', COLLAR = '#fbf1ee', HAIR = '#16100c', BOW = '#ff7fb1', BOW_D = '#c9467d';
export const AASHU_SKIN = SKIN.light;

export function gingham(x, x0, y0, x1, y1, sq = 24) {
  x.fillStyle = PINK; x.fillRect(x0, y0, x1 - x0, y1 - y0);
  x.fillStyle = 'rgba(205,80,135,0.40)';
  for (let i = x0; i < x1; i += sq * 2) x.fillRect(i, y0, sq, y1 - y0);
  for (let j = y0; j < y1; j += sq * 2) x.fillRect(x0, j, x1 - x0, sq);
  x.fillStyle = 'rgba(255,255,255,0.10)';
  for (let i = x0 + sq; i < x1; i += sq * 2) for (let j = y0 + sq; j < y1; j += sq * 2) x.fillRect(i, j, sq, sq);
}

export function bow(x, bx, by, s = 1, rot = 0.25) {
  x.save(); x.translate(bx, by); x.rotate(rot); x.scale(s, s);
  for (const sd of [-1, 1]) { // tails, then loops
    poly(x, [[sd * 6, 4], [sd * 34, 46], [sd * 22, 52], [sd * 2, 10]]); fillStroke(x, BOW_D, OUT, 4);
  }
  for (const sd of [-1, 1]) {
    x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(sd * 30, -46, sd * 78, -34, sd * 74, 0); x.bezierCurveTo(sd * 78, 34, sd * 30, 44, 0, 0); x.closePath();
    fillStroke(x, BOW, OUT, 5);
    x.beginPath(); x.moveTo(sd * 14, -4); x.quadraticCurveTo(sd * 44, -26, sd * 62, -6); x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,0.45)'; x.stroke();
    x.beginPath(); x.moveTo(sd * 12, 4); x.quadraticCurveTo(sd * 40, 18, sd * 60, 8); x.lineWidth = 3; x.strokeStyle = 'rgba(150,30,80,0.45)'; x.stroke();
  }
  ellipse(x, 0, 0, 16, 18); fillStroke(x, BOW_D, OUT, 4);
  x.restore();
}

function hairBack(x) {
  x.beginPath(); x.moveTo(-100, -60);
  x.bezierCurveTo(-118, 40, -128, 120, -112, 168); x.quadraticCurveTo(-60, 186, -20, 160);
  x.lineTo(20, 160); x.quadraticCurveTo(60, 186, 112, 168); x.bezierCurveTo(128, 120, 118, 40, 100, -60);
  x.bezierCurveTo(90, -150, -90, -150, -100, -60); x.closePath();
  fillStroke(x, HAIR, OUT, 5);
}
function bangs(x) {
  x.beginPath(); x.moveTo(-104, 10);
  x.bezierCurveTo(-112, -100, -60, -132, 0, -128); x.bezierCurveTo(60, -132, 112, -100, 104, 10);
  x.quadraticCurveTo(96, -40, 80, -58); x.lineTo(62, -48); x.lineTo(46, -64); x.lineTo(24, -52); x.lineTo(4, -66);
  x.lineTo(-18, -52); x.lineTo(-40, -64); x.lineTo(-60, -50); x.lineTo(-80, -60); x.quadraticCurveTo(-96, -40, -104, 10); x.closePath();
  fillStroke(x, HAIR, OUT, 5);
  x.beginPath(); x.moveTo(-46, -112); x.quadraticCurveTo(0, -122, 46, -110); x.lineWidth = 6; x.strokeStyle = 'rgba(255,255,255,0.16)'; x.stroke();
}

// o: { eyes, brows, mouth, mouthOpen, ld, rot, bowRot, bowShake, tears, pressed, blush }
// terror eyes: wide, pinpoint pupils darting (use on scare beats only)
export function terrorEyes(t, o = {}) {
  return { size: o.size ?? 1.28, iris: o.iris ?? 8.5, open: o.open ?? 1, sclera: '#fffef8',
    lookX: (o.lookX ?? 0) + noise1(t * 11, 41) * 0.55, lookY: (o.lookY ?? 0) + noise1(t * 9, 42) * 0.35 };
}

export function aashuHead(x, o = {}) {
  x.save(); x.rotate(o.rot || 0);
  if (o.tremble) x.translate(noise1((o.t || 0) * 30, 7) * 2.2 * o.tremble, noise1((o.t || 0) * 27, 8) * 1.6 * o.tremble);
  hairBack(x);
  drawHead(x, {
    hair: 'none', skin: AASHU_SKIN, eyes: o.eyes || {}, brows: o.brows || 'neutral', mouth: o.pressed ? 'none' : (o.mouth || 'neutral'),
    mouthOpen: o.mouthOpen ?? 0.5, lightDir: o.ld ?? 1, life: 0, blush: o.blush ?? true, blushColor: 'rgba(240,110,140,0.42)',
    browColor: '#22150e', browThick: 6, sweat: o.sweat,
  });
  if (o.pressed) { // lips pressed tight, little dimples
    x.beginPath(); x.moveTo(-16, 60); x.quadraticCurveTo(2, 56, 20, 60); x.lineWidth = 6; x.strokeStyle = OUT; x.lineCap = 'round'; x.stroke();
    for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(sd * 22 + 2, 54); x.quadraticCurveTo(sd * 28 + 2, 60, sd * 22 + 2, 66); x.lineWidth = 3; x.stroke(); }
  }
  bangs(x);
  if (o.handMouth) { // her own hand clamped over her mouth, fingers splayed on the cheek, trembling
    const hm = o.handMouth, j = noise1((o.t || 0) * 26, 9) * 2;
    x.save(); x.translate(8 + j, 70 + (1 - hm) * 120); x.rotate(-0.25);
    rrect(x, -10, 30, 44, 140, 18); fillStroke(x, AASHU_SKIN, OUT, 4);
    ellipse(x, 6, 6, 40, 30); fillStroke(x, AASHU_SKIN, OUT, 4);
    for (let k = 0; k < 4; k++) { x.save(); x.translate(-24 + k * 15, -8); x.rotate(-0.35 + k * 0.12); rrect(x, -6.5, -36 + Math.abs(k - 1.5) * 4, 13, 40, 6.5); fillStroke(x, AASHU_SKIN, OUT, 3.5); x.restore(); }
    x.save(); x.translate(36, 14); x.rotate(0.9); rrect(x, -6, -24, 12, 30, 6); fillStroke(x, AASHU_SKIN, OUT, 3.5); x.restore();
    x.fillStyle = 'rgba(40,10,20,0.18)'; ellipse(x, 6, 16, 34, 16); x.fill();
    x.restore();
  }
  const sh = o.bowShake ? Math.sin((o.t || 0) * 38) * 0.06 * o.bowShake : 0;
  bow(x, 46, -118, 0.95, (o.bowRot ?? 0.28) + sh);
  if (o.tears) { // wet lower lids + one tear track
    for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(sd * 40 - 24, 26); x.quadraticCurveTo(sd * 40, 34, sd * 40 + 24, 26); x.lineWidth = 4; x.strokeStyle = `rgba(190,225,255,${0.7 * o.tears})`; x.stroke(); }
    x.beginPath(); x.moveTo(-50, 30); x.quadraticCurveTo(-56, 60, -52, 40 + 70 * o.tears); x.lineWidth = 5; x.strokeStyle = `rgba(200,230,255,${0.75 * o.tears})`; x.stroke();
  }
  x.restore();
}

// Upper body in the dress, sitting (head origin; neck below). o.arms: 'down' | 'phone'
export function aashuUpper(x, o = {}) {
  x.save();
  rrect(x, -26, 92, 52, 64, 14); fillStroke(x, AASHU_SKIN, OUT, 5);
  x.save();
  x.beginPath(); x.moveTo(-46, 140); x.quadraticCurveTo(-120, 148, -132, 230); x.lineTo(-150, 640); x.lineTo(150, 640); x.lineTo(132, 230); x.quadraticCurveTo(120, 148, 46, 140); x.closePath();
  x.save(); x.clip(); gingham(x, -200, 120, 200, 680);
  x.fillStyle = linear(x, -160, 0, 160, 0, [[0, 'rgba(255,230,230,0.12)'], [1, 'rgba(40,0,20,0.35)']]); x.fillRect(-200, 120, 400, 560); x.restore();
  x.lineWidth = 5; x.strokeStyle = OUT; x.stroke();
  x.restore();
  for (const sd of [-1, 1]) { // puff sleeves
    ellipse(x, sd * 128, 214, 44, 52, sd * 0.3); x.save(); x.clip(); gingham(x, sd * 128 - 60, 150, sd * 128 + 60, 280); x.restore(); ellipse(x, sd * 128, 214, 44, 52, sd * 0.3); fillStroke(x, null, OUT, 5);
  }
  for (const sd of [-1, 1]) { // peter-pan collar
    x.beginPath(); x.moveTo(0, 148); x.quadraticCurveTo(sd * 30, 140, sd * 64, 150); x.quadraticCurveTo(sd * 70, 196, sd * 18, 192); x.quadraticCurveTo(sd * 4, 176, 0, 148); x.closePath();
    fillStroke(x, COLLAR, OUT, 4);
  }
  if (o.arms !== 'none') for (const sd of [-1, 1]) {
    const hx = o.arms === 'phone' ? sd * 60 : sd * 150, hy = o.arms === 'phone' ? 420 : 560;
    x.beginPath(); x.moveTo(sd * 140, 240); x.quadraticCurveTo(sd * 170, 360, hx + sd * 10, hy); x.lineWidth = 46; x.lineCap = 'round'; x.strokeStyle = OUT; x.stroke();
    x.lineWidth = 36; x.strokeStyle = AASHU_SKIN; x.stroke();
  }
  x.restore();
}

// Lying on her stomach, facing camera, phone held below the chin. Head origin. o.phone draws the phone (back side).
export function aashuLying(x, o = {}) {
  x.save();
  // feet up behind (pink socks), seen over her back (off unless o.feet)
  if (o.feet) for (const [sx, sy, r] of [[120, -150, -0.45], [178, -128, -0.2]]) {
    x.save(); x.translate(sx, sy); x.rotate(r + Math.sin((o.t || 0) * 1.4 + sx) * 0.05 * (o.kick ?? 1));
    rrect(x, -20, -10, 40, 190, 18); fillStroke(x, AASHU_SKIN, OUT, 5);
    rrect(x, -26, -44, 52, 56, 22); fillStroke(x, '#f7c6da', OUT, 5);
    x.restore();
  }
  // back of the dress rising behind the shoulders
  x.beginPath(); x.ellipse(30, 100, 165, 62, -0.08, Math.PI, Math.PI * 2); x.closePath();
  x.save(); x.clip(); gingham(x, -220, -100, 300, 60); x.fillStyle = 'rgba(30,0,20,0.35)'; x.fillRect(-220, -100, 520, 160); x.restore();
  x.beginPath(); x.ellipse(30, 100, 165, 62, -0.08, Math.PI, Math.PI * 2); x.lineWidth = 5; x.strokeStyle = OUT; x.stroke();
  // shoulders + puff sleeves, elbows on the mattress, forearms in to the phone
  for (const sd of [-1, 1]) {
    x.beginPath(); x.moveTo(sd * 120, 130); x.quadraticCurveTo(sd * 190, 200, sd * 160, 270); x.lineTo(sd * 70, 280);
    x.lineWidth = 48; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = OUT; x.stroke(); x.lineWidth = 38; x.strokeStyle = AASHU_SKIN; x.stroke();
    ellipse(x, sd * 122, 128, 38, 32, sd * 0.4); x.save(); x.clip(); gingham(x, sd * 122 - 50, 80, sd * 122 + 50, 170); x.restore(); ellipse(x, sd * 122, 128, 38, 32, sd * 0.4); fillStroke(x, null, OUT, 5);
  }
  x.beginPath(); x.moveTo(-110, 110); x.quadraticCurveTo(0, 70, 110, 110); x.lineTo(80, 150); x.lineTo(-80, 150); x.closePath();
  x.save(); x.clip(); gingham(x, -120, 60, 120, 160); x.restore();
  for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(0, 104); x.quadraticCurveTo(sd * 30, 96, sd * 60, 104); x.quadraticCurveTo(sd * 62, 136, sd * 16, 132); x.closePath(); fillStroke(x, COLLAR, OUT, 4); }
  x.save(); x.translate(o.headX || 0, o.headY || 0); aashuHead(x, o); x.restore();
  if (o.phone !== false) {
    x.save(); x.translate(0, 262); x.rotate(o.phoneRot || 0);
    rrect(x, -62, -100, 124, 196, 18); fillStroke(x, '#1a1c24', OUT, 5);
    rrect(x, -50, -88, 34, 50, 10); x.fillStyle = '#0b0c10'; x.fill(); ellipse(x, -33, -74, 8, 8); x.fillStyle = '#2a3040'; x.fill(); ellipse(x, -33, -52, 8, 8); x.fill();
    x.restore();
    for (const sd of [-1, 1]) { ellipse(x, sd * 66, 290, 24, 30); fillStroke(x, AASHU_SKIN, OUT, 4); } // hands on the phone
  }
  x.restore();
}

// Over-the-shoulder back view: back of the head + bow + shoulder (head origin)
export function aashuBack(x, o = {}) {
  x.save(); x.rotate(o.rot || 0);
  x.beginPath(); x.moveTo(-170, 400); x.quadraticCurveTo(-180, 190, -40, 150); x.lineTo(60, 150); x.quadraticCurveTo(200, 180, 210, 400); x.closePath();
  x.save(); x.clip(); gingham(x, -220, 130, 240, 420); x.fillStyle = 'rgba(20,0,15,0.3)'; x.fillRect(-220, 130, 460, 300); x.restore();
  x.lineWidth = 5; x.strokeStyle = OUT; x.stroke();
  ellipse(x, 96, 10, 16, 24); fillStroke(x, AASHU_SKIN, OUT, 5); // ear
  x.beginPath(); x.moveTo(100, 30); x.bezierCurveTo(112, 80, 90, 112, 60, 122); x.lineTo(70, 40); x.closePath(); fillStroke(x, AASHU_SKIN, OUT, 4); // cheek edge
  x.beginPath(); x.moveTo(-104, -40); x.bezierCurveTo(-120, 60, -110, 150, -80, 170); x.quadraticCurveTo(0, 186, 80, 168); x.bezierCurveTo(96, 120, 92, 60, 86, 10);
  x.bezierCurveTo(100, -40, 96, -120, 0, -130); x.bezierCurveTo(-80, -130, -100, -90, -104, -40); x.closePath();
  fillStroke(x, HAIR, OUT, 5);
  x.beginPath(); x.moveTo(-60, -100); x.quadraticCurveTo(-10, -126, 40, -110); x.lineWidth = 7; x.strokeStyle = 'rgba(255,255,255,0.14)'; x.stroke();
  bow(x, 30, -122, 1.0, (o.bowRot ?? -0.15) + (o.bowShake ? Math.sin((o.t || 0) * 38) * 0.06 : 0));
  x.restore();
}
