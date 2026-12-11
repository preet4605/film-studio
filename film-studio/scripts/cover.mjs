// Designed reel cover (thumbnail): strongest frame + big Devanagari hook, readable small, key area in the centre 1:1.
// node scripts/cover.mjs --video out.mp4 --t 73.5 --hook "पीछे मत देखना" [--key "पीछे"] [--y 0.62] [--out cover.jpg] [--no-text]
// Writes cover.jpg (1080x1920, q≈90) and cover_check.png (full cover small + the 1:1 profile-grid crop).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const { createCanvas, loadImage } = await import(path.join(here, '../engine/lib/canvas.mjs'));
const { registerBundledFonts } = await import(path.join(here, '../engine/scripts/render_and_lint.mjs'));
registerBundledFonts();

const a = process.argv.slice(2); const arg = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : d; };
const video = arg('video'), t = +arg('t', '1'), hook = arg('hook', ''), key = arg('key', ''), out = arg('out', 'cover.jpg');
const yF = +arg('y', '0.6'), noText = a.includes('--no-text');
if (!video) { console.error('need --video'); process.exit(1); }
const W = 1080, H = 1920;
const tmp = path.join(path.dirname(path.resolve(out)), '.cover_frame.png');
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', String(t), '-i', video, '-frames:v', '1', '-vf', `scale=${W}:${H}`, tmp]);
const img = await loadImage(fs.readFileSync(tmp)); fs.unlinkSync(tmp);
const cv = createCanvas(W, H); const x = cv.getContext('2d');
// punchier at small size: contrast + saturation, darker edges
x.filter = 'contrast(1.18) saturate(1.15) brightness(1.04)'; x.drawImage(img, 0, 0, W, H); x.filter = 'none';
const g = x.createRadialGradient(W / 2, H * 0.47, W * 0.35, W / 2, H * 0.47, H * 0.75);
g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.7)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
if (hook && !noText) {
  // fit the hook in 1-2 lines inside the centre square (y 420-1500), big
  const words = hook.split(/\s+/); let size = 150, lines;
  const font = (s) => `bold ${s}px "Noto Sans Devanagari", "Noto Sans", sans-serif`;
  for (; size >= 80; size -= 6) {
    x.font = font(size); lines = [];
    let cur = '';
    for (const w of words) { const tryL = cur ? cur + ' ' + w : w; if (x.measureText(tryL).width > 920 && cur) { lines.push(cur); cur = w; } else cur = tryL; }
    lines.push(cur); if (lines.length <= 2) break;
  }
  const lh = size * 1.18, y0 = Math.min(1500 - lh * lines.length, Math.max(440, H * yF - (lh * lines.length) / 2));
  // dark band behind the text for small-size reading
  const band = x.createLinearGradient(0, y0 - 60, 0, y0 + lh * lines.length + 40);
  band.addColorStop(0, 'rgba(0,0,0,0)'); band.addColorStop(0.25, 'rgba(0,0,0,0.55)'); band.addColorStop(0.75, 'rgba(0,0,0,0.55)'); band.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = band; x.fillRect(0, y0 - 60, W, lh * lines.length + 100);
  x.textAlign = 'left'; x.textBaseline = 'top'; x.lineJoin = 'round';
  lines.forEach((ln, i) => {
    x.font = font(size); const parts = ln.split(' '); const sp = x.measureText(' ').width;
    const total = x.measureText(ln).width; let cx = (W - total) / 2; const y = y0 + i * lh;
    for (const p of parts) {
      const isKey = key && key.split(/\s+/).includes(p);
      x.lineWidth = size * 0.16; x.strokeStyle = '#000'; x.strokeText(p, cx, y);
      x.shadowColor = isKey ? 'rgba(255,40,30,0.75)' : 'rgba(0,0,0,0.6)'; x.shadowBlur = 28;
      x.fillStyle = isKey ? '#ffd23c' : '#ffffff'; x.fillText(p, cx, y); x.shadowBlur = 0;
      cx += x.measureText(p).width + sp;
    }
  });
}
const buf = await cv.encode('jpeg', 90);
fs.writeFileSync(out, buf);
// check sheet: small 9:16 + centre 1:1 grid crop, both at phone-grid size
const ck = createCanvas(180 + 20 + 180, 320); const c = ck.getContext('2d');
c.fillStyle = '#222'; c.fillRect(0, 0, ck.width, ck.height);
c.drawImage(cv, 0, 0, 180, 320);
c.drawImage(cv, 0, (H - W) / 2, W, W, 200, 70, 180, 180);
fs.writeFileSync(out.replace(/\.jpe?g$/i, '') + '_check.png', await ck.encode('png'));
console.log(out, (buf.length / 1024).toFixed(0) + ' KB');
