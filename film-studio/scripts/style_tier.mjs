// Classify Lemo styles by what their demo needs to render.
// Reads $LEMO_DIR/styles/*/style.json (MIT metadata only - no STYLE.md text),
// scans each demo/ for WebGL / three.js markers and writes
// $SKILL_DIR/references/style-tiers.json.
//
//   A-native : no WebGL marker and (demo/index.html or demo/film.py)
//   C-3d     : three.js marker
//   B-port   : everything else
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = path.resolve(HERE, '..');
const LEMO_DIR = process.env.LEMO_DIR || path.join(process.env.HOME || '', 'lemo-opuscar');
const STYLES = path.join(LEMO_DIR, 'styles');
const OUT = path.join(SKILL_DIR, 'references', 'style-tiers.json');

const WEBGL_RE = /webgl|three|WebGLRenderer|crt\.js/i;
const THREE_RE = /from ['"]three|three\.module|THREE\./;

function demoFiles(dir, acc = []) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return acc; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) demoFiles(p, acc);
    else if (/\.(js|mjs|html)$/i.test(e.name)) acc.push(p);
  }
  return acc;
}

function scanText(files) {
  let text = '';
  for (const f of files) {
    try { text += fs.readFileSync(f, 'utf8') + '\n'; } catch { /* unreadable: ignore */ }
  }
  return text;
}

const rows = [];
for (const name of fs.readdirSync(STYLES).sort()) {
  const sj = path.join(STYLES, name, 'style.json');
  if (!fs.existsSync(sj)) continue;
  let d;
  try { d = JSON.parse(fs.readFileSync(sj, 'utf8')); } catch { continue; }
  const demo = path.join(STYLES, name, 'demo');
  const text = scanText(demoFiles(demo));
  const hasWebgl = WEBGL_RE.test(text);
  const hasThree = THREE_RE.test(text);
  const hasNative = fs.existsSync(path.join(demo, 'index.html')) || fs.existsSync(path.join(demo, 'film.py'));

  let tier;
  if (!hasWebgl && hasNative) tier = 'A-native';
  else if (hasThree) tier = 'C-3d';
  else tier = 'B-port';

  rows.push({
    slug: d.slug || name,
    num: d.num ?? null,
    en: d.en ?? null,
    cn: d.cn ?? null,
    category: d.category_en ?? null,
    tier,
    needs: d.needs ?? null,
  });
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(rows, null, 2) + '\n');

const counts = { 'A-native': 0, 'B-port': 0, 'C-3d': 0 };
for (const r of rows) counts[r.tier]++;
console.log(`style_tier: ${rows.length} styles -> ${OUT}`);
for (const t of ['A-native', 'B-port', 'C-3d']) console.log(`  ${t}: ${counts[t]}`);
