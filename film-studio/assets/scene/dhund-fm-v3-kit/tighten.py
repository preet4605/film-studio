# Shrink silent gaps between words inside a line (and between lines) to at most MAX seconds.
# Cuts the silence out of voice/voice.wav and shifts every time in timeline.json to match.
import sys, json, numpy as np, soundfile as sf
P, MAXIN, MAXLINE = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
# optional 4th arg: per-line max pause before a line, e.g. 'm1:1.0,o3:1.3'
KEEP = dict((k, float(v)) for k, v in (x.split(':') for x in sys.argv[4].split(','))) if len(sys.argv) > 4 else {}
tl = json.load(open(f'{P}/timeline.json')); v, sr = sf.read(f'{P}/voice/voice.wav')
words = sorted(tl['words'], key=lambda w: w['start_s'])
cuts = []  # (at, amount): remove `amount` seconds starting at `at`
for a, b in zip(words, words[1:]):
    gap = b['start_s'] - a['end_s']; lim = MAXIN if a['line_id'] == b['line_id'] else KEEP.get(b['line_id'], MAXLINE)
    if gap > lim: cuts.append((a['end_s'] + (gap - lim) / 2 * 0 + 0.05, gap - lim))
def shift(t):
    return t - sum(amt for at, amt in cuts if at < t - 1e-6) if True else t
keep = np.ones(len(v), bool)
for at, amt in cuts: keep[int(at * sr):int((at + amt) * sr)] = False
v2 = v[keep]; sf.write(f'{P}/voice/voice.wav', v2, sr)
def fix(o):
    if isinstance(o, dict):
        for k, val in o.items():
            if k.endswith('_s') and isinstance(val, (int, float)) and k != 'duration_s': o[k] = round(shift(val), 3)
            else: fix(val)
    elif isinstance(o, list):
        for x in o: fix(x)
fix(tl); tl['duration_s'] = round(len(v2) / sr, 3)
json.dump(tl, open(f'{P}/timeline.json', 'w'), ensure_ascii=False, indent=1)
print('cut', round(sum(a for _, a in cuts), 2), 's in', len(cuts), 'gaps; new duration', tl['duration_s'])
