# Measure the "bor" word in a take: find syllable nuclei by band energy, take nucleus #k (1-based) after an optional start time,
# report vowel duration, F1/F2 at 20/50/80 %, glide (formant movement), pitch drift and number of energy peaks inside the word.
import sys, numpy as np, soundfile as sf
from scipy import signal
def load(p):
    x, sr = sf.read(p); x = x.mean(1) if x.ndim > 1 else x
    return signal.resample_poly(x, 16000, sr), 16000
def env(x, sr):
    b = signal.sosfilt(signal.butter(4, [300, 2500], 'band', fs=sr, output='sos'), x)
    e = np.sqrt(np.convolve(b ** 2, np.ones(int(0.03 * sr)) / int(0.03 * sr), 'same')); return 20 * np.log10(e + 1e-9)
def formants(fr, sr):
    fr = np.append(fr[0], fr[1:] - 0.97 * fr[:-1]) * np.hamming(len(fr)); o = 18
    r = np.correlate(fr, fr, 'full')[len(fr) - 1:len(fr) + o]
    if r[0] <= 0: return None
    from scipy.linalg import solve_toeplitz
    a = solve_toeplitz(r[:o], -r[1:o + 1]); rts = np.roots(np.r_[1, a]); rts = rts[np.imag(rts) > 0]
    f = np.angle(rts) * sr / (2 * np.pi); bw = -np.log(np.abs(rts)) * sr / np.pi
    f = np.sort(f[(f > 200) & (bw < 450)]); return f[:2] if len(f) >= 2 else None
def pitch(fr, sr):
    fr = fr - fr.mean(); c = np.correlate(fr, fr, 'full')[len(fr) - 1:]; lo, hi = int(sr / 400), int(sr / 70)
    k = lo + np.argmax(c[lo:hi]); return sr / k if c[k] > 0.3 * c[0] else np.nan
def measure(p, k, t0=0.0, t1=None):
    x, sr = load(p); e = env(x, sr); hop = int(0.01 * sr); E = e[::hop]; n0 = int(t0 / 0.01); n1 = len(E) if t1 is None else int(t1 / 0.01)
    floor = np.percentile(E, 20); pk, _ = signal.find_peaks(E[n0:n1], height=floor + 18, prominence=6, distance=8); pk = pk + n0
    if len(pk) < k: return {'err': f'only {len(pk)} peaks'}
    c = pk[k - 1]; thr = E[c] - 12
    a = c
    while a > 0 and E[a] > thr: a -= 1
    b = c
    while b < len(E) - 1 and E[b] > thr: b += 1
    seg = x[a * hop:b * hop]; dur = (b - a) * 0.01
    tr = []
    for u in np.linspace(0.15, 0.85, 8):
        m = int(u * len(seg)); fr = seg[max(0, m - 200):m + 200]
        if len(fr) < 400: continue
        f = formants(fr, sr); tr.append((u, f, pitch(fr, sr)))
    fs = [t for t in tr if t[1] is not None]
    F = lambda u: min(fs, key=lambda t: abs(t[0] - u))[1]
    f20, f50, f80 = F(0.2), F(0.5), F(0.8)
    inner = signal.find_peaks(E[a:b], prominence=3)[0]
    ps = [t[2] for t in tr if not np.isnan(t[2])]
    return {'start': round(a * 0.01, 2), 'dur': round(dur, 2), 'F20': [int(v) for v in f20], 'F50': [int(v) for v in f50], 'F80': [int(v) for v in f80],
            'glide': int(abs(f80[0] - f20[0]) + abs(f80[1] - f20[1])), 'peaks_in_word': len(inner), 'pitch_drift': round(float(ps[-1] - ps[0]), 1) if len(ps) > 1 else None}
if __name__ == '__main__':
    p, k = sys.argv[1], int(sys.argv[2]); t0 = float(sys.argv[3]) if len(sys.argv) > 3 else 0.0; t1 = float(sys.argv[4]) if len(sys.argv) > 4 else None
    print(p.split('/')[-1], measure(p, k, t0, t1))
