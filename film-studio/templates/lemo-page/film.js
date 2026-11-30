// film-studio starter page for A-native Lemo styles (2D canvas, no WebGL).
// Reads ./timeline.json written by film-studio scripts/voice.py (lines, words, captions, cues),
// draws the style's world in drawWorld() (replace it, following the style's STYLE.md), and draws
// word-highlighted captions inside the Instagram safe zone. Deterministic: everything is a function of t.
const cv = document.getElementById('c');
const W = innerWidth, H = innerHeight;          // set by --size (default 1080x1920 for Reels)
cv.width = W; cv.height = H;
const ctx = cv.getContext('2d');
const s = W / 1080;                             // layout unit: design at 1080 wide
const TL = await (await fetch('timeline.json')).json();
window.DUR = TL.duration_s;

// --- the style's world: REPLACE this with the real look (read the style's STYLE.md and demo technique) ---
function drawWorld(t) {
  ctx.fillStyle = '#f3f1ea'; ctx.fillRect(0, 0, W, H);           // e.g. a whiteboard surface
  ctx.strokeStyle = '#222'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
  const p = Math.min(1, t / Math.max(1, TL.duration_s * 0.8));   // a line drawn over the film, as a placeholder
  ctx.beginPath(); ctx.moveTo(140 * s, 700 * s); ctx.lineTo((140 + 660 * p) * s, (700 + 120 * Math.sin(p * 6)) * s); ctx.stroke();
}

// --- captions: one phrase at a time, the spoken word highlighted (safe zone x 60..900, y 1300..1520 @1080x1920) ---
const FONT = '"Noto Sans Devanagari", "Noto Sans", sans-serif';
function activeCaption(t) { return (TL.captions || []).find(c => t >= c.start_s && t <= c.end_s) || null; }
// the spoken word's position inside the caption (by order, so a repeated word is highlighted once)
function activeWordIndex(t, c) {
  const lw = (TL.words || []).filter(w => w.line_id === c.line_id);
  const first = lw.findIndex(w => w.start_s >= c.start_s - 0.001);
  const cur = lw.findIndex(w => t >= w.start_s && t < w.end_s);
  return first < 0 || cur < 0 ? -1 : cur - first;
}
function drawCaptions(t) {
  const c = activeCaption(t); if (!c) return;
  const a = Math.min(1, (t - c.start_s) / 0.12, (c.end_s - t) / 0.12); if (a <= 0) return;
  const hi = activeWordIndex(t, c); let wi = 0;
  const lines = c.text.split('\n'); const size = 58 * s, lh = size * 1.3;
  ctx.save(); ctx.globalAlpha = a; ctx.font = `700 ${size}px ${FONT}`; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = 6 * s; ctx.strokeStyle = '#000';
  let y = 1410 * s - (lines.length - 1) * lh / 2;
  for (const ln of lines) {
    const words = ln.split(' '); const sp = ctx.measureText(' ').width;
    const total = words.reduce((n, w) => n + ctx.measureText(w).width, 0) + sp * (words.length - 1);
    let x = 480 * s - total / 2;
    for (const w of words) {
      const hit = wi++ === hi;
      ctx.strokeText(w, x, y); ctx.fillStyle = hit ? '#ffb347' : '#fff'; ctx.fillText(w, x, y);
      x += ctx.measureText(w).width + sp;
    }
    y += lh;
  }
  ctx.restore();
}

window.render = (t) => { drawWorld(t); drawCaptions(t); };
// every text on screen at t, with its box, for Lemo's readcheck
window.TEXTS = (t) => { const c = activeCaption(t); return c ? [{ id: 'cap', text: c.text, x0: 60 * s, y0: 1300 * s, x1: 900 * s, y1: 1520 * s }] : []; };
await document.fonts.load(`700 58px ${FONT}`, 'क');
window.READY = true;
