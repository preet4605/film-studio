"""Boring reel v2.2 sound (all synthesized; no creator audio). Targets from the study of Love's part 1 + 2:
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
C1 = Wd('n6', 0) + 0.45; C2 = Wd('n8', 5); C3 = Wd('n11', 10)
SNAP = L['n6']['end_s'] + 1.5; DRAG = L['n8']['end_s'] + 0.3; BORE = Wd('m1', 2)
# v2.2 third rule + ending (same formulas as shots.mjs)
FB0 = Wd('n11', 13) - 0.1; FB1 = Wd('n11', 22) - 0.1; RUN = Wd('n11', 26) - 0.1; PRESS = Wd('n12', 0) - 0.05; JAM = Wd('n12', 1) + 0.1
RISE0 = L['n12']['end_s'] + 0.2; RISE = L['n12']['end_s'] + 0.8; SLAM = RISE + 1.0; PLAY = SLAM + 0.12; HAN = PLAY + 0.2; RET = HAN + 0.7; GRAB = HAN + 0.95
FULL = Wd('n13', 8); FLIP = Wd('n13', 9); LIKE = Wd('n13', 12)
TAPE0 = L['a2']['end_s'] + 0.25; TAPEEND = TAPE0 + 2.4; SCR = TAPEEND + 0.4; CUT = TAPEEND + 0.75; END = CUT + 0.5; FINAL = TAPEEND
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
for at, d in [(C1, 0.7), (SNAP, 0.7), (BORE, 0.8), (C3, 0.7)]:  # drop, then hit
    i0, i1 = int((at - d) * SR), int(at * SR); bed_g[i0:i1] = 10 ** (-30 / 20)
    n = int(0.04 * SR); bed_g[i0 - n:i0] = np.linspace(1, 10 ** (-1.5), n); bed_g[i1:i1 + n] = np.linspace(10 ** (-1.5), 1, n)
rum_out = win(PLAY, DUR, 0.25, 0.05)  # chalisa: the low end goes; only a thin high pad stays
bed = bed * bed_g * (1 - rum_out) + hp(bed, 400) * bed_g * rum_out * 0.4
bed *= 1 - 0.6 * win(L['n13']['start_s'] - 0.4, TAPEEND, 0.8, 0.1)  # safe nights: a soft, warm pad only
bed *= 1 - 0.97 * win(TAPEEND, DUR, 0.01, 0.01)  # the tape stops: near-silence
bed *= 1 + 0.0 * tt

# ---------- room tone (never dead silence) ----------
amb = lp(noise(DUR, 'pink'), 900) * 10 ** ((VREF - 30 - (-15)) / 20) * 0.18
amb *= 1 - 0.85 * win(TAPEEND + 0.02, DUR, 0.01, 0.01)  # silence after the click: only a breath of room tone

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
        (L['n11']['end_s'], -4), (RISE, -1), (PLAY, -2), (GRAB + 0.9, -6), (GRAB + 1.8, -40), (GRAB + 2.2, -60)]
tk = L['n4']['start_s'] + 0.2; clicks = np.zeros(N)
while tk < GRAB + 2.2:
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
S13 = L['n11']['end_s']
put(fx, bare_steps(1, 0.3), S13 + 0.4, -6); put(fx, bare_steps(4, 0.24), S13 + 0.6, -4)
put(fx, whoosh(0.3), S13 + 1.05, -6); put(fx, croak_clicks(0.25, 30), S13 + 1.2, -3)  # the grab at her heel snaps shut on air
put(fx, tape_click(), PRESS, -2)                                             # PLAY pressed on "टेप"
put(fx, squeal(1.3), JAM - 0.05, 0)                                          # the reels stop dead on "अटक"
st = radio_static(SLAM - JAM + 0.1); st *= np.minimum(1, (np.arange(len(st)) / SR) / 0.2)
put(fx, st, JAM + 0.3, -2)
for k, at in enumerate([RISE - 0.7, RISE - 0.35]): put(fx, croak_clicks(0.25, 30), at, -3 + k)  # it unfolds in snaps
put(fx, ear_breath(1.2), RISE + 0.3, -2)
put(fx, knock(1.2, 220), SLAM, -0.5)                                            # her palm slams the recorder
put(fx, tape_click(), PLAY - 0.03, 0)
put(fx, reversed_scream_riser(0.9)[::-1], GRAB, -1)                          # the rings hit it: a shriek that falls away
for k, at in enumerate([GRAB + 0.25, GRAB + 0.5, GRAB + 0.75]): put(fx, croak_clicks(0.25, 30), at, -2 + k)  # folding joint by joint
put(fx, sheet_drag(0.85) + lp(scrape(0.85), 900) * 0.6 + nail_scratch(0.85, 2000) * 0.6, GRAB + 0.95, -5)  # drags back under, nails on the floor
put(fx, sub_hit(1.6, 40, 0.8), HAN, -3)                                     # the reveal: a low bloom under the opened-up chalisa
put(fx, tape_click(), LIKE - 0.02, -14)                                      # the like: a soft phone tick
stop_k = tape_click()[: int(0.045 * SR)]  # the clunk only (the rest of tape_click is a motor starting up, wrong for a stop)
put(fx, stop_k, TAPEEND, -10); put(fx, lp(stop_k, 1500), TAPEEND + 0.06, -15)  # the tape runs out: click, the PLAY key pops up
put(fx, lp(nail_scratch(0.35, 1400), 2500), SCR, -17)                         # in the silence: one faint scratch from under the bed

# ---------- the 8 big hits (dB re speech level); everything else stays within +3 ----------
HITS = [(C1, 6, 'card'), (SNAP, 8, 'sub'), (C2, 6, 'card'), (DRAG, 8, 'sub'), (BORE, 9, 'sub'), (C3, 9, 'card3'), (RISE, 9, 'rise'), (CUT, 8, 'eyes')]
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
        L['n8']['start_s'], L['n8']['end_s'], DRAG + 1.6, L['n9']['start_s'], L['m1']['start_s'], L['n10']['start_s'], FB0, FB1, RUN, PRESS - 0.35, RISE0, SLAM - 0.15, RET, L['n13']['start_s'], L['a2']['start_s'], TAPE0]
for at in CUTS: put(fx, whoosh(0.45), at - 0.3, -12)
for at in [C1, C2]: put(fx, whoosh(0.5), at - 0.4, -12)  # card whoosh (card 3 rides its slam)

# ---------- the chalisa from the cassette speaker (Love, Dec 11: "should feel like getting played through tape recorder speaker in room.
# Should not be too much echo but effect should clear it out") ----------
CH = f'{P}/voice/chalisa_love.wav'  # Love's own reel Teesra step (DgnTry9BOgZ, doomsday_penguin) 85.92-99.42 s, Love's pick (Dec 11)
CH_REL = float(os.environ.get('CH_REL', '3.1'))
SPK = dict(hp_hz=280, lp_hz=4500, bump_hz=1500, bump_db=4.0, drive=1.5, wow_pct=0.30, flutter_pct=0.12, hiss_db=-34,
           room_taps_ms=[7, 13, 21, 29], room_rt60_s=0.25, room_wet=0.12)
def peak_eq(x, f0, gdb, q=1.0):
    A = 10 ** (gdb / 40); w0 = 2 * np.pi * f0 / SR; al = np.sin(w0) / (2 * q)
    b = [1 + al * A, -2 * np.cos(w0), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w0), 1 - al / A]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x)
def small_room(x, taps_ms, rt60, wet):
    y = x.copy()
    for k, ms in enumerate(taps_ms): d = int(ms / 1000 * SR); g = 0.5 * 0.7 ** k; y[d:] += x[:-d] * g * wet / 0.5
    n = int(rt60 * SR); ir = np.random.default_rng(3).standard_normal(n) * np.exp(-6.91 * np.arange(n) / n)  # -60 dB over rt60
    ir = lp(ir, 3500); ir /= np.sqrt((ir ** 2).sum())
    return y + signal.fftconvolve(x, ir)[:len(x)] * wet
def speaker(v, slow=None):
    n = len(v); t = np.arange(n) / SR
    rate = 1 + SPK['wow_pct'] / 100 * np.sin(2 * np.pi * 0.7 * t) + SPK['flutter_pct'] / 100 * np.sin(2 * np.pi * 7.5 * t)
    if slow is not None: rate = rate * slow
    idx = np.clip(np.cumsum(rate) - 1, 0, n - 1); v = np.interp(idx, np.arange(n), v)
    v = hp(hp(v, SPK['hp_hz']), SPK['hp_hz']); v = lp(lp(v, SPK['lp_hz']), SPK['lp_hz']); v = peak_eq(v, SPK['bump_hz'], SPK['bump_db'])
    v = np.tanh(v / (np.abs(v).max() + 1e-9) * SPK['drive']) * (np.abs(v).max() + 1e-9) / SPK['drive']
    v = small_room(v, SPK['room_taps_ms'], SPK['room_rt60_s'], SPK['room_wet'])
    return v + hp(noise(n / SR), 3000) * 10 ** (SPK['hiss_db'] / 20) * np.sqrt(np.mean(v ** 2))  # hiss sits hiss_db under the music
chal = np.zeros(N); HAVE_CHAL = os.path.exists(CH)
if HAVE_CHAL:
    c, sr = sf.read(CH, dtype='float64'); c = c.mean(1) if c.ndim > 1 else c
    if sr != SR: c = signal.resample_poly(c, SR, sr)
    d = TAPEEND - PLAY - 0.05; c = c[: int(d * SR)]
    tt_c = (np.arange(len(c)) / SR) + PLAY + 0.05
    slow = np.interp(tt_c, [TAPE0 + 0.6, TAPEEND], [1.0, 0.965])  # the tape thins: it drags and the pitch sags a little
    slow = slow * (1 + 0.004 * np.sin(2 * np.pi * 3.1 * tt_c) * np.clip((tt_c - TAPE0) / 1.5, 0, 1))  # and wobbles
    spk = speaker(c, slow)
    full = bp(c, 70, 12000) * 0.9  # on the Hanuman ji frame it opens up to full range, then settles back into the little speaker
    f = np.interp(tt_c, [HAN - 0.05, HAN + 0.02, RET, RET + 0.35], [0, 1, 1, 0])
    c = spk * (1 - f) + full * f * np.sqrt(np.mean(spk ** 2) / (np.mean(full ** 2) + 1e-12))
    c = c * np.minimum(1, np.minimum((np.arange(len(c)) / SR) / 0.08, (len(c) / SR - (np.arange(len(c)) / SR)) / 0.012))  # tape runs out: hard stop
    c *= 10 ** ((VREF + CH_REL - seg_rms(c, 0.2, min(2.4, len(c) / SR))) / 20)
    # loud from the slam through the retreat; under the narrator for the safe nights; up again (still under voice level) for the last push-in
    g = np.interp(tt_c, [L['n13']['start_s'] - 0.5, L['n13']['start_s'] + 0.1, L['a2']['end_s'] - 0.1, TAPE0 + 0.2], [0, -14, -14, -5])
    c *= 10 ** (g / 20)
    place(chal, c, PLAY + 0.05, 0)
sfx_bus = bed + amb + fx + hitbus + chal
SPKM = {}
if HAVE_CHAL:
    write(f'{P}/out/chal_stem.wav', chal)
    def bands(x):
        f, pxx = signal.welch(x, SR, nperseg=8192); tot = pxx.sum() + 1e-20
        return {'below_250': round(10 * np.log10(pxx[f < 250].sum() / tot + 1e-12), 1), 'band_300_4500': round(100 * pxx[(f >= 300) & (f <= 4500)].sum() / tot, 1), 'above_5k': round(10 * np.log10(pxx[f > 5000].sum() / tot + 1e-12), 1)}
    raw = sf.read(CH, dtype='float64')[0]; raw = raw.mean(1) if raw.ndim > 1 else raw
    if sr != SR: raw = signal.resample_poly(raw, SR, sr)
    a0, a1 = int((RET + 0.5 - PLAY) * SR), int((L['n13']['start_s'] - 0.6 - PLAY) * SR)
    SPKM['raw_bands'] = bands(raw[a0:a1]); SPKM['speaker_bands'] = bands(spk[a0:a1])
    imp = np.zeros(int(SR * 1.0)); imp[0] = 1.0; ir = small_room(imp, SPK['room_taps_ms'], SPK['room_rt60_s'], SPK['room_wet']) - imp * (1 - SPK['room_wet'])
    e = np.cumsum((ir ** 2)[::-1])[::-1]; edc = 10 * np.log10(e / e[0] + 1e-20)
    i5, i25 = np.argmax(edc <= -5), np.argmax(edc <= -25)
    SPKM['room_rt60_measured_s'] = round(3 * (i25 - i5) / SR, 3); SPKM['room_wet_energy_db'] = round(10 * np.log10(np.sum(ir[int(0.003 * SR):] ** 2) + 1e-20), 1)
os.makedirs(f'{P}/out', exist_ok=True)
write(f'{P}/out/sfx.wav', sfx_bus)
meta = {'have_voice': HAVE_VOICE, 'have_chalisa': HAVE_CHAL, 'VREF_db': round(VREF, 2), 'times': {k: round(v, 3) for k, v in dict(C1=C1, C2=C2, C3=C3, SNAP=SNAP, DRAG=DRAG, BORE=BORE, RISE=RISE, SLAM=SLAM, PLAY=PLAY, HAN=HAN, RET=RET, GRAB=GRAB, LIKE=LIKE, TAPE0=TAPE0, TAPEEND=TAPEEND, SCR=SCR, CUT=CUT, END=END).items()}}
# measurements
w = int(0.4 * SR)
def m400(x, at):
    s = x[int(at * SR) - int(0.1 * SR): int(at * SR) + int(0.5 * SR)]; c = np.convolve(s ** 2, np.ones(w) / w, mode='valid'); return 10 * np.log10(c.max() + 1e-12)
cc = np.convolve(chal ** 2, np.ones(w) / w, mode='valid'); meta['chalisa_max_re_voice_db'] = round(10 * np.log10(cc.max() + 1e-12) - VREF, 1); meta['chalisa_rms_re_voice_db'] = round(seg_rms(chal, PLAY + 0.1, L['n13']['start_s'] - 0.6) - VREF, 1); meta['speaker'] = SPK
meta['bed_re_voice_db'] = round(seg_rms(bed, 5, 60) - VREF, 1)
meta['speaker_meas'] = SPKM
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
