import sys, json
sys.path.insert(0, '/root/work/tools')
import numpy as np, soundfile as sf
from scipy import signal
from sfx import *

P = '/root/work/nanaji'
tl = json.load(open(f'{P}/timeline.json'))
L = {l['id']: l for l in tl['lines']}
def W(lid, i): return [w for w in tl['words'] if w['line_id'] == lid][i]['start_s']
END = L['o3']['end_s']; DUR = END + 2.6; N = int(DUR * SR)

v, sr = sf.read(f'{P}/voice/voice.wav', dtype='float64')
if v.ndim > 1: v = v.mean(1)
if sr != SR: v = signal.resample_poly(v, SR, sr)
voice = np.zeros(N); voice[: min(N, len(v))] = v[:N]

def phonefx(seg, drive=2.2):  # voice note through a phone speaker
    x = bp(seg, 330, 3300, order=4)
    x = np.tanh(x * drive / (np.max(np.abs(x)) + 1e-9)) * np.max(np.abs(seg))
    hiss = lp(noise(len(x) / SR + 0.01, 'white'), 5000)[:len(x)]; x = x + 0.004 * hiss
    return reverb(x, decay=0.9, mix=0.18)
def note_line(lid, gain, whisper=False):
    a, b = int((L[lid]['start_s'] - 0.05) * SR), int((L[lid]['end_s'] + 0.15) * SR)
    seg = voice[a:b].copy(); voice[a:b] = 0
    if whisper: seg = whisperize(seg)
    place(voice, phonefx(seg), L[lid]['start_s'] - 0.05, gain)
for lid, g in [('o1', 0), ('o2', 0.5), ('m1', 0.5)]: note_line(lid, g)
note_line('o3', 0, whisper=True)

def ding(d=0.7):
    t = T(d); e = np.exp(-t * 7)
    return (np.sin(2 * np.pi * 1320 * t) * 0.6 + np.sin(2 * np.pi * 1980 * t) * 0.3) * e * np.minimum(1, t / 0.004)
def blip(d=0.12):
    t = T(d); return np.sin(2 * np.pi * 900 * t) * np.exp(-t * 40)
def smash():
    n = noise(1.2, 'white'); t = T(1.2)
    x = hp(n, 2500) * np.exp(-t * 6) * 0.8 + bp(noise(1.2, 'white'), 600, 2400) * np.exp(-t * 14)
    r = np.random.default_rng(3)
    for k in range(18):  # tinkling pieces
        at = 0.05 + r.random() * 0.8; i = int(at * SR); f = 2500 + r.random() * 4000; tt = T(0.08)
        x[i:i + len(tt)] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 60) * 0.25 * (1 - at)
    return x

def fade(x, f=0.4):
    n = int(f * SR); e = np.ones(len(x)); e[:n] = np.linspace(0, 1, n); e[-n:] = np.linspace(1, 0, n); return x * e
room = lambda d: lp(noise(d, 'brown'), 140)
ext = lambda d: lp(noise(d, 'pink'), 700) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * T(d)))
amb = np.zeros(N)
n4, n6, n8b, n10 = L['n4']['start_s'], L['n6']['start_s'], W('n8', 10), L['n10']['start_s']
place(amb, fade(room(n4 + 0.4)), 0, -33)
place(amb, fade(room(n6 - n4 + 0.4) + crickets(n6 - n4 + 0.4) * 2.5), n4 - 0.2, -32)
place(amb, fade(room(n8b - n6 + 0.4) + 0.3 * lp(np.sin(2 * np.pi * 100 * T(n8b - n6 + 0.4)), 400)), n6 - 0.2, -33)  # tube light hum
place(amb, fade(ext(L['n9']['start_s'] - n8b + 0.4) + crickets(L['n9']['start_s'] - n8b + 0.4) * 3), n8b - 0.1, -30)
place(amb, fade(room(n10 - L['n9']['start_s'] + 0.4) + crickets(n10 - L['n9']['start_s'] + 0.4) * 2), L['n9']['start_s'] - 0.2, -32)
place(amb, fade(room(DUR - n10 + 0.3)), n10 - 0.2, -31)

fx = np.zeros(N)
place(fx, ding(), W('h1', 9), -12)                     # the first voice note arrives
place(fx, blip(), L['o1']['start_s'] - 0.25, -16)      # play tap
place(fx, metal_drop(), W('n1', 6) - 0.1, -20)         # padlock on the almirah
place(fx, blip(), W('n3', 14), -18)                    # removed
for k in range(int((W('n4', 7) - n4) / 1.0) + 1): place(fx, tick(), n4 + k * 1.0, -14)
place(fx, ding(), W('n4', 7), -10)                     # nanaji joined
for k in range(int((L['o2']['start_s'] - L['n5']['start_s']) / 1.0)): place(fx, tick(), L['n5']['start_s'] + k * 1.0, -20)
place(fx, blip(), L['o2']['start_s'] - 0.25, -16)
place(fx, creak(1.2, 90), W('n7', 3), -16)              # nani's chair
place(fx, metal_drop(), L['n8']['start_s'] + 0.3, -18); place(fx, creak(1.4, 70), L['n8']['start_s'] + 0.6, -14)
hitS = W('n8', 13) + 0.2
place(fx, smash(), hitS, -6); place(fx, boom(2.4, 44), hitS - 0.02, -7)
for k in range(int((W('n9', 13) - L['n9']['start_s']) / 0.85) + 1): place(fx, tick(), L['n9']['start_s'] + k * 0.85, -13)
place(fx, ding(), W('n9', 15), -9)                      # note from mama's number
place(fx, breath_in(0.8), L['m1']['start_s'] - 0.9, -10)
hitM = L['m1']['start_s']; place(fx, boom(3.0, 40), hitM - 0.03, -6); place(fx, stinger(2.4), hitM, -14)
place(fx, creak(1.6, 80), n10 + 0.2, -14)               # morning: the armchair
hitD = W('n11', 5); place(fx, boom(2.2, 46), hitD - 0.03, -10)
place(fx, blip(), L['o3']['start_s'] - 0.6, -14)       # recording starts
hitO = L['o3']['start_s']; place(fx, stinger(2.0), hitO, -16)
fin = END + 0.25
place(fx, boom(2.6, 38), fin, -5); place(fx, ding(), fin + 0.05, -14)

music = bgm(DUR, tense_ranges=[(n4, L['n6']['start_s']), (L['n9']['start_s'], hitM + 1), (L['n11']['start_s'], END)],
            heart_ranges=[(L['n5']['start_s'] + 0.5, L['o2']['start_s'] - 0.4), (L['n9']['start_s'] + 2, hitM - 0.6), (L['n11']['start_s'], hitO - 0.5)], key=49.0, seed=17)
g = np.ones(N)
for h, pre in [(hitS, 0.6), (hitM, 0.8), (hitO, 0.6), (fin, 0.6)]:
    i0, i1, i2 = int((h - pre) * SR), int(h * SR), min(N, int((h + 2.0) * SR))
    g[i0:i1] = np.linspace(1, 0.08, i1 - i0); g[i1:i2] = np.linspace(0.08, 1, i2 - i1)
duck = duck_curve(voice, depth_db=-9); speech = duck < db(-6)
music_gain = rms_db(voice[speech]) - 22 - rms_db((music * g * duck)[speech])
mus = music * g * duck * db(music_gain)
mix = voice + fx + amb + mus; pk = np.max(np.abs(mix)); mix = mix / pk * db(-3)
import os; os.makedirs(f'{P}/out', exist_ok=True)
write(f'{P}/out/mix_raw.wav', mix)
bg = (amb + mus)
meta = {'duration': DUR, 'bgm_vs_voice_during_speech_db': round(rms_db(mus[speech]) - rms_db(voice[speech]), 1),
        'voice_vs_bgm_amb_db': round(rms_db(voice[speech]) - rms_db(bg[speech]), 1), 'hits': [hitS, hitM, hitD, hitO, fin]}
for k in ['h1', 'o1', 'o2', 'm1', 'o3', 'n11']:
    meta[f'rms_{k}'] = round(rms_db(voice[int(L[k]['start_s'] * SR):int(L[k]['end_s'] * SR)]), 1)
json.dump(meta, open(f'{P}/out/sound_meta.json', 'w'), indent=1); print(meta)
