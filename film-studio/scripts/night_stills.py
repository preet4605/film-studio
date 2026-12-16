#!/usr/bin/env python3
"""Night grade check BEFORE the full picture render (Dec 16): copies each shot's light from plan.json into build/spec.json,
renders 3 stills per night shot (25/50/75% through it) and prints the gate's measure per shot: median luma and % of pixels
under 16 (ship_gate per_shot: threat shots need median 40-59 and black <= 25%; night shots aim 40-55).
Tune lutGam per shot in make_plan.py (higher = darker; 0.78 suits the moonlit bedroom kit) and re-run; ~20 s instead of a
10-minute render that fails the night luma check.
usage: python3 scripts/night_stills.py <plan.json>   (needs build/timeline.json + spec.json, i.e. after the timeline stage)"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); FS = os.path.dirname(HERE)
pp = os.path.abspath(sys.argv[1]); plan = json.load(open(pp)); b = plan.get('build_dir', 'build'); build = b if os.path.isabs(b) else os.path.join(os.path.dirname(pp), b)
sp = os.path.join(build, 'spec.json'); S = json.load(open(sp)); L = {s['id']: s['light'] for s in plan['picture']['shots']}
for s in S['shots']: s['light'] = L.get(s['id'], s['light'])
json.dump(S, open(sp, 'w'), ensure_ascii=False, indent=1)
ts = [s['t0'] for s in S['shots']] + [S['duration']]; pts = []
for i, s in enumerate(S['shots']):
    if ts[i + 1] - ts[i] < 0.3: continue
    pts += [(s['id'], round(ts[i] + f * (ts[i + 1] - ts[i]), 2)) for f in (0.25, 0.5, 0.75)]
out = os.path.join(build, 'night_stills.png')
subprocess.run([os.environ.get('NODE', 'node'), os.path.join(FS, 'engine/plan/render.mjs'), build, '--stills', ','.join(str(t) for _, t in pts),
                '--sheet', out, '--cols', str(len(pts))], check=True, capture_output=True,
               env=dict(os.environ, NODE_PATH=os.environ.get('NODE_PATH', '/root/work/node_modules')))
a = np.asarray(Image.open(out).convert('L')); w = a.shape[1] // len(pts); per = {}
for k, (sid, t) in enumerate(pts):
    b = a[30:, k * w:(k + 1) * w]; per.setdefault(sid, []).append((float(np.median(b)), float((b < 16).mean() * 100)))
for sid, v in per.items():
    m = np.median([x for x, _ in v]); bk = np.median([y for _, y in v]); ok = 40 <= m <= 59 and bk <= 25
    print(f"{sid}: median {m:.0f}, black {bk:.0f}%{'' if ok else '  <- outside 40-59 / black <= 25% (fine only for black cards and non-threat dark wides)'}")
print('sheet:', out)
