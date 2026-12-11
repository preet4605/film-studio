"""Boring reel v2.1 sound (all synthesized; no creator audio). Targets from the study of Love's part 1 + 2:
-17 LUFS / -1.5 dBTP; bed 12-18 dB under the voice; 8 big hits only (+6..+11 dB re voice, eyes loudest);
drops of ~30 dB for 0.6-0.8 s before card 1, the snap, the mimic (0.8 s), card 3 and the eyes; soft whoosh on cards and cuts
~12 dB under; wet joint clicks pulsing every ~0.7 s from 0:15, louder each time; the chalisa from the cassette speaker.
Levels are set against the voice's speech level (VREF). Until the real voice exists, VREF is an assumed -20 dBFS RMS
and the voice bus is empty: run again after the voice to get the real mix and loudness.
usage: python3 sound.py  -> out/sfx.wav (+ out/mix_raw.wav and out/mix.wav when voice/voice.wav exists), out/sound_meta.json"""
import sys, json, os
sys.path.insert(0, '/root/work/tools')
import numpy as np, soundfile as sf
from scipy import signal
from sfx import *
from sfx_horror import *

P = '/root/work/bore2'
tl = json.load(open(f'{P}/timeline.json'))
L = {l['id']: l for l in tl['lines']}
def Wd(lid, i):
    ws = [w for w in tl['words'] if w['line_id'] == lid]; return ws[max(0, min(i, len(ws) - 1))]['start_s']
# key times: the same formulas as shots.mjs
C1 = Wd('n6', 0) + 0.45; C2 = Wd('n8', 6); C3 = L['n11']['start_s']
SNAP = L['n6']['end_s'] + 1.5; DRAG = L['n8']['end_s'] + 0.3; BORE = Wd('m1', 2); RISE = L['n12']['end_s'] + 1.3; PLAY = RISE + 2.0
EYES0 = L['a2']['end_s'] + 0.4; CUT = EYES0 + 1.25; END = CUT + 1.1
DUR = END; N = int(DUR * SR); tt = T(DUR)
r = np.random.default_rng(41)

VPATH = f'{P}/voice/voice.wav'
HAVE_VOICE = os.path.exists(VPATH)
voice = np.zeros(N)
if HAVE_VOICE:
    v, sr = sf.read(VPATH, dtype='float64')
    if v.ndim > 1: v = v.mean(1)
    if sr != SR: v = signal.resample_poly(v, SR, sr)
    voice[: min(N, len(v))] = v[:N]
    # the mimic: Aashu's own line under the bed, ~3 semitones down, dry, with a ~0.5 s echo tail
    a, b = int((L['m1']['start_s'] - 0.05) * SR), int((L['m1']['end_s'] + 0.1) * SR)
    seg = voice[a:b].copy(); low = seg  # already pitched ~3 semitones down before assembly (vj_out/b21_m1_low.wav)
    out = np.zeros(len(seg) + int(1.6 * SR)); out[: len(low)] += low
    for k, g in [(1, 0.35), (2, 0.14)]: i = int(k * 0.5 * SR); out[i:i + len(low)] += lp(low, 2500) * g
    voice[a:b] = 0; place(voice, out, a / SR, 0)

def seg_rms(x, a, b):
    s = x[int(a * SR):int(b * SR)]; return 20 * np.log10(np.sqrt(np.mean(s ** 2)) + 1e-12)
if HAVE_VOICE:  # speech level = median RMS of the voice inside its lines
    VREF = float(np.median([seg_rms(voice, l['start_s'], l['end_s']) for l in tl['lines']]))
else:
    VREF = -20.0

def peak400(x):  # loudest 400 ms RMS of a sound, dB
    w = int(0.4 * SR)
    if len(x) <= w: return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
    c = np.convolve(x ** 2, np.ones(w) / w, mode='valid'); return 10 * np.log10(c.max() + 1e-12)
def put(bus, snd, at, rel):
    """place snd so its loudest 400 ms sits `rel` dB from the voice's speech level"""
    g = VREF + rel - peak400(snd); place(bus, snd, at, g)
def win(a, b, fi=0.3, fo=0.3):
    g = np.zeros(N); i0, i1 = max(0, int(a * SR)), min(N, int(b * SR)); g[i0:i1] = 1
    n = min(int(fi * SR), i1 - i0); g[i0:i0 + n] = np.linspace(0, 1, n)
    n = min(int(fo * SR), i1 - i0); g[i1 - n:i1] = np.linspace(1, 0, n)
    return g
def whoosh(d=0.5):
    t = T(d); f = 400 + 3000 * (t / d) ** 2
    x = noise(d) * np.sin(np.pi * t / d) ** 2
    out = np.zeros(len(t)); step = int(0.02 * SR)
    for i in range(0, len(t), step): out[i:i + step] = bp(x[i:i + step], max(200, f[i] * 0.7), min(18000, f[i] * 1.4), 1) if len(x[i:i + step]) > 30 else 0
    return lp(out, 6000)
def joint_click():
    """one wet joint click: a knuckle crack + a wet tick + a little low knock"""
    c = bp(noise(0.03), 900, 5000) * env_ad(int(0.03 * SR), 0.0003, 0.008)
    wet = bp(noise(0.06), 300, 1400) * env_ad(int(0.06 * SR), 0.002, 0.03) * 0.6
    k = lp(np.sin(2 * np.pi * 95 * T(0.08)) * env_ad(int(0.08 * SR), 0.001, 0.03), 300) * 0.5
    out = np.zeros(int(0.1 * SR)); out[: len(c)] += c; out[int(0.012 * SR):int(0.012 * SR) + len(wet)] += wet; out[: len(k)] += k
    return out
def thud(d=0.3):
    t = T(d); return lp(noise(d, 'brown'), 180) * np.exp(-t * 22) + hp(noise(d), 2500) * np.exp(-t * 160) * 0.25
def squeal(d=1.6):  # stuck tape: a wobbling high whine that drags down
    t = T(d); f = 2400 * (1 - 0.35 * t / d) * (1 + 0.04 * np.sin(2 * np.pi * 9 * t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 0.5 * 0.4 + bp(noise(d), 1500, 5000) * 0.08
def bare_steps(n=3, gap=0.28):
    out = np.zeros(int((n * gap + 0.3) * SR))
    for k in range(n):
        s = lp(noise(0.09, 'brown'), 500) * env_ad(int(0.09 * SR), 0.002, 0.04)
        hi = bp(noise(0.05), 1500, 6000) * env_ad(int(0.05 * SR), 0.001, 0.01) * 0.3; s[: len(hi)] += hi
        i = int(k * gap * SR); out[i:i + len(s)] += s
    return out
def chirp():
    t = T(0.12); f = 3200 + 900 * np.sin(np.pi * t / 0.12); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.12) ** 2

# ---------- bed: low drone 15 dB under the speech level; tension pad in the scare half; rumble out when the chalisa plays ----------
bed = bgm(DUR, tense_ranges=[(SNAP - 2, C3 + 5), (L['n12']['start_s'] - 1, PLAY)], heart_ranges=[(L['n8']['start_s'], DRAG), (L['n11']['end_s'], RISE)], seed=7, key=49.0)
bed *= 10 ** ((VREF - 15 - seg_rms(bed, 5, 60)) / 20)
bed_g = np.ones(N)
for at, d in [(C1, 0.7), (SNAP, 0.7), (BORE, 0.8), (C3, 0.7), (CUT, 0.7)]:  # drop, then hit
    i0, i1 = int((at - d) * SR), int(at * SR); bed_g[i0:i1] = 10 ** (-30 / 20)
    n = int(0.04 * SR); bed_g[i0 - n:i0] = np.linspace(1, 10 ** (-1.5), n); bed_g[i1:i1 + n] = np.linspace(10 ** (-1.5), 1, n)
rum_out = win(PLAY, DUR, 0.25, 0.05)  # chalisa: the low end goes; only a thin high pad stays
bed = bed * bed_g * (1 - rum_out) + hp(bed, 400) * bed_g * rum_out * 0.4
bed *= 1 - 0.7 * win(L['a1']['start_s'] - 0.6, EYES0 - 0.2, 1.0, 0.6)  # dawn: almost nothing
bed *= 1 - win(CUT + 0.02, DUR, 0.02, 0.02) * 0.95

# ---------- room tone (never dead silence) ----------
amb = lp(noise(DUR, 'pink'), 900) * 10 ** ((VREF - 30 - (-15)) / 20) * 0.18
dawn0 = L['a1']['start_s'] - 0.3
amb += lp(noise(DUR, 'pink'), 2500) * 10 ** ((VREF - 30 - (-15)) / 20) * 0.7 * win(dawn0, EYES0, 1.0, 0.4)
for at in [dawn0 + 0.6, dawn0 + 1.4, L['a2']['start_s'] + 0.4]: put(amb, chirp(), at, -24)

fx = np.zeros(N)
# ---------- in-reel tinny audio through the phone speaker (0-9.5 s, 15.6-18.9 s) ----------
for a, b in [(0.0, L['n3']['start_s'] - 0.1), (L['n4']['start_s'] - 0.1, L['n4']['end_s'])]:
    d = b - a; t = T(d)
    tiny = (np.sin(2 * np.pi * 233 * t) * 0.3 + np.sin(2 * np.pi * 247 * t) * 0.25 + noise(d, 'pink') * 0.3) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.4 * t))
    tiny = bp(tiny, 450, 3400, 3)
    for k in range(int(d / 0.7)): c = bp(joint_click(), 600, 3500); i = int((k * 0.7 + 0.2) * SR); tiny[i:i + len(c)] += c * 2.5
    put(fx, tiny * np.minimum(1, np.minimum(t / 0.1, (d - t) / 0.2 + 1e-9)), a, -16)

# ---------- the creature's joint-click motif: every ~0.7 s, louder and closer each time ----------
keys = [(L['n4']['start_s'], -18), (SNAP - 1, -14), (SNAP + 0.5, -9), (L['n7']['end_s'], -9), (DRAG, -6), (L['n9']['start_s'], -9), (BORE - 0.9, -40), (L['n10']['start_s'], -10),
        (L['n11']['end_s'], -4), (RISE, -1), (PLAY, -2), (PLAY + 2.0, -30), (PLAY + 2.6, -60)]
tk = L['n4']['start_s'] + 0.2; clicks = np.zeros(N)
while tk < PLAY + 2.6:
    rel = float(np.interp(tk, [k[0] for k in keys], [k[1] for k in keys]))
    if rel > -35:
        c = joint_click(); c = c if rel < -12 else lp(c, 9000) + lp(c, 400) * 0.6  # closer = more low body
        put(clicks, c, tk, rel)
    tk += 0.7 * (0.85 + 0.3 * r.random())
fx += clicks

# ---------- beats ----------
for k, at in enumerate([L['n5']['end_s'] + 0.1, L['n5']['end_s'] + 0.6, L['n5']['end_s'] + 1.1]):  # three scrapes through the mattress
    put(fx, nail_scratch(0.5, 1800) + lp(scrape(0.5), 1200) * 0.8, at, -3 + k)
put(fx, bed_creak_weight(1.2), L['n5']['end_s'] + 0.2, -6)
put(fx, creature_breath(1.6), SNAP - 1.4, -8)
put(fx, croak_clicks(0.6, 30), SNAP - 0.05, 0)                               # the snap's joint crack
put(fx, thud(0.3), L['n7']['start_s'] - 0.08, 0)                             # phone slapped face down
put(fx, creature_breath(2.0, 1.2), L['n7']['end_s'] + 0.2, -5)               # silhouette at the bed foot
put(fx, sheet_drag(L['n8']['end_s'] - L['n8']['start_s']), L['n8']['start_s'] + 0.2, -7)
put(fx, sheet_drag(0.5) * 2, DRAG - 0.02, 0); put(fx, bed_creak_weight(1.0), DRAG, -2)
put(fx, sheet_drag(2.0), DRAG + 1.6, -8)                                     # the sheet slithers under
put(fx, creature_breath(2.2, 1.3), L['n9']['start_s'] + 0.6, -7)
put(fx, thud(0.25), Wd('n10', 4), -4)                                        # phone dies
t = T(0.22); put(fx, (np.sin(2 * np.pi * 880 * t) * (t < 0.1) + np.sin(2 * np.pi * 660 * t) * (t >= 0.11)) * np.minimum(1, t / 0.005), Wd('n10', 3) - 0.1, -14)
put(fx, bare_steps(1, 0.3), L['n11']['end_s'] + 0.6, -6); put(fx, bare_steps(3, 0.26), L['n11']['end_s'] + 1.45, -4)
put(fx, nail_scratch(0.35, 2200), L['n11']['end_s'] + 2.0, -3)              # fingers brush her heel
put(fx, tape_click(), L['n12']['start_s'] - 0.35, -2)
put(fx, squeal(1.4), L['n12']['start_s'] - 0.2, 0)
st = radio_static(PLAY - L['n12']['start_s'] + 0.6); st *= np.minimum(1, (np.arange(len(st)) / SR) / 0.2)
put(fx, st, L['n12']['start_s'] + 0.9, -2)
put(fx, ear_breath(1.4), RISE + 0.3, -2)
put(fx, knock(1.2, 220), RISE + 1.4, -1)                                     # she slams the recorder
put(fx, tape_click(), PLAY - 0.15, 0)
put(fx, sheet_drag(2.2) + lp(scrape(2.2), 900) * 0.5, PLAY + 0.4, -8)        # it drags back under the bed
put(fx, sheet_drag(1.5) * np.linspace(1, 0, int(1.5 * SR)), PLAY + 2.6, -14)

# ---------- the 8 big hits (dB re speech level); everything else stays within +3 ----------
HITS = [(C1, 6, 'card'), (SNAP, 8, 'sub'), (C2, 6, 'card'), (DRAG, 8, 'sub'), (BORE, 9, 'sub'), (C3, 9, 'card3'), (RISE, 9, 'rise'), (CUT, 11, 'eyes')]
hitbus = np.zeros(N)
for at, rel, kind in HITS:
    if kind == 'card': put(hitbus, slam(1.0), at - 0.25, rel)
    elif kind == 'card3': put(hitbus, slam(1.45), at - 0.25, rel)
    elif kind == 'rise':
        put(hitbus, sub_hit(2.4, 30, 1.2), at, rel); put(fx, reversed_scream_riser(1.6), at - 1.6, -2)
    elif kind == 'eyes': put(hitbus, sub_hit(2.0, 28, 1.4), at, rel)
    else: put(hitbus, sub_hit(2.0, 34, 1.0), at, rel)
# soft whoosh on each cut and card, ~12 dB under
CUTS = [L['n2']['start_s'], L['n3']['start_s'], L['n4']['start_s'], L['n4']['end_s'], L['n5']['start_s'], L['n6']['start_s'], SNAP - 0.9, L['n7']['start_s'], L['n7']['end_s'],
        L['n8']['start_s'], L['n8']['end_s'], DRAG + 1.6, L['n9']['start_s'], L['m1']['start_s'], L['n10']['start_s'], L['n11']['end_s'], L['n12']['start_s'], PLAY + 0.2, L['a1']['start_s'], EYES0]
for at in CUTS: put(fx, whoosh(0.45), at - 0.3, -12)
for at in [C1, C2]: put(fx, whoosh(0.5), at - 0.4, -12)  # card whoosh (card 3 rides its slam)

# ---------- the chalisa from the cassette speaker ----------
CH = f'{P}/voice/chalisa.wav'
chal = np.zeros(N); HAVE_CHAL = os.path.exists(CH)
if HAVE_CHAL:
    c, sr = sf.read(CH, dtype='float64'); c = c.mean(1) if c.ndim > 1 else c
    if sr != SR: c = signal.resample_poly(c, SR, sr)
    d = EYES0 - PLAY - 0.2; c = c[: int(d * SR)]; c = tape_play(c, -30) * np.minimum(1, np.minimum((np.arange(len(c)) / SR) / 0.08, (len(c) / SR - (np.arange(len(c)) / SR)) / 1.5))
    c *= 10 ** ((VREF + 0.3 - seg_rms(c, 0.2, min(1.6, len(c) / SR))) / 20)
    # loud from the cassette until Aashu speaks at dawn, then it keeps playing ~14 dB under her
    tt_c = (np.arange(len(c)) / SR) + PLAY + 0.05; k = (L['a1']['start_s'] - 0.4, L['a1']['start_s'] + 0.2)
    c *= np.interp(tt_c, [k[0], k[1]], [1.0, 10 ** (-16.5 / 20)])
    place(chal, c, PLAY + 0.05, 0)
else:  # placeholder until our own Kalpa reading exists: the recorder's hiss and motor only
    put(chal, hp(noise(L['a1']['start_s'] - PLAY), 3000) * 0.3, PLAY + 0.05, -18)

sfx_bus = bed + amb + fx + hitbus + chal
os.makedirs(f'{P}/out', exist_ok=True)
write(f'{P}/out/sfx.wav', sfx_bus)
meta = {'have_voice': HAVE_VOICE, 'have_chalisa': HAVE_CHAL, 'VREF_db': round(VREF, 2), 'times': {k: round(v, 3) for k, v in dict(C1=C1, C2=C2, C3=C3, SNAP=SNAP, DRAG=DRAG, BORE=BORE, RISE=RISE, PLAY=PLAY, EYES0=EYES0, CUT=CUT, END=END).items()}}
# measurements
w = int(0.4 * SR)
def m400(x, at):
    s = x[int(at * SR) - int(0.1 * SR): int(at * SR) + int(0.5 * SR)]; c = np.convolve(s ** 2, np.ones(w) / w, mode='valid'); return 10 * np.log10(c.max() + 1e-12)
meta['bed_re_voice_db'] = round(seg_rms(bed, 5, 60) - VREF, 1)
meta['hits_re_voice_db'] = {f'{at:.2f}': round(m400(hitbus + fx + bed, at) - VREF, 1) for at, _, _ in HITS}
# loudest 400 ms of everything else (outside hit windows) re voice
mask = np.ones(N, bool)
for at, _, _ in HITS: mask[max(0, int((at - 0.3) * SR)):int((at + 1.2) * SR)] = False
rest = (fx + amb + bed + chal) * mask; c = np.convolve(rest ** 2, np.ones(w) / w, mode='valid')
meta['rest_max_re_voice_db'] = round(10 * np.log10(c.max() + 1e-12) - VREF, 1); meta['rest_max_at'] = round(int(np.argmax(c)) / SR, 2)
# longest stretch where the whole sfx bus is more than 40 dB under the voice (dead air)
e = np.convolve(sfx_bus ** 2, np.ones(int(0.05 * SR)) / int(0.05 * SR), mode='same'); dead = 10 * np.log10(e + 1e-15) < VREF - 40
runs, cur = [], 0
for dv in dead[:: int(0.01 * SR)]:
    cur = cur + 1 if dv else 0; runs.append(cur)
meta['longest_quiet_s'] = round(max(runs) * 0.01, 2)
if HAVE_VOICE:
    write(f'{P}/out/mix_raw.wav', sfx_bus + voice)
json.dump(meta, open(f'{P}/out/sound_meta.json', 'w'), indent=1, ensure_ascii=False)
print(json.dumps(meta, ensure_ascii=False))
