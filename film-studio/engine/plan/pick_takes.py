#!/usr/bin/env python3
"""Pick the best take of every line by ear-proxy: Whisper (the gate's model) word accuracy against the script, then pace.
usage: pick_takes.py <voice_job_out_dir> <script.txt> <prefix> <cfg_out.json> [--tempo 1.3 --pause 0.65 --slow n6=1.0,c1=1.0]
script.txt: voice.py format ("id | speaker | pause | text"); takes are <prefix><id>_t<k>.wav (or <prefix><id>.wav).
Writes an assemble_multi.py config and prints a per-line table (chosen take, exact words, near misses)."""
import sys, os, json, glob, subprocess, argparse
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'scripts'))
os.environ.setdefault('HF_HUB_OFFLINE', '1')
import ship_gate as G

ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('script'); ap.add_argument('prefix'); ap.add_argument('cfg')
ap.add_argument('--tempo', type=float, default=1.3); ap.add_argument('--pause', type=float, default=0.65)
ap.add_argument('--slow', default='', help='per-line tempo for scare lines, e.g. n6=1.0,c1=1.0 (their pauses stay at 1.0)')
ap.add_argument('--fx', default='', help='per-line fx, e.g. c1=close')
ap.add_argument('--pitch', default='', help='per-line pitch shift in semitones, e.g. b1=3,d1=-1')
a = ap.parse_args()
slow = dict((k, float(v)) for k, v in (x.split('=') for x in a.slow.split(',') if x))
fx = dict(x.split('=') for x in a.fx.split(',') if x)
pitch = dict((k, float(v)) for k, v in (x.split('=') for x in a.pitch.split(',') if x))
cfg = {'tempo': a.tempo, 'pause_scale': a.pause, 'tail_s': 0, 'lines': {}}; rows = []
for ln in open(a.script, encoding='utf-8'):
    if '|' not in ln: continue
    lid, sp, _, text = [x.strip() for x in ln.split('|')]
    takes = sorted(glob.glob(os.path.join(a.out, f'{a.prefix}{lid}_t*.wav'))) or [os.path.join(a.out, f'{a.prefix}{lid}.wav')]
    best = None
    for t in takes:
        w16 = t + '.16k.wav'
        if not os.path.exists(w16): subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', t, '-ac', '1', '-ar', '16000', w16], check=True)
        heard = G.heard_words(w16, w16 + '.heard.json', False); sw = text.split(); m = G.align(sw, heard)
        score = sum(r for _, r in m.values()) / max(1, len(sw))
        miss = [f'{sw[k]}->{heard[m[k][0]][0]}' for k in m if m[k][1] < 1.0] + [sw[k] + '->-' for k in range(len(sw)) if k not in m]
        if best is None or score > best[0] + 1e-6: best = (score, t, miss)
    e = {'wav': best[1], 'fx': fx.get(lid, 'none'), 'lufs': -18}
    if lid in slow: e.update(tempo=slow[lid], pause_scale=1.0)
    if lid in pitch: e['pitch_st'] = pitch[lid]
    cfg['lines'][lid] = e; rows.append((lid, os.path.basename(best[1]), best[0], best[2]))
json.dump(cfg, open(a.cfg, 'w'), ensure_ascii=False, indent=1)
for lid, f, s, miss in rows: print(f'{lid:4} {f:18} {s:.2f}  {", ".join(miss[:5])}')
