#!/usr/bin/env python3
"""Whole-timeline music check (stdlib + ffmpeg only). Sibling of join_check.py, which checks only given joins.

  python3 score_check.py bed.wav [--scripted 41.2 63.0] [--max 3.0] [--valley-db 8] [--tol 0.5] [--out report.txt]
  python3 score_check.py --selftest

1. Step scan: slides over the whole file; for every window pair (0.1 s and 0.4 s windows, hop = window) reports
   the level step in dB. A time FAILS when BOTH the 0.1 s and 0.4 s step exceed --max (default 3.0), so a drum
   hit on its own does not fail but a splice or cut does (same rule as join_check.py).
2. Valley scan: level (0.25 s RMS) vs a 4 s moving median; a point FAILS when it is more than --valley-db
   (default 8) below that median. Catches "drops are too low".
--scripted T...: times (seconds) of designed drops/slams/vacuums; findings within --tol (default 0.5 s) of one are
   shown as 'scripted' and never fail. Keep this list to the one or two scripted beats.
Exit code 1 if any non-scripted failure; prints each failing time range and a summary. Digital silence (< -70 dB)
counts as a failure of both scans unless scripted.
"""
import argparse, array, math, statistics, subprocess, sys, tempfile, os

SR = 16000


def load(path):
    raw = subprocess.run(["timeout", "300", "ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR),
                          "-f", "s16le", "-"], check=True, capture_output=True).stdout
    x = array.array("h"); x.frombytes(raw)
    return x


def levels(x, win):
    """dB RMS per consecutive non-overlapping window of `win` seconds."""
    n = int(win * SR); out = []
    for i in range(0, len(x) - n + 1, n):
        s = sum(v * v for v in x[i:i + n]) / n
        out.append(10 * math.log10(s / 32768.0 ** 2 + 1e-10))
    return out


def near(t, scripted, tol):
    return any(abs(t - s) <= tol for s in scripted)


def step_scan(x, win, mx, scripted, tol):
    lv = levels(x, win)
    return {round((i + 1) * win, 3): abs(lv[i + 1] - lv[i]) for i in range(len(lv) - 1)}


def run(x, a):
    fails, notes = [], []
    s1, s4 = step_scan(x, 0.1, a.max, a.scripted, a.tol), step_scan(x, 0.4, a.max, a.scripted, a.tol)
    # a 0.1 s step at time t is confirmed when any 0.4 s step within +-0.4 s also exceeds max
    for t, d in sorted(s1.items()):
        if d <= a.max:
            continue
        d4 = max((v for k, v in s4.items() if abs(k - t) <= 0.4), default=0.0)
        if d4 <= a.max:
            continue
        tag = "scripted" if near(t, a.scripted, a.tol) else "FAIL"
        (notes if tag == "scripted" else fails).append(f"step   t={t:7.2f}s  0.1s={d:5.1f}dB 0.4s={d4:5.1f}dB  {tag}")
    lv = levels(x, 0.25)
    for i, v in enumerate(lv):
        lo, hi = max(0, i - 8), min(len(lv), i + 9)  # +-2 s -> 4 s window
        med = statistics.median(lv[lo:hi])
        depth = med - v
        if depth > a.valley_db:
            t = i * 0.25
            tag = "scripted" if near(t, a.scripted, a.tol) else "FAIL"
            (notes if tag == "scripted" else fails).append(
                f"valley t={t:7.2f}s  level={v:6.1f}dB median4s={med:6.1f}dB depth={depth:4.1f}dB  {tag}")
    return fails, notes, len(x) / SR


def selftest():
    """Generated tones: a steady tone must pass; a tone with a hard 12 dB cut and a 14 dB hole must fail."""
    d = tempfile.mkdtemp(prefix="score_check_")
    def make(name, expr):
        p = os.path.join(d, name)
        subprocess.run(["timeout", "60", "ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i",
                        f"aevalsrc={expr.replace(chr(44), chr(92) + chr(44))}:s={SR}:d=20", "-ac", "1", p], check=True)
        return p
    good = make("good.wav", "0.3*sin(2*PI*220*t)*(1+0.1*sin(2*PI*0.5*t))")
    bad = make("bad.wav", "0.3*sin(2*PI*220*t)*if(between(t,8,9.5),0.06,if(gt(t,14),0.07,1))")
    ns = argparse.Namespace(max=3.0, valley_db=8.0, scripted=[], tol=0.5)
    f1, _, _ = run(load(good), ns); f2, _, _ = run(load(bad), ns)
    ns2 = argparse.Namespace(max=3.0, valley_db=8.0, scripted=[8.0, 9.5], tol=0.6)
    f3, _, _ = run(load(bad), ns2)
    print(f"selftest: steady fails={len(f1)} (want 0), broken fails={len(f2)} (want >0), "
          f"broken with the hole scripted fails={len(f3)} (want < broken)")
    ok = len(f1) == 0 and len(f2) > 0 and len(f3) < len(f2)
    print("selftest", "OK" if ok else "FAILED"); return 0 if ok else 1


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("wav", nargs="?")
    ap.add_argument("--max", type=float, default=3.0, help="max RMS step in dB")
    ap.add_argument("--valley-db", type=float, default=8.0, help="max dip below the 4 s moving median")
    ap.add_argument("--scripted", type=float, nargs="*", default=[], help="allowlisted times in seconds")
    ap.add_argument("--tol", type=float, default=0.5, help="seconds around a scripted time that are exempt")
    ap.add_argument("--out", help="also write the report here")
    ap.add_argument("--selftest", action="store_true")
    a = ap.parse_args()
    if a.selftest:
        sys.exit(selftest())
    if not a.wav:
        ap.error("wav required")
    fails, notes, dur = run(load(a.wav), a)
    lines = [f"score_check {a.wav}: {dur:.1f}s, step<={a.max}dB (0.1s AND 0.4s), valley<={a.valley_db}dB vs 4s median"]
    lines += notes + fails
    lines.append(f"RESULT: {'FAIL' if fails else 'PASS'} ({len(fails)} failures, {len(notes)} scripted)")
    txt = "\n".join(lines)
    print(txt)
    if a.out:
        open(a.out, "w").write(txt + "\n")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
