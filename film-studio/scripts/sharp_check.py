#!/usr/bin/env python3
"""sharp_check.py: is a reel sharp and clean, shot by shot? (Love, Dec 15 2026: "Make sure the videos you generating doesn't feel blurr, pixelated")
usage: sharp_check.py video.mp4 [--spec build/spec.json] [--ref known_good.mp4] [--json out.json]
Per shot (median of frames at 30/50/70% of each shot from spec.json, else a frame every 2 s), on the full 1080x1920 luma, caption band y 1100-1420 left out:
  sharp  variance of the Laplacian (soft/blurred frames score low); compared with the reference reel's median when --ref is given
  block  8x8 blockiness: mean jump across 8-px block edges / mean jump inside blocks, on smooth areas (1.0 = none; > 1.25 reads blocky)
  band   dark-gradient banding: share of empty luma levels inside the dark smooth pixels' range (stretched shadows show steps; > 0.45 reads banded)
Prints one line per shot and a verdict. Exit 1 when a shot fails."""
import argparse, json, subprocess, sys
import numpy as np

def frame(video, t):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{t:.3f}', '-i', video, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8)[:1080 * 1920].reshape(1920, 1080).astype(np.float64)

def measure(y):
    keep = np.ones(1920, bool); keep[1100:1420] = False
    lap = (-4 * y[1:-1, 1:-1] + y[:-2, 1:-1] + y[2:, 1:-1] + y[1:-1, :-2] + y[1:-1, 2:])[keep[1:-1]]
    sharp = float(lap.var())
    dx = np.abs(np.diff(y, axis=1))[keep]           # horizontal jumps, column j = between j and j+1
    smooth = dx < 6                                  # flat-ish areas only: real edges would swamp the block edges
    edge = np.zeros(dx.shape[1], bool); edge[7::8] = True
    a, b = dx[:, edge][smooth[:, edge]], dx[:, ~edge][smooth[:, ~edge]]
    block = float(a.mean() / max(b.mean(), 1e-6)) if a.size > 1000 and b.size > 1000 else 1.0
    gy = np.abs(np.diff(y, axis=0))[:, :-1][keep[:-1]]; d = y[keep][:-1, :-1]
    dark = d[(d < 70) & (dx[:-1, :] < 3) & (gy < 3)]
    band = 0.0
    if dark.size > 20000:
        lo, hi = np.percentile(dark, 2), np.percentile(dark, 98)
        if hi - lo >= 8:
            v = dark[(dark >= lo) & (dark <= hi)].astype(int); h = np.bincount(v - int(lo), minlength=int(hi - lo) + 1)
            band = float((h < 0.002 * v.size).mean())
    return sharp, block, band

def times(video, spec):
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video], capture_output=True, text=True).stdout)
    if spec:
        S = json.load(open(spec)); st = [s['t0'] for s in S['shots']] + [S.get('duration', dur)]
        return [(S['shots'][i]['id'], [st[i] + k * (st[i + 1] - st[i]) for k in (0.3, 0.5, 0.7)]) for i in range(len(S['shots'])) if st[i + 1] - st[i] > 0.4 and S['shots'][i]['light'].get('source') != 'black']
    return [(f'{t:.0f}s', [t]) for t in np.arange(1.0, dur - 0.5, 2.0)]

def run(video, spec=None):
    out = []
    # three frames per shot (30/50/70%), median of each measure: one frame can land on a hit flash or a keyframe-pulse frame
    # (Jinn S6: 10 at 14.10 s, 27-41 on the frames around it)
    for sid, ts in times(video, spec):
        M = []
        for t in ts: y = frame(video, t); M.append((*measure(y), float(np.median(y))))
        s, bl, bd, lu = (float(np.median([m[k] for m in M])) for k in range(4))
        out.append({'shot': sid, 't': round(ts[len(ts) // 2], 2), 'luma': round(lu, 1), 'sharp': round(s, 1), 'block': round(bl, 3), 'band': round(bd, 3)})
    return out

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('--spec'); ap.add_argument('--ref'); ap.add_argument('--json')
    ap.add_argument('--min-sharp', type=float, default=0.35, help='a shot fails below this share of the reference median sharpness')
    ap.add_argument('--max-block', type=float, default=1.25); ap.add_argument('--max-band', type=float, default=0.45)
    a = ap.parse_args()
    R = run(a.video, a.spec)
    ref = float(np.median([r['sharp'] for r in run(a.ref)])) if a.ref else None
    bad = []
    for r in R:
        why = []
        if ref and r['sharp'] < a.min_sharp * ref: why.append(f"soft ({r['sharp']:.0f} < {a.min_sharp:g} x ref {ref:.0f})")
        if r['block'] > a.max_block: why.append(f"blocky {r['block']:.2f}")
        if r['band'] > a.max_band: why.append(f"banded {r['band']:.2f}")
        r['fail'] = why; bad += [r] if why else []
        print(f"{r['shot']:>6} {r['t']:7.2f}s luma {r['luma']:5.1f} sharp {r['sharp']:8.1f} block {r['block']:.3f} band {r['band']:.3f} {'FAIL ' + '; '.join(why) if why else 'ok'}")
    print(f"reference median sharpness: {ref:.1f}" if ref else 'no reference given')
    if a.json: json.dump({'shots': R, 'ref_sharp': ref}, open(a.json, 'w'), indent=1)
    print('SHARP CHECK:', 'PASS' if not bad else f'FAIL ({len(bad)} shots: ' + ', '.join(r['shot'] for r in bad) + ')')
    sys.exit(1 if bad else 0)
