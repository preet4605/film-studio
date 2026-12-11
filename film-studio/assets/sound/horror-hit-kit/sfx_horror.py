"""Heavier horror kit on top of sfx.py (all synthesized). Used by Boring reel v2+.
sub_hit, slam (rule-card hit), reversed_scream_riser, creature_breath, croak_clicks, nail_scratch, sheet_drag,
bed_creak_weight, ear_breath, glitch_burst, tape_click, radio_static, tape_play (wow/flutter + hiss bed for a voice played 'through' the recorder)."""
import numpy as np
from scipy import signal
from sfx import SR, T, env_ad, lp, hp, bp, noise, reverb, boom, stinger, creak, rng


def sub_hit(d=2.2, f=34, punch=1.0):
    """sub-bass reveal hit: pitch-dropping sine + click + low rumble tail"""
    t = T(d)
    fsw = f * (1 + 2.2 * np.exp(-t * 18))
    x = np.sin(2 * np.pi * np.cumsum(fsw) / SR) * env_ad(len(t), 0.002, 0.8, 2.6)
    click = np.zeros(len(t)); c = bp(noise(0.01), 1200, 6000) * env_ad(int(0.01 * SR), 0.0002, 0.004); click[: len(c)] = c * 0.6 * punch
    rum = lp(noise(d, 'brown'), 70) * env_ad(len(t), 0.01, 1.2, 2.5) * 0.7
    return np.tanh((x + click + rum) * 1.6 * punch) * 0.95


def slam(strength=1.0):
    """rule-card slam: sub hit + metallic impact + short reversed-cymbal suck before (starts 0.25 s early: place at hit-0.25)"""
    pre = 0.25; d = 2.6; out = np.zeros(int((pre + d) * SR))
    rv = hp(noise(pre), 3000) * (T(pre) / pre) ** 3 * 0.35 * strength; out[: len(rv)] += rv
    i = int(pre * SR)
    s = sub_hit(2.2, 32, strength); out[i:i + len(s)] += s
    t = T(1.2); met = sum(np.sin(2 * np.pi * f * t) * env_ad(len(t), 0.0005, dd) for f, dd in [(180, 0.5), (412, 0.3), (1130, 0.15), (2870, 0.06)]) * 0.18 * strength
    met = reverb(met + bp(noise(1.2), 800, 5000) * env_ad(len(t), 0.0003, 0.03) * 0.5, 1.8, 0.35)
    out[i:i + len(met)] += met[: len(out) - i]
    if strength > 1.2:  # card 3: add the dissonant string stab
        st = stinger(2.4) * 1.2; out[i:i + len(st)] += st[: len(out) - i]
    return np.tanh(out * 0.9) * 0.95


def reversed_scream_riser(d=2.0):
    """a formant 'scream' (vowel 'aa' on a rising saw), reversed, into a noise swell; ends exactly at d"""
    t = T(d)
    f0 = 520 * (1 + 0.25 * np.sin(2 * np.pi * 7 * t)) * (1 - 0.35 * t / d)
    saw = signal.sawtooth(2 * np.pi * np.cumsum(f0) / SR)
    vox = sum(bp(saw, fc * 0.85, fc * 1.15) * g for fc, g in [(800, 1.0), (1150, 0.6), (2900, 0.35)])
    vox = vox * env_ad(len(t), 0.02, d * 0.6, 2.0) + bp(noise(d), 1500, 7000) * env_ad(len(t), 0.005, 0.4) * 0.3
    vox = reverb(vox, 2.6, 0.55)[: len(t)]
    x = vox[::-1] * (t / d) ** 1.5
    return np.tanh(x * 2.2) * 0.5


def creature_breath(d=1.6, wet=1.0):
    """slow wet throaty inhale with a rattle (the thing's breath motif)"""
    t = T(d)
    air = bp(noise(d), 300, 2600) * np.sin(np.pi * t / d) ** 1.5
    rattle = (0.5 + 0.5 * signal.square(2 * np.pi * 23 * t + 0.3 * np.sin(2 * np.pi * 3 * t), 0.2)) * lp(noise(d, 'brown'), 400) * np.sin(np.pi * t / d) ** 2
    x = air * 0.25 + rattle * 0.35 * wet
    return lp(x, 3200)


def croak_clicks(d=1.4, rate=26):
    """throat clicks speeding up then stopping (the creature's clicking motif)"""
    out = np.zeros(int(d * SR)); tt = 0.0; k = 0
    while tt < d - 0.05:
        c = bp(noise(0.018), 250, 1800) * env_ad(int(0.018 * SR), 0.0005, 0.006)
        i = int(tt * SR); out[i:i + len(c)] += c * (0.6 + 0.4 * rng.random())
        tt += 1.0 / (rate * (0.6 + 0.8 * tt / d)); k += 1
    return lp(out, 2500) * 0.9


def nail_scratch(d=0.8, f=2600):
    """nails dragged on cloth/wood: a stuttering band of noise with a scraping squeak"""
    t = T(d)
    stut = (0.4 + 0.6 * (np.sin(2 * np.pi * 34 * t) > 0)) * np.sin(np.pi * t / d) ** 0.7
    x = bp(noise(d), f * 0.6, f * 2.2) * stut * 0.5
    x += np.sin(2 * np.pi * np.cumsum(f * 1.3 * (1 + 0.06 * np.sin(2 * np.pi * 9 * t))) / SR) * stut * 0.05
    return x


def sheet_drag(d=1.4):
    t = T(d); return bp(noise(d), 200, 3000) * (np.sin(np.pi * t / d) ** 1.2) * (0.7 + 0.3 * np.sin(2 * np.pi * 5 * t)) * 0.22


def bed_creak_weight(d=1.4):
    """bed slats creaking under a weight settling: low creak + a wood knock"""
    x = creak(d, 62) * 1.2
    k = lp(noise(0.08, 'brown'), 300) * env_ad(int(0.08 * SR), 0.001, 0.03) * 0.9
    x[: len(k)] += k
    return x


def ear_breath(d=1.2):
    """breathing right next to the ear: close, airy, slight wet click at the start"""
    t = T(d)
    x = bp(noise(d), 900, 7000) * np.sin(np.pi * t / d) ** 2 * 0.22
    c = bp(noise(0.012), 2000, 6000) * env_ad(int(0.012 * SR), 0.0002, 0.003) * 0.3; x[: len(c)] += c
    return x


def glitch_burst(d=0.33):
    """digital tear for the face-in-phone glitch: bit-crushed noise + 2 kHz beeps chopped at 30 fps"""
    t = T(d)
    x = np.round(noise(d) * 4) / 4 * 0.35
    x += signal.square(2 * np.pi * 2000 * t) * 0.08
    gate = (np.floor(t * 30) % 2 == 0).astype(float) * 0.7 + 0.3
    return hp(x * gate, 200) * 0.6


def tape_click():
    """the recorder's PLAY key: mechanical clunk + motor whirr start"""
    out = np.zeros(int(0.6 * SR))
    k = lp(noise(0.03), 2500) * env_ad(int(0.03 * SR), 0.0005, 0.008); out[: len(k)] += k * 0.8
    t = T(0.5); m = np.sin(2 * np.pi * 120 * t) * 0.03 * (t / 0.5) + bp(noise(0.5), 300, 1200) * 0.03
    out[int(0.05 * SR):int(0.05 * SR) + len(m)] += m
    return out


def radio_static(d=2.0, tune=True):
    """AM static with tuning whistles (the radio between stations)"""
    t = T(d)
    x = bp(noise(d), 400, 4500) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 1.3 * t))) * 0.25
    if tune: x += np.sin(2 * np.pi * np.cumsum(900 + 600 * np.sin(2 * np.pi * 0.6 * t)) / SR) * 0.04
    return x


def tape_play(voice, hiss_db=-30):
    """make a voice sound played back from Dadi's cassette recorder: band-limit, small speaker, wow/flutter, hiss bed"""
    n = len(voice); t = np.arange(n) / SR
    wow = 1 + 0.004 * np.sin(2 * np.pi * 0.7 * t) + 0.0015 * np.sin(2 * np.pi * 7.5 * t)
    idx = np.clip(np.cumsum(wow) - 1, 0, n - 1)
    v = np.interp(idx, np.arange(n), voice)
    v = bp(v, 280, 3800)
    v = np.tanh(v * 1.8) / 1.8
    hiss = hp(noise(n / SR), 3000) * 10 ** (hiss_db / 20)
    return reverb(v, 0.6, 0.18) [:n] + hiss
