#!/usr/bin/env python3
# Swap per-line voice files (e.g. Fish) into a project built on an Edge timing draft.
# usage: fish_lines.py <proj> <dir_with_lineid.mp3> [--gapscale 1.0] [--gapmin 0.25] [--gapmax 0.95] [--lead 0.15]
# - decodes each <line_id>.(mp3|wav), trims silence, measures it (report printed)
# - lays the lines out using the script's per-line pause (3rd column) as the gap before each line
# - maps every *_s time in the Edge timeline.json onto the new audio, piecewise-linear through anchors:
#   line starts/ends, plus phrase boundaries (, ... ।) aligned to pauses detected inside the new take
# keeps the Edge timeline as timeline_edge.json (only the first time)
import sys, os, json, subprocess, shutil, re, argparse, numpy as np, soundfile as sf
ap = argparse.ArgumentParser(); ap.add_argument('proj'); ap.add_argument('src')
ap.add_argument('--gapscale', type=float, default=1.0); ap.add_argument('--gapmin', type=float, default=0.25)
ap.add_argument('--gapmax', type=float, default=0.95); ap.add_argument('--lead', type=float, default=0.15)
ap.add_argument('--gain', default='', help='per-line dB gain with soft limit, e.g. n15:14')
ap.add_argument('--keep', default='', help="per-line gap override, e.g. n7:1.1,n12:0.9")
a = ap.parse_args(); P = a.proj; SR = 48000
GAIN = dict((k, float(v)) for k, v in (x.split(':') for x in a.gain.split(','))) if a.gain else {}
KEEP = dict((k, float(v)) for k, v in (x.split(':') for x in a.keep.split(','))) if a.keep else {}
if not os.path.exists(f'{P}/timeline_edge.json'): shutil.copy(f'{P}/timeline.json', f'{P}/timeline_edge.json')
tl = json.load(open(f'{P}/timeline_edge.json'))
pause = {}
for ln in open(f'{P}/script.txt', encoding='utf-8'):
    if '|' in ln:
        p = [x.strip() for x in ln.split('|')]
        if len(p) >= 4: pause[p[0]] = float(p[2] or 0)

def load(lid):
    for ext in ('wav', 'mp3'):
        f = f'{a.src}/{lid}.{ext}'
        if os.path.exists(f):
            raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
            return np.frombuffer(raw, np.float32).copy()
    raise SystemExit(f'missing {lid} in {a.src}')

FR = int(0.02 * SR)
def env_db(x):
    n = len(x) // FR; e = np.sqrt((x[:n * FR].reshape(n, FR) ** 2).mean(1) + 1e-12); return 20 * np.log10(e)
def trim(x):
    d = env_db(x); thr = max(d.max() - 40, -55); on = np.where(d > thr)[0]
    s = max(0, on[0] * FR - int(0.04 * SR)); e = min(len(x), (on[-1] + 1) * FR + int(0.12 * SR))
    return x[s:e], s / SR, (len(x) - e) / SR
def pauses(x):  # internal silences >= 160 ms -> centre times
    d = env_db(x); thr = d.max() - 32; sil = d < thr; out = []; i = 0
    while i < len(sil):
        if sil[i]:
            j = i
            while j < len(sil) and sil[j]: j += 1
            if (j - i) * 0.02 >= 0.16 and i > 3 and j < len(sil) - 3: out.append(((i + j) / 2 * 0.02, (j - i) * 0.02))
            i = j
        else: i += 1
    return out

lines = tl['lines']; words = sorted(tl['words'], key=lambda w: w['start_s'])
segs, anchors, report = [], [(0.0, 0.0)], []
t = a.lead
for k, L in enumerate(lines):
    x = load(L['id']); x, lead_s, tail_s = trim(x)
    if L['id'] in GAIN:
        x = x * 10 ** (GAIN[L['id']] / 20); lim = 0.8; big = np.abs(x) > lim
        x[big] = np.sign(x[big]) * (lim + (0.95 - lim) * np.tanh((np.abs(x[big]) - lim) / (0.95 - lim)))
    pk = float(np.abs(x).max()); clip = int((np.abs(x) > 0.99).sum())
    lw = [w for w in words if w['line_id'] == L['id']]
    if k > 0:
        g = KEEP.get(L['id'], min(a.gapmax, max(a.gapmin, pause.get(L['id'], 0.4) * a.gapscale))); t += g
    st = t; dur = len(x) / SR; segs.append((st, x)); t += dur
    # phrase boundaries in the Edge words: after a word ending in , … । ?
    tk = L['text'].split(); src = tk if len(tk) == len(lw) else [w['word'] for w in lw]
    bnd = [i for i, w in enumerate(src[:-1]) if re.search(r'[,،…।?!]|\.\.\.', w)]
    ps = pauses(x); e0, e1 = (lw[0]['start_s'], lw[-1]['end_s']) if lw else (L['start_s'], L['end_s'])
    # each Fish pause -> nearest unused Edge phrase boundary (by proportional position), one-to-one
    bt = {i: (lw[i]['end_s'] + lw[i + 1]['start_s']) / 2 for i in bnd}
    cand = sorted(((abs(e0 + c / dur * (e1 - e0) - bt[i]), c, i) for c, _ in ps for i in bnd))
    used_c, used_i, mapped = set(), set(), []
    for dist, c, i in cand:
        if c in used_c or i in used_i or dist > 0.25 * (e1 - e0): continue
        used_c.add(c); used_i.add(i); mapped.append((bt[i], st + c))
    mapped.sort(); ok = all(b[1] > a2[1] for a2, b in zip(mapped, mapped[1:]))
    if not ok: mapped = []
    how = f'{len(mapped)}/{len(bnd)} phrase anchors ({len(ps)} pauses)'
    anchors += [(e0, st + 0.03)] + mapped + [(e1, st + dur - 0.10)]
    wps = len(lw) / max(dur, 0.1)
    report.append(f"{L['id']:>4}  {dur:5.2f}s (edge {e1 - e0:5.2f})  {wps:4.2f} w/s  peak {20*np.log10(pk+1e-9):6.1f} dB  clip {clip}  trimmed {lead_s:.2f}/{tail_s:.2f}s  {how}")
total = t + 1.0
anchors.append((tl['duration_s'], total))
anchors = sorted(set(anchors)); ex = np.array([p[0] for p in anchors]); fx = np.array([p[1] for p in anchors])
# enforce monotonic
for i in range(1, len(fx)): fx[i] = max(fx[i], fx[i - 1] + 1e-3)
def M(v): return float(np.interp(v, ex, fx))
out = np.zeros(int(total * SR) + SR, np.float32)
for st, x in segs: i = int(st * SR); out[i:i + len(x)] += x
out = out[:int(total * SR)]
os.makedirs(f'{P}/voice', exist_ok=True)
sf.write(f'{P}/voice/voice.wav', np.stack([out, out], 1), SR, subtype='PCM_16')
def fix(o):
    if isinstance(o, dict):
        for k2, v in o.items():
            if k2.endswith('_s') and isinstance(v, (int, float)) and k2 not in ('duration_s', 'dur_s'): o[k2] = round(M(v), 3)
            else: fix(v)
    elif isinstance(o, list):
        for y in o: fix(y)
fix(tl)
for L, (st, x) in zip(tl['lines'], segs): L['start_s'] = round(st, 3); L['end_s'] = round(st + len(x) / SR, 3)
tl['duration_s'] = round(total, 3)
json.dump(tl, open(f'{P}/timeline.json', 'w'), ensure_ascii=False, indent=1)
print('\n'.join(report)); print('total', round(total, 2), 's')
