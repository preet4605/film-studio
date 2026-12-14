"""More synthesized sounds and one playback chain, moved out of the Boring reel v2c sound design so any plan can name them.
whoosh, joint_click, thud, squeal (stuck tape), bare_steps, chirp, phone_die_beep, phone_reel_audio (tinny reel through a phone
speaker), and cassette_speaker (a voice or music played through a small tape-recorder speaker in a room)."""
import numpy as np
from scipy import signal
from sfx import SR, T, env_ad, lp, hp, bp, noise


def whoosh(d=0.5):
    t = T(d); f = 400 + 3000 * (t / d) ** 2
    x = noise(d) * np.sin(np.pi * t / d) ** 2
    out = np.zeros(len(t)); step = int(0.02 * SR)
    for i in range(0, len(t), step): out[i:i + step] = bp(x[i:i + step], max(200, f[i] * 0.7), min(18000, f[i] * 1.4), 1) if len(x[i:i + step]) > 30 else 0
    return lp(out, 6000)


def joint_click():
    """one wet joint click: a knuckle crack + a wet tick + a little low knock"""
    c = bp(noise(0.03), 900, 5000) * env_ad(int(0.03 * SR), 0.0003, 0.008)
    wet = bp(noise(0.06), 300, 1400) * env_ad(int(0.06 * SR), 0.002, 0.03) * 0.6
    k = lp(np.sin(2 * np.pi * 95 * T(0.08)) * env_ad(int(0.08 * SR), 0.001, 0.03), 300) * 0.5
    out = np.zeros(int(0.1 * SR)); out[: len(c)] += c; out[int(0.012 * SR):int(0.012 * SR) + len(wet)] += wet; out[: len(k)] += k
    return out


def thud(d=0.3):
    t = T(d); return lp(noise(d, 'brown'), 180) * np.exp(-t * 22) + hp(noise(d), 2500) * np.exp(-t * 160) * 0.25


def squeal(d=1.6):
    """stuck tape: a wobbling high whine that drags down"""
    t = T(d); f = 2400 * (1 - 0.35 * t / d) * (1 + 0.04 * np.sin(2 * np.pi * 9 * t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 0.5 * 0.4 + bp(noise(d), 1500, 5000) * 0.08


def bare_steps(n=3, gap=0.28):
    out = np.zeros(int((n * gap + 0.3) * SR))
    for k in range(int(n)):
        s = lp(noise(0.09, 'brown'), 500) * env_ad(int(0.09 * SR), 0.002, 0.04)
        hi = bp(noise(0.05), 1500, 6000) * env_ad(int(0.05 * SR), 0.001, 0.01) * 0.3; s[: len(hi)] += hi
        i = int(k * gap * SR); out[i:i + len(s)] += s
    return out


def chirp():
    t = T(0.12); f = 3200 + 900 * np.sin(np.pi * t / 0.12); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.12) ** 2


def phone_die_beep():
    """two falling tones: a phone shutting down"""
    t = T(0.22); return (np.sin(2 * np.pi * 880 * t) * (t < 0.1) + np.sin(2 * np.pi * 660 * t) * (t >= 0.11)) * np.minimum(1, t / 0.005)


def phone_reel_audio(d, click_every=0.7):
    """a horror reel playing through a phone speaker: thin tones + pink hiss, band-limited, with the creature's clicks inside"""
    t = T(d)
    tiny = (np.sin(2 * np.pi * 233 * t) * 0.3 + np.sin(2 * np.pi * 247 * t) * 0.25 + noise(d, 'pink') * 0.3) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.4 * t))
    tiny = bp(tiny, 450, 3400, 3)
    for k in range(int(d / click_every)):
        c = bp(joint_click(), 600, 3500); i = int((k * click_every + 0.2) * SR); tiny[i:i + len(c)] += c[: max(0, len(tiny) - i)] * 2.5
    return tiny * np.minimum(1, np.minimum(t / 0.1, (d - t) / 0.2 + 1e-9))


# ---------- cassette speaker chain ----------
SPEAKER = dict(hp_hz=280, lp_hz=4500, bump_hz=1500, bump_db=4.0, drive=1.5, wow_pct=0.30, flutter_pct=0.12, hiss_db=-34,
               room_taps_ms=[7, 13, 21, 29], room_rt60_s=0.25, room_wet=0.12)


def peak_eq(x, f0, gdb, q=1.0):
    A = 10 ** (gdb / 40); w0 = 2 * np.pi * f0 / SR; al = np.sin(w0) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w0), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w0), 1 - al / A]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x)


def small_room(x, taps_ms, rt60, wet):
    y = x.copy()
    for k, ms in enumerate(taps_ms): d = int(ms / 1000 * SR); g = 0.5 * 0.7 ** k; y[d:] += x[:-d] * g * wet / 0.5
    n = int(rt60 * SR); ir = np.random.default_rng(3).standard_normal(n) * np.exp(-6.91 * np.arange(n) / n)
    ir = lp(ir, 3500); ir /= np.sqrt((ir ** 2).sum())
    return y + signal.fftconvolve(x, ir)[:len(x)] * wet


def cassette_speaker(v, slow=None, **kw):
    """v played through a small tape-recorder speaker in a room: wow/flutter, band-limit, mid bump, soft drive, short room, hiss.
    slow (array, same length) multiplies the tape speed, for a drag at the end of the tape."""
    S = {**SPEAKER, **kw}; n = len(v); t = np.arange(n) / SR
    rate = 1 + S['wow_pct'] / 100 * np.sin(2 * np.pi * 0.7 * t) + S['flutter_pct'] / 100 * np.sin(2 * np.pi * 7.5 * t)
    if slow is not None: rate = rate * slow
    idx = np.clip(np.cumsum(rate) - 1, 0, n - 1); v = np.interp(idx, np.arange(n), v)
    v = hp(hp(v, S['hp_hz']), S['hp_hz']); v = lp(lp(v, S['lp_hz']), S['lp_hz']); v = peak_eq(v, S['bump_hz'], S['bump_db'])
    pk = np.abs(v).max() + 1e-9; v = np.tanh(v / pk * S['drive']) * pk / S['drive']
    v = small_room(v, S['room_taps_ms'], S['room_rt60_s'], S['room_wet'])
    return v + hp(noise(n / SR), 3000) * 10 ** (S['hiss_db'] / 20) * np.sqrt(np.mean(v ** 2))


# ---------- phone / chat sounds (from Nanaji ka voice note, code-made) ----------
def ding(d=0.7):
    """A chat notification: two sine partials, fast attack, ~0.15 s decay."""
    t = T(d); e = np.exp(-t * 7)
    return (np.sin(2 * np.pi * 1320 * t) * 0.6 + np.sin(2 * np.pi * 1980 * t) * 0.3) * e * np.minimum(1, t / 0.004)


def blip(d=0.12):
    """A play / record tap."""
    t = T(d); return np.sin(2 * np.pi * 900 * t) * np.exp(-t * 40)


def smash(seed=3):
    """A phone smashed on stone: glass burst plus 18 tinkling pieces."""
    n = noise(1.2, 'white'); t = T(1.2)
    x = hp(n, 2500) * np.exp(-t * 6) * 0.8 + bp(noise(1.2, 'white'), 600, 2400) * np.exp(-t * 14)
    r = np.random.default_rng(seed)
    for k in range(18):
        at = 0.05 + r.random() * 0.8; i = int(at * SR); f = 2500 + r.random() * 4000; tt = T(0.08)
        x[i:i + len(tt)] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 60) * 0.25 * (1 - at)
    return x


def phone_speaker(seg, drive=2.2, hiss=0.004, lo=330, hi=3300, room=0.18):
    """A voice note played through a phone speaker: band-pass lo-hi Hz (330-3300 = old call line; 280-4500 = a modern
    phone playing a voice note, keeps the p/t/k bursts that Whisper and viewers need), soft drive, hiss, small room."""
    x = bp(seg, lo, hi, order=4)
    x = np.tanh(x * drive / (np.max(np.abs(x)) + 1e-9)) * np.max(np.abs(seg))
    x = x + hiss * lp(noise(len(x) / SR + 0.01, 'white'), 5000)[:len(x)]
    from sfx import reverb
    return reverb(x, decay=0.9, mix=room)


# ---- night car on a fog highway (from the Dhund FM sound design, made plan-callable Dec 12) ----
def wiper(d=0.55):
    """One wiper pass: rubber blade over wet glass."""
    t = T(d); return bp(noise(d, 'white'), 600, 2600) * np.sin(np.pi * t / d) ** 1.5 * 0.3 + lp(noise(d, 'brown'), 150) * np.sin(np.pi * t / d) * 0.2


def road_hiss(d, engine_hz=34):
    """Inside a car at speed: tyre roar and engine hum, with soft fades at both ends."""
    t = T(d); x = lp(noise(d, 'brown'), 180) * 0.8 + bp(noise(d, 'pink'), 400, 1800) * 0.25
    x = x + lp(np.sin(2 * np.pi * engine_hz * t) + 0.4 * np.sin(2 * np.pi * 2 * engine_hz * t + 1), 200) * 0.25
    n = min(int(1.2 * SR), len(x) // 2); e = np.ones(len(x)); e[:n] = np.linspace(0, 1, n); e[-n:] = np.linspace(1, 0, n); return x * e


def radio_crackle(d, dens=18, seed=23):
    """FM crackle and hiss under a radio voice."""
    r = np.random.default_rng(seed); x = np.zeros(int(d * SR)); idx = r.integers(0, max(1, len(x) - 50), int(d * dens))
    for i in idx: x[i:i + 30] += r.uniform(-1, 1, len(x[i:i + 30])) * np.exp(-np.arange(len(x[i:i + 30])) / 6) * r.uniform(0.2, 1)
    return hp(x, 1500) * 0.5 + bp(noise(d, 'white'), 2000, 6000) * 0.03


def knob_click():
    """A radio power knob or tuner click."""
    t = T(0.08); return hp(noise(0.08, 'white'), 2000) * np.exp(-t * 120) * 0.8 + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 60) * 0.5


def battery_tick():
    """Dashboard warning blip."""
    t = T(0.09); return np.sin(2 * np.pi * 1300 * t) * np.minimum(1, np.minimum(t / 0.004, (0.09 - t) / 0.01)) * 0.22


def truck_pass(d=3.0):
    """A truck passing in the fog: low rumble swelling and fading."""
    t = T(d); e = np.exp(-((t - d / 2) / (d / 4)) ** 2)
    return lp(noise(d, 'brown'), 220) * e * 0.9 + lp(signal.sawtooth(2 * np.pi * 48 * t), 300) * e * 0.12


# ---- ICU night (from the Bed number 6 sound design, made plan-callable Dec 12) ----
def ecg_beep(f=980, d=0.11):
    """One patient-monitor beep."""
    t = T(d); return np.sin(2 * np.pi * f * t) * np.minimum(1, np.minimum(t / 0.004, (d - t) / 0.012)) * 0.3


def flatline(d=3.0, f=980, fall_at=0.6, fall_db=-14):
    """A monitor flatline tone: full for fall_at s, then held fall_db lower, fading out over the last 0.8 s."""
    t = T(d); x = np.sin(2 * np.pi * f * t) * 0.3 * np.minimum(1, t / 0.01)
    e = np.ones(len(t)); i6, i7 = int(fall_at * SR), int((fall_at + 0.4) * SR); k = 10 ** (fall_db / 20)
    e[i6:i7] = np.linspace(1, k, max(0, min(i7, len(e)) - i6)); e[i7:] = k; n = min(len(e), int(0.8 * SR)); e[-n:] *= np.linspace(1, 0, n)
    return x * e


def switch_click():
    """A hard machine switch."""
    t = T(0.15); return hp(noise(0.15, 'white'), 1500) * np.exp(-t * 90) * 0.9 + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 60) * 0.5


def heart_thump(d=0.5):
    """One low heartbeat thump (use two, 0.16 s apart, for lub-dub)."""
    t = T(d); return lp(np.sin(2 * np.pi * 50 * t) * env_ad(len(t), 0.004, 0.09), 180) * 0.9


def icu_tone(d):
    """ICU room tone: low hum, mains, and a ventilator's slow hiss breaths, faded at both ends."""
    t = T(d); vent = bp(noise(d, 'white'), 400, 2500) * np.clip(np.sin(2 * np.pi * t / 4.2), 0, 1) ** 2 * 0.25
    x = lp(noise(d, 'brown'), 150) + 0.15 * lp(np.sin(2 * np.pi * 50 * t), 200) + vent
    n = min(int(1.0 * SR), len(x) // 2); e = np.ones(len(x)); e[:n] = np.linspace(0, 1, n); e[-n:] = np.linspace(1, 0, n); return x * e


def tube_buzz(d):
    """A failing corridor tube light: mains buzz with flicker ticks."""
    t = T(d); x = lp(noise(d, 'pink'), 600) * 0.5 + 0.35 * bp(signal.sawtooth(2 * np.pi * 100 * t), 100, 1200) * (0.7 + 0.3 * (np.sin(2 * np.pi * 7 * t) > 0.8))
    n = min(int(0.4 * SR), len(x) // 2); e = np.ones(len(x)); e[:n] = np.linspace(0, 1, n); e[-n:] = np.linspace(1, 0, n); return x * e
