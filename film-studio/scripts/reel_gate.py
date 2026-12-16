#!/usr/bin/env python3
"""reel_gate.py: hard gate on the DELIVERED reel. Exit 1 on any FAIL; nothing goes to Love until it prints PASS.

Built from the Boring reel (Dec 11 2026, v1 -> v2c). Every check here caught, or would have caught, a real miss:
  v1 night luma 22 with 61% black (creature never seen), v2.2 luma drifted to 62 unnoticed, a push-in too fast,
  -14 LUFS with 42 hits up to +23 dB, a tape hiss 20 dB too loud (scaling bug), a stop click whose tail hummed,
  a cover that showed the climax.

Usage (night reel, full):
  python3 scripts/reel_gate.py --video out/reel.mp4 --night --max 90 \
      --voice out/voice.wav --sfx out/sfx.wav [--stem tapehiss=out/hiss.wav:-30] \
      --threat 0-3,19-21,32-35 --holds 89.3-89.8 --quiet 88.6-89.3 \
      --cover out/cover.jpg --cover-t 3.6 --gates films/<name>/GATES.md
Day reel: drop --night (luma target becomes >= 110 median). Remake: add --remake (no LUFS/hit gates on creator audio).
Writes <video>.gate.json next to the video.
"""
import argparse, json, os, re, subprocess, sys
import numpy as np

R = []  # (status, name, detail)
def res(ok, name, detail, warn=False):
    R.append(('PASS' if ok else ('WARN' if warn else 'FAIL'), name, detail))

def spans(s):
    out = []
    for p in (s or '').split(','):
        p = p.strip()
        if p:
            a, b = p.split('-'); out.append((float(a), float(b)))
    return out
def inside(t, sp, pad=0.0):
    return any(a - pad <= t <= b + pad for a, b in sp)

def probe_dur(v):
    o = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', v], capture_output=True, text=True).stdout
    return float(o.strip())

def frames(v, fps=10, w=270, h=480):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-vf', f'fps={fps},scale={w}:{h},format=gray', '-f', 'rawvideo', '-'], capture_output=True)
    a = np.frombuffer(p.stdout, np.uint8)
    return a.reshape(-1, h, w)

def ebur(v):
    p = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', v, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
    t = p.stderr[p.stderr.rfind('Summary:'):]
    g = lambda k: float(re.search(k + r':\s*(-?[\d.]+|-inf)', t).group(1).replace('-inf', '-99'))
    return g('I'), g('LRA'), g('Peak')

def load_mono(p, sr=48000):
    import soundfile as sf
    from scipy import signal
    x, r = sf.read(p, dtype='float64'); x = x.mean(1) if x.ndim > 1 else x
    if r != sr: x = signal.resample_poly(x, sr, r)
    return x

def rms_db(x, sr, win):
    n = int(win * sr); c = np.convolve(x ** 2, np.ones(n) / n, mode='same')
    return 10 * np.log10(c + 1e-15)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--video', required=True)
    ap.add_argument('--night', action='store_true')
    ap.add_argument('--remake', action='store_true', help='creator audio: skip loudness/hit/bed gates')
    ap.add_argument('--max', type=float, default=90.0, help='max length s (night 90, day 160)')
    ap.add_argument('--min', type=float, default=0.0)
    ap.add_argument('--lufs', type=float, default=-17.0); ap.add_argument('--lufs-tol', type=float, default=1.0)
    ap.add_argument('--tp', type=float, default=-1.5)
    ap.add_argument('--luma', default='40-55', help='night median-luma band for the reel and every --threat window')
    ap.add_argument('--black', type=float, default=25.0, help='max %% of pixels < 16 in --threat windows (night)')
    ap.add_argument('--threat', default='', help='creature/scare windows "a-b,c-d" (s): must be seen (luma band, black cap)')
    ap.add_argument('--holds', default='', help='designed still holds (end card, cut to black) exempt from the motion gate')
    ap.add_argument('--still', type=float, default=1.0, help='max s of a frozen picture outside --holds')
    ap.add_argument('--max-motion', type=float, default=14.0, help='max mean abs frame diff (10 fps, 270x480) held over 0.5 s outside hits: catches too-fast pushes')
    ap.add_argument('--hit-windows', default='', help='hit/shake windows exempt from the max-motion gate')
    ap.add_argument('--voice', help='voice stem (wav)'); ap.add_argument('--sfx', help='everything-but-voice stem (wav)')
    ap.add_argument('--stem', action='append', default=[], help='name=path:maxdb  a layer measured alone; FAIL if its RMS re voice > maxdb')
    ap.add_argument('--max-hits', type=int, default=10); ap.add_argument('--hit-db', type=float, default=5.0)
    ap.add_argument('--bed', default='11-21', help='bed dB under the voice while the voice talks')
    ap.add_argument('--quiet', default='', help='designed silences exempt from the dead-air gate')
    ap.add_argument('--dead', type=float, default=0.85, help='max s of dead air (sfx bus 40 dB under voice, voice silent)')
    ap.add_argument('--cover'); ap.add_argument('--cover-t', type=float, help='time of the cover frame in the reel')
    ap.add_argument('--setup-frac', type=float, default=0.25, help='cover frame must come from the first N of the reel (no twist)')
    ap.add_argument('--gates', help='GATES.md: every manual box must be [x] with a note')
    ap.add_argument('--only', choices=['picture'], help='stage gate: picture checks only (render before sound)')
    ap.add_argument('--genre', default='horror', help="horror (default) is always gated dark: run it with --night (Love, Dec 16: 'if video is horror then use dark not light')")
    a = ap.parse_args()

    dur = probe_dur(a.video)
    res(a.min <= dur <= a.max, 'length', f'{dur:.2f} s (allowed {a.min:g}-{a.max:g})')

    # ---------- picture ----------
    F = frames(a.video); fps = 10
    med = np.median(F.reshape(len(F), -1), axis=1); blk = (F < 16).reshape(len(F), -1).mean(1) * 100
    lo, hi = map(float, a.luma.split('-'))
    if a.night:
        m = float(np.median(med)); b = float(np.median(blk))
        res(lo - 4 <= m <= hi + 4, 'night luma (whole reel)', f'median {m:.1f} (target {lo:g}-{hi:g}, v1 failed at 22, v2.2 drifted to 62); black {b:.1f}%')
        for s0, s1 in spans(a.threat):
            i0, i1 = int(s0 * fps), max(int(s0 * fps) + 1, int(s1 * fps))
            mm, bb = float(np.median(med[i0:i1])), float(np.median(blk[i0:i1]))
            res(lo <= mm <= hi and bb <= a.black, f'threat {s0:g}-{s1:g} s seen', f'luma {mm:.1f}, black {bb:.1f}% (need {lo:g}-{hi:g}, <= {a.black:g}%)')
        if not a.threat:
            res(False, 'threat windows', 'night reel needs --threat windows (creature/scare on screen, ~25-30% of runtime)')
        else:
            share = sum(b - a_ for a_, b in spans(a.threat)) / dur * 100
            res(share >= 22, 'threat screen share', f'{share:.0f}% of runtime (need >= 22%, aim 25-30%)')
    else:
        m = float(np.median(med))
        if a.genre == 'horror': res(False, 'horror is dark', f'median {m:.1f}: a horror reel is gated with --night (40-55) whatever its posting slot (Love, Dec 16)')
        else: res(m >= 110, 'day luma', f'median {m:.1f} (non-horror day reels read bright, >= 110)')
    d = np.abs(np.diff(F.astype(np.int16), axis=0)).reshape(len(F) - 1, -1).mean(1)
    holds = spans(a.holds); hw = spans(a.hit_windows)
    run = best = 0; best_t = 0
    for i, v in enumerate(d):
        t = (i + 1) / fps
        if v < 0.35 and not inside(t, holds): run += 1
        else: run = 0
        if run > best: best, best_t = run, t
    res(best / fps <= a.still, 'no frozen picture', f'longest still {best / fps:.1f} s at {best_t:.1f} s (max {a.still:g} s outside --holds)')
    k = int(0.5 * fps); fast = [(i / fps, float(d[i:i + k].min())) for i in range(len(d) - k) if d[i:i + k].min() > a.max_motion and not inside(i / fps, hw, 0.6)]
    worst = max(fast, key=lambda z: z[1]) if fast else None
    res(not fast, 'camera not too fast', f'sustained frame change > {a.max_motion:g} at {worst[0]:.1f} s ({worst[1]:.1f})' if worst else f'max sustained {max([d[i:i+k].min() for i in range(len(d)-k) if not inside(i / fps, hw, 0.6)] or [0]):.1f} outside hit windows (limit {a.max_motion:g})')

    if a.only == 'picture': finish(a, dur)  # the picture-only render has no audio yet

    # ---------- sound ----------
    if not a.remake:
        I, LRA, TP = ebur(a.video)
        res(abs(I - a.lufs) <= a.lufs_tol, 'loudness', f'{I:.1f} LUFS (target {a.lufs:g} +/- {a.lufs_tol:g}; Love\'s reels -17.1/-17.2)')
        res(TP <= a.tp, 'true peak', f'{TP:.1f} dBTP (max {a.tp:g})')
        res(2 <= LRA <= 7, 'loudness range', f'{LRA:.1f} LU (Love\'s reels 2-4.5)', warn=True)
        if a.voice and a.sfx:
            sr = 48000; v = load_mono(a.voice); s = load_mono(a.sfx); n = max(len(v), len(s)); v, s = np.pad(v, (0, n - len(v))), np.pad(s, (0, n - len(s)))  # pad, don't cut: the last hit often lands after the last word
            V4 = rms_db(v, sr, 0.4); act = V4 > np.percentile(V4, 95) - 20
            vref = float(np.median(V4[act]))
            S4 = rms_db(s, sr, 0.4)
            # hits: 400 ms sfx peaks >= hit_db over the voice level, 0.8 s apart
            from scipy import signal
            pk, pr = signal.find_peaks(S4[::480], height=vref + a.hit_db, distance=80)
            hits = [(p / 100, float(S4[::480][p] - vref)) for p in pk]
            res(len(hits) <= a.max_hits, 'big hits', f'{len(hits)} over +{a.hit_db:g} dB (max {a.max_hits}; v1 had 42): ' + ', '.join(f'{t:.1f}s +{g:.1f}' for t, g in hits))
            if hits:
                last = hits[-1][1]; top = max(g for _, g in hits)
                res(last >= top - 0.6, 'last hit loudest', f'last +{last:.1f}, loudest +{top:.1f}')
            blo, bhi = map(float, a.bed.split('-'))
            talk = act[::480]; bed = float(np.median(S4[::480][talk]) - vref)
            res(-bhi <= bed <= -blo, 'bed under voice', f'{bed:.1f} dB re voice while talking (need {-bhi:g} to {-blo:g})')
            # dead air: voice silent AND sfx bus 40 dB under the voice level
            E = rms_db(s, sr, 0.05)[::480]; Vs = rms_db(v, sr, 0.05)[::480]
            dead = (E < vref - 40) & (Vs < vref - 30); q = spans(a.quiet); run = best = 0; bt = 0
            for i, dv in enumerate(dead):
                t = i / 100
                run = run + 1 if (dv and not inside(t, q)) else 0
                if run > best: best, bt = run, t
            res(best / 100 <= a.dead, 'no dead air', f'longest {best / 100:.2f} s at {bt:.1f} s (max {a.dead:g} s outside --quiet)')
            for spec in a.stem:
                name, rest = spec.split('=', 1); path, mx = rest.rsplit(':', 1)
                x = load_mono(path)[:n]; X = rms_db(x, sr, 0.4)[::480]; on = X > X.max() - 40
                lvl = float(np.median(X[on]) - vref) if on.any() else -99
                f, pxx = signal.welch(x, sr, nperseg=8192); tot = pxx.sum() + 1e-20
                hf = 10 * np.log10(pxx[f > 5000].sum() / tot + 1e-12); lf = 10 * np.log10(pxx[f < 80].sum() / tot + 1e-12)
                res(lvl <= float(mx), f'stem {name}', f'{lvl:.1f} dB re voice while sounding (max {mx}); >5 kHz {hf:.1f} dB, <80 Hz {lf:.1f} dB')
        else:
            res(False, 'stems', 'pass --voice and --sfx: hits, bed and dead air are measured on stems, not guessed')

    # ---------- cover ----------
    if a.cover:
        ok = os.path.exists(a.cover) and os.path.getsize(a.cover) < 8e6
        res(ok, 'cover file', a.cover)
        if a.cover_t is None: res(False, 'cover frame time', 'give --cover-t (the frame the cover is built from)')
        else: res(a.cover_t <= a.setup_frac * dur, 'cover shows setup only', f'frame at {a.cover_t:g} s = {a.cover_t / dur * 100:.0f}% (max {a.setup_frac * 100:.0f}%: no twist, ending line, reveal object or climax)')
    else:
        res(False, 'cover', 'pass --cover and --cover-t')

    # ---------- manual gates ----------
    if a.gates:
        txt = open(a.gates, encoding='utf-8').read()
        open_ = re.findall(r'^- \[ \] (.+)$', txt, re.M); bare = [l for l in re.findall(r'^- \[x\] (.+)$', txt, re.M | re.I) if '::' not in l]
        res(not open_, 'manual gates ticked', f'{len(open_)} open: ' + ' | '.join(o[:60] for o in open_[:6]) if open_ else 'all ticked')
        res(not bare, 'manual gates have evidence', 'each [x] needs "item :: what you saw/measured"' + (f'; missing on {len(bare)}' if bare else ''))
    else:
        res(False, 'GATES.md', 'pass --gates films/<name>/GATES.md (copy templates/GATES.md)')

    finish(a, dur)

def finish(a, dur):
    w = max(len(n) for _, n, _ in R)
    for st, n, dt in R: print(f'{st:4}  {n:<{w}}  {dt}')
    fails = [r for r in R if r[0] == 'FAIL']
    json.dump({'video': a.video, 'duration': dur, 'results': R, 'pass': not fails}, open(a.video + '.gate.json', 'w'), indent=1, ensure_ascii=False)
    print('GATE', 'PASS' if not fails else f'FAIL ({len(fails)})')
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
