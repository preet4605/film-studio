import sys, json
sys.path.insert(0, '/root/work/tools')
import numpy as np, soundfile as sf
from scipy import signal
from sfx import *

P = '/root/work/choti'
tl = json.load(open(f'{P}/timeline.json'))
L = {l['id']: l for l in tl['lines']}
def W(lid, i): return [w for w in tl['words'] if w['line_id'] == lid][i]['start_s']
END = L['x2']['end_s']; DUR = END + 2.6; N = int(DUR * SR)

v, sr = sf.read(f'{P}/voice/voice.wav', dtype='float64')
if v.ndim > 1: v = v.mean(1)
if sr != SR: v = signal.resample_poly(v, SR, sr)
voice = np.zeros(N); voice[: min(N, len(v))] = v[:N]
a, b = int((L['x1']['start_s'] - 0.05) * SR), int((L['x1']['end_s'] + 0.1) * SR)
seg = voice[a:b].copy(); voice[a:b] = 0
place(voice, whisperize(seg), L['x1']['start_s'] - 0.05, 0)
a, b = int((L['x2']['start_s'] - 0.05) * SR), int((L['x2']['end_s'] + 0.1) * SR)
seg = voice[a:b].copy(); voice[a:b] = 0
place(voice, whisperize(seg), L['x2']['start_s'] - 0.05, 4)
for sid in ['s1', 's2', 's3']:
    a2, b2 = int((L[sid]['start_s'] - 0.05) * SR), int((L[sid]['end_s'] + 0.1) * SR); voice[a2:b2] *= db(4.5)

def fade(x, f=0.4):
    n = int(f * SR); e = np.ones(len(x)); e[:n] = np.linspace(0, 1, n); e[-n:] = np.linspace(1, 0, n); return x * e
ext = lambda d: lp(noise(d, 'pink'), 700) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * T(d)))
room = lambda d: lp(noise(d, 'brown'), 140)
amb = np.zeros(N)
s1 = L['s1']['start_s']; n3 = L['n3']['start_s']; n7 = L['n7']['start_s']
place(amb, fade(ext(s1 + 0.5)), 0, -30)
place(amb, fade(room(n3 - s1 + 0.4)), s1 - 0.2, -34)
place(amb, fade(room(n7 - n3 + 0.4) + crickets(n7 - n3 + 0.4) * 3), n3 - 0.2, -32)
place(amb, fade(room(L['s2']['start_s'] - n7 + 0.4)), n7 - 0.2, -34)
place(amb, fade(room(DUR - L['s2']['start_s'] + 0.3)), L['s2']['start_s'] - 0.1, -31)

fx = np.zeros(N)
place(fx, clink(), W('n2', 6), -14); place(fx, clink(), W('n2', 6) + 0.18, -16)
for i in range(6): place(fx, knock(0.4, 120), W('n2', 3) + 0.8 + i * 0.75, -16)  # footsteps on stairs
place(fx, brush(0.9), W('n3', 4), -20)  # hair untied
for k in range(int((L['x1']['start_s'] - L['n3']['end_s']) / 2.8) + 1):  # rahul snoring
    place(fx, snore(2.6), L['n3']['end_s'] + 0.4 + k * 2.8, -14)
for s in [W('n4', 6) - 0.2, W('n4', 8) - 0.2, W('n4', 9) - 0.2, W('n4', 9) + 1.2]:
    place(fx, comb_stroke(1.3), s, -6)
tc = L['n5']['start_s']
while tc < L['x1']['end_s']:
    place(fx, comb_stroke(1.2), tc, -9); tc += 3.93
hit1 = W('n5', 12); place(fx, boom(2.6), hit1 - 0.03, -5); place(fx, stinger(2.2), hit1, -12)
place(fx, breath_in(0.8), L['x1']['start_s'] - 0.9, -8)
hit2 = W('n7', 9); place(fx, boom(3.0, 40), hit2 - 0.03, -4); place(fx, stinger(2.6), hit2, -10)
place(fx, scrape(0.35), hit2 - 0.4, -10)
for i in range(5): place(fx, knock(0.4, 120), L['n8']['start_s'] + 1.5 + i * 0.75, -17)
lk = W('n9', 7); place(fx, metal_drop(), lk, -10); place(fx, creak(1.6, 80), lk + 0.6, -10)
hitB = W('n11', 6); place(fx, boom(2.2, 46), hitB - 0.03, -9); place(fx, stinger(1.8), hitB, -16)
for k in range(3): place(fx, comb_stroke(1.3), W('n12', 10) + 0.1 + k * 1.4, -10)  # she combs the braid on her own head
hit3 = W('s2', 7); place(fx, metal_drop(), hit3 - 0.05, -14); place(fx, boom(3.0, 38), hit3 - 0.03, -5); place(fx, stinger(2.4), hit3, -12)
place(fx, brush(1.4), W('n14', 11), -14)  # the dupatta sliding off
place(fx, breath_in(0.8), L['x2']['start_s'] - 0.9, -6)
hit4 = L['x2']['start_s']; place(fx, boom(2.6, 40), hit4 - 0.03, -6); place(fx, stinger(2.2), hit4, -14)
fin = END + 0.3
place(fx, creak(1.4, 90), fin - 0.1, -9); place(fx, boom(2.2, 40), fin, -5); place(fx, comb_stroke(1.4), fin + 0.6, -3)

music = bgm(DUR, tense_ranges=[(L['n4']['start_s'], L['n7']['start_s']), (L['n11']['start_s'], hit3 + 1), (L['n14']['start_s'] + 4.5, END)],
            heart_ranges=[(L['n5']['start_s'] + 0.5, hit1 - 0.7), (L['n12']['start_s'], hit3 - 0.6), (W('n14', 6), hit4 - 0.6)], key=51.9, seed=11)
g = np.ones(N)
for h, pre in [(hit1, 0.8), (hit2, 0.7), (hit3, 0.7), (hit4, 0.7), (fin, 0.6)]:
    i0, i1, i2 = int((h - pre) * SR), int(h * SR), min(N, int((h + 2.0) * SR))
    g[i0:i1] = np.linspace(1, 0.08, i1 - i0); g[i1:i2] = np.linspace(0.08, 1, i2 - i1)
duck = duck_curve(voice, depth_db=-9); speech = duck < db(-6)
music_gain = rms_db(voice[speech]) - 22 - rms_db((music * g * duck)[speech])
mus = music * g * duck * db(music_gain)
mix = voice + fx + amb + mus; pk = np.max(np.abs(mix)); mix = mix / pk * db(-3)
for name, x in [('stem_voice', voice), ('stem_fx', fx), ('stem_amb', amb), ('stem_bgm', mus)]:
    write(f'{P}/out/{name}.wav', x / pk * db(-3))
write(f'{P}/out/mix_raw.wav', mix)
bg = (amb + mus)
meta = {'duration': DUR, 'bgm_vs_voice_during_speech_db': round(rms_db(mus[speech]) - rms_db(voice[speech]), 1),
        'voice_vs_bgm_amb_db': round(rms_db(voice[speech]) - rms_db(bg[speech]), 1), 'hits': [hit1, hit2, hitB, hit3, hit4, fin]}
for k in ['n5', 'x1', 's2', 'x2']:
    meta[f'rms_{k}'] = round(rms_db(voice[int(L[k]['start_s'] * SR):int(L[k]['end_s'] * SR)]), 1)
json.dump(meta, open(f'{P}/out/sound_meta.json', 'w'), indent=1); print(meta)
