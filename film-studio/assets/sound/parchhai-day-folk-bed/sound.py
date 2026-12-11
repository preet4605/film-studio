import sys, json, os
sys.path.insert(0, '/root/work/tools')
import numpy as np, soundfile as sf
from scipy import signal
from sfx import *

# Parchhai ka jhooth v3: DAY. Warm low harmonium drone + soft santoor, never stops; chalk-scrape motif on each shadow print;
# bed drops 0.6 s before "मेरे पैरों के नीचे", then one soft low note.
P = '/root/work/parchhai'
tl = json.load(open(f'{P}/timeline.json'))
L = {l['id']: l for l in tl['lines']}
def W(lid, i): return [w for w in tl['words'] if w['line_id'] == lid][i]['start_s']
END = L['n27']['end_s']; DUR = END + 3.0; N = int(DUR * SR)

v, sr = sf.read(f'{P}/voice/voice.wav', dtype='float64')
if v.ndim > 1: v = v.mean(1)
if sr != SR: v = signal.resample_poly(v, SR, sr)
voice = np.zeros(N); voice[: min(N, len(v))] = v[:N]
r = np.random.default_rng(31)
def fade(x, f=0.4):
    n = min(int(f * SR), len(x) // 2); e = np.ones(len(x)); e[:n] = np.linspace(0, 1, n); e[-n:] = np.linspace(1, 0, n); return x * e

def santoor(f, d=2.2, bright=1.0):
    t = T(d); x = np.zeros(len(t))
    for k, (m, a) in enumerate([(1, 1.0), (2.003, 0.45 * bright), (3.01, 0.22 * bright), (4.02, 0.1 * bright)]):
        x += a * np.sin(2 * np.pi * f * m * t + r.uniform(0, 6)) * np.exp(-t * (2.2 + k * 1.6))
    x *= np.minimum(1, t / 0.002); y = x.copy(); s = int(0.055 * SR); y[s:] += 0.55 * x[:-s]; return y
def chalk(d=0.7):  # the shadow-print motif: a dry chalk drag
    t = T(d); strokes = lp((np.sin(2 * np.pi * 7 * t) > 0).astype(float), 50)
    return bp(noise(d, 'white'), 1500, 5500) * strokes * np.sin(np.pi * t / d) ** 0.7 * 0.4
def bird(d=0.5):
    t = T(d); f = 2600 + 900 * np.sin(2 * np.pi * r.uniform(5, 9) * t) + r.uniform(-300, 300)
    ph = 2 * np.pi * np.cumsum(f) / SR; env = (np.sin(2 * np.pi * r.uniform(7, 12) * t) > 0.2) * np.sin(np.pi * t / d)
    return np.sin(ph) * lp(env.astype(float), 60) * 0.12
def kids(d):  # distant playground murmur
    return bp(noise(d, 'pink'), 500, 2500) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * T(d))) * 0.25
def bell():
    t = T(1.0); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * dd) for f, dd in [(2100, 4), (2950, 6), (4400, 9)]) * 0.2
def sizzle(d):
    return hp(noise(d, 'white'), 3000) * (0.7 + 0.3 * np.sin(2 * np.pi * 9 * T(d))) * 0.12

# ---------- ambience ----------
amb = np.zeros(N)
day = lambda d: lp(noise(d, 'pink'), 900) * 0.5 + lp(noise(d, 'brown'), 200) * 0.6
place(amb, fade(day(DUR), 1.0), 0, -38)
for tb in np.arange(0.5, DUR - 2, 2.6): place(amb, bird(r.uniform(0.3, 0.6)), tb + r.uniform(0, 1.2), -32)
place(amb, fade(kids(L['n7']['start_s'] - L['n6']['start_s'] + 0.5)), L['n6']['start_s'], -34)
hosp = L['n19']['start_s']; clin = L['n22']['start_s']
place(amb, fade(lp(noise(clin - hosp, 'pink'), 400) + 0.15 * np.sin(2 * np.pi * 100 * T(clin - hosp))), hosp, -36)  # ward fan hum

# ---------- fx ----------
fx = np.zeros(N)
place(fx, bell(), 0.6, -28)                       # cycle bell in the gali
place(fx, sizzle(3.0), L['n16']['start_s'], -32)  # jalebi oil
for at in [L['n15']['start_s'] + 1.4, W('n16', 1), W('n17', 0) + 0.3, L['n18']['start_s'] + 0.5, W('n18', 6), L['n19']['start_s'] + 0.4]:
    place(fx, chalk(0.7), at, -22)                # same motif on each print
place(fx, creak(1.0, 120), L['n22']['start_s'] + 0.2, -28)   # clinic door

# ---------- music: harmonium drone + sparse santoor (raag-ish, warm) ----------
Sa = 220.0
tt = T(DUR)
harm = sum(a * signal.sawtooth(2 * np.pi * Sa * m * tt + ph) for m, a, ph in [(0.5, 1.0, 0), (0.75, 0.6, 1), (1.0, 0.4, 2), (0.5 * 1.003, 0.5, 3)])
harm = lp(harm, 700) * 0.05 * (0.75 + 0.25 * np.sin(2 * np.pi * 0.09 * tt))
scale = [1, 9 / 8, 6 / 5, 3 / 2, 8 / 5, 2]   # a soft minor-ish colour
patt = [0, 2, 3, 2, 1, 0, 3, 4, 3, 2, 0, 1]
mus = harm.copy(); tb, k = 0.8, 0
turn = L['n19']['start_s']
while tb < DUR - 2:
    f = Sa * scale[patt[k % len(patt)]] * (0.5 if k % 6 == 5 else 1)
    place(mus, santoor(f, 2.6, 0.8), tb, -12)
    tb += 1.3 if tb < turn else 1.8; k += 1
mus = reverb(mus, decay=2.0, mix=0.35)[:N]

hit = W('n25', 0)
g = np.ones(N); i0, i1, i2 = int((hit - 0.85) * SR), int((hit - 0.6) * SR), int(hit * SR)
g[i0:i1] = np.linspace(1, db(-30), i1 - i0); g[i1:i2] = db(-30)
i3 = min(N, int((hit + 3.0) * SR)); g[i2:i3] = np.linspace(db(-30), 1, i3 - i2)
duck = duck_curve(voice, depth_db=-6); speech = duck < db(-4)
vr = rms_db(voice[speech])
mus = mus * g * duck * db(vr - 22 - rms_db((mus * g * duck)[speech]))
amb = amb * np.maximum(g, db(-12))
hits = np.zeros(N)
b_ = boom(2.5, 55); note = santoor(Sa / 4, 3.5, 0.5); note[:len(b_)] += 0.6 * b_
place(hits, note * db(vr - 3 - rms_db(note[:int(0.4 * SR)])), hit - 0.02, 0)

mix = voice + fx + amb + mus + hits; pk = np.max(np.abs(mix)); mix = mix / pk * db(-3)
os.makedirs(f'{P}/out', exist_ok=True); write(f'{P}/out/mix_raw.wav', mix)
bg = amb + mus
meta = {'duration': DUR, 'bgm_vs_voice_db': round(rms_db(mus[speech]) - vr, 1), 'voice_vs_bed_db': round(vr - rms_db(bg[speech]), 1),
        'hit': hit, 'bed_in_drop_vs_voice_db': round(rms_db((mus + amb)[int((hit - 0.5) * SR):int((hit - 0.05) * SR)]) - vr, 1),
        'hit_vs_voice_db': round(rms_db(hits[int(hit * SR):int((hit + 0.4) * SR)]) - vr, 1)}
json.dump(meta, open(f'{P}/out/sound_meta.json', 'w'), indent=1); print(meta)
