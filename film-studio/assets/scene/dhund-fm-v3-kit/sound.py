import sys, json, os
sys.path.insert(0, '/root/work/tools')
import numpy as np, soundfile as sf
from scipy import signal
from sfx import *
from sfx_horror import sub_hit, slam, reversed_scream_riser

# Dhund FM v2: NIGHT. Low drone, tyre hiss, wipers; radio crackle under the RJ until r4; two drop-then-hit beats; radio click-off last.
P = '/root/work/dhund2'
tl = json.load(open(f'{P}/timeline.json'))
L = {l['id']: l for l in tl['lines']}
def W(lid, i): return [w for w in tl['words'] if w['line_id'] == lid][i]['start_s']
END = L['n11']['end_s']; DUR = json.load(open(f'{P}/hits.json'))[-1]['at'] + 1.2; N = int(DUR * SR)

v, sr = sf.read(f'{P}/voice/voice.wav', dtype='float64')
if v.ndim > 1: v = v.mean(1)
if sr != SR: v = signal.resample_poly(v, SR, sr)
voice = np.zeros(N); voice[: min(N, len(v))] = v[:N]
r = np.random.default_rng(23)
def fade(x, f=0.4):
    n = min(int(f * SR), len(x) // 2); e = np.ones(len(x)); e[:n] = np.linspace(0, 1, n); e[-n:] = np.linspace(1, 0, n); return x * e

# ---------- sounds ----------
def wiper():  # rubber blade across wet glass, one pass
    d = 0.55; t = T(d); return bp(noise(d, 'white'), 600, 2600) * np.sin(np.pi * t / d) ** 1.5 * 0.3 + lp(noise(d, 'brown'), 150) * np.sin(np.pi * t / d) * 0.2
def crackle(d, dens=18):
    x = np.zeros(int(d * SR)); idx = r.integers(0, len(x) - 50, int(d * dens))
    for i in idx: x[i:i + 30] += r.uniform(-1, 1, 30) * np.exp(-np.arange(30) / 6) * r.uniform(0.2, 1)
    return hp(x, 1500) * 0.5 + bp(noise(d, 'white'), 2000, 6000) * 0.03
def click():
    t = T(0.08); return hp(noise(0.08, 'white'), 2000) * np.exp(-t * 120) * 0.8 + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 60) * 0.5
def tick_ind():  # indicator / battery warning blip
    t = T(0.09); return np.sin(2 * np.pi * 1300 * t) * np.minimum(1, np.minimum(t / 0.004, (0.09 - t) / 0.01)) * 0.22
def truck_pass(d=3.0):
    t = T(d); env = np.exp(-((t - d / 2) / (d / 4)) ** 2)
    return lp(noise(d, 'brown'), 220) * env * 0.9 + lp(signal.sawtooth(2 * np.pi * 48 * t), 300) * env * 0.12

# ---------- ambience: engine/tyre hiss inside the car, fog air outside ----------
amb = np.zeros(N); tt = T(DUR)
road = lp(noise(DUR, 'brown'), 180) * 0.8 + bp(noise(DUR, 'pink'), 400, 1800) * 0.25
engine = lp(np.sin(2 * np.pi * 34 * tt) + 0.4 * np.sin(2 * np.pi * 68 * tt + 1), 200) * 0.25
place(amb, fade(road + engine, 1.2), 0, -34)
wstop = L['n9']['start_s']
for tw in np.arange(L['n3']['start_s'], wstop, 1.6): place(amb, wiper(), tw, -30)
place(amb, truck_pass(3.2), L['n2']['start_s'] + 0.2, -30)
place(amb, truck_pass(3.6), L['t1']['start_s'] - 0.4, -30)

# ---------- fx ----------
fx = np.zeros(N)
radio_on = [k for k in ['r1', 't1', 'r2', 'w1', 'r3'] ]
for k in radio_on:
    a, b = L[k]['start_s'] - 0.15, L[k]['end_s'] + 0.15
    place(fx, crackle(b - a), a, -30)
place(fx, click(), L['r1']['start_s'] - 0.35, -16)                      # radio tuned in
for k in range(6): place(fx, tick_ind(), L['r4']['start_s'] + 0.4 + k * 0.9, -30)   # battery warning
for k in range(4): place(fx, tick_ind(), L['n10']['start_s'] + 0.2 + k * 0.9, -28)
place(fx, crackle(1.2, 40), L['t2']['start_s'] - 0.2, -24)              # trucker through static, close
off = W('n11', 11)
place(fx, click(), off - 0.05, -10)                                      # thumb on the knob: radio off

# ---------- music: very low cold drone, slow pulse ----------
f0 = 55.0
mus = (np.sin(2 * np.pi * f0 * tt) + 0.6 * np.sin(2 * np.pi * f0 * 1.498 * tt) + 0.35 * np.sin(2 * np.pi * f0 * 2.01 * tt + 2))
mus = lp(mus, 400) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * tt))
air = bp(noise(DUR, 'pink'), 2500, 7000) * 0.05 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.05 * tt))
mus = reverb(mus * 0.3 + air, decay=2.4, mix=0.4)[:N]
mus[int(off * SR):] *= np.linspace(1, 0, N - int(off * SR)) ** 3

HITS = json.load(open(f'{P}/hits.json'))
g = np.ones(N)
for h in HITS:  # drop, then hit: the bed falls ~30 dB for 0.5-0.8 s before the key word
    if not h['drop']: continue
    t = h['at']; pre = h['drop']; i0, i1, i2 = int((t - pre - 0.2) * SR), int((t - pre) * SR), int(t * SR)
    g[i0:i1] = np.minimum(g[i0:i1], np.linspace(1, db(-30), i1 - i0)); g[i1:i2] = db(-30)
    i3 = min(N, int((t + 1.6) * SR)); g[i2:i3] = np.minimum(g[i2:i3], np.linspace(db(-30), 1, i3 - i2))
amb = amb * np.maximum(g, db(-30))
duck = duck_curve(voice, depth_db=-6); speech = duck < db(-4)
vr = rms_db(voice[speech])
mus = mus * g * duck * db(vr - 17 - rms_db((mus * g * duck)[speech]))   # bed 15-18 dB under the voice (Love's reels 11-21)
hits = np.zeros(N)
for h in HITS:
    k = HITS.index(h)
    b = slam(1.0) if k in (4, 6) else (sub_hit(2.0, 28, 1.4) if k == len(HITS) - 1 else sub_hit(2.0, 34, 1.0))
    off = 0.25 if k in (4, 6) else 0.0
    place(hits, b * db(vr + h['db'] - rms_db(b[int(off * SR):int((off + 0.4) * SR)])), h['at'] - off - 0.02, 0)
hitZ, hitP = HITS[4]['at'], HITS[6]['at']
place(fx, reversed_scream_riser(1.4), HITS[7]['at'] - 1.4 - HITS[7]['drop'], -14)   # rises into the drop before the whisper
mix = voice + fx + amb + mus + hits; pk = np.max(np.abs(mix)); mix = mix / pk * db(-3)
os.makedirs(f'{P}/out', exist_ok=True); write(f'{P}/out/mix_raw.wav', mix); write(f'{P}/out/stem_voice.wav', voice / pk * db(-3)); write(f'{P}/out/stem_sfx.wav', (fx + amb + mus + hits) / pk * db(-3))
bg = amb + mus
meta = {'duration': DUR, 'bgm_vs_voice_db': round(rms_db(mus[speech]) - vr, 1), 'voice_vs_bed_db': round(vr - rms_db(bg[speech]), 1),
        'hits': [h['at'] for h in HITS], 'bed_in_drop_vs_voice_db': [round(rms_db((mus + amb)[int((h['at'] - h['drop'] + 0.05) * SR):int((h['at'] - 0.05) * SR)]) - vr, 1) for h in HITS if h['drop']],
        'hit_vs_voice_db': [round(rms_db(hits[int(h['at'] * SR):int((h['at'] + 0.4) * SR)]) - vr, 1) for h in HITS], 'radio_off_at': off}
json.dump(meta, open(f'{P}/out/sound_meta.json', 'w'), indent=1); print(meta)
