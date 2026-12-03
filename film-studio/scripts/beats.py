#!/usr/bin/env python3
"""Pure-Python 3 beat and onset analyser for films/kaala-rakshak.

Decodes audio/song.mp3 via ffmpeg to mono 22050 Hz s16le, computes a two-band
(low <150 Hz and full-band) log-energy spectral-flux onset envelope (hop 256),
estimates tempo by autocorrelation in 70-180 BPM (reporting best, half, double),
finds optimal beat phase and 4/4 downbeat phase, extracts strong onset hits
above the 85th percentile (min gap 0.30 s, snapped to beat within 0.06 s), and
writes <project>/beats.json.
"""

from __future__ import annotations

import array
import json
import math
import subprocess
import sys
from pathlib import Path

SR = 22050
FFT_SIZE = 1024
HOP = 256
FRAME_RATE = SR / HOP  # 86.1328125 Hz
LOW_MAX_HZ = 150.0


def decode_audio_mono(mp3_path: Path) -> list[float]:
    cmd = [
        "ffmpeg",
        "-nostdin",
        "-hide_banner",
        "-v",
        "error",
        "-i",
        str(mp3_path),
        "-ac",
        "1",
        "-ar",
        str(SR),
        "-f",
        "s16le",
        "-",
    ]
    proc = subprocess.run(cmd, capture_output=True, check=True)
    pcm = array.array("h")
    pcm.frombytes(proc.stdout)
    if sys.byteorder != "little":
        pcm.byteswap()
    scale = 1.0 / 32768.0
    return [s * scale for s in pcm]


def make_fft_tables(n: int):
    bits = n.bit_length() - 1
    rev = [0] * n
    for i in range(n):
        r = 0
        x = i
        for _ in range(bits):
            r = (r << 1) | (x & 1)
            x >>= 1
        rev[i] = r
    cos_t = [math.cos(-2.0 * math.pi * k / n) for k in range(n // 2)]
    sin_t = [math.sin(-2.0 * math.pi * k / n) for k in range(n // 2)]
    hann = [0.5 * (1.0 - math.cos(2.0 * math.pi * i / (n - 1))) for i in range(n)]
    return rev, cos_t, sin_t, hann


def fft_complex(re_in: list[float], im_in: list[float], n: int, rev, cos_t, sin_t):
    re = [re_in[rev[i]] for i in range(n)]
    im = [im_in[rev[i]] for i in range(n)]
    size = 2
    while size <= n:
        half = size >> 1
        step = n // size
        for i in range(0, n, size):
            k = 0
            for j in range(i, i + half):
                c = cos_t[k]
                s = sin_t[k]
                j2 = j + half
                tre = re[j2] * c - im[j2] * s
                tim = re[j2] * s + im[j2] * c
                re[j2] = re[j] - tre
                im[j2] = im[j] - tim
                re[j] += tre
                im[j] += tim
                k += step
        size <<= 1
    return re, im


def compute_envelopes(samples: list[float]):
    """Compute low-band (<150 Hz) energy, low-band spectral flux, and full-band flux."""
    rev, cos_t, sin_t, hann = make_fft_tables(FFT_SIZE)
    n_samples = len(samples)
    num_frames = max(0, (n_samples - FFT_SIZE) // HOP + 1)

    low_max_bin = max(1, int(LOW_MAX_HZ * FFT_SIZE / SR))  # 1..6 -> ~21.5..129 Hz; 7 -> 150.7 Hz
    if (low_max_bin + 1) * SR / FFT_SIZE <= 155.0:
        low_max_bin += 1
    half_bins = FFT_SIZE // 2

    prev_low = [0.0] * (low_max_bin + 1)
    prev_full = [0.0] * (half_bins + 1)
    low_flux = [0.0] * num_frames
    full_flux = [0.0] * num_frames
    low_energy = [0.0] * num_frames

    gamma = 100.0
    zeros = [0.0] * FFT_SIZE

    def process_spectrum(re: list[float], im: list[float], idx: int, is_second: bool):
        nonlocal prev_low, prev_full
        lf = 0.0
        ff = 0.0
        le = 0.0
        cur_low = [0.0] * (low_max_bin + 1)
        cur_full = [0.0] * (half_bins + 1)
        for k in range(1, half_bins):
            nk = FFT_SIZE - k
            if not is_second:
                rk = 0.5 * (re[k] + re[nk])
                ik = 0.5 * (im[k] - im[nk])
            else:
                rk = 0.5 * (im[k] + im[nk])
                ik = 0.5 * (re[nk] - re[k])
            e = rk * rk + ik * ik
            mag = math.sqrt(e)
            lm = math.log1p(gamma * mag)
            cur_full[k] = lm
            d = lm - prev_full[k]
            if d > 0.0:
                ff += d
            if k <= low_max_bin:
                cur_low[k] = lm
                dl = lm - prev_low[k]
                if dl > 0.0:
                    lf += dl
                le += e
        prev_low = cur_low
        prev_full = cur_full
        low_flux[idx] = lf
        full_flux[idx] = ff
        low_energy[idx] = math.log1p(le)

    f = 0
    while f + 1 < num_frames:
        s0 = f * HOP
        s1 = (f + 1) * HOP
        x0 = [samples[s0 + i] * hann[i] for i in range(FFT_SIZE)]
        x1 = [samples[s1 + i] * hann[i] for i in range(FFT_SIZE)]
        re, im = fft_complex(x0, x1, FFT_SIZE, rev, cos_t, sin_t)
        process_spectrum(re, im, f, False)
        process_spectrum(re, im, f + 1, True)
        f += 2

    if f < num_frames:
        s0 = f * HOP
        x0 = [samples[s0 + i] * hann[i] for i in range(FFT_SIZE)]
        re, im = fft_complex(x0, zeros, FFT_SIZE, rev, cos_t, sin_t)
        process_spectrum(re, im, f, False)

    def normalize(vec: list[float]) -> list[float]:
        mean = sum(vec) / max(1, len(vec))
        var = sum((v - mean) ** 2 for v in vec) / max(1, len(vec))
        std = math.sqrt(var) if var > 1e-12 else 1.0
        return [max(0.0, (v - mean) / std) for v in vec]

    low_n = normalize(low_flux)
    full_n = normalize(full_flux)
    # Weight low-band (<150 Hz kicks) strongly alongside full-band transients.
    onset = [0.6 * low_n[i] + 0.4 * full_n[i] for i in range(num_frames)]
    return onset, low_energy


def moving_avg_subtract(vec: list[float], half_win: int = 12) -> list[float]:
    n = len(vec)
    out = [0.0] * n
    prefix = [0.0] * (n + 1)
    for i, v in enumerate(vec):
        prefix[i + 1] = prefix[i] + v
    for i in range(n):
        lo = max(0, i - half_win)
        hi = min(n, i + half_win + 1)
        local_mean = (prefix[hi] - prefix[lo]) / (hi - lo)
        out[i] = max(0.0, vec[i] - local_mean)
    return out


def autocorrelation_tempo(onset: list[float], bpm_min: float = 70.0, bpm_max: float = 180.0):
    """Compute normalized autocorrelation over lags corresponding to 70-180 BPM."""
    n = len(onset)
    mean = sum(onset) / max(1, n)
    centered = [v - mean for v in onset]
    denom = sum(v * v for v in centered) or 1.0

    min_lag = max(1, int(math.floor(60.0 * FRAME_RATE / bpm_max)))
    max_lag = min(n // 2, int(math.ceil(60.0 * FRAME_RATE / bpm_min)))

    acf = {}
    for lag in range(min_lag, max_lag + 1):
        s = 0.0
        limit = n - lag
        for i in range(limit):
            s += centered[i] * centered[i + lag]
        acf[lag] = (s / denom) * (n / limit)

    # Also compute a wider range so we can inspect half/double if outside or inside [70, 180]
    best_lag = max(acf, key=lambda l: acf[l])

    # Parabolic interpolation around best_lag for sub-frame precision
    if (best_lag - 1) in acf and (best_lag + 1) in acf:
        y0, y1, y2 = acf[best_lag - 1], acf[best_lag], acf[best_lag + 1]
        denom_p = 2.0 * (y0 - 2.0 * y1 + y2)
        if abs(denom_p) > 1e-12:
            delta = max(-0.5, min(0.5, (y0 - y2) / denom_p))
        else:
            delta = 0.0
    else:
        delta = 0.0

    refined_lag = best_lag + delta
    best_bpm = 60.0 * FRAME_RATE / refined_lag

    def score_at_bpm(bpm_val: float) -> float:
        lag_f = 60.0 * FRAME_RATE / bpm_val
        lag_i = int(round(lag_f))
        if lag_i <= 0 or lag_i >= n // 2:
            return 0.0
        if lag_i in acf:
            return acf[lag_i]
        limit = n - lag_i
        s = sum(centered[i] * centered[i + lag_i] for i in range(limit))
        return (s / denom) * (n / limit)

    # Top peaks in [bpm_min, bpm_max]
    local_peaks = []
    for lag in range(min_lag + 1, max_lag):
        if acf[lag] >= acf[lag - 1] and acf[lag] >= acf[lag + 1]:
            y0, y1, y2 = acf[lag - 1], acf[lag], acf[lag + 1]
            dp = 2.0 * (y0 - 2.0 * y1 + y2)
            d = max(-0.5, min(0.5, (y0 - y2) / dp)) if abs(dp) > 1e-12 else 0.0
            bpm_p = 60.0 * FRAME_RATE / (lag + d)
            if bpm_min <= bpm_p <= bpm_max:
                local_peaks.append((acf[lag], bpm_p, lag + d))
    local_peaks.sort(reverse=True)

    return {
        "best_bpm": best_bpm,
        "best_acf": acf[best_lag],
        "half_bpm": best_bpm / 2.0,
        "half_acf": score_at_bpm(best_bpm / 2.0),
        "double_bpm": best_bpm * 2.0,
        "double_acf": score_at_bpm(best_bpm * 2.0),
        "top_peaks": local_peaks[:8],
        "acf": acf,
    }


def sample_env(env: list[float], t_s: float) -> float:
    idx = t_s * FRAME_RATE
    if idx < 0.0 or idx >= len(env) - 1:
        return 0.0
    i0 = int(idx)
    frac = idx - i0
    return env[i0] * (1.0 - frac) + env[i0 + 1] * frac


def refine_bpm_and_phase(onset: list[float], init_bpm: float, duration_s: float):
    """Fine-search BPM (+/- 2%) and beat phase to maximize aligned onset energy."""
    best_score = -1.0
    best_bpm = init_bpm
    best_phase = 0.0

    # Coarse phase search at init_bpm (1 ms step)
    period0 = 60.0 / init_bpm
    steps = int(round(period0 * 1000))
    for ms in range(steps):
        phi = ms * 0.001
        t = phi
        s = 0.0
        while t < duration_s:
            s += sample_env(onset, t)
            t += period0
        if s > best_score:
            best_score = s
            best_phase = phi

    # Joint fine search around (init_bpm, best_phase)
    for dbpm_idx in range(-40, 41):
        bpm = init_bpm + dbpm_idx * 0.05
        period = 60.0 / bpm
        for dphi_ms in range(-25, 26):
            phi = (best_phase + dphi_ms * 0.001) % period
            t = phi
            s = 0.0
            while t < duration_s:
                # small triangular window +/- 1 frame to reward tight alignment
                s += (
                    0.5 * sample_env(onset, t - 0.012)
                    + sample_env(onset, t)
                    + 0.5 * sample_env(onset, t + 0.012)
                )
                t += period
            if s > best_score:
                best_score = s
                best_bpm = bpm
                best_phase = phi

    return best_bpm, best_phase, best_score


def percentile(vals: list[float], p: float) -> float:
    s = sorted(vals)
    if not s:
        return 0.0
    k = (len(s) - 1) * (p / 100.0)
    f = int(math.floor(k))
    c = min(len(s) - 1, f + 1)
    return s[f] * (1.0 - (k - f)) + s[c] * (k - f)


def extract_hits(
    onset: list[float],
    beats_s: list[float],
    pct: float = 85.0,
    min_gap_s: float = 0.30,
    snap_tol_s: float = 0.06,
) -> list[float]:
    thresh = percentile(onset, pct)
    peaks = []
    for i in range(1, len(onset) - 1):
        if onset[i] > thresh and onset[i] >= onset[i - 1] and onset[i] >= onset[i + 1]:
            # Parabolic peak time refinement
            y0, y1, y2 = onset[i - 1], onset[i], onset[i + 1]
            dp = 2.0 * (y0 - 2.0 * y1 + y2)
            delta = max(-0.5, min(0.5, (y0 - y2) / dp)) if abs(dp) > 1e-12 else 0.0
            t_s = (i + delta) / FRAME_RATE
            peaks.append((onset[i], t_s))

    # Non-maximum suppression: keep strongest peak within min_gap_s
    peaks.sort(reverse=True)
    kept_times: list[float] = []
    for _val, t_s in peaks:
        if all(abs(t_s - kt) >= min_gap_s for kt in kept_times):
            kept_times.append(t_s)
    kept_times.sort()

    # Snap to nearest beat if within snap_tol_s
    snapped: list[float] = []
    for t_s in kept_times:
        nearest = min(beats_s, key=lambda b: abs(b - t_s)) if beats_s else t_s
        val = nearest if abs(nearest - t_s) <= snap_tol_s else round(t_s, 3)
        if not snapped or abs(val - snapped[-1]) >= min_gap_s * 0.5:
            snapped.append(round(val, 3))
        elif val != snapped[-1]:
            # avoid duplicates if two peaks snapped to same beat
            pass
    # Deduplicate while preserving order
    dedup: list[float] = []
    for t_s in snapped:
        if t_s not in dedup:
            dedup.append(t_s)
    return dedup


def analyse(project_dir: Path, verbose: bool = True):
    mp3_path = project_dir / "audio" / "song.mp3"
    if not mp3_path.exists():
        raise FileNotFoundError(f"Missing audio file: {mp3_path}")

    samples = decode_audio_mono(mp3_path)
    duration_s = len(samples) / SR
    onset_raw, low_energy = compute_envelopes(samples)
    onset = moving_avg_subtract(onset_raw, half_win=12)

    tempo_info = autocorrelation_tempo(onset, 70.0, 180.0)
    best_bpm = tempo_info["best_bpm"]

    bpm_refined, phase_s, _ = refine_bpm_and_phase(onset, best_bpm, duration_s)
    beat_period_s = 60.0 / bpm_refined

    beats_s: list[float] = []
    t = phase_s
    while t < duration_s - 1e-6:
        beats_s.append(round(t, 3))
        t += beat_period_s

    # Choose 4/4 downbeat phase maximizing low-band (<150 Hz) energy
    phase_energies = []
    for p in range(4):
        e_sum = 0.0
        sub = beats_s[p::4]
        for bt in sub:
            e_sum += sample_env(low_energy, bt)
        phase_energies.append((e_sum / max(1, len(sub)), p))
    best_downbeat_phase = max(phase_energies)[1]
    downbeats_s = beats_s[best_downbeat_phase::4]

    hits_s = extract_hits(onset, beats_s, pct=85.0, min_gap_s=0.30, snap_tol_s=0.06)

    result = {
        "bpm": round(bpm_refined, 3),
        "beat_period_s": round(beat_period_s, 6),
        "beats_s": beats_s,
        "downbeats_s": downbeats_s,
        "hits_s": hits_s,
        "frames30": {
            "beats": [round(t * 30) for t in beats_s],
            "hits": [round(t * 30) for t in hits_s],
        },
    }

    out_path = project_dir / "beats.json"
    out_path.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")

    if verbose:
        print(f"Duration: {duration_s:.3f} s ({len(samples)} samples @ {SR} Hz)")
        print(
            f"Autocorrelation best (70-180 BPM): {best_bpm:.2f} BPM (r={tempo_info['best_acf']:.4f}) | "
            f"half={tempo_info['half_bpm']:.2f} BPM (r={tempo_info['half_acf']:.4f}) | "
            f"double={tempo_info['double_bpm']:.2f} BPM (r={tempo_info['double_acf']:.4f})"
        )
        print("Top ACF peaks (70-180 BPM):")
        for score, bpm_p, lag_p in tempo_info["top_peaks"]:
            print(f"  {bpm_p:7.2f} BPM (lag={lag_p:6.2f} frames, period={60.0/bpm_p:.4f} s): r={score:.4f}")
        print(
            f"Refined BPM: {result['bpm']} (period={result['beat_period_s']} s), "
            f"first beat={beats_s[0] if beats_s else None} s, total beats={len(beats_s)}, "
            f"downbeats={len(downbeats_s)} (phase={best_downbeat_phase}), hits={len(hits_s)}"
        )
        print(f"Wrote {out_path}")

    return result


def main():
    import argparse
    ap = argparse.ArgumentParser(description="Beat/onset grid for a film's audio/song.mp3 -> <project>/beats.json (stdlib + ffmpeg only)")
    ap.add_argument("--project", required=True, help="film folder, e.g. films/<name> (reads audio/song.mp3)")
    args = ap.parse_args()
    analyse(Path(args.project).resolve(), verbose=True)


if __name__ == "__main__":
    main()
