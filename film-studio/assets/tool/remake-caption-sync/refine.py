"""refine.py AUDIO LINES_JSON HEARD_JSON: Whisper gives a word's start at the end of the word before, so a pause lands
inside the next line's start. Refine each heard start to the first speech-band energy rise after it, then print drift."""
import sys, json, numpy as np, soundfile as sf, scipy.signal as ss
A, LJ, HJ = sys.argv[1:4]
x, sr = sf.read(A); x = x.mean(1) if x.ndim > 1 else x
b, a = ss.butter(4, [300 / (sr / 2), 3000 / (sr / 2)], 'band'); y = ss.filtfilt(b, a, x)
hop = int(sr * 0.01); e = np.sqrt(np.convolve(y ** 2, np.ones(hop * 3) / (hop * 3), 'same')[::hop]); ed = 20 * np.log10(e + 1e-9)
L = json.load(open(LJ)); H = json.load(open(HJ)); out = []; ds = []
for l, h in zip(L, H):
    if h[3] is None: out.append(h); continue
    s0 = h[0]; i0, i1 = int(max(0, s0 - 0.05) * 100), int((s0 + 1.2) * 100)
    seg = ed[i0:i1]; lo = np.percentile(seg, 10); hi = np.percentile(ed[i0:i1 + 100], 90)
    thr = lo + 0.5 * (hi - lo); k = np.argmax(seg > thr) if (seg > thr).any() else 0
    rs = round(min((i0 + k) / 100, h[1] - 0.2), 2); out.append([rs, h[1], h[2], h[3]]); ds.append(l[0] - rs)
    flag = ' <-' if abs(l[0] - rs) > 0.25 else ''
    print(f"{l[0]:7.2f} -> {rs:7.2f}  {l[0]-rs:+.2f}{flag}  {l[2][:40]}")
d = np.abs(ds); print(f"refined drift: median {np.median(d):.2f}, max {d.max():.2f}, over 0.25 s: {(d > 0.25).sum()}/{len(d)}, over 0.5 s: {(d > 0.5).sum()}")
json.dump(out, open(HJ.replace('.json', '_ref.json'), 'w'), ensure_ascii=False)
