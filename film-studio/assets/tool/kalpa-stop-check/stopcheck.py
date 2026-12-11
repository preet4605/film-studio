# Does the "bor" word end in a stop (g/d/b: closure + release burst) or in an r (short dip, voicing goes on, no burst)?
# usage: stopcheck.py file k t0 [t1]: nucleus #k after t0 (as borcheck.py), then look 0-260 ms after the vowel's peak.
import sys, numpy as np, soundfile as sf
from scipy import signal
sys.path.insert(0, __file__.rsplit('/', 1)[0]); from borcheck import load, env
def bandE(x, sr, lo, hi, win=0.01, hop=0.005):
    b = signal.sosfilt(signal.butter(4, [lo, hi], 'band', fs=sr, output='sos'), x); n = int(win * sr); h = int(hop * sr)
    return np.array([10 * np.log10(np.mean(b[i:i + n] ** 2) + 1e-12) for i in range(0, len(b) - n, h)])
def pauses(p, min_s=0.12):
    x, sr = load(p); e = env(x, sr)[::int(0.01 * sr)]; q = e < np.percentile(e, 20) + 6; out = []; i = 0
    while i < len(q):
        if q[i]:
            j = i
            while j < len(q) and q[j]: j += 1
            if (j - i) * 0.01 >= min_s: out.append((round(i * 0.01, 2), round(j * 0.01, 2)))
            i = j
        else: i += 1
    return out
def check(p, k, t0, t1=None):
    x, sr = load(p); e = env(x, sr); hop = int(0.01 * sr); E = e[::hop]; n0 = int(t0 / 0.01); n1 = len(E) if t1 is None else int(t1 / 0.01)
    floor = np.percentile(E, 20); pk, _ = signal.find_peaks(E[n0:n1], height=floor + 18, prominence=6, distance=8); pk = pk + n0
    if len(pk) < k: return {'err': f'only {len(pk)} peaks'}
    c = pk[k - 1] * 0.01
    mid = bandE(x, sr, 300, 2500); low = bandE(x, sr, 80, 400); hi = bandE(x, sr, 2500, 6000)
    a = int(c / 0.005); seg = slice(a, a + 52)  # 260 ms after the vowel peak
    m, l, h = mid[seg], low[seg], hi[seg]; ref = mid[a]
    dip = m < ref - 18; run = best = 0; end = 0
    for i, d in enumerate(dip):
        run = run + 1 if d else 0
        if run > best: best, end = run, i
    clos = best * 0.005
    burst = float(np.max(np.diff(h[max(0, end - best):min(len(h), end + 4)]))) if best else 0.0
    voice_bar = float(np.mean(l[end - best + 1:end + 1]) - l[0]) if best else 0.0
    # min of mid-band dip depth in the first 150 ms (an r dips a little; a stop closes)
    depth = float(ref - np.min(m[:30]))
    verdict = 'STOP-like (g)' if clos >= 0.035 and burst >= 9 else ('r-like' if clos <= 0.03 else 'unclear')
    return {'vowel_peak_s': round(c, 2), 'closure_ms': int(clos * 1000), 'depth_db': round(depth, 1), 'burst_db': round(burst, 1), 'voice_bar_db': round(voice_bar, 1), 'verdict': verdict}
if __name__ == '__main__':
    p = sys.argv[1]
    if sys.argv[2] == 'pauses': print(p.split('/')[-1], pauses(p)); sys.exit()
    k = int(sys.argv[2]); t0 = float(sys.argv[3]); t1 = float(sys.argv[4]) if len(sys.argv) > 4 else None
    print(p.split('/')[-1], check(p, k, t0, t1))
