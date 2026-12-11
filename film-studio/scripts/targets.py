#!/usr/bin/env python3
"""targets.py: reference-first numbers. Measure a proven reel, write targets.json, then check every build against it.

  measure:  python3 scripts/targets.py measure <ref.mp4> [<ref2.mp4>] --out films/<name>/targets.json [--perf '{"avg_watch_s":31.3,"skip_pct":31.9,"shares_per_1k":16.6}']
  compare:  python3 scripts/targets.py compare films/<name>/targets.json <build.mp4>   (exit 1 on any FAIL)
  record:   python3 scripts/targets.py record <posted.mp4> --perf '{...}' --log $FS/references/perf_log.json

What it measures (same code for the reference and the build, so the comparison is fair):
  length, loudness (I / LRA / TP), pace (syllable peaks/s in speech, per 10% section), pauses (count, longest, share),
  hits (400 ms mix peaks >= 5 dB over the median speech level, count and level, last vs loudest),
  picture: median luma, black % (<16), mean in-shot motion, cuts (shot length median), per 10% section.
Measured, not heard: no listening model runs here, so pace is syllable peaks, not words.
"""
import argparse, json, os, re, subprocess, sys
import numpy as np
from scipy import signal

SR = 16000

def audio(v):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-map', '0:a:0', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True)
    return np.frombuffer(p.stdout, np.float32).astype(np.float64)

def chans(v):
    o = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=channels', '-of', 'csv=p=0', v], capture_output=True, text=True).stdout.strip()
    return int(o) if o.isdigit() else 0

def ebur(v):
    p = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', v, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
    t = p.stderr[p.stderr.rfind('Summary:'):]
    g = lambda k: float(re.search(k + r':\s*(-?[\d.]+|-inf)', t).group(1).replace('-inf', '-99'))
    return g('I'), g('LRA'), g('Peak')

def frames(v, fps=10):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-vf', f'fps={fps},scale=180:320,format=gray', '-f', 'rawvideo', '-'], capture_output=True)
    return np.frombuffer(p.stdout, np.uint8).reshape(-1, 320, 180)

def env_db(x, win, hop=0.01):
    n, h = int(win * SR), int(hop * SR); c = np.convolve(x ** 2, np.ones(n) / n, mode='same')[::h]
    return 10 * np.log10(c + 1e-15)

def measure(v):
    x = audio(v); dur = len(x) / SR
    I, LRA, TP = ebur(v)
    sp = signal.sosfilt(signal.butter(4, [300, 3000], 'band', fs=SR, output='sos'), x)
    e = env_db(sp, 0.03); act = e > np.percentile(e, 90) - 18      # speech-band activity
    pk, _ = signal.find_peaks(e, height=np.percentile(e, 90) - 15, prominence=4, distance=10)  # syllable nuclei, >=100 ms apart
    # pauses: speech band 20 dB under its active median for >= 0.25 s
    med = np.median(e[act]); q = e < med - 20; gaps = []; i = 0
    while i < len(q):
        if q[i]:
            j = i
            while j < len(q) and q[j]: j += 1
            if j - i >= 25: gaps.append(((i) / 100, (j - i) / 100))
            i = j
        else: i += 1
    E4 = env_db(x, 0.4); ref = float(np.median(E4[np.repeat(act, 1)[:len(E4)]]))
    hk, _ = signal.find_peaks(E4, height=ref + 5, distance=80)
    hits = [[round(k / 100, 2), round(float(E4[k] - ref), 1)] for k in hk]
    F = frames(v); med_l = np.median(F.reshape(len(F), -1), 1); blk = (F < 16).reshape(len(F), -1).mean(1) * 100
    d = np.abs(np.diff(F.astype(np.int16), axis=0)).reshape(len(F) - 1, -1).mean(1)
    cut = d > max(25, np.percentile(d, 99)); cuts = np.where(cut)[0] / 10
    shots = np.diff(np.concatenate([[0], cuts, [dur]])); motion = d[~cut]
    sec = lambda arr, rate, f: [round(float(f(arr[int(len(arr) * k / 10):int(len(arr) * (k + 1) / 10)])), 1) for k in range(10)]
    pace_sec = []
    for k in range(10):
        a0, a1 = dur * k / 10, dur * (k + 1) / 10; n_pk = ((pk / 100 >= a0) & (pk / 100 < a1)).sum(); talk = act[int(a0 * 100):int(a1 * 100)].mean() * (a1 - a0)
        pace_sec.append(round(n_pk / talk, 2) if talk > 0.5 else 0)
    return {
        'file': os.path.basename(v), 'duration_s': round(dur, 2), 'channels': chans(v),
        'lufs': round(I, 1), 'lra': round(LRA, 1), 'true_peak': round(TP, 1),
        'pace_syll_per_s': round(len(pk) / (act.sum() / 100 + 1e-9), 2), 'pace_by_tenth': pace_sec,
        'talk_share_pct': round(act.mean() * 100, 1),
        'pauses_n': len(gaps), 'pause_longest_s': round(max([g[1] for g in gaps] or [0]), 2), 'pauses': gaps[:60],
        'hits_n': len(hits), 'hits': hits, 'hit_max_db': max([h[1] for h in hits] or [0]), 'last_hit_db': hits[-1][1] if hits else 0,
        'luma_median': round(float(np.median(med_l)), 1), 'black_pct': round(float(np.median(blk)), 1),
        'luma_by_tenth': sec(med_l, 10, np.median), 'black_by_tenth': sec(blk, 10, np.median),
        'motion_mean': round(float(motion.mean()), 2), 'motion_by_tenth': sec(motion, 10, np.mean),
        'cuts_n': int(len(cuts)), 'shot_median_s': round(float(np.median(shots)), 2),
    }

# what a build must match, and how closely (abs tolerance, or a relation)
TOL = {
    'duration_s': ('max', None), 'lufs': ('abs', 1.0), 'true_peak': ('le', -1.5),
    'pace_syll_per_s': ('rel', 0.15), 'pause_longest_s': ('le_ref', 0.15),
    'hits_n': ('range', (0.5, 1.6)), 'luma_median': ('abs', 8), 'black_pct': ('le_ref', 10),
    'motion_mean': ('rel', 0.5), 'shot_median_s': ('rel', 0.5), 'talk_share_pct': ('abs', 15),
}

def combine(ms):
    t = {k: (round(float(np.mean([m[k] for m in ms])), 2) if isinstance(ms[0][k], (int, float)) else ms[0][k]) for k in ms[0] if k not in ('file', 'pauses', 'hits')}
    t['refs'] = [m['file'] for m in ms]; t['tolerance'] = {k: list(v) if isinstance(v, tuple) else v for k, v in TOL.items()}
    t['duration_max_s'] = 90 if t['luma_median'] < 80 else 160
    return t

def compare(tj, v):
    T = json.load(open(tj)); B = measure(v); fails = 0
    print(f"{'metric':<18}{'ref':>10}{'build':>10}  verdict")
    for k, (kind, tol) in TOL.items():
        r, b = T.get(k), B.get(k)
        if k == 'duration_s': ok = b <= T.get('duration_max_s', 90); r = T.get('duration_max_s', 90)
        elif kind == 'abs': ok = abs(b - r) <= tol
        elif kind == 'rel': ok = abs(b - r) <= tol * max(abs(r), 1e-6)
        elif kind == 'le': ok = b <= tol
        elif kind == 'le_ref': ok = b <= r + tol
        elif kind == 'range':
            if r < 3:  # the refs' hits sit inside the voice level and aren't found in a finished mix: judge hits with reel_gate stems
                print(f'{k:<18}{r!s:>10}{b!s:>10}  SKIP (refs show no hits by this method; use reel_gate --voice/--sfx)'); continue
            ok = r * tol[0] <= b <= r * tol[1] + 1
        st = 'PASS' if ok else 'FAIL'; fails += not ok
        print(f'{k:<18}{r!s:>10}{b!s:>10}  {st}')
    ok = B['last_hit_db'] >= B['hit_max_db'] - 0.6 if B['hits_n'] else True; fails += not ok
    print(f"{'last hit loudest':<18}{'':>10}{B['last_hit_db']:>10}  {'PASS' if ok else 'FAIL'} (loudest {B['hit_max_db']})")
    print('\nper 10% of runtime (ref / build): what a first viewer feels; score "would they swipe here?" from these')
    print('tenth  pace        luma          black%        motion')
    for i in range(10):
        print(f"{i * 10:>3}%   {T['pace_by_tenth'][i]:>4}/{B['pace_by_tenth'][i]:<5}  {T['luma_by_tenth'][i]:>5}/{B['luma_by_tenth'][i]:<6}  {T['black_by_tenth'][i]:>5}/{B['black_by_tenth'][i]:<6}  {T['motion_by_tenth'][i]:>5}/{B['motion_by_tenth'][i]:<5}")
    if T.get('channels') and B.get('channels') and T['channels'] != B['channels']:
        print(f"\nnote: refs have {T['channels']} channel(s), build {B['channels']}; a mono file plays about 3 dB louder on a phone than its LUFS here says")
    json.dump(B, open(v + '.measure.json', 'w'), indent=1)
    print('COMPARE', 'PASS' if not fails else f'FAIL ({fails})')
    return fails

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('cmd', choices=['measure', 'compare', 'record']); ap.add_argument('paths', nargs='+')
    ap.add_argument('--out'); ap.add_argument('--perf', help='JSON of the reel\'s own numbers (avg_watch_s, skip_pct, shares_per_1k, saves_per_1k...)')
    ap.add_argument('--log'); a = ap.parse_args()
    if a.cmd == 'measure':
        ms = [measure(p) for p in a.paths]; t = combine(ms); t['per_ref'] = ms
        if a.perf: t['perf'] = json.loads(a.perf)
        json.dump(t, open(a.out or 'targets.json', 'w'), indent=1, ensure_ascii=False); print(json.dumps({k: t[k] for k in TOL if k in t}, indent=1))
    elif a.cmd == 'compare':
        sys.exit(1 if compare(a.paths[0], a.paths[1]) else 0)
    else:
        m = measure(a.paths[0]); m['perf'] = json.loads(a.perf or '{}'); log = json.load(open(a.log)) if a.log and os.path.exists(a.log) else []
        log.append(m); json.dump(log, open(a.log or 'perf_log.json', 'w'), indent=1, ensure_ascii=False); print('recorded', m['file'], m['perf'])
