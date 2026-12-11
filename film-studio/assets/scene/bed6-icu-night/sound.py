import sys, json, os
sys.path.insert(0, '/root/work/tools')
import numpy as np, soundfile as sf
from scipy import signal
from sfx import *

# Bed number 6: NIGHT reel. ICU room tone, ECG beep motif that tracks the nurse's fear, soft string cluster.
# Drop everything 0.8 s before "क्लिक", flatline at voice level. Final line: room tone + bed 7's beep racing.
P = '/root/work/bed6'
tl = json.load(open(f'{P}/timeline.json'))
L = {l['id']: l for l in tl['lines']}
def W(lid, i): return [w for w in tl['words'] if w['line_id'] == lid][i]['start_s']
END = L['n16']['end_s']; DUR = END + 2.4; N = int(DUR * SR)
v, sr = sf.read(f'{P}/voice/voice.wav', dtype='float64')
if v.ndim > 1: v = v.mean(1)
if sr != SR: v = signal.resample_poly(v, SR, sr)
voice = np.zeros(N); voice[: min(N, len(v))] = v[:N]
def fade(x, f=0.4):
    n = min(int(f * SR), len(x) // 2); e = np.ones(len(x)); e[:n] = np.linspace(0, 1, n); e[-n:] = np.linspace(1, 0, n); return x * e
def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
lerp = lambda a, b, k: a + (b - a) * k
r = np.random.default_rng(23)
CLICK = W('n9', 0)

# same fear curve as the picture (shots.mjs bpm6)
def bpm6(t):
    if t < L['n3']['start_s']: return 74
    if t < L['n4']['start_s']: return lerp(74, 132, smooth((t - W('n3', 3)) / 1.2))
    if t < L['n5']['start_s']: return lerp(132, 84, smooth((t - L['n4']['start_s']) / 2))
    if t < W('n5', 5): return 62
    if t < L['n6']['start_s']: return 140
    if t < L['n8']['start_s']: return lerp(86, 118, (t - L['n6']['start_s']) / (L['n8']['start_s'] - L['n6']['start_s']))
    return 150
def beep(f=980, d=0.11):
    t = T(d); return np.sin(2 * np.pi * f * t) * np.minimum(1, np.minimum(t / 0.004, (d - t) / 0.012)) * 0.3
def beats(t0, t1, bpm):  # times of beats with a continuous phase
    out, ph, t = [], 0.0, t0
    while t < t1:
        ph += 0.005 * bpm(t) / 60
        if ph >= 1: out.append(t); ph -= 1
        t += 0.005
    return out
def switch_click():
    t = T(0.15); return hp(noise(0.15, 'white'), 1500) * np.exp(-t * 90) * 0.9 + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 60) * 0.5
def vent(d):  # ventilator: slow hiss breaths
    t = T(d); env = np.clip(np.sin(2 * np.pi * t / 4.2), 0, 1) ** 2
    return bp(noise(d, 'white'), 400, 2500) * env * 0.25
def heart(d=0.5):
    t = T(d); return lp(np.sin(2 * np.pi * 50 * t) * env_ad(len(t), 0.004, 0.09), 180) * 0.9

# ---------- ambience ----------
amb = np.zeros(N)
icu = lambda d: lp(noise(d, 'brown'), 150) + 0.15 * lp(np.sin(2 * np.pi * 50 * T(d)), 200) + vent(d)
n1, n2, n3 = L['n1']['start_s'], L['n2']['start_s'], L['n3']['start_s']
place(amb, fade(icu(n1 + 0.3)), 0, -32)
corr = n2 - n1 + 0.3; tc = T(corr)
place(amb, fade(lp(noise(corr, 'pink'), 600) * 0.5 + 0.35 * bp(signal.sawtooth(2 * np.pi * 100 * tc), 100, 1200) * (0.7 + 0.3 * (np.sin(2 * np.pi * 7 * tc) > 0.8))), n1 - 0.1, -33)  # tube light buzz
place(amb, fade(icu(CLICK - n2 - 0.6)), n2 - 0.1, -32)
place(amb, fade(icu(DUR - CLICK + 0.2), 1.2), CLICK + 0.2, -33)
for k in range(int((n3 - n2) / 1.0)): place(amb, tick(), n2 + 0.2 + k * 1.0, -30)  # desk clock

# ---------- ECG beeps (bed 6), level by shot ----------
fx = np.zeros(N)
near = lambda t: (t < n1 - 0.1) or (n3 - 0.1 <= t < W('n4', 0)) or (L['n5']['start_s'] - 0.1 <= t)
for tb in beats(0.3, CLICK - 0.8, bpm6):
    place(fx, beep(), tb, -14 if near(tb) else -25)
place(fx, switch_click(), CLICK - 0.03, -8)
# flatline: at voice level for 0.6 s, then under the narration until the card
fl_end = L['n10']['start_s'] + 0.6; dfl = fl_end - CLICK; tf = T(dfl)
flat = np.sin(2 * np.pi * 980 * tf) * 0.3 * np.minimum(1, tf / 0.01)
fe = np.ones(len(tf)); i6 = int(0.6 * SR); i7 = int(1.0 * SR); fe[i6:i7] = np.linspace(1, db(-14), i7 - i6); fe[i7:] = db(-14); fe[-int(0.8 * SR):] *= np.linspace(1, 0, int(0.8 * SR))
place(fx, flat * fe, CLICK + 0.25, -1)
# the nurse's own heartbeat under n8, stopping on "रुक"
stop = W('n9', 12)
for tb in np.arange(L['n8']['start_s'] + 0.3, CLICK - 0.8, 60 / 150): place(fx, heart(), tb, -16); place(fx, heart(), tb + 0.16, -20)
for k, tb in enumerate(np.arange(CLICK + 0.9, stop, 0.55)): place(fx, heart(), tb, -16 - k * 1.5)
place(fx, footsteps(8, 0.17), W('n5', 5) + 0.05, -16)                       # running in the corridor
place(fx, creak(1.0, 140), L['n6']['start_s'] + 0.2, -26)                    # ward door
place(fx, bp(noise(0.5, 'white'), 800, 4000) * np.exp(-T(0.5) * 9) * 0.4, W('n6', 4), -22)  # file page
# bed 7: new patient wheeled in, then its beep racing to the end
place(fx, footsteps(5, 0.3) * 0.5, L['n14']['start_s'] + 0.2, -24)
bpm7 = lambda t: 78 if t < W('n15', 3) else lerp(78, 150, smooth((t - W('n15', 3)) / 2.5))
for tb in beats(L['n14']['start_s'] + 0.3, END + 1.6, bpm7): place(fx, beep(1180, 0.1), tb, -16)

# ---------- music: soft string cluster + low drone ----------
tt = T(DUR); mus = np.zeros(N)
for f, a in [(110, 0.5), (116.5, 0.35), (123.5, 0.28), (164.8, 0.2), (174.6, 0.14)]:
    mus += signal.sawtooth(2 * np.pi * f * tt + r.uniform(0, 6)) * a * (0.7 + 0.3 * np.sin(2 * np.pi * r.uniform(0.04, 0.09) * tt + r.uniform(0, 6)))
mus = lp(mus, 700) + lp(signal.sawtooth(2 * np.pi * 55 * tt), 160) * 0.3
swell = np.ones(N); i_t = int(L['n6']['start_s'] * SR); swell[i_t:] = np.linspace(1, 1.6, N - i_t)
mus = reverb(mus * swell, decay=2.2, mix=0.3)[:N]
g = np.ones(N)
def drop(h, pre, back=2.0, floor=-10):
    i0, i1, i2 = int((h - pre - 0.25) * SR), int((h - pre) * SR), int(h * SR); i3 = min(N, int((h + back) * SR))
    g[i0:i1] = np.minimum(g[i0:i1], np.linspace(1, db(floor), i1 - i0)); g[i1:i2] = db(floor); g[i2:i3] = np.minimum(g[i2:i3], np.linspace(db(floor), 1, i3 - i2))
drop(CLICK, 0.8, back=4.0); drop(W('n10', 12), 0.6); drop(W('n11', 11), 0.5); drop(L['n12']['start_s'], 0.7)
i15 = int(L['n15']['start_s'] * SR); g[i15:] *= np.linspace(1, 0, N - i15) ** 0.5   # last lines: no music, only room tone + bed 7
duck = duck_curve(voice, depth_db=-6); speech = duck < db(-4)
vr = rms_db(voice[speech])
mus = mus * g * duck * db(vr - 22 - rms_db((mus * duck)[speech]))
hits = np.zeros(N)
for h in [W('n10', 12), W('n11', 11), L['n12']['start_s']]:
    b = boom(2.4, 42); place(hits, b * db(vr - rms_db(b[:int(0.4 * SR)])), h - 0.02, -2)
mix = voice + fx + amb + mus + hits; pk = np.max(np.abs(mix)); mix = mix / pk * db(-3)
os.makedirs(f'{P}/out', exist_ok=True); write(f'{P}/out/mix_raw.wav', mix)
meta = {'duration': DUR, 'bgm_vs_voice_during_speech_db': round(rms_db(mus[speech]) - vr, 1),
        'voice_vs_bgm_amb_db': round(vr - rms_db((amb + mus)[speech]), 1),
        'drop_before_click_all_beds_vs_voice_db': round(rms_db((mus + fx)[int((CLICK - 0.7) * SR):int((CLICK - 0.1) * SR)]) - vr, 1),
        'flatline_first_0.6s_vs_voice_db': round(rms_db(fx[int((CLICK + 0.3) * SR):int((CLICK + 0.8) * SR)]) - vr, 1),
        'hits_vs_voice_db': [round(rms_db(hits[int(h * SR):int((h + 0.4) * SR)]) - vr, 1) for h in [W('n10', 12), W('n11', 11), L['n12']['start_s']]],
        'beeps_near_vs_voice_db': round(rms_db(fx[int(0.3 * SR):int(4.5 * SR)]) - vr, 1)}
json.dump(meta, open(f'{P}/out/sound_meta.json', 'w'), indent=1); print(meta)
