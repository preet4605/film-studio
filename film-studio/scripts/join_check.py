#!/usr/bin/env python3
"""Music-join check (stdlib + ffmpeg only).

  python3 join_check.py bed.wav 55.4 65.6 94.6 [--win 0.1] [--span 0.6] [--max 3.0] [--scripted 65.6]

For every join time it reports the largest step in dB between consecutive RMS windows (default 0.1 s)
inside +-span seconds, plus the same measure over 0.4 s windows (less sensitive to a drum hit that happens
to land on the join). Joins listed with --scripted (vacuums, slams) are reported but never fail.
Exit code 1 if any non-scripted join exceeds --max on BOTH measures.
"""
import argparse, array, math, subprocess, sys

ap = argparse.ArgumentParser()
ap.add_argument("wav"); ap.add_argument("joins", nargs="+", type=float)
ap.add_argument("--win", type=float, default=0.1); ap.add_argument("--span", type=float, default=0.6)
ap.add_argument("--max", type=float, default=3.0)
ap.add_argument("--scripted", type=float, nargs="*", default=[])
a = ap.parse_args()
SR = 16000
raw = subprocess.run(["timeout", "300", "ffmpeg", "-v", "error", "-i", a.wav, "-ac", "1", "-ar", str(SR),
                      "-f", "s16le", "-"], check=True, capture_output=True).stdout
x = array.array("h"); x.frombytes(raw)

def rms_db(t0, t1):
    i0, i1 = max(0, int(t0 * SR)), min(len(x), int(t1 * SR))
    if i1 <= i0: return -120.0
    s = sum(v * v for v in x[i0:i1]) / (i1 - i0)
    return 10 * math.log10(s / 32768.0 ** 2 + 1e-12)

def max_step(t, win):
    t0, steps, prev = t - a.span, [], None
    while t0 + win <= t + a.span:
        cur = rms_db(t0, t0 + win)
        if prev is not None: steps.append(abs(cur - prev))
        prev, t0 = cur, t0 + win
    return max(steps) if steps else 0.0

bad = 0
print(f"{'join s':>8} {'step %.1fs' % a.win:>10} {'step 0.4s':>10}  verdict")
for j in a.joins:
    s1, s4 = max_step(j, a.win), max_step(j, 0.4)
    scripted = any(abs(j - s) < 1e-3 for s in a.scripted)
    ok = scripted or s1 <= a.max or s4 <= a.max
    bad += not ok
    print(f"{j:8.2f} {s1:9.1f}dB {s4:9.1f}dB  {'scripted' if scripted else ('ok' if ok else 'FAIL')}")
sys.exit(1 if bad else 0)
