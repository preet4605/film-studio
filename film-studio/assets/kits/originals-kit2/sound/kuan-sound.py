import sys, json
sys.path.insert(0, '/root/work/tools')
import numpy as np, soundfile as sf
from scipy import signal
from sfx import *

P = '/root/work/kuan'
tl = json.load(open(f'{P}/timeline.json'))
L = {l['id']: l for l in tl['lines']}
WD = lambda lid: [w for w in tl['words'] if w['line_id'] == lid]
def W(lid, i): return WD(lid)[i]['start_s']
def WE(lid, i): return WD(lid)[i]['end_s']
END = L['c1']['end_s']; DUR = END + 2.6; N = int(DUR * SR)

v, sr = sf.read(f'{P}/voice/voice.wav', dtype='float64')
if v.ndim > 1: v = v.mean(1)
if sr != SR: v = signal.resample_poly(v, SR, sr)
voice = np.zeros(N); voice[: min(N, len(v))] = v[:N]
cut = lambda a, b: voice[int(a * SR):int(b * SR)].copy()
def silence(a, b):
    i0, i1 = int(a * SR), int(b * SR); n = i1 - i0; e = np.ones(n); f = min(n // 4, int(0.01 * SR)); e[:f] = np.linspace(1, 0, f); e[-f:] = np.linspace(0, 1, f); voice[i0:i1] *= 1 - e * 0 - (1 - e) * 0 if False else 0
shout = cut(L['b1']['start_s'] - 0.02, L['b1']['end_s'] + 0.05)
# the echo: narrator's three "बंटी" are replaced by the boy's own shout coming back from the well
fx = np.zeros(N)
for k, (lvl, tone, rv, shift) in enumerate([(-9, 2200, 0.6, 0), (-15, 1500, 0.7, 0), (-5, 3500, 0.25, -2)]):
    a, b = W('n2', 2 + k) - 0.03, WE('n2', 2 + k) + 0.06
    voice[int(a * SR):int(b * SR)] = 0
    s = shout.copy()
    if shift: s = signal.resample(s, int(len(s) * 2 ** (-shift / 12)))  # lower, slower: not his voice any more
    s = lp(s, tone)
    s = reverb(s, 1.8, rv, pre=0.04, tone=tone)
    place(fx, s, a + 0.03, lvl)
# "बंटी" outside the window, in his own voice, whispered
a, b = W('n4', 11) - 0.03, WE('n4', 11) + 0.06
voice[int(a * SR):int(b * SR)] = 0
place(fx, whisperize(shout) * 1.0, a + 0.05, -2)
# the boy at the bottom of the well: whisper + long well reverb + sobs
a, b = int((L['c1']['start_s'] - 0.05) * SR), int((L['c1']['end_s'] + 0.1) * SR)
seg = voice[a:b].copy(); voice[a:b] = 0
place(voice, reverb(whisperize(seg), 2.6, 0.45, pre=0.06, tone=2500), L['c1']['start_s'] - 0.05, 2)
# dadi lines level with narration
for sid in ['d1', 'd2']:
    a2, b2 = int((L[sid]['start_s'] - 0.05) * SR), int((L[sid]['end_s'] + 0.1) * SR); voice[a2:b2] *= db(4)
# the shout itself sounds like it goes into a hole
a2, b2 = int((L['b1']['start_s'] - 0.02) * SR), int((L['b1']['end_s'] + 0.05) * SR)
sh = voice[a2:b2].copy(); voice[a2:b2] = 0; place(voice, reverb(sh, 1.2, 0.3, tone=4000), L['b1']['start_s'] - 0.02, 0)

def fade(x, f=0.4):
    n = int(f * SR); e = np.ones(len(x)); e[:n] = np.linspace(0, 1, n); e[-n:] = np.linspace(1, 0, n); return x * e
ext = lambda d: lp(noise(d, 'pink'), 700) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * T(d)))
room = lambda d: lp(noise(d, 'brown'), 140)
amb = np.zeros(N)
seg_amb = [(0, 'h2', lambda d: ext(d) + crickets(d) * 3, -30), ('h2', 'd1', lambda d: lp(noise(d, 'brown'), 90), -30), ('d1', 'n1', room, -34),
           ('n1', 'n4', ext, -32), ('n4', 'n6', lambda d: room(d) + crickets(d) * 3, -32), ('n6', 'n9', room, -34), ('n9', 'n10', room, -36),
           ('n10', 'n11', lambda d: ext(d) + crickets(d) * 3, -30), ('n11', None, lambda d: lp(noise(d, 'brown'), 90), -30)]
st = lambda k: 0 if k == 0 else L[k]['start_s']
for a1, b1, fn, lvl in seg_amb:
    t0 = st(a1); t1 = DUR if b1 is None else st(b1)
    place(amb, fade(fn(t1 - t0 + 0.4)), max(0, t0 - 0.2), lvl)

hits = []
place(fx, creak(1.3, 70), W('n1', 9), -18)  # rope/pulley as he leans in
h = W('n2', 4); place(fx, stinger(1.6), h, -16); hits.append(h)
for i in range(7): place(fx, scrape(0.25), W('n3', 8) - 1.0 + i * 0.33, -14 + i)  # something climbing the stones
h = W('n3', 10); place(fx, boom(3.0, 40), h - 0.03, -4); place(fx, stinger(2.4), h, -10); hits.append(h)
for i in range(3): place(fx, tick(0.05) * 3, L['n4']['start_s'] + 1.2 + i * 0.45, -10)  # tap at the window
h = W('n4', 11); place(fx, boom(1.8, 55), h, -14); hits.append(h)
place(fx, breath_in(0.8), L['n9']['start_s'] - 0.8, -6)
h = W('n9', 1); place(fx, boom(3.2, 38), h - 0.03, -2); place(fx, stinger(2.8), h, -8); hits.append(h)
place(fx, footsteps(8, 0.45), L['n10']['start_s'] + 0.5, -18)
sob = lambda d: bp(noise(d), 300, 1800) * (np.sin(2 * np.pi * 1.6 * T(d)) > 0.3) * 0.25
place(fx, reverb(sob(3.0), 2.4, 0.5), L['n11']['start_s'] + 2.0, -14)
h = L['c1']['start_s']; place(fx, stinger(2.0), h, -18); hits.append(h)
fin = END + 0.4; place(fx, riser(1.2), fin - 1.2, -16); place(fx, boom(2.2, 36), fin, -6)

music = bgm(DUR, tense_ranges=[(L['n2']['start_s'], L['n4']['start_s']), (L['n8']['start_s'], L['n10']['start_s'])],
            heart_ranges=[(L['n3']['start_s'], W('n3', 10) - 0.7), (L['n8']['start_s'], W('n9', 1) - 0.6)], key=49.0, seed=23)
g = np.ones(N)
for hh, pre in [(W('n3', 10), 0.8), (W('n9', 1), 0.8), (fin, 0.6)]:
    i0, i1, i2 = int((hh - pre) * SR), int(hh * SR), min(N, int((hh + 2.0) * SR))
    g[i0:i1] = np.linspace(1, 0.08, i1 - i0); g[i1:i2] = np.linspace(0.08, 1, i2 - i1)
duck = duck_curve(voice + fx * 0.0, depth_db=-9); speech = duck < db(-6)
music_gain = rms_db(voice[speech]) - 22 - rms_db((music * g * duck)[speech])
mus = music * g * duck * db(music_gain)
mix = voice + fx + amb + mus; pk = np.max(np.abs(mix)); mix = mix / pk * db(-3)
for name, x in [('stem_voice', voice), ('stem_fx', fx), ('stem_amb', amb), ('stem_bgm', mus)]:
    write(f'{P}/out/{name}.wav', x / pk * db(-3))
write(f'{P}/out/mix_raw.wav', mix)
meta = {'duration': DUR, 'bgm_vs_voice_during_speech_db': float(round(rms_db(mus[speech]) - rms_db(voice[speech]), 1)),
        'voice_vs_bgm_amb_db': float(round(rms_db(voice[speech]) - rms_db((amb + mus)[speech]), 1)), 'hits': hits + [fin]}
for k in ['n2', 'd1', 'c1']:
    meta[f'rms_{k}'] = float(round(rms_db(voice[int(L[k]['start_s'] * SR):int(L[k]['end_s'] * SR)]), 1))
json.dump(meta, open(f'{P}/out/sound_meta.json', 'w'), indent=1); print(meta)
