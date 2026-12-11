"""patch_scene.py SRC_SCENE DST_SCENE OLD_LINES REFINED_HEARD NEW_LINES_OUT [i=start ...]
Captions to the heard starts (only where they drift > 0.25 s), picture re-timed through old->new start map,
voice envelope and grain on real time, NOCAP env for cover frames."""
import sys, json
src, dst, olj, hj, nlo = sys.argv[1:6]
ov = {int(k): float(v) for k, v in (a.split('=') for a in sys.argv[6:])}
L = json.load(open(olj)); H = json.load(open(hj)); new = []
for i, (l, h) in enumerate(zip(L, H)):
    s = ov.get(i, h[0] if (h[3] is not None and abs(l[0] - h[0]) > 0.25) else l[0])
    new.append([round(s, 2), round(s + (l[1] - l[0]), 2), l[2]])
json.dump(new, open(nlo, 'w'), ensure_ascii=False)
X, Y = [0.0], [0.0]
for l, n in zip(L, new):
    if l[0] > X[-1] + 0.05 and n[0] > Y[-1] + 0.05: X.append(l[0]); Y.append(n[0])
s = open(src).read()
import re
m = re.search(r"const LINES = JSON\.parse\(fs\.readFileSync\('[^']+', 'utf8'\)\);", s)
s = s.replace(m.group(0), f"""// sync fix (Dec 11): captions on the heard words; picture re-timed to the voice through a time map
const LINES = JSON.parse(fs.readFileSync('{nlo}', 'utf8'));
const MAPX = {json.dumps(X)}, MAPY = {json.dumps(Y)};
function RINV(T) {{ if (T <= MAPY[0]) return T; for (let i = 1; i < MAPY.length; i++) if (T <= MAPY[i]) return MAPX[i - 1] + (T - MAPY[i - 1]) * (MAPX[i] - MAPX[i - 1]) / (MAPY[i] - MAPY[i - 1]); return MAPX[MAPX.length - 1] + (T - MAPY[MAPY.length - 1]); }}
let __T = 0;""", 1)
s = s.replace("Math.round(t * 30)))] || 0;", "Math.round(__T * 30)))] || 0; // real audio time", 1)
s = s.replace("const t = this.t; const sh = shotAt(t);", "const TT = this.t; __T = TT; const t = RINV(TT); const sh = shotAt(t);", 1)
s = s.replace("T.grain(ctx, W, H, t, 0.045);", "T.grain(ctx, W, H, TT, 0.045);", 1)
s = re.sub(r"const cap = captionAt\(t\);", "const cap = process.env.NOCAP === '1' ? null : captionAt(TT);", s, 1)
open(dst, 'w').write(s)
print('lines moved:', sum(1 for l, n in zip(L, new) if abs(l[0] - n[0]) > 0.01), '/', len(L), 'map points', len(X))
for k in ('RINV(TT)', '__T * 30', 'captionAt(TT)', 'grain(ctx, W, H, TT'): print(k, k in s)
