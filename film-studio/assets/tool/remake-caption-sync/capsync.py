"""capsync.py AUDIO LINES_JSON OUT_JSON [--words W.json]
Whisper (large-v3-turbo) word timestamps on the audio, align the caption lines' words to what is heard,
print the drift of every caption (start/end vs heard), write re-timed lines to OUT_JSON."""
import sys, json, re, difflib, os, numpy as np
A, LJ, OUT = sys.argv[1:4]
WJ = sys.argv[sys.argv.index('--words') + 1] if '--words' in sys.argv else None
def norm(w):
    w = re.sub(r'[*।,.!?…"“”‘’\'\-—:;()]', '', w)
    w = w.replace('़', '').replace('ँ', 'ं').replace('ॉ', 'ा')
    return w.strip()
if WJ and os.path.exists(WJ):
    heard = json.load(open(WJ))
else:
    os.environ.setdefault('HF_HUB_OFFLINE', '1')
    import soundfile as sf, torch, scipy.signal as ss
    from transformers import pipeline
    p = pipeline("automatic-speech-recognition", model="openai/whisper-large-v3-turbo", dtype=torch.float32, device="cpu")
    x, sr = sf.read(A)
    if x.ndim > 1: x = x.mean(1)
    x = ss.resample_poly(x, 16000, sr).astype('float32')
    heard = []
    # 8 s windows with 1 s overlap (word timestamps on long windows run out of memory); keep words whose start falls in the window core
    W, O = 8.0, 1.0; t0 = 0.0; dur = len(x) / 16000
    while t0 < dur:
        a, b = max(0, t0 - O), min(dur, t0 + W + O)
        r = p({"raw": x[int(a * 16000):int(b * 16000)], "sampling_rate": 16000}, return_timestamps="word", generate_kwargs={"language": "hi", "task": "transcribe"})
        for c in r['chunks']:
            s, e = c['timestamp']; s = a + (s or 0); e = a + (e if e is not None else (s - a) + 0.3)
            if t0 <= s < t0 + W or (t0 + W >= dur and s >= t0): heard.append([c['text'].strip(), round(s, 3), round(e, 3)])
        t0 += W
    if WJ: json.dump(heard, open(WJ, 'w'), ensure_ascii=False, indent=0)
L = json.load(open(LJ))
sw = [(li, w) for li, l in enumerate(L) for w in l[2].split() if norm(w)]
hn = [norm(h[0]) for h in heard]; sn = [norm(w) for _, w in sw]
sm = difflib.SequenceMatcher(None, sn, hn, autojunk=False)
m = {}
for op, i1, i2, j1, j2 in sm.get_opcodes():
    if op == 'equal':
        for k in range(i2 - i1): m[i1 + k] = j1 + k
    elif op == 'replace':  # fuzzy: pair in order when lengths are close
        for k in range(min(i2 - i1, j2 - j1)):
            if difflib.SequenceMatcher(None, sn[i1 + k], hn[j1 + k]).ratio() >= 0.5: m[i1 + k] = j1 + k
out = []; idx = 0
print(f"{'#':>3} {'cap_s':>6} {'heard_s':>7} {'d_start':>7} {'cap_e':>6} {'heard_e':>7} {'d_end':>6} matched  text")
for li, l in enumerate(L):
    ks = [k for k, (lj, _) in enumerate(sw) if lj == li]
    hits = [m[k] for k in ks if k in m]
    if hits:
        hs, he = heard[min(hits)][1], heard[max(hits)][2]
        # if the first/last script word is unmatched, extend by the gap in words (approx 0.3 s/word)
        if ks[0] not in m: hs -= 0.3 * (ks.index(min(k for k in ks if k in m)))
        if ks[-1] not in m: he += 0.3 * (len(ks) - 1 - ks.index(max(k for k in ks if k in m)))
    else: hs = he = None
    ok = f"{len(hits)}/{len(ks)}"
    if hs is None: print(f"{li:>3} {l[0]:>6.2f} {'?':>7} {'':>7} {l[1]:>6.2f} {'?':>7} {'':>6} {ok:>7}  {l[2]}"); out.append([l[0], l[1], l[2], None]); continue
    print(f"{li:>3} {l[0]:>6.2f} {hs:>7.2f} {l[0]-hs:>+7.2f} {l[1]:>6.2f} {he:>7.2f} {l[1]-he:>+6.2f} {ok:>7}  {l[2]}")
    out.append([round(hs, 2), round(he, 2), l[2], [heard[min(hits)][0], heard[max(hits)][0]]])
json.dump(out, open(OUT, 'w'), ensure_ascii=False, indent=0)
d = [abs(o[0] - l[0]) for o, l in zip(out, L) if o[3] is not None]
print(f"start drift: median {np.median(d):.2f} s, max {max(d):.2f} s, over 0.25 s: {sum(x > 0.25 for x in d)}/{len(d)}")
