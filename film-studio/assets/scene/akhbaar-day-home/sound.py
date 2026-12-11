import sys, json, os
sys.path.insert(0, '/root/work/tools')
import numpy as np, soundfile as sf
from scipy import signal
from sfx import *

# Kal ka akhbaar: DAY reel. Soft detuned santoor loop, day ambience, paper-thwack + red-pen motifs. No jump sting.
P = '/root/work/akhbaar'
tl = json.load(open(f'{P}/timeline.json'))
L = {l['id']: l for l in tl['lines']}
def W(lid, i): return [w for w in tl['words'] if w['line_id'] == lid][i]['start_s']
END = L['n15']['end_s']; DUR = END + 2.2; N = int(DUR * SR)

v, sr = sf.read(f'{P}/voice/voice.wav', dtype='float64')
if v.ndim > 1: v = v.mean(1)
if sr != SR: v = signal.resample_poly(v, SR, sr)
voice = np.zeros(N); voice[: min(N, len(v))] = v[:N]

def fade(x, f=0.4):
    n = min(int(f * SR), len(x) // 2); e = np.ones(len(x)); e[:n] = np.linspace(0, 1, n); e[-n:] = np.linspace(1, 0, n); return x * e
r = np.random.default_rng(11)

# ---------- sounds ----------
def santoor(f, d=2.2, bright=1.0):  # hammered string: a few slightly inharmonic partials, fast decay, double strike
    t = T(d); x = np.zeros(len(t))
    for k, (m, a) in enumerate([(1, 1.0), (2.003, 0.45 * bright), (3.01, 0.22 * bright), (4.02, 0.1 * bright)]):
        x += a * np.sin(2 * np.pi * f * m * t + r.uniform(0, 6)) * np.exp(-t * (2.2 + k * 1.6))
    x *= np.minimum(1, t / 0.002)
    y = x.copy(); s = int(0.055 * SR); y[s:] += 0.55 * x[:-s]
    return y
def thwack():  # folded newspaper landing on a doormat
    t = T(0.5); x = lp(noise(0.5, 'white'), 2200) * np.exp(-t * 28) * 0.9 + lp(np.sin(2 * np.pi * 95 * t), 300) * np.exp(-t * 22) * 0.8
    return reverb(x, 0.4, 0.12)
def pen(d=0.9):  # felt-tip scratch on newsprint
    t = T(d); strokes = (np.sin(2 * np.pi * 5.5 * t) > -0.2).astype(float)
    return bp(noise(d, 'white'), 1800, 6000) * lp(strokes, 40) * np.sin(np.pi * t / d) ** 0.6 * 0.35
def flip():
    t = T(0.22); return bp(noise(0.22, 'white'), 900, 5000) * np.exp(-t * 18) * np.minimum(1, t / 0.01) * 0.6
def bird(d=0.5):
    t = T(d); f = 2600 + 900 * np.sin(2 * np.pi * r.uniform(5, 9) * t) + r.uniform(-300, 300)
    ph = 2 * np.pi * np.cumsum(f) / SR; env = (np.sin(2 * np.pi * r.uniform(7, 12) * t) > 0.2) * np.sin(np.pi * t / d)
    return np.sin(ph) * lp(env.astype(float), 60) * 0.12
def horn(d=0.35):
    t = T(d); x = signal.square(2 * np.pi * 410 * t) * 0.5 + signal.square(2 * np.pi * 520 * t) * 0.5
    return lp(x, 1500) * np.minimum(1, np.minimum(t / 0.02, (d - t) / 0.04)) * 0.15
def bell():
    t = T(1.2); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * dd) for f, dd in [(2100, 4), (2950, 6), (4400, 9)]) * 0.2
def beep():
    t = T(0.12); return np.sin(2 * np.pi * 1000 * t) * np.minimum(1, np.minimum(t / 0.005, (0.12 - t) / 0.01)) * 0.25
def cooker(d=2.4):  # pressure cooker whistle, far away (heard through a wall)
    t = T(d); env = np.sin(np.pi * t / d) ** 2
    x = bp(noise(d, 'white'), 2300, 3300) * 0.6 + np.sin(2 * np.pi * (2700 + 120 * t) * t) * 0.25
    return lp(x * env, 3000)
def tv_ticker(d):
    t = T(d); return bp(noise(d, 'pink'), 300, 3000) * 0.08 + np.sin(2 * np.pi * 440 * t) * (np.sin(2 * np.pi * 2 * t) > 0.6) * 0.03

# ---------- ambience ----------
amb = np.zeros(N)
day = lambda d: lp(noise(d, 'pink'), 900) * 0.5 + lp(noise(d, 'brown'), 200) * 0.6
inside = lambda d: lp(noise(d, 'brown'), 160)
n6, n6h, n8 = L['n6']['start_s'], W('n6', 4), L['n8']['start_s']
place(amb, fade(day(n6 + 0.3)), 0, -36)
place(amb, fade(lp(noise(n6h - n6 + 0.3, 'pink'), 400) + 0.2 * np.sin(2 * np.pi * 120 * T(n6h - n6 + 0.3))), n6 - 0.1, -38)  # hospital AC hum
place(amb, fade(day(n8 - n6h + 0.3)), n6h - 0.1, -36)
place(amb, fade(inside(L['n14']['start_s'] - n8 + 0.3)), n8 - 0.1, -34)
place(amb, fade(day(DUR - L['n14']['start_s'] + 0.2)), L['n14']['start_s'] - 0.2, -36)
for tb in np.arange(0.6, n8, 2.3) + r.uniform(0, 1.2, len(np.arange(0.6, n8, 2.3))): place(amb, bird(r.uniform(0.3, 0.6)), tb, -30)
for tb in np.arange(L['n14']['start_s'], DUR - 1, 2.0): place(amb, bird(r.uniform(0.3, 0.6)), tb + r.uniform(0, 1), -30)
for tb in [6.5, 21.0, 77.0]: place(amb, horn(), tb, -36); place(amb, horn(0.25), tb + 0.45, -38)

# ---------- fx ----------
fx = np.zeros(N)
s2a, s2b = L['n1']['start_s'] - 0.12, W('n1', 5) - 0.1
place(fx, bell(), s2a + 0.3, -26)                                         # cycle bell
for k in range(2): place(fx, thwack(), s2a + (s2b - s2a) * (0.65 + 0.12 * k), -12)  # two papers land
place(fx, pen(1.1), W('n2', 6), -14)                                      # red pen strikes the headline
place(fx, tv_ticker(L['n4']['start_s'] - L['n3']['start_s']), L['n3']['start_s'] - 0.1, -24)
place(fx, beep(), L['n3']['start_s'] - 0.05, -22)
place(fx, creak(1.2, 110), L['n4']['start_s'] + 0.3, -26)                # cane chair
for k in range(int((n6h - n6) / 1.0) + 1): place(fx, beep(), n6 + 0.2 + k * 1.0, -30)  # hospital monitor, soft
place(fx, flip(), W('n6', 8), -18)                                        # the boy picks up the paper
place(fx, flip(), L['n7']['start_s'] + 0.1, -20)
place(fx, creak(1.4, 80), n8 + 0.15, -16)                                 # almirah doors
t = L['n9']['start_s']
while t < L['n10']['start_s'] - 0.15: place(fx, flip(), t, -17); t += 0.32
place(fx, flip(), L['n10']['start_s'] + 0.05, -18)                        # diary
place(fx, cooker(2.6), L['n12']['start_s'] - 0.3, -34)                    # ordinary life, far away
place(fx, pen(1.0), W('n13', 4), -14)                                     # he writes नहीं
for k in range(2): place(fx, thwack(), L['n14']['start_s'] + 0.55 + 0.3 * k, -12)  # next morning, two papers again

# ---------- music: detuned santoor loop over a soft drone ----------
Sa = 293.66  # D
scale = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2]  # Sa Re Ga Pa Dha Sa'
patt = [0, 2, 3, 4, 3, 2, 1, 0, 3, 5, 4, 3, 2, 3, 1, 0]
mus = np.zeros(N); tt = T(DUR)
turn = L['n6']['start_s']; dark = L['n12']['start_s']
tb, k = 0.4, 0
while tb < DUR - 1.5:
    detune = 1.0 + (0.004 if tb < turn else 0.012 if tb < dark else 0.02) * r.uniform(0.5, 1)
    f = Sa * scale[patt[k % len(patt)]] * (0.5 if k % 8 == 7 else 1)
    note = santoor(f, 2.4) + 0.6 * santoor(f * detune, 2.4)
    place(mus, note, tb, -6)
    tb += 0.62 if tb < turn else 0.78 if tb < dark else 0.95; k += 1
drone = (np.sin(2 * np.pi * Sa / 2 * tt) + 0.5 * np.sin(2 * np.pi * Sa * 0.75 * tt) + 0.3 * np.sin(2 * np.pi * Sa / 2 * 1.004 * tt))
mus += lp(drone, 500) * 0.06 * (0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * tt))
mus = reverb(mus, decay=1.8, mix=0.35)[:N]

# drop, then hit: before "कल की" (n7) and "वो बुढ़ापा नहीं था" (n12)
hitK, hitB = W('n7', 15), L['n12']['start_s']
g = np.ones(N)
for h, pre in [(hitK, 0.7), (hitB, 0.8)]:
    i0, i1, i2 = int((h - pre - 0.25) * SR), int((h - pre) * SR), int(h * SR)
    g[i0:i1] = np.linspace(1, db(-10), i1 - i0); g[i1:i2] = db(-10)
    i3 = min(N, int((h + 2.2) * SR)); g[i2:i3] = np.linspace(db(-10), 1, i3 - i2)
duck = duck_curve(voice, depth_db=-6); speech = duck < db(-4)
music_gain = rms_db(voice[speech]) - 22 - rms_db((mus * g * duck)[speech])
mus = mus * g * duck * db(music_gain)
vr = rms_db(voice[speech])
hits = np.zeros(N)
for h in [hitK, hitB]:
    b = boom(2.2, 46); place(hits, b * db(vr - rms_db(b[:int(0.4 * SR)])), h - 0.02, -2)  # soft low thump about voice level
fin = END + 0.3; place(hits, santoor(Sa / 2, 3.0) * 0.6, fin, -14)    # one low note, no sting

mix = voice + fx + amb + mus + hits; pk = np.max(np.abs(mix)); mix = mix / pk * db(-3)
os.makedirs(f'{P}/out', exist_ok=True); write(f'{P}/out/mix_raw.wav', mix)
bg = amb + mus
meta = {'duration': DUR, 'bgm_vs_voice_during_speech_db': round(rms_db(mus[speech]) - vr, 1),
        'voice_vs_bgm_amb_db': round(vr - rms_db(bg[speech]), 1), 'hits': [hitK, hitB],
        'bed_in_drop_vs_voice_db': [round(rms_db(mus[int((h - 0.6) * SR):int((h - 0.05) * SR)]) - vr, 1) for h in [hitK, hitB]],
        'hit_vs_voice_db': [round(rms_db(hits[int(h * SR):int((h + 0.4) * SR)]) - vr, 1) for h in [hitK, hitB]]}
for k in ['h1', 'n7', 'n11', 'n15']: meta[f'rms_{k}'] = round(rms_db(voice[int(L[k]['start_s'] * SR):int(L[k]['end_s'] * SR)]), 1)
json.dump(meta, open(f'{P}/out/sound_meta.json', 'w'), indent=1); print(meta)
