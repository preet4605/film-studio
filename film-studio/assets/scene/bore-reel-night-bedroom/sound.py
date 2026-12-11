import sys, json, os
sys.path.insert(0, '/root/work/tools')
import numpy as np, soundfile as sf
from scipy import signal
from sfx import *

# Boring reel: NIGHT. Cold drone + fairy-light buzz; tinny phone audio under in-reel shots; nail-scrape motif that
# moves from the phone speaker to the room floor and escalates; battery ticks 9/4/1; drop-then-hit at n9b and b1;
# 1.2 s total silence after the screen dies; chalisa with a warm swell, rumble out; dawn air; final hit ~9 dB over the rest.
P = '/root/work/bore'
tl = json.load(open(f'{P}/timeline.json'))
L = {l['id']: l for l in tl['lines']}
def Wd(lid, i): return [w for w in tl['words'] if w['line_id'] == lid][i]['start_s']
END = L['a3']['end_s']; LAST = END + 0.3; CUT = LAST + 1.0; DUR = CUT + 0.15; N = int(DUR * SR)
OFF = Wd('n20', 1); SIL0 = L['n20']['end_s'] + 0.02; SIL1 = SIL0 + 1.2

v, sr = sf.read(f'{P}/voice/voice.wav', dtype='float64')
if v.ndim > 1: v = v.mean(1)
if sr != SR: v = signal.resample_poly(v, SR, sr)
voice = np.zeros(N); voice[: min(N, len(v))] = v[:N]
r = np.random.default_rng(31)
tt = T(DUR)
def fade(x, f=0.4):
    n = min(int(f * SR), len(x) // 2); e = np.ones(len(x)); e[:n] = np.linspace(0, 1, n); e[-n:] = np.linspace(1, 0, n); return x * e
def win(a, b, fi=0.3, fo=0.3):  # gain window over the reel
    g = np.zeros(N); i0, i1 = int(a * SR), int(b * SR); g[i0:i1] = 1
    n = int(fi * SR); g[i0:i0 + n] = np.linspace(0, 1, n)[: len(g[i0:i0 + n])]
    n = int(fo * SR); g[max(0, i1 - n):i1] = np.linspace(1, 0, len(g[max(0, i1 - n):i1]))
    return g
def phone_eq(x): return bp(x, 450, 3400, 3) * 1.6
def nails(d=0.9, n=4):  # a few dragged nail scrapes
    x = np.zeros(int(d * SR))
    for k in range(n):
        s = scrape(0.18 + 0.06 * r.random()); s = bp(s, 1800, 7000) * 1.5 + s * 0.4
        i = int(k * d / n * SR); x[i:i + len(s)] += s[: len(x) - i]
    return x
def batt():  # small two-note low-battery blip
    t = T(0.22); a = np.sin(2 * np.pi * 880 * t) * (t < 0.1); b = np.sin(2 * np.pi * 660 * t) * (t >= 0.11)
    return (a + b) * np.minimum(1, t / 0.005) * 0.25
def thump():  # screen-off: a dull click into nothing
    t = T(0.25); return lp(noise(0.25, 'brown'), 200) * np.exp(-t * 30) * 0.9 + hp(noise(0.25, 'white'), 3000) * np.exp(-t * 200) * 0.3
def chirp():
    t = T(0.12); f = 3200 + 900 * np.sin(np.pi * t / 0.12); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.12) ** 2 * 0.15

# ---------- room ambience: fairy-light buzz and night air until the screen dies; dawn air at the end ----------
amb = np.zeros(N)
buzz = (np.sin(2 * np.pi * 100 * tt) * 0.3 + np.sin(2 * np.pi * 200 * tt) * 0.12) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.3 * tt))
air = lp(noise(DUR, 'pink'), 900) * 0.25
amb += (buzz * 0.25 + air) * win(0, OFF, 1.0, 0.05)
amb += air * 0.8 * win(SIL1, L['a2']['start_s'] - 0.5, 0.8, 0.8)                         # dark room after the silence
dawn = L['a2']['start_s'] - 1.0
amb += (lp(noise(DUR, 'pink'), 2500) * 0.25) * win(dawn, DUR, 1.0, 0.2)
amb = amb * db(-36)
for k, at in enumerate([dawn + 0.4, dawn + 1.1, L['a2']['start_s'] + 2.2]): place(amb, chirp(), at, -40)

# ---------- in-reel tinny audio (S7 n8, S9a n10, S11 n14): a small horror bed through a phone speaker ----------
fx = np.zeros(N)
for a, b in [(L['n8']['start_s'] - 0.12, L['n8']['end_s'] + 0.3), (L['n10']['start_s'] - 0.12, L['n10']['end_s'] + 0.1), (L['n14']['start_s'] - 0.12, L['n15']['start_s'])]:
    d = b - a; t = T(d)
    tiny = np.sin(2 * np.pi * 220 * t) * 0.3 + np.sin(2 * np.pi * 233 * t) * 0.25 + noise(d, 'pink') * 0.2
    place(fx, fade(phone_eq(tiny), 0.1), a, -36)

# ---------- nail motif: phone speaker -> her floor -> closer -> retreats ----------
place(fx, phone_eq(nails(1.2, 4)), Wd('n10', 3), -30)                                       # inside the reel, small
place(fx, lp(nails(1.6, 5), 5000), Wd('n11', 3), -24)                                       # on her floor, wide, low
place(fx, lp(nails(1.4, 5), 5000), L['n12']['start_s'] + 0.3, -27)                          # still going while she remembers
stop_at = Wd('n13', 4)                                                                       # "रुक" : the sound stops
place(fx, lp(nails(max(0.3, stop_at - L['n13']['start_s'] - 0.1), 3), 5000), L['n13']['start_s'], -28)
place(fx, lp(nails(1.0, 6), 6000), L['n18']['end_s'] - 0.1, -26)                             # closer, faster, under the bed
place(fx, lp(nails(1.2, 6), 6000), L['n19']['start_s'] + 1.4, -22)                           # at the sheet edge
for k in range(4): place(fx, lp(nails(0.6, 3), 2500), Wd('n23', 4) + 0.2 + k * 0.7, -26 - k * 4)   # going back under the bed

# breath on the slow-breath lines
place(fx, breath_in(0.9), L['n12']['end_s'] + 0.05, -30)
place(fx, breath_in(1.0), L['n13']['start_s'] + 0.2, -32)
# battery ticks on the spoken numbers
place(fx, batt(), Wd('n7', 6), -26); place(fx, batt(), Wd('n17', 6), -24); place(fx, batt(), Wd('n19', 1), -22)
place(fx, thump(), OFF, -18)

# ---------- music: cold drone, rising tension; chalisa swell; out at relief ----------
f0 = 49.0
mus = (np.sin(2 * np.pi * f0 * tt) + 0.6 * np.sin(2 * np.pi * f0 * 1.5 * tt) + 0.3 * np.sin(2 * np.pi * f0 * 2.03 * tt + 1))
mus = lp(mus, 380) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.09 * tt))
hiss = bp(noise(DUR, 'pink'), 2200, 6500) * 0.05
mus = reverb(mus * 0.3 + hiss, decay=2.6, mix=0.4)[:N]
rise = np.clip((tt - L['n14']['start_s']) / (OFF - L['n14']['start_s']), 0, 1)               # tension up to the screen-off
mus = mus * (1 + 0.6 * rise) * win(0, OFF + 0.05, 0.5, 0.05)
# dark section: thin low pad only, then gone when the relief starts
pad = lp(np.sin(2 * np.pi * 41 * tt) + 0.4 * np.sin(2 * np.pi * 61.5 * tt), 200) * 0.25
mus += pad * win(SIL1 + 0.2, L['a1']['start_s'] + 0.3, 1.0, 0.6)
# chalisa: warm major swell (A, C#, E), rises under a1 and fades out after the hand withdraws
warm = sum(np.sin(2 * np.pi * f * tt) * a for f, a in [(220, 0.4), (277.2, 0.3), (329.6, 0.3), (440, 0.12)])
warm = reverb(lp(warm, 1500) * 0.4, decay=3.0, mix=0.5)[:N]
mus += warm * win(L['a1']['start_s'] + 0.2, L['n23']['end_s'] + 0.6, 2.0, 1.6) * 0.8
mus += warm * 0.35 * win(L['a2']['start_s'] - 0.3, LAST - 0.55, 0.8, 0.4)

# drops: before n9b (0.55 s) and b1 (0.7 s) everything under the voice falls ~30 dB; total silence SIL0..SIL1
g = np.ones(N)
for h, pre in [(L['n9b']['start_s'], 0.55), (L['b1']['start_s'], 0.7), (CUT, 0.55)]:
    i0, i1, i2 = int((h - pre - 0.2) * SR), int((h - pre) * SR), int(h * SR)
    g[i0:i1] = np.minimum(g[i0:i1], np.linspace(1, db(-30), i1 - i0)); g[i1:i2] = db(-30)
    i3 = min(N, int((h + 1.6) * SR)); g[i2:i3] = np.minimum(g[i2:i3], np.linspace(db(-30), 1, i3 - i2))
g[int(SIL0 * SR):int(SIL1 * SR)] = 0
amb = amb * np.maximum(g, 0); fx[int(SIL0 * SR):int(SIL1 * SR)] = 0
duck = duck_curve(voice, depth_db=-6); speech = duck < db(-4)
vr = rms_db(voice[speech])
mus = mus * g * duck * db(vr - 22 - rms_db((mus * g * duck)[speech & (tt < OFF)]))
hits = np.zeros(N)
hit_t = [L['n9b']['start_s'], L['b1']['start_s'], CUT - 0.02]
for k, h in enumerate(hit_t):
    b = boom(2.2 if k < 2 else 1.0, 40 if k < 2 else 36)
    if k == 2: b = b + stinger(1.0)[: len(b)] * 0.5 if len(stinger(1.0)) >= len(b) else b
    lvl = -1 if k < 2 else 8
    place(hits, b * db(vr - rms_db(b[:int(0.4 * SR)])), h, lvl)
hits[int(CUT * SR) + int(0.12 * SR):] *= np.linspace(1, 0, N - int(CUT * SR) - int(0.12 * SR)) ** 2

mix = voice + fx + amb + mus + hits; pk = np.max(np.abs(mix)); mix = mix / pk * db(-3)
os.makedirs(f'{P}/out', exist_ok=True); write(f'{P}/out/mix_raw.wav', mix)
bg = amb + mus
def seg(x, a, b): return x[int(a * SR):int(b * SR)]
meta = {'duration': round(DUR, 2), 'bgm_vs_voice_db': round(rms_db(mus[speech]) - vr, 1), 'voice_vs_bed_db': round(vr - rms_db(bg[speech]), 1),
        'hits': [round(h, 2) for h in hit_t],
        'bed_in_drop_vs_voice_db': [round(rms_db(seg(bg, h - 0.5, h - 0.05)) - vr, 1) for h in hit_t[:2]],
        'hit_vs_voice_db': [round(rms_db(seg(hits, h, h + 0.4)) - vr, 1) for h in hit_t],
        'silence_s': [round(SIL0, 2), round(SIL1, 2)], 'silence_rms_db': round(rms_db(seg(mix, SIL0 + 0.02, SIL1 - 0.02)) if np.any(seg(mix, SIL0 + 0.02, SIL1 - 0.02)) else -200, 1)}
json.dump(meta, open(f'{P}/out/sound_meta.json', 'w'), indent=1); print(meta)
