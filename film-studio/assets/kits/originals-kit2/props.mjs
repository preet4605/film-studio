import * as CORE from './kit/core.mjs';
const { W, clamp, lerp, smooth, easeOut, easeInOut, off, ellipse, rrect, fillStroke, poly, radial, linear, dust, fog, lightShaft, glow, vignette, grain, wash, chroma, rimLight, FONT, mulberry32 } = CORE;
const OUT = '#24150c'; // house outline colour
import { SKIN, drawHead, drawBody, drawCharacter, drawHand, drawSilhouette } from './kit/chars.mjs';
import * as SETS from './kit/sets.mjs';
const { nightSky, rooftops, road, pole, amberWall, tileFloor, hangingBulb, lantern, wallClock, framedPicture, devText, marigoldGarland, diya } = SETS;
const H = 1920;
import { nanaji, nani, mama, pinky, sonu, dada, bunty, dadi, maa, saas, meera, rahul } from './cast.mjs';
// Props from the originals. Each draws at (cx, cy) with scale s on context x.
// from nanaji
export function txt(x, s, px, py, size, color, align = 'left', weight = 'bold') {
    x.save(); x.font = `${weight} ${size}px ${FONT}`; x.textAlign = align; x.textBaseline = 'middle'; x.fillStyle = color; x.fillText(s, px, py); x.restore();
  }
// from nanaji
export function micIcon(x, cx, cy, r, color) {
    x.save(); x.translate(cx, cy); x.fillStyle = color; x.strokeStyle = color; x.lineWidth = r * 0.22; x.lineCap = 'round';
    rrect(x, -r * 0.32, -r * 0.8, r * 0.64, r * 1.1, r * 0.32); x.fill();
    x.beginPath(); x.arc(0, 0, r * 0.62, 0.15, Math.PI - 0.15); x.stroke();
    x.beginPath(); x.moveTo(0, r * 0.62); x.lineTo(0, r * 0.95); x.stroke(); x.restore();
  }
// from nanaji
export function phone(x, cx, cy, s, st = {}) {
    x.save(); x.translate(cx, cy); x.rotate(st.rot || 0); x.scale(s, s);
    rrect(x, -270, -550, 540, 1100, 64); fillStroke(x, '#15151d', OUT, 8);
    x.save(); rrect(x, -252, -532, 504, 1064, 48); x.clip();
    x.fillStyle = st.off ? '#050508' : '#0d1530'; x.fillRect(-260, -540, 520, 1080);
    if (st.off) { x.fillStyle = 'rgba(255,255,255,0.06)'; poly(x, [[-252, -532], [-60, -532], [-252, 120]]); x.fill(); x.restore(); x.restore(); return; }
    // messages (bottom up)
    let y = 430 + (st.scroll || 0);
    const items = st.items || [];
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i]; const h = it.kind === 'voice' ? 132 : it.kind === 'sys' ? 64 : 96;
      y -= h + 18;
      const pop = i === items.length - 1 ? (st.pop ?? 1) : 1;
      if (pop <= 0) continue;
      x.save(); x.translate(0, y + h / 2); x.scale(lerp(0.7, 1, easeOut(pop)), lerp(0.7, 1, easeOut(pop))); x.globalAlpha = clamp(pop * 1.5); x.translate(0, -h / 2);
      if (it.kind === 'sys') {
        x.font = `bold 25px ${FONT}`; const w = x.measureText(it.text).width + 44;
        rrect(x, -w / 2, 6, w, 50, 25); x.fillStyle = it.alert ? 'rgba(200,60,60,0.35)' : 'rgba(255,255,255,0.10)'; x.fill();
        txt(x, it.text, 0, 32, 25, it.alert ? '#ffd2d2' : '#c8d2ea', 'center');
      } else if (it.kind === 'text') {
        x.font = `bold 30px ${FONT}`; const w = Math.min(380, x.measureText(it.text).width + 48);
        const bx = it.mine ? 232 - w : -175;
        if (!it.mine) { ellipse(x, -212, h / 2, 30, 30); x.fillStyle = it.color || '#e08a3a'; x.fill(); txt(x, it.ini || it.from[0], -212, h / 2 + 2, 28, '#fff', 'center'); }
        rrect(x, bx, 0, w, h, 26); x.fillStyle = it.mine ? '#2c5a9a' : '#22325e'; x.fill();
        if (!it.mine) txt(x, it.from, bx + 22, 24, 24, it.color || '#f0a050');
        txt(x, it.text, bx + 22, it.mine ? h / 2 : 62, 30, '#eef2ff');
      } else { // voice note
        ellipse(x, -212, h / 2, 32, 32); x.fillStyle = it.color || '#e08a3a'; x.fill(); txt(x, it.ini || it.from[0], -212, h / 2 + 2, 30, '#fff', 'center');
        rrect(x, -172, 0, 400, h, 28); x.fillStyle = it.dead ? '#2a2236' : '#22325e'; x.fill();
        txt(x, it.from, -150, 26, 26, it.color || '#f0a050');
        const playing = (it.prog ?? 0) > 0 && (it.prog ?? 0) < 1;
        x.fillStyle = '#d8e2ff';
        if (playing) { x.fillRect(-152, 54, 10, 34); x.fillRect(-134, 54, 10, 34); } else poly(x, [[-150, 52], [-150, 90], [-118, 71]]), x.fill();
        const r = mulberry32(it.seed || 5);
        for (let k = 0; k < 26; k++) { const bh = 8 + r() * 36 * (0.5 + 0.5 * Math.sin(k * 0.7 + (it.seed || 5))); const bx = -100 + k * 11.5; x.fillStyle = k / 26 < (it.prog ?? 0) ? '#62b8ff' : '#6a78a8'; rrect(x, bx, 71 - bh / 2, 6, bh, 3); x.fill(); }
        txt(x, it.dur || '0:04', -150, 112, 23, '#9fb0d8');
        x.save(); if (it.hiTime) { x.font = `bold 22px ${FONT}`; rrect(x, 100, 96, 122, 34, 17); x.strokeStyle = `rgba(255,80,70,${it.hiTime})`; x.lineWidth = 4; x.stroke(); } x.restore();
        txt(x, it.time || '', 212, 113, 23, it.hiTime ? '#ffb0a8' : '#9fb0d8', 'right');
      }
      x.restore();
    }
    // header
    x.fillStyle = '#18264e'; x.fillRect(-260, -540, 520, 140);
    x.strokeStyle = '#c8d2ea'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(-210, -484); x.lineTo(-230, -466); x.lineTo(-210, -448); x.stroke();
    ellipse(x, -160, -466, 36, 36); x.fillStyle = '#d06a2a'; x.fill(); txt(x, 'प', -160, -463, 34, '#fff', 'center');
    txt(x, 'परिवार', -110, -486, 38, '#f2f5ff');
    if (st.rec) {
      const pulse = 0.55 + 0.45 * Math.sin(st.rec * 9);
      micIcon(x, -96, -440, 18, `rgba(255,70,60,${pulse})`);
      txt(x, st.recText || 'नानाजी रिकॉर्ड कर रहे हैं...', -72, -440, 24, '#ff8a80');
    } else txt(x, st.sub || 'मामा, मामी, नानी, पिंकी', -110, -440, 27, st.subColor || '#9fb0d8');
    // input bar
    x.fillStyle = '#0d1530'; x.fillRect(-260, 446, 520, 100);
    rrect(x, -236, 456, 392, 62, 31); x.fillStyle = '#1c2a52'; x.fill(); txt(x, 'संदेश', -206, 488, 26, '#6a78a8');
    ellipse(x, 202, 487, 34, 34); x.fillStyle = '#2f7de0'; x.fill(); micIcon(x, 202, 490, 20, '#fff');
    x.restore(); // clip
    x.restore();
  }
// from nanaji
export function holdHand(x, cx, cy, s, skin = SKIN.light, part = 'all') { // hand cradling the phone: palm + fingers behind, thumb in front
    x.save(); x.translate(cx, cy); x.scale(s, s);
    if (part !== 'front') {
      poly(x, [[-60, 480], [230, 470], [400, 1100], [60, 1100]]); fillStroke(x, skin, OUT, 6); // wrist going down
      poly(x, [[40, 900], [420, 860], [520, 1200], [80, 1200]]); fillStroke(x, '#3a4a6a', OUT, 6); // sleeve
      ellipse(x, 40, 520, 170, 90, -0.15); fillStroke(x, skin, OUT, 6);
      for (let i = 0; i < 3; i++) { rrect(x, 236, 170 + i * 92, 66, 80, 34); fillStroke(x, skin, OUT, 5); }
    }
    if (part !== 'back') { ellipse(x, -262, 300, 44, 118, 0.3); fillStroke(x, skin, OUT, 5); ellipse(x, -246, 222, 26, 22, 0.3); x.fillStyle = 'rgba(255,230,210,0.5)'; x.fill(); }
    x.restore();
  }
// from nanaji
export function heldPhone(x, cx, cy, s, st, skin = SKIN.light) { holdHand(x, cx, cy, s, skin, 'back'); phone(x, cx, cy, s, st); holdHand(x, cx, cy, s, skin, 'front'); }
// from nanaji
export function photoNanaji(x, cx, cy, s, { look = 0, lids = 0.2, smile = true } = {}) {
    framedPicture(x, cx, cy, 300 * s, 380 * s, { inner: '#c8a070' });
    x.save(); x.beginPath(); x.rect(cx - 136 * s, cy - 176 * s, 272 * s, 352 * s); x.clip();
    x.fillStyle = '#a88860'; x.fillRect(cx - 136 * s, cy - 176 * s, 272 * s, 352 * s);
    x.translate(cx, cy + 60 * s); x.scale(0.95 * s, 0.95 * s);
    drawCharacter(x, nanaji({ life: 0, mouth: smile ? 'smile' : 'neutral', eyes: { lids, lookX: look, lookY: 0, fixed: true, open: 1 } }), 0, -10, 1, {});
    x.restore();
    x.fillStyle = 'rgba(120,90,50,0.28)'; x.fillRect(cx - 136 * s, cy - 176 * s, 272 * s, 352 * s);
    marigoldGarland(x, [[cx - 150 * s, cy + 70 * s], [cx - 70 * s, cy + 200 * s], [cx, cy + 222 * s], [cx + 70 * s, cy + 200 * s], [cx + 150 * s, cy + 70 * s]], 14 * s, 5);
  }
// from nanaji
export function blister(x, cx, cy, s, { popped = [1, 3, 4, 7], rot = 0 } = {}) {
    x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s);
    rrect(x, -170, -90, 340, 180, 14); fillStroke(x, '#c4c9d2', OUT, 5);
    x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(-160, -84, 320, 10);
    for (let i = 0; i < 10; i++) {
      const px = -128 + (i % 5) * 64, py = i < 5 ? -38 : 40;
      if (popped.includes(i)) { ellipse(x, px, py, 24, 17); x.fillStyle = '#8a909c'; x.fill(); x.strokeStyle = OUT; x.lineWidth = 3; x.stroke(); x.beginPath(); x.moveTo(px - 14, py - 6); x.lineTo(px + 10, py + 8); x.lineTo(px + 16, py - 4); x.stroke(); }
      else { ellipse(x, px, py, 26, 18); fillStroke(x, 'rgba(240,245,255,0.8)', OUT, 3); ellipse(x, px, py, 17, 11); x.fillStyle = i % 2 ? '#e8e2d0' : '#f2ecda'; x.fill(); }
    }
    x.restore();
  }
// from nanaji
export function armchair(x, cx, cy, s) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -230, -520, 460, 620, 40); fillStroke(x, '#6a3a1c', OUT, 7); // back
    rrect(x, -190, -480, 380, 520, 30); x.fillStyle = '#8a4a2a'; x.fill();
    // crochet doily on the headrest
    for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; ellipse(x, Math.cos(a) * 120, -380 + Math.sin(a) * 70, 26, 22); x.fillStyle = '#f2ecdc'; x.fill(); }
    ellipse(x, 0, -380, 120, 70); x.fillStyle = '#f2ecdc'; x.fill(); x.strokeStyle = 'rgba(120,100,70,0.6)'; x.lineWidth = 3; x.stroke();
    x.fillStyle = 'rgba(150,120,80,0.6)'; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; ellipse(x, Math.cos(a) * 70, -380 + Math.sin(a) * 40, 7, 6); x.fill(); }
    for (const sd of [-1, 1]) { rrect(x, sd * 250 - 45, -120, 90, 360, 24); fillStroke(x, '#5a2e14', OUT, 6); } // arms
    rrect(x, -240, 60, 480, 120, 20); fillStroke(x, '#7a4020', OUT, 6); // seat
    x.restore();
  }
// from nanaji
export function almirah(x, cx, cy, s, { open = 0 } = {}) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -270, -640, 540, 1280, 14); fillStroke(x, '#5c6c78', OUT, 7);
    x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(-250, -620, 40, 1240);
    x.strokeStyle = OUT; x.lineWidth = 6; x.beginPath(); x.moveTo(0, -630); x.lineTo(0, 630); x.stroke();
    for (const sd of [-1, 1]) { rrect(x, sd * 30 - 10, -80, 20, 150, 8); fillStroke(x, '#c8ccd2', OUT, 4); }
    rrect(x, -36, 90, 72, 86, 12); fillStroke(x, '#c8a040', OUT, 5); ellipse(x, 0, 72, 26, 30); x.lineWidth = 9; x.strokeStyle = '#c8a040'; x.stroke(); // padlock
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(-260, 600, 520, 30);
    x.restore();
  }
// from naai
export function chair(x, cx, cy, s = 1) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -190, -380, 380, 460, 40); fillStroke(x, '#8f1d1d', OUT, 6);
    x.fillStyle = 'rgba(255,255,255,0.12)'; rrect(x, -160, -350, 80, 400, 30); x.fill();
    rrect(x, -250, 40, 500, 90, 30); fillStroke(x, '#8f1d1d', OUT, 6);
    rrect(x, -270, -40, 70, 200, 20); fillStroke(x, '#b7bcc4', OUT, 5); rrect(x, 200, -40, 70, 200, 20); fillStroke(x, '#b7bcc4', OUT, 5);
    rrect(x, -30, 130, 60, 220, 10); fillStroke(x, '#b7bcc4', OUT, 5);
    ellipse(x, 0, 360, 200, 40); fillStroke(x, '#9aa0a8', OUT, 5);
    x.restore();
  }
// from kuan
export function wellRing(x, cx, cy, r, { col = '#6a6a72', dark = 0 } = {}) {
    const rr = mulberry32(Math.round(r));
    x.save(); x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.arc(cx, cy, r * 0.84, 0, Math.PI * 2, true); x.fillStyle = col; x.fill('evenodd'); x.clip('evenodd');
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + rr() * 0.1; const sx = cx + Math.cos(a) * r * 0.93, sy = cy + Math.sin(a) * r * 0.93; ellipse(x, sx, sy, r * 0.11, r * 0.07, a + Math.PI / 2); x.fillStyle = rr() < 0.5 ? '#7a7a84' : '#5c5c66'; x.fill(); x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,0.35)'; x.stroke(); }
    if (dark) { x.fillStyle = `rgba(0,0,0,${dark})`; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
    x.restore(); x.beginPath(); x.arc(cx, cy, r * 0.84, 0, Math.PI * 2); x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,0.6)'; x.stroke();
  }
// from kuan
export function wellSide(x, cx, cy, s = 1) { // the well from the side
    x.save(); x.translate(cx, cy); x.scale(s, s);
    rrect(x, -260, -40, 520, 260, 20); fillStroke(x, '#7a7480', OUT, 6);
    x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 4; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { x.strokeRect(-250 + c * 84 + (r % 2) * 40, -30 + r * 62, 84, 62); }
    ellipse(x, 0, -40, 260, 60); fillStroke(x, '#8a8490', OUT, 6); ellipse(x, 0, -40, 215, 44); x.fillStyle = '#050508'; x.fill();
    x.strokeStyle = '#3a2a1a'; x.lineWidth = 16; x.beginPath(); x.moveTo(-230, -40); x.lineTo(-230, -380); x.lineTo(230, -380); x.lineTo(230, -40); x.stroke(); // wooden frame
    ellipse(x, 0, -380, 36, 36); fillStroke(x, '#5a3a22', OUT, 5); x.beginPath(); x.moveTo(0, -344); x.lineTo(0, -120); x.lineWidth = 4; x.strokeStyle = '#a08a60'; x.stroke();
    x.restore();
  }
// from kuan
export function deadTree(x, bx, by, s) { x.save(); x.translate(bx, by); x.scale(s, s); x.strokeStyle = '#0d0d18'; x.lineCap = 'round'; const br = (l, a, w, d) => { if (d > 5) return; x.lineWidth = w; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -l); x.stroke(); x.save(); x.translate(0, -l); for (const da of [-0.5, 0.4]) { x.save(); x.rotate(da + a * 0.1); br(l * 0.7, a, w * 0.65, d + 1); x.restore(); } x.restore(); }; br(260, 0, 40, 0); x.restore(); }
// from choti
export function braid(x, x0, y0, len, ang = 0, w = 34, { color = '#1d120c', tie = '#d0141a', cut = false } = {}) {
    x.save(); x.translate(x0, y0); x.rotate(ang);
    const n = Math.floor(len / (w * 0.9));
    for (let i = 0; i < n; i++) { const yy = i * w * 0.9, ww = w * (1 - i / n * 0.45); ellipse(x, (i % 2 ? 1 : -1) * ww * 0.18, yy, ww * 0.62, w * 0.62, (i % 2 ? 0.5 : -0.5)); fillStroke(x, color, OUT, 4); x.fillStyle = 'rgba(255,255,255,0.12)'; ellipse(x, (i % 2 ? 1 : -1) * ww * 0.18 - 6, yy - 6, ww * 0.25, 6, (i % 2 ? 0.5 : -0.5)); x.fill(); }
    const ty = n * w * 0.9;
    rrect(x, -w * 0.4, ty - 8, w * 0.8, 16, 6); fillStroke(x, tie, OUT, 3);
    x.strokeStyle = color; x.lineWidth = 5; for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(k * 4, ty + 6); x.lineTo(k * 7, ty + 46); x.stroke(); }
    if (cut) { x.fillStyle = color; ellipse(x, 0, -w * 0.4, w * 0.7, w * 0.4); x.fill(); x.strokeStyle = color; x.lineWidth = 3; for (let k = -4; k <= 4; k++) { x.beginPath(); x.moveTo(k * 5, -w * 0.5); x.lineTo(k * 7, -w * 0.5 - 14 - (k % 2) * 6); x.stroke(); } }
    x.restore();
  }
// from choti
export function comb(x, cx, cy, s = 1, rot = 0) {
    x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s);
    rrect(x, -90, -24, 180, 34, 10); fillStroke(x, '#8a5a2a', OUT, 4);
    for (let i = 0; i < 16; i++) { rrect(x, -84 + i * 11, 6, 6, 46, 3); fillStroke(x, '#8a5a2a', OUT, 2); }
    x.fillStyle = 'rgba(255,255,255,0.25)'; rrect(x, -80, -18, 160, 6, 3); x.fill();
    x.restore();
  }
// from choti
export function thali(x, cx, cy, s = 1, { eaten = false } = {}) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    ellipse(x, 0, 0, 150, 62); fillStroke(x, '#c9ccd2', OUT, 5); ellipse(x, 0, -4, 128, 50); x.fillStyle = '#dfe2e8'; x.fill();
    for (const [kx, ky, c] of [[-70, -14, '#e0a020'], [-10, -26, '#9a3a1a'], [56, -14, '#f0ead8']]) { ellipse(x, kx, ky, 30, 14); fillStroke(x, '#b8bcc4', OUT, 3); ellipse(x, kx, ky - 2, 24, 9); x.fillStyle = c; x.fill(); }
    ellipse(x, 10, 18, 70, 22); x.fillStyle = eaten ? '#c8a060' : '#e8c27a'; x.fill(); // roti
    if (eaten) { x.fillStyle = '#dfe2e8'; ellipse(x, 50, 22, 34, 18); x.fill(); x.fillStyle = '#f0ead8'; for (let i = 0; i < 9; i++) { ellipse(x, -60 + i * 14, 30 + (i % 3) * 4, 4, 3); x.fill(); } }
    x.restore();
  }
// from choti
export function trunk(x, cx, cy, s = 1, open = 1) {
    x.save(); x.translate(cx, cy); x.scale(s, s);
    x.save(); x.translate(0, -300); x.scale(1, lerp(0.2, 1, open)); rrect(x, -330, -260, 660, 260, 18); fillStroke(x, '#466a7c', OUT, 6); x.fillStyle = '#c89a3a'; rrect(x, -300, -40, 600, 16, 4); x.fill(); x.restore(); // open lid above
    rrect(x, -340, -300, 680, 560, 22); fillStroke(x, '#3a5a6a', OUT, 7);
    x.fillStyle = '#c89a3a'; for (const bx of [-330, 310]) { rrect(x, bx, -300, 20, 560, 4); x.fill(); }
    rrect(x, -300, -260, 600, 480, 12); x.fillStyle = '#5a1418'; x.fill(); // red cloth lining
    x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 6; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(-290, -200 + i * 120); x.quadraticCurveTo(0, -240 + i * 120, 290, -190 + i * 120); x.stroke(); }
    x.restore();
  }
// from choti
export function photoBride(x, cx, cy, s, c, { garland = true, scratched = false } = {}) {
    framedPicture(x, cx, cy, 200 * s, 250 * s, { inner: '#c8a070' });
    x.save(); x.beginPath(); x.rect(cx - 82 * s, cy - 105 * s, 164 * s, 210 * s); x.clip();
    x.translate(cx, cy + 10 * s); x.scale(0.62 * s, 0.62 * s); drawHead(x, c); x.restore();
    x.fillStyle = 'rgba(120,90,50,0.25)'; x.fillRect(cx - 82 * s, cy - 105 * s, 164 * s, 210 * s);
    if (garland) marigoldGarland(x, [[cx - 100 * s, cy + 40 * s], [cx, cy + 150 * s], [cx + 100 * s, cy + 40 * s]], 11 * s, 3);
  }
// from choti
export function stairs(x, { lit = 1 } = {}) {
    x.fillStyle = '#3a2416'; x.fillRect(-300, -300, W + 600, H + 600);
    for (let i = 0; i < 12; i++) { const y = 1900 - i * 130, xo = 80 + i * 55; poly(x, [[xo - 300, y], [xo + 640, y], [xo + 700, y - 130], [xo - 240, y - 130]]); fillStroke(x, i % 2 ? '#7a4a28' : '#6c4022', OUT, 5); x.fillStyle = 'rgba(255,200,140,0.12)'; x.fillRect(xo - 300, y - 14, 940, 14); }
    rrect(x, 520, -80, 320, 520, 8); fillStroke(x, '#4a2c18', OUT, 6); // upstairs door
    rrect(x, 650, 220, 60, 80, 10); fillStroke(x, '#c8a040', OUT, 5); ellipse(x, 680, 205, 22, 26); x.lineWidth = 8; x.strokeStyle = '#c8a040'; x.stroke(); // padlock
  }
