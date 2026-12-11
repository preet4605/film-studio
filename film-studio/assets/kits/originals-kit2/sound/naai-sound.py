import sys, json, subprocess
sys.path.insert(0, '/root/work/tools')
import numpy as np, soundfile as sf
from scipy import signal
from sfx import *

P = '/root/work/naai'
tl = json.load(open(f'{P}/timeline.json'))
L = {l['id']: l for l in tl['lines']}
def W(lid, i): return [w for w in tl['words'] if w['line_id'] == lid][i]['start_s']

DUR = L['n13']['end_s'] + 2.9
N = int(DUR * SR)

# ---------- voice (c1 faked into a whisper) ----------
v, sr = sf.read(f'{P}/voice/voice.wav', dtype='float64')
if v.ndim > 1: v = v.mean(1)
if sr != SR: v = signal.resample_poly(v, SR, sr)
voice = np.zeros(N); voice[: min(N, len(v))] = v[:N]
a, b = int((L['c1']['start_s'] - 0.05) * SR), int((L['c1']['end_s'] + 0.1) * SR)
seg = voice[a:b].copy(); voice[a:b] = 0
place(voice, whisperize(seg), L['c1']['start_s'] - 0.05, 4)

# ---------- room tone / ambience ----------
amb = np.zeros(N)
ext = lambda d: lp(noise(d, 'pink'), 700) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * T(d)))
hum = lambda d: (lp(noise(d, 'brown'), 120) * 0.6 + np.sin(2 * np.pi * 50 * T(d)) * 0.05 + np.sin(2 * np.pi * 100 * T(d)) * 0.02)
def fade(x, f=0.4):
    n = int(f * SR); e = np.ones(len(x)); e[:n] = np.linspace(0, 1, n); e[-n:] = np.linspace(1, 0, n); return x * e
s2 = L['h2']['start_s']
place(amb, fade(ext(s2 + 0.6)), 0, -30)
place(amb, fade(hum(L['n10']['start_s'] - s2 + 0.4)), s2 - 0.2, -34)
place(amb, fade(ext(L['n11']['start_s'] - L['n10']['start_s'] + 0.4)), L['n10']['start_s'] - 0.2, -34)
place(amb, fade(hum(L['n13']['start_s'] - L['n11']['start_s'])), L['n11']['start_s'] - 0.1, -34)
place(amb, fade(ext(DUR - L['n13']['start_s'] + 0.2)), L['n13']['start_s'] - 0.2, -28)

# ---------- SFX ----------
fx = np.zeros(N)
K = [W('n2', 6), W('n2', 7), W('n2', 8)]
t0 = L['n1']['start_s']
tk = t0
while tk < K[0] - 0.9:  # clock ticks run up to the first knock, then stop dead
    place(fx, tick(), tk, -16); tk += 1.0
for i, k in enumerate(K): place(fx, knock(1.0 + 0.15 * i), k - 0.02, -3)
place(fx, creak(1.8), L['n3']['start_s'] - 0.3, -10)
place(fx, brush(1.3), W('n5', 2), -14)
place(fx, scrape(0.3), W('n5', 4), -16)
place(fx, breath_in(0.8), L['n6']['start_s'] - 0.85, -6)
hit1 = W('n6', 3)
place(fx, boom(3.0), hit1 - 0.03, -4); place(fx, stinger(2.6), hit1 - 0.02, -10)
place(fx, scrape(0.6), L['n8']['start_s'] + 0.2, -12)
hit2 = W('c1', 3)
place(fx, boom(2.0, 50), hit2 - 0.03, -10); place(fx, stinger(1.8), hit2, -16)
place(fx, metal_drop(), W('n9', 2), -8)
place(fx, footsteps(7, 0.2), W('n9', 3), -10)
hit3 = W('n12', 5)
place(fx, riser(1.8), hit3 - 1.8, -10)
place(fx, boom(3.5, 38), hit3 - 0.03, -2); place(fx, stinger(3.0), hit3 - 0.02, -8)
KF = [L['n13']['end_s'] + d for d in (0.35, 0.8, 1.25)]
place(fx, riser(1.4), KF[0] - 1.4, -12)
for i, k in enumerate(KF): place(fx, knock(1.0 + 0.3 * i), k, -2 + i)
place(fx, boom(2.0, 40), KF[-1] + 0.02, -6)

# ---------- BGM ----------
music = bgm(DUR, tense_ranges=[(L['n5']['start_s'], L['n9']['start_s']), (L['n11']['start_s'], hit3 + 1)],
            heart_ranges=[(L['n5']['start_s'] + 0.5, hit1 - 0.7), (L['n7']['start_s'], L['c1']['start_s'])], key=55.0)
# suck-outs: music drops away just before each big hit, then returns
g = np.ones(N)
for h, pre in [(hit1, 0.7), (hit3, 0.6), (K[0], 0.8)]:
    i0, i1, i2 = int((h - pre) * SR), int(h * SR), int((h + 2.0) * SR)
    g[i0:i1] = np.linspace(1, 0.08, i1 - i0); g[i1:i2] = np.linspace(0.08, 1, i2 - i1)
duck = duck_curve(voice, depth_db=-9)
# level: music RMS during speech = voice RMS - 22 dB
speech = duck < db(-6)
vr = rms_db(voice[speech]); mr = rms_db((music * g * duck)[speech])
music_gain = vr - 22 - mr
mus = music * g * duck * db(music_gain)

mix = voice + fx + amb + mus
pk = np.max(np.abs(mix)); mix = mix / pk * db(-3)
for name, x in [('stem_voice', voice), ('stem_fx', fx), ('stem_amb', amb), ('stem_bgm', mus)]:
    write(f'{P}/out/{name}.wav', x / pk * db(-3))
write(f'{P}/out/mix_raw.wav', mix)

rel_speech = rms_db(mus[speech]) - rms_db(voice[speech])
rel_gaps = rms_db(mus[~speech & (np.arange(N) < int(L['n13']['end_s'] * SR))]) - rms_db(voice[speech])
json.dump({'duration': DUR, 'bgm_vs_voice_during_speech_db': round(rel_speech, 1), 'bgm_in_gaps_vs_voice_db': round(rel_gaps, 1),
           'hits': [hit1, hit2, hit3], 'knocks': K, 'final_knocks': KF}, open(f'{P}/out/sound_meta.json', 'w'), indent=1)
print(open(f'{P}/out/sound_meta.json').read())
