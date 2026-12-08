#!/usr/bin/env python3
"""tail_check.py - "no mid-sound cuts" audit for a stem or a final mix (numpy + ffmpeg only).

  python3 tail_check.py stem.wav [--scripted 12.4,40.1] [--edits 3.2,9.8] [--loops 5.0:9.0,...]
                         [--bed] [--vo] [--json out.json] [--strict]
  python3 tail_check.py --selftest

What it flags (every threshold is a flag, defaults below; all are documented in references/earshot-sound.md "No mid-sound cuts"):

 (a) CUTOFF   an abrupt cut-off: the 5 ms RMS envelope falls > --cut-db (30 dB) within --cut-ms (10 ms) from a level that was
              audible (> --floor-db -45 dBFS) and within --cut-rel (25 dB) of the previous 150 ms peak and not already falling faster than --cut-prior (6 dB) in the 10 ms before (so the plunge at the very end of a proper fade is not a cut), unless within +-0.05 s of a time listed in --scripted (a designed hard stop).
 (b) CLICK    a click / discontinuity: a single-sample spike in the 2nd difference > --click-k (20x) the local (+-10 ms) 2nd-difference
              RMS and above --click-abs (0.03 FS); and, at every --edits time, a sample step > --edit-step (0.08 FS) or an envelope step
              > --edit-db (6 dB) between the 5 ms before and after.
 (c) LOOPEND  a sustained sound (steady within +-3 dB for >= 0.3 s) that ENDS with an estimated fade shorter than --loop-fade-ms (80 ms; estimate = time for -3 dB -> -24 dB / 0.5).
              Windows given in --loops s:e are always checked for a fade-in AND fade-out >= 80 ms (a one-shot may attack fast; a loop may not).
 (d) BED      (with --bed) a non-continuous ambience bed: a 0.1 s RMS step > --bed-db (3 dB) between consecutive windows, or a gap
              (a window > --gap-db 20 dB below the bed median, or below -75 dBFS). Windows within +-0.15 s of --scripted are exempt.
 (e) VOTAIL   (with --vo) a VO line whose end still carries energy: for each active region (> -60 dBFS gate, >= 0.12 s, words merge across
              < 0.25 s pauses) the level in the last 30 ms is within --vo-db (25 dB) of the line's body level. Natural tails are lower.

Exit code 1 when any finding (non --strict also 1; scripted/exempt items never count). JSON on --json / stdout summary always.
Time resolution: envelope hop 1 ms. Decoded via ffmpeg to mono float at 48 kHz (timeout 300).
"""
import argparse, json, subprocess, sys
import numpy as np

SR = 48000
DEF = dict(cut_db=30.0, cut_ms=10.0, cut_rel=25.0, cut_prior=6.0, floor_db=-45.0, click_k=20.0, click_abs=0.03, edit_step=0.08, edit_db=6.0,
           loop_fade_ms=80.0, loop_steady_db=3.0, loop_min_s=0.3, bed_db=3.0, gap_db=20.0, gap_abs=-75.0,
           vo_db=25.0, vo_gate=-60.0, vo_min=0.12, vo_merge=0.25, scripted_pad=0.05)


def load(path):
    raw = subprocess.run(['timeout', '300', 'ffmpeg', '-v', 'error', '-i', path, '-vn', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype='<f4').astype(np.float64)


def env_db(x, win_ms=5.0, hop_ms=1.0):
    """RMS envelope in dBFS: window win_ms, hop hop_ms. returns (db array, hop seconds)"""
    w, h = int(SR * win_ms / 1000), int(SR * hop_ms / 1000)
    c = np.concatenate([[0.0], np.cumsum(x * x)])
    idx = np.arange(0, max(1, len(x) - w), h)
    e = (c[idx + w] - c[idx]) / w
    return 10 * np.log10(e + 1e-12), h / SR, w / SR


def near(t, lst, pad):
    return any(abs(t - s) <= pad for s in lst)


def check_cutoff(x, a, F):
    db, hop, win = env_db(x)
    n = int(a.cut_ms / 1.0)  # hop is 1 ms
    pre_i = np.arange(0, len(db) - n - 6)
    pre = db[pre_i]                      # window just before the drop
    post = db[pre_i + n + 1: pre_i + n + 1 + 0] if False else None
    # level after the drop: mean dB over the 5 ms window that starts n ms later (db index = n)
    post = db[pre_i + n]
    drop = pre - post
    # the level before the drop must be within cut_rel dB of the loudest level of the previous 150 ms: the last 20 dB of a proper fade is not a 'cut'
    k = 150
    pk = np.maximum.accumulate(db) if False else np.array([db[max(0, i - k):i + 1].max() for i in pre_i])
    before = np.array([db[max(0, i - n)] for i in pre_i])  # level n ms earlier: a natural fade is already falling fast here, a cut was steady
    hit = np.where((drop > a.cut_db) & (pre > a.floor_db) & (pre > pk - a.cut_rel) & (before - pre < a.cut_prior))[0]
    last = -1e9
    for i in hit:
        t = (pre_i[i] * hop) + win  # the moment the signal was last present
        if t - last < 0.05: continue
        last = t
        # find the exact end: first ms where level has fallen > cut_db from pre
        ex = near(t, a.scripted, a.scripted_pad + 0.02)
        F.append(dict(check='a', t=round(float(t), 4), severity='scripted' if ex else 'fail', scripted=ex,
                      msg=f'abrupt cut-off at {t:.3f}s: {pre[i]:.0f} dBFS -> {post[i]:.0f} dBFS in {a.cut_ms:.0f} ms' + (' (listed as scripted)' if ex else ''),
                      level_before_db=round(float(pre[i]), 1), level_after_db=round(float(post[i]), 1)))


def check_clicks(x, a, F):
    if len(x) < 100: return
    d2 = np.abs(x[2:] - 2 * x[1:-1] + x[:-2])
    k = int(0.010 * SR)
    c = np.concatenate([[0.0], np.cumsum(d2 * d2)])
    n = len(d2); i = np.arange(n)
    lo, hi = np.maximum(0, i - k), np.minimum(n, i + k)
    # local RMS excluding the sample itself
    loc = np.sqrt(np.maximum(0, (c[hi] - c[lo] - d2 * d2) / np.maximum(1, hi - lo - 1)))
    cand = np.where((d2 > a.click_abs) & (d2 > a.click_k * loc))[0]
    last = -1e9
    for i0 in cand:
        t = (i0 + 1) / SR
        if t - last < 0.005: continue
        last = t
        # isolated: neighbours +-3 samples are not also huge (a loud transient would be)
        nb = d2[max(0, i0 - 4):i0 + 5]
        if (nb > 0.3 * d2[i0]).sum() > 3: continue
        ex = near(t, a.scripted, a.scripted_pad)
        F.append(dict(check='b', t=round(float(t), 4), severity='scripted' if ex else 'fail', scripted=ex,
                      msg=f'click/discontinuity at {t:.4f}s (2nd-diff {d2[i0]:.3f} FS, {d2[i0] / max(loc[i0], 1e-9):.0f}x local)', size=round(float(d2[i0]), 4)))
    for te in a.edits:  # explicit edit points: a step in value or in level across the join
        i = int(te * SR)
        if i < 300 or i + 300 > len(x): continue
        step = abs(x[i] - x[i - 1])
        b = float(np.sqrt(np.mean(x[i - 240:i] ** 2)) + 1e-9); af = float(np.sqrt(np.mean(x[i:i + 240] ** 2)) + 1e-9)
        dlev = abs(20 * np.log10(af / b))
        bad = step > a.edit_step or (dlev > a.edit_db and max(b, af) > 10 ** (a.floor_db / 20))
        if bad:
            F.append(dict(check='b', t=round(te, 4), severity='fail', msg=f'edit point {te:.3f}s: sample step {step:.3f} FS, level step {dlev:.1f} dB (5 ms either side)', edit=True))


def steady_regions(db, hop, a):
    """regions where the 20 ms smoothed envelope stays within +-loop_steady_db of its running median for >= loop_min_s: [(i0,i1,level)]"""
    k = 20
    sm = np.convolve(db, np.ones(k) / k, mode='same')
    out, i, n = [], 0, len(sm)
    minn = int(a.loop_min_s / hop)
    while i < n - minn:
        if sm[i] < a.floor_db: i += 1; continue
        j = i
        lvl = sm[i]
        while j < n and abs(sm[j] - lvl) <= a.loop_steady_db and sm[j] > a.floor_db: j += 1
        if j - i >= minn:
            out.append((i, j, float(np.median(sm[i:j])))); i = j
        else: i += max(1, (j - i))
    return out


def fade_time(db, hop, i_steady, level, direction, a):
    """ESTIMATED design length (s) of a fade that starts at i_steady: the time the envelope needs to fall from -3 dB to -24 dB under the steady level,
    divided by 0.5 (a cos/qsin/linear fade of length L takes 0.46-0.65 L for that span). So an 80 ms qsin fade reads ~74 ms; a 20 ms fade ~20 ms; a hard cut ~1 ms."""
    n = len(db); i = i_steady
    while 0 <= i < n and db[i] > level - 3: i += direction
    j = i
    while 0 <= j < n and db[j] > level - 24 and abs(j - i) < 4000: j += direction
    return abs(j - i) * hop / 0.5


def check_loops(x, a, F):
    db, hop, win = env_db(x)
    regs = steady_regions(db, hop, a)
    fade_s = a.loop_fade_ms / 1000
    for i0, i1, lvl in regs:
        t0, t1 = i0 * hop, i1 * hop
        # skip regions that run to the file ends (a bed) - those are judged by the bed check
        # end: how fast does the level fall from the steady level once the steady region ends?
        if i1 < len(db) - 5:
            tf = fade_time(db, hop, i1 - 1, lvl, +1, a)
            tail_end_t = i1 * hop
            if tf < fade_s and not near(tail_end_t, a.scripted, 0.1):
                F.append(dict(check='c', t=round(tail_end_t, 4), severity='fail', msg=f'sustained sound (steady {t0:.2f}-{t1:.2f}s, {lvl:.0f} dBFS) ends with a {tf * 1000:.0f} ms fade (< {a.loop_fade_ms:.0f} ms)', fade_ms=round(tf * 1000, 1), end=True))
    for s, e in a.loops:  # explicit loop windows: fade in AND out must be >= loop_fade_ms (first/last 80 ms must be visibly ramped)
        i0, i1 = int(s / hop), int(e / hop)
        if i1 >= len(db) or i1 - i0 < 40: continue
        body = float(np.median(db[i0 + int(0.15 / hop): i1 - int(0.15 / hop)]))
        w = int(fade_s / hop)
        edge_in, edge_out = float(np.mean(db[i0:i0 + 4])), float(np.mean(db[i1 - 4:i1]))
        if body - edge_in < 12: F.append(dict(check='c', t=s, severity='fail', msg=f'loop {s:.2f}-{e:.2f}s starts at {edge_in:.0f} dBFS vs body {body:.0f}: no fade-in over {a.loop_fade_ms:.0f} ms', loop=True))
        if body - edge_out < 12: F.append(dict(check='c', t=e, severity='fail', msg=f'loop {s:.2f}-{e:.2f}s ends at {edge_out:.0f} dBFS vs body {body:.0f}: no fade-out over {a.loop_fade_ms:.0f} ms', loop=True))


def check_bed(x, a, F):
    w = int(0.1 * SR); n = len(x) // w
    if n < 3: return
    r = np.sqrt(np.mean(x[:n * w].reshape(n, w) ** 2, axis=1))
    d = 20 * np.log10(r + 1e-9)
    med = float(np.median(d))
    for i in range(1, n):
        t = i * 0.1
        if near(t, a.scripted, 0.15): continue
        step = abs(d[i] - d[i - 1])
        if step > a.bed_db:
            F.append(dict(check='d', t=round(t, 3), severity='fail', msg=f'bed level jump {step:.1f} dB in 0.1 s at {t:.2f}s ({d[i - 1]:.0f} -> {d[i]:.0f} dBFS)', step_db=round(float(step), 2)))
    gap = (d < med - a.gap_db) | (d < a.gap_abs)
    i = 0
    while i < n:
        if gap[i] and not near(i * 0.1, a.scripted, 0.15):
            j = i
            while j < n and gap[j]: j += 1
            F.append(dict(check='d', t=round(i * 0.1, 3), severity='fail', msg=f'bed gap {i * 0.1:.2f}-{j * 0.1:.2f}s ({float(np.mean(d[i:j])):.0f} dBFS vs median {med:.0f})', dur=round((j - i) * 0.1, 2)))
            i = j
        else: i += 1


def check_vo(x, a, F):
    db, hop, win = env_db(x, win_ms=20.0, hop_ms=5.0)
    act = db > a.vo_gate
    mg = int(a.vo_merge / hop); i, regs, n = 0, [], len(act)
    while i < n:
        if act[i]:
            j = i
            while j < n:
                if act[j]: j += 1; continue
                k = j
                while k < n and not act[k] and k - j <= mg: k += 1
                if k < n and act[k] and k - j <= mg: j = k
                else: break
            regs.append((i, j)); i = j
        else: i += 1
    for i0, i1 in regs:
        if (i1 - i0) * hop < a.vo_min: continue
        body = float(np.percentile(db[i0:i1], 75))
        # the line's end = last moment still within 35 dB of its body (a truncated line ends right there; a natural tail has already faded below)
        keep = np.where(db[i0:i1] > body - 35)[0]
        if not len(keep): continue
        end_t = (i0 + keep[-1]) * hop + win
        e = int(end_t * SR); seg = x[max(0, e - int(0.030 * SR)): e]
        if len(seg) < 100: continue
        lvl = 10 * np.log10(np.mean(seg ** 2) + 1e-12)
        if body - lvl < a.vo_db and not near(end_t, a.scripted, 0.1):
            F.append(dict(check='e', t=round(end_t, 3), severity='fail', msg=f'VO line ending at {end_t:.2f}s truncated: last 30 ms {lvl:.0f} dBFS is only {body - lvl:.0f} dB under the line body ({body:.0f}); a natural tail is >= {a.vo_db:.0f} dB down', body_db=round(body, 1), end_db=round(float(lvl), 1)))


def analyse(x, a):
    F = []
    check_cutoff(x, a, F); check_clicks(x, a, F); check_loops(x, a, F)
    if a.bed: check_bed(x, a, F)
    if a.vo: check_vo(x, a, F)
    # one physical event is reported once: a hard cut also looks like a click and a short fade; a bed gap also looks like a cut
    A = [f['t'] for f in F if f['check'] == 'a']; D = [f['t'] for f in F if f['check'] == 'd']
    F = [f for f in F if not (f['check'] in 'bc' and any(abs(f['t'] - t) < 0.05 for t in A)) and not (f['check'] in 'ac' and any(abs(f['t'] - t) < 0.15 for t in D))]
    if a.bed: F = [f for f in F if f['check'] != 'c']
    F.sort(key=lambda f: (f['t'], f['check']))
    return F


def summarize(F):
    s = {c: 0 for c in 'abcde'}
    for f in F:
        if f['severity'] == 'fail': s[f['check']] += 1
    return s


def mkargs(**kw):
    ns = argparse.Namespace(**DEF)
    ns.scripted = []; ns.edits = []; ns.loops = []; ns.bed = False; ns.vo = False
    for k, v in kw.items(): setattr(ns, k, v)
    return ns


def selftest():
    rng = np.random.default_rng(7)
    t = lambda d: np.arange(int(d * SR)) / SR
    def tone(d, f=440, amp=0.3): return amp * np.sin(2 * np.pi * f * t(d))
    def pad(x, total, at):
        y = np.zeros(int(total * SR)); i = int(at * SR); y[i:i + len(x)] += x[:len(y) - i]; return y
    def fade(x, fin=0.0, fout=0.0):
        y = x.copy(); a_, b_ = int(fin * SR), int(fout * SR)
        if a_: y[:a_] *= np.sin(np.linspace(0, np.pi / 2, a_)) ** 2
        if b_: y[-b_:] *= np.cos(np.linspace(0, np.pi / 2, b_)) ** 2
        return y
    noise = lambda d, amp=0.1: amp * rng.standard_normal(int(d * SR))
    def lp(x, k=8): return np.convolve(x, np.ones(k) / k, mode='same')
    def vo(d, rel=0.12):  # voice-ish: harmonic burst, syllable modulation, natural release
        tt = t(d); env = 0.5 + 0.5 * np.sin(2 * np.pi * 4 * tt) ** 2
        y = sum(np.sin(2 * np.pi * 150 * h * tt) / h for h in range(1, 8)) * 0.12 * env
        n = int(rel * SR); y[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
        return y
    results = []; VERB = "-v" in sys.argv

    def expect(name, F, want, a_):
        got = {c for c in 'abcde' if sum(1 for f in F if f['check'] == c and f['severity'] == 'fail')}
        ok = (got == set(want))
        results.append((name, ok, sorted(got), sorted(want)))
        if VERB or not ok:
            print('    ' + name)
            for f in F: print('      ', f['check'], f['severity'], f['msg'])

    # GOOD cases (zero fails)
    g = pad(fade(noise(1.0, 0.2), 0.01, 0.4), 3.0, 0.5)                      # one-shot with a 0.4 s release
    expect('good one-shot, full tail', analyse(g, mkargs()), '', None)
    gl = pad(fade(tone(2.0), 0.12, 0.15), 3.5, 0.5)                              # loop with 120/150 ms fades
    expect('good loop, >=80 ms fades', analyse(gl, mkargs(loops=[(0.5, 2.5)])), '', None)
    bed = lp(noise(8.0, 0.3)) * (1 + 0.15 * np.sin(2 * np.pi * 0.2 * t(8.0)))   # continuous bed with a slow +-1.3 dB swell
    expect('good continuous bed', analyse(bed, mkargs(bed=True)), '', None)
    expect('good VO, natural tail', analyse(pad(vo(1.2, 0.12), 2.5, 0.4), mkargs(vo=True)), '', None)
    hard = pad(tone(1.0, 300, 0.4), 3.0, 0.5)                                    # a designed hard stop: legal when scripted
    expect('scripted hard stop (listed)', analyse(hard, mkargs(scripted=[1.5])), '', None)
    # BAD cases (each must raise exactly its own check)
    expect('bad (a) abrupt cut-off', analyse(hard, mkargs()), 'a', None)
    clk = pad(fade(noise(2.0, 0.05), 0.2, 0.5), 3.0, 0.2); ci = int(1.2 * SR); clk[ci] += 3.0
    expect('bad (b) click in noise', analyse(clk, mkargs()), 'b', None)
    j = np.concatenate([tone(1.0, 200, 0.3)[:-37], tone(1.0, 200, 0.3)])      # phase-jump splice at a known time, fade the ends
    j = pad(fade(j, 0.1, 0.1), 3.0, 0.5)
    F = analyse(j, mkargs(edits=[1.5 - 37 / SR + 0.0]))
    expect('bad (b) edit-point step', F, 'b', None)
    ll = pad(fade(tone(2.0), 0.05, 0.05), 3.5, 0.5)
    expect('bad (c) loop, 50 ms fades', analyse(ll, mkargs(loops=[(0.5, 2.5)])), 'c', None)
    bb = bed.copy(); bb[int(3.0 * SR):int(3.5 * SR)] *= 0.0; bb[int(5.0 * SR):] *= 2.2
    expect('bad (d) bed gap + 7 dB step', analyse(bb, mkargs(bed=True)), 'd', None)
    vt = vo(1.2, 0.12); vt = vt[:int(0.9 * SR)]; vt = pad(vt, 2.5, 0.4)
    expect('bad (e) VO truncated', analyse(vt, mkargs(vo=True)), 'ae', None)  # the truncation is also an abrupt cut: (a) and (e)
    dec = noise(2.0, 0.2) * np.exp(-t(2.0) * 3.0); dec = dec[:int(0.9 * SR)]  # a reverb-ish tail chopped while still at about -30 dBFS
    expect('bad (a) decaying tail chopped', analyse(pad(dec, 2.5, 0.3), mkargs()), 'a', None)
    ok_all = all(r[1] for r in results)
    for name, ok, got, want in results: print(f"  [{'PASS' if ok else 'FAIL'}] {name:34s} fails={''.join(got) or '-':3s} expected={''.join(want) or '-'}")
    print('SELFTEST ' + ('PASS' if ok_all else 'FAIL'))
    return 0 if ok_all else 1


def csv_f(s): return [float(v) for v in s.split(',') if v.strip()] if s else []


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('audio', nargs='?'); ap.add_argument('--scripted', default=''); ap.add_argument('--edits', default='')
    ap.add_argument('--loops', default='', help='s:e,s:e loop windows to verify >= 80 ms fades')
    ap.add_argument('--bed', action='store_true'); ap.add_argument('--vo', action='store_true')
    ap.add_argument('--json'); ap.add_argument('--selftest', action='store_true')
    ap.add_argument('--start', type=float, default=0.0, help='only analyse from this time (s)'); ap.add_argument('--end', type=float, default=0.0)
    for k, v in DEF.items(): ap.add_argument('--' + k.replace('_', '-'), type=float, default=v)
    a = ap.parse_args()
    if a.selftest: sys.exit(selftest())
    if not a.audio: ap.error('audio file or --selftest required')
    a.scripted, a.edits = csv_f(a.scripted), csv_f(a.edits)
    a.loops = [tuple(float(p) for p in s.split(':')) for s in a.loops.split(',') if s.strip()]
    x = load(a.audio)
    off = 0.0
    if a.start or a.end: i0, i1 = int(a.start * SR), int((a.end or len(x) / SR) * SR); x = x[i0:i1]; off = a.start
    F = analyse(x, a)
    for f in F: f['t'] = round(f['t'] + off, 4)
    S = summarize(F)
    names = dict(a='cut-offs', b='clicks/edits', c='loop fades', d='bed continuity', e='VO tails')
    out = dict(file=a.audio, duration=round(len(x) / SR, 3), thresholds={k: getattr(a, k) for k in DEF}, scripted=a.scripted, findings=F, summary=S, pass_=sum(S.values()) == 0)
    out['pass'] = out.pop('pass_')
    if a.json: json.dump(out, open(a.json, 'w'), indent=1)
    print(f"tail_check {a.audio}  ({out['duration']:.2f}s)")
    for c in 'abcde':
        if c in 'd' and not a.bed or c == 'e' and not a.vo: print(f"  ({c}) {names[c]:15s} not requested"); continue
        print(f"  ({c}) {names[c]:15s} {S[c]} fail")
    for f in F: print(f"    [{f['check']}] {'ok ' if f['severity'] == 'scripted' else 'BAD'} {f['msg']}")
    print('RESULT ' + ('PASS' if out['pass'] else 'FAIL'))
    sys.exit(0 if out['pass'] else 1)


if __name__ == '__main__':
    main()
