"""Code-made sound kit: SFX, BGM, whisper treatment, ducking, mix. All synthesized here (no samples)."""
import numpy as np, json, subprocess, soundfile as sf
from scipy import signal

SR = 48000
rng = np.random.default_rng(7)


def T(d):
    return np.arange(int(d * SR)) / SR


def env_ad(n, a, d, curve=4.0):
    a_n = max(1, int(a * SR)); e = np.ones(n)
    e[:a_n] = np.linspace(0, 1, a_n)
    rest = n - a_n
    if rest > 0:
        e[a_n:] = np.exp(-curve * np.arange(rest) / max(1, int(d * SR)))
    return e


def lp(x, f, order=2):
    b, a = signal.butter(order, f / (SR / 2), 'low'); return signal.lfilter(b, a, x)


def hp(x, f, order=2):
    b, a = signal.butter(order, f / (SR / 2), 'high'); return signal.lfilter(b, a, x)


def bp(x, f1, f2, order=2):
    b, a = signal.butter(order, [f1 / (SR / 2), f2 / (SR / 2)], 'band'); return signal.lfilter(b, a, x)


def noise(d, kind='white'):
    n = rng.standard_normal(int(d * SR))
    if kind == 'brown':
        n = np.cumsum(n); n = hp(n, 20); n /= np.max(np.abs(n)) + 1e-9
    elif kind == 'pink':
        b = [0.049922035, -0.095993537, 0.050612699, -0.004408786]; a = [1, -2.494956002, 2.017265875, -0.522189400]
        n = signal.lfilter(b, a, n); n /= np.max(np.abs(n)) + 1e-9
    return n


def reverb(x, decay=1.6, mix=0.3, pre=0.02, tone=4000):
    n = int(decay * SR)
    ir = rng.standard_normal(n) * np.exp(-6.9 * np.arange(n) / n)
    ir = lp(ir, tone); ir[: int(pre * SR)] = 0; ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9
    wet = signal.fftconvolve(x, ir)[: len(x) + n]
    out = np.zeros(len(x) + n); out[: len(x)] += x * (1 - mix); out[: len(wet)] += wet * mix
    return out


def db(v):
    return 10 ** (v / 20)


# ---------------- SFX ----------------
def knock(strength=1.0, wood=180):
    d = 0.5; t = T(d)
    body = np.sin(2 * np.pi * wood * t) * env_ad(len(t), 0.001, 0.06) + 0.6 * np.sin(2 * np.pi * wood * 2.3 * t) * env_ad(len(t), 0.001, 0.03)
    click = bp(noise(d), 800, 3500) * env_ad(len(t), 0.0005, 0.012)
    thud = lp(noise(d, 'brown'), 160) * env_ad(len(t), 0.002, 0.09) * 2
    x = (body * 0.8 + click * 0.5 + thud) * strength
    return reverb(x, 0.9, 0.22, tone=2500)


def tick(d=0.06):
    t = T(d); return bp(noise(d), 2000, 6000) * env_ad(len(t), 0.0003, 0.006) * 0.6


def creak(d=1.6, f0=95):
    t = T(d)
    f = f0 * (1 + 0.25 * np.sin(2 * np.pi * 0.7 * t) + 0.1 * np.sin(2 * np.pi * 3.1 * t))
    ph = np.cumsum(f) / SR
    saw = signal.sawtooth(2 * np.pi * ph) * (0.5 + 0.5 * (np.sin(2 * np.pi * 23 * t) > 0.6))
    x = bp(saw, 300, 2400) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 0.5
    return reverb(x * 0.5, 1.2, 0.3, tone=3000)


def brush(d=1.2):
    t = T(d)
    am = 0.5 + 0.5 * np.sin(2 * np.pi * 4.5 * t) ** 2
    return bp(noise(d), 1500, 7000) * am * np.sin(np.pi * t / d) * 0.25


def scrape(d=0.45):
    t = T(d)
    x = bp(noise(d), 3000, 9000) * (0.6 + 0.4 * np.sin(2 * np.pi * 70 * t)) * np.sin(np.pi * t / d) ** 2
    return x * 0.35


def metal_drop():
    out = np.zeros(int(1.8 * SR))
    for k, (dt, s) in enumerate([(0, 1), (0.16, 0.5), (0.27, 0.3)]):
        d = 1.2; t = T(d)
        x = sum(np.sin(2 * np.pi * f * t) * env_ad(len(t), 0.0005, dd) for f, dd in [(1870, 0.4), (2730, 0.25), (4150, 0.15), (960, 0.5)])
        x = x * 0.25 + bp(noise(d), 2000, 8000) * env_ad(len(t), 0.0003, 0.01)
        i = int(dt * SR); out[i:i + len(x)] += x[: len(out) - i] * s
    return reverb(out, 1.4, 0.3)


def footsteps(n=6, gap=0.22):
    out = np.zeros(int((n * gap + 0.5) * SR))
    for i in range(n):
        s = knock(0.5 * (1 - i / n * 0.7), wood=110)
        j = int(i * gap * SR); out[j:j + len(s)] += s[: len(out) - j]
    return out


def boom(d=3.0, f=42):
    t = T(d)
    fsw = f * (1 + 1.5 * np.exp(-t * 12))
    x = np.sin(2 * np.pi * np.cumsum(fsw) / SR) * env_ad(len(t), 0.004, 0.9, 3)
    x += lp(noise(d, 'brown'), 90) * env_ad(len(t), 0.01, 0.5) * 0.8
    return np.tanh(x * 1.4) * 0.9


def riser(d=1.6):
    t = T(d)
    e = (t / d) ** 2.2
    x = bp(noise(d), 500, 6000) * e * 0.4
    for f in [311, 329.6, 466]:
        x += np.sin(2 * np.pi * f * t * (1 + 0.04 * t / d)) * e * 0.08
    return x


def stinger(d=2.4):
    """dissonant string-like hit: clustered detuned saws, fast attack, long tail"""
    t = T(d); x = np.zeros(len(t))
    for f in [233.1, 246.9, 349.2, 493.9, 523.3]:
        for det in [-0.4, 0.4]:
            x += signal.sawtooth(2 * np.pi * (f + det) * t + rng.uniform(0, 6))
    x = lp(x, 3500) * env_ad(len(t), 0.01, 0.9, 3) * 0.08
    return reverb(x, 2.2, 0.4)


def breath_in(d=0.9):
    t = T(d); return bp(noise(d), 600, 4500) * np.sin(np.pi * t / d) ** 2 * 0.18


# ---------------- whisper treatment ----------------
def whisperize(seg):
    """Turn a normal spoken segment into a breathy close whisper: high-pass, breath noise shaped by the voice envelope, reverb."""
    v = hp(seg, 420, 3)
    envv = np.abs(signal.hilbert(seg)); envv = lp(envv, 30); envv /= envv.max() + 1e-9
    breath = bp(noise(len(seg) / SR), 1500, 8000) * envv * 0.35
    x = v * 0.55 + breath
    x = reverb(x, 1.8, 0.35, pre=0.03, tone=6000)[: len(seg) + int(1.0 * SR)]
    return x * 0.8


# ---------------- BGM ----------------
def pluck(f, d=4.0):
    """Karplus-Strong string with buzzy jawari-like brightness (tanpura flavour)"""
    n = int(d * SR); p = int(SR / f)
    buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = 0.4985 * (buf[i % p] + buf[(i + 1) % p])
    out += 0.15 * np.tanh(out * 6)
    return out * env_ad(n, 0.002, d * 0.7, 2)


def bgm(dur, tense_ranges=(), heart_ranges=(), seed=3, key=55.0):
    """Low drone (detuned saws, filtered, slow LFO), sparse tanpura plucks, heartbeat in given ranges."""
    r = np.random.default_rng(seed)
    t = T(dur); x = np.zeros(len(t))
    for f, a in [(key, 0.5), (key * 1.006, 0.4), (key * 1.5, 0.18), (key * 2.003, 0.12), (key * 2.83, 0.05)]:  # 2.83 ~ tritone-ish colour
        x += signal.sawtooth(2 * np.pi * f * t + r.uniform(0, 6)) * a
    lfo = 0.5 + 0.5 * np.sin(2 * np.pi * 0.05 * t)
    x = lp(x, 260) * (0.6 + 0.4 * lfo)
    x += lp(noise(dur, 'pink'), 900) * 0.08 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * t))
    # tension layer: high detuned pad fades in on ranges
    tens = np.zeros(len(t))
    for a, b in tense_ranges:
        i0, i1 = int(a * SR), int(min(b, dur) * SR)
        seg = np.zeros(i1 - i0); tt = np.arange(i1 - i0) / SR
        for f in [622.3, 659.3]:
            seg += np.sin(2 * np.pi * f * tt + r.uniform(0, 6)) * 0.06
        fade = np.minimum(1, np.minimum(tt / 2.0, (tt[-1] - tt) / 1.0 + 1e-9))
        tens[i0:i1] += seg * fade
    x += tens
    # sparse plucks (Sa, Pa, komal Re) every ~5-8 s
    tp = 1.5
    while tp < dur - 4:
        f = r.choice([key * 4, key * 6, key * 4 * 1.0595, key * 3])
        p = pluck(f, 4.0) * 0.22; i = int(tp * SR); x[i:i + len(p)] += p[: len(x) - i]
        tp += r.uniform(5, 8)
    # heartbeat
    for a, b in heart_ranges:
        tb = a
        while tb < b:
            for off, s in [(0, 1.0), (0.24, 0.7)]:
                hb = lp(np.sin(2 * np.pi * 52 * T(0.25)) * env_ad(int(0.25 * SR), 0.004, 0.08), 200) * s * 0.9
                i = int((tb + off) * SR); x[i:i + len(hb)] += hb[: len(x) - i]
            tb += 0.82
    x = reverb(x, 2.5, 0.25)[: len(t)]
    return x / (np.max(np.abs(x)) + 1e-9)


def duck_curve(voice, depth_db=-10, attack=0.08, release=0.5):
    """1.0 where voice is silent, db(depth) where speaking; smoothed."""
    win = int(0.02 * SR)
    e = np.sqrt(np.convolve(voice ** 2, np.ones(win) / win, 'same'))
    speaking = (e > db(-45)).astype(float)
    # hold 0.15 s
    hold = int(0.15 * SR); speaking = np.convolve(speaking, np.ones(hold), 'same') > 0
    g = np.where(speaking, db(depth_db), 1.0)
    out = np.empty_like(g); cur = 1.0
    ka = 1 - np.exp(-1 / (attack * SR)); kr = 1 - np.exp(-1 / (release * SR))
    for i in range(0, len(g), 48):  # per-ms update
        tgt = g[i]; k = ka if tgt < cur else kr
        cur += (tgt - cur) * (1 - (1 - k) ** 48)
        out[i:i + 48] = cur
    return out


def place(bus, snd, at, gain_db=0.0):
    i = int(at * SR)
    if i >= len(bus) or i + len(snd) <= 0:
        return
    s = snd
    if i < 0:
        s = s[-i:]; i = 0
    n = min(len(s), len(bus) - i); bus[i:i + n] += s[:n] * db(gain_db)


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)


def write(path, x):
    sf.write(path, x.astype(np.float32), SR, subtype='FLOAT')


def snore(d=2.6):
    t = T(d); ph = (t % d) / d
    env = np.clip(np.sin(np.pi * np.clip(ph / 0.55, 0, 1)), 0, 1) ** 1.5
    x = lp(noise(d, 'brown'), 300) * (0.6 + 0.4 * np.sin(2 * np.pi * 34 * t)) * env
    return x * 0.8


def comb_stroke(d=1.2):
    t = T(d)
    teeth = (np.sin(2 * np.pi * (60 + 40 * t / d) * t) > 0.7).astype(float)
    x = bp(noise(d), 2500, 9000) * (0.35 + 0.65 * teeth) * np.sin(np.pi * t / d) ** 1.5
    return x * 0.3


def clink():
    d = 0.9; t = T(d)
    x = sum(np.sin(2 * np.pi * f * t) * env_ad(len(t), 0.0005, dd) for f, dd in [(2350, 0.25), (3480, 0.15), (5120, 0.08)])
    return reverb(x * 0.2, 0.8, 0.25)


def crickets(d):
    t = T(d); x = np.zeros(len(t))
    for f, rate, ph in [(4300, 2.1, 0), (4700, 1.7, 1.3), (5200, 2.6, 2.2)]:
        chirp = (np.sin(2 * np.pi * rate * t + ph) > 0.6).astype(float) * (np.sin(2 * np.pi * 30 * t) > 0)
        x += np.sin(2 * np.pi * f * t) * lp(chirp, 200) * 0.05
    return x
