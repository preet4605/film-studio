// Dadi's old cassette recorder (two-in-one radio + tape) on a wall shelf. House cartoon style.
// o: { t, state: 'off' | 'static' | 'play', level (0..1 audio level for the speaker pulse), dial (0..1 amber dial glow) }
// origin = centre of the recorder body; body ~420 x 250 at scale 1.
import { ellipse, rrect, fillStroke, mulberry32, noise1 } from '../kit/core.mjs';

const OUT = '#08070a';

export function cassetteRecorder(x, o = {}) {
  const t = o.t || 0, st = o.state || 'off', lv = o.level ?? 0;
  const play = st === 'play', stat = st === 'static';
  x.save();
  // handle
  x.beginPath(); x.moveTo(-150, -118); x.quadraticCurveTo(-150, -170, -100, -170); x.lineTo(100, -170); x.quadraticCurveTo(150, -170, 150, -118);
  x.lineWidth = 22; x.strokeStyle = OUT; x.stroke(); x.lineWidth = 12; x.strokeStyle = '#3b3532'; x.stroke();
  // body
  rrect(x, -210, -125, 420, 250, 26); fillStroke(x, '#5b2f2a', OUT, 6);
  let g = x.createLinearGradient(0, -125, 0, 125); g.addColorStop(0, 'rgba(255,220,200,0.14)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
  rrect(x, -210, -125, 420, 250, 26); x.fillStyle = g; x.fill();
  rrect(x, -196, -112, 392, 30, 8); fillStroke(x, '#c9c2b4', OUT, 3); // silver top strip
  // keys on top
  for (let i = 0; i < 6; i++) { const down = (play || o.keyDown) && i === 1; rrect(x, -120 + i * 42, -142 + (down ? 8 : 0), 34, 24, 4); fillStroke(x, i === 0 ? '#b8322c' : '#2a2624', OUT, 3); }
  // speaker grille (left)
  const pulse = play ? lv * (0.6 + 0.4 * Math.abs(Math.sin(t * 18))) : stat ? 0.25 * Math.abs(noise1(t * 40, 3)) : 0;
  ellipse(x, -100, 20, 82 + pulse * 4, 82 + pulse * 4); fillStroke(x, '#1c1716', OUT, 5);
  x.save(); ellipse(x, -100, 20, 78, 78); x.clip(); x.fillStyle = '#4a4440';
  for (let yy = -60; yy <= 100; yy += 11) for (let xx = -180; xx <= -20; xx += 11) { x.beginPath(); x.arc(xx + ((yy / 11) % 2 ? 5 : 0), yy, 2.6, 0, 6.29); x.fill(); }
  x.restore();
  ellipse(x, -100, 20, 22, 22); fillStroke(x, '#2a2422', OUT, 3);
  // cassette window (right)
  rrect(x, 10, -62, 180, 118, 10); fillStroke(x, '#151214', OUT, 4);
  rrect(x, 24, -50, 152, 92, 6); fillStroke(x, '#e7dcc2', OUT, 3); // the tape label
  x.fillStyle = '#b8322c'; x.fillRect(24, -50, 152, 16); // red band
  x.save(); x.translate(100, 4); x.rotate(-0.06); x.font = 'bold 30px "Noto Sans Devanagari", sans-serif'; x.fillStyle = '#2a3a8a'; x.textAlign = 'center'; x.fillText('दादी', 0, 0); x.restore(); x.textAlign = 'left'; // Dadi's handwriting: the chalisa stays hidden until it plays
  // window in the label: the two tape packs (o.tape = share of tape still on the left reel; 0 = only clear leader left)
  const tp = o.tape ?? 0.55, spd = play ? (o.speed ?? 1) : 0;
  x.save(); rrect(x, 38, 4, 124, 40, 6); x.fillStyle = o.window ?? '#100c0a'; x.fill(); x.clip();
  const rl = 17 + 34 * Math.sqrt(Math.max(0, tp)), rr = 17 + 34 * Math.sqrt(Math.max(0, 1 - tp));
  for (const [cx, r] of [[62, rl], [138, rr]]) { ellipse(x, cx, 24, r, r); x.fillStyle = o.pack ?? '#4e2e1c'; x.fill(); if (o.pack) { x.strokeStyle = '#1a0e08'; x.lineWidth = 2.5; ellipse(x, cx, 24, r, r); x.stroke(); } x.strokeStyle = 'rgba(160,110,70,0.5)'; x.lineWidth = 1.5; for (let q = 20; q < r; q += 5) { ellipse(x, cx, 24, q, q); x.stroke(); } }
  if (tp < 0.02) { x.strokeStyle = o.pack ? 'rgba(250,250,245,0.95)' : 'rgba(230,225,210,0.55)'; x.lineWidth = o.pack ? 2 : 3; x.beginPath(); x.moveTo(62 - 17, 24); x.lineTo(138 - rr, 30); x.stroke(); } // clear leader
  x.restore(); rrect(x, 38, 4, 124, 40, 6); x.lineWidth = 3; x.strokeStyle = OUT; x.stroke();
  for (const cx of [62, 138]) { // reels: turn while playing
    ellipse(x, cx, 24, 17, 17); fillStroke(x, '#f2ece0', OUT, 3);
    x.save(); x.translate(cx, 24); x.rotate(o.spin ?? (play ? t * 5 * spd : 0.3));
    for (let k = 0; k < 6; k++) { x.rotate(Math.PI / 3); x.fillStyle = OUT; x.fillRect(-2, 6, 4, 8); }
    x.restore();
  }
  // tuning dial strip + LED
  const dial = play ? (o.dial ?? 1) : stat ? 0.5 + 0.5 * Math.abs(noise1(t * 30, 5)) : 0;
  rrect(x, 10, 72, 180, 30, 6); fillStroke(x, dial > 0 ? `rgba(255,${170 + 40 * dial},90,${0.35 + 0.6 * dial})` : '#2a2420', OUT, 3);
  x.strokeStyle = 'rgba(40,20,10,0.6)'; x.lineWidth = 2; for (let i = 0; i < 16; i++) { x.beginPath(); x.moveTo(20 + i * 11, 76); x.lineTo(20 + i * 11, i % 4 ? 86 : 92); x.stroke(); }
  x.fillStyle = '#b8322c'; x.fillRect(play ? 120 : 70 + noise1(t * 3, 9) * 40, 74, 4, 26);
  const on = play || (stat && noise1(t * 25, 7) > -0.3);
  ellipse(x, 190, -96, 7, 7); x.fillStyle = on ? '#ff3a2a' : '#4a1410'; x.fill();
  if (on) { const lg = x.createRadialGradient(190, -96, 2, 190, -96, 30); lg.addColorStop(0, 'rgba(255,60,40,0.6)'); lg.addColorStop(1, 'rgba(255,60,40,0)'); x.fillStyle = lg; ellipse(x, 190, -96, 30, 30); x.fill(); }
  if (dial > 0) { const dg = x.createRadialGradient(100, 87, 10, 100, 87, 170); dg.addColorStop(0, `rgba(255,190,110,${0.28 * dial})`); dg.addColorStop(1, 'rgba(255,190,110,0)'); x.fillStyle = dg; ellipse(x, 100, 87, 170, 120); x.fill(); }
  // Dadi's touches: an old Om sticker, a strip of tape on the corner
  ellipse(x, -170, -70, 18, 18); fillStroke(x, '#e88a1a', OUT, 2.5); x.font = 'bold 20px "Noto Sans Devanagari", sans-serif'; x.fillStyle = '#7a1a10'; x.textAlign = 'center'; x.fillText('ॐ', -170, -63); x.textAlign = 'left';
  x.save(); x.translate(176, 104); x.rotate(-0.5); x.fillStyle = 'rgba(230,220,180,0.7)'; x.fillRect(-26, -9, 52, 18); x.restore();
  x.restore();
}

// wall shelf with the recorder and two small things of Dadi's (brass lota, small framed photo). origin = shelf top centre
export function radioShelf(x, o = {}) {
  x.save();
  for (const sx of [-230, 230]) { x.beginPath(); x.moveTo(sx, 0); x.lineTo(sx, 70); x.lineTo(sx - (sx > 0 ? 40 : -40), 70); x.closePath(); fillStroke(x, '#4a3226', OUT, 4); }
  rrect(x, -300, 0, 600, 28, 4); fillStroke(x, '#6b4630', OUT, 5);
  x.save(); x.translate(-245, -48); rrect(x, -34, -46, 68, 92, 4); fillStroke(x, '#c9a14a', OUT, 4); rrect(x, -24, -36, 48, 72, 2); x.fillStyle = '#4a4a5a'; x.fill(); x.restore(); // framed photo
  x.save(); x.translate(250, -36); x.beginPath(); x.moveTo(-26, 36); x.quadraticCurveTo(-40, 0, -14, -18); x.lineTo(-18, -36); x.lineTo(18, -36); x.lineTo(14, -18); x.quadraticCurveTo(40, 0, 26, 36); x.closePath(); fillStroke(x, '#b8892e', OUT, 4); x.restore(); // lota
  x.save(); x.translate(0, -125); x.scale(0.9, 0.9); cassetteRecorder(x, o); x.restore();
  x.restore();
}
