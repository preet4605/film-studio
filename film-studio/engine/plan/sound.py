#!/usr/bin/env python3
"""Plan sound: build/spec.json (sound section, every time resolved) -> build/sfx.wav, build/mix_raw.wav, music stems, sound_meta.json.
All sounds are library functions (assets/sound/sfx-core: sfx, sfx_horror, sfx_extra). Levels are set against the voice's speech
level (VREF = median RMS inside the lines): an event's `rel` puts its loudest 400 ms that many dB from VREF.
Event layer: {"fn": name, "args": [...], "lp": Hz, "hp": Hz, "bp": [lo, hi], "gain": x, "slice": [a, b] s, "reverse": true,
"fade_in": s} ; an event is a layer plus "at", "rel" and optional "mix": [more layers summed before placing], "bus": "fx"|"hits".
usage: sound.py <build_dir>"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, 'assets/sound/sfx-core'))
import numpy as np, soundfile as sf
from scipy import signal
import sfx, sfx_horror, sfx_extra
from sfx import SR, T, lp, hp, bp, noise, place, write

LIB = {}
for m in (sfx, sfx_horror, sfx_extra): LIB.update({k: v for k, v in vars(m).items() if callable(v) and not k.startswith('_')})


def main():
    build = sys.argv[1]; S = json.load(open(os.path.join(build, 'spec.json'))); snd = S['sound']
    tl = json.load(open(os.path.join(build, 'timeline.json'))); L = {l['id']: l for l in tl['lines']}
    DUR = S['duration']; N = int(DUR * SR); rng = np.random.default_rng(snd.get('seed', 41)); np.random.seed(snd.get('seed', 41))

    v, sr = sf.read(S['voice_file'], dtype='float64'); v = v.mean(1) if v.ndim > 1 else v
    if sr != SR: v = signal.resample_poly(v, SR, sr)
    voice = np.zeros(N); voice[:min(N, len(v))] = v[:N]
    for vf in snd.get('voice_fx', []):  # the mimic: a dry line with an echo tail; {"whisper": true}: the line as a close whisper; {"phone": true}: played through a phone speaker
        a, b = int((L[vf['line']]['start_s'] - 0.05) * SR), int((L[vf['line']]['end_s'] + 0.1) * SR)
        seg = voice[a:b].copy(); out = np.zeros(len(seg) + int(1.6 * SR))
        if vf.get('whisper'):  # a breathy close whisper made from the spoken take (sfx.whisperize), level kept at the take's own
            w = sfx.whisperize(seg)[:len(out)]; w *= np.sqrt(np.mean(seg ** 2) / (np.mean(w[:len(seg)] ** 2) + 1e-12)) * 10 ** (vf.get('whisper_db', 0) / 20); out[:len(w)] += w
            if 'dry_db' in vf: out[:len(seg)] += seg * 10 ** (vf['dry_db'] / 20)  # keep some of the spoken take so the words stay clear
        else: out[:len(seg)] += seg
        if vf.get('phone'):  # a voice note through a phone speaker (sfx_extra.phone_speaker), level kept at the take's own
            ph = sfx_extra.phone_speaker(out[:len(seg)].copy(), vf.get('drive', 2.2), lo=vf.get('lo', 330), hi=vf.get('hi', 3300), room=vf.get('room', 0.18)); ph = ph[:len(out)]
            ph *= np.sqrt(np.mean(seg ** 2) / (np.mean(ph[:len(seg)] ** 2) + 1e-12)) * 10 ** (vf.get('phone_db', 0) / 20); out[:] = 0; out[:len(ph)] += ph
        for d, g in vf.get('echo', []): i = int(d * SR); out[i:i + len(seg)] += lp(seg, vf.get('echo_lp', 2500)) * g
        voice[a:b] = 0; place(voice, out, a / SR, 0)

    def seg_rms(x, a, b):
        s = x[max(0, int(a * SR)):max(0, int(b * SR))]; return 20 * np.log10(np.sqrt(np.mean(s ** 2)) + 1e-12) if len(s) else -120.0  # Dec 16: never NaN on a negative or empty span
    VREF = float(np.median([seg_rms(voice, l['start_s'], l['end_s']) for l in tl['lines']]))

    def boxmean(x, w, mode):  # Dec 16: np.convolve with a 0.4 s box is O(n*w) and made one sound pass take 20 min; FFT gives the same numbers
        return np.maximum(signal.fftconvolve(x, np.ones(w) / w, mode=mode), 0)

    def peak400(x):
        w = int(0.4 * SR)
        if len(x) <= w: return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
        return 10 * np.log10(boxmean(x ** 2, w, 'valid').max() + 1e-12)

    def put(bus, s, at, rel): place(bus, s, at, VREF + rel - peak400(s))

    def win(a, b, fi=0.3, fo=0.3):
        g = np.zeros(N); i0, i1 = max(0, int(a * SR)), min(N, int(b * SR))
        if i1 <= i0: return g
        g[i0:i1] = 1; n = min(int(fi * SR), i1 - i0); g[i0:i0 + n] = np.linspace(0, 1, n); n = min(int(fo * SR), i1 - i0); g[i1 - n:i1] = np.linspace(1, 0, n); return g

    def layer(e):
        x = np.asarray(LIB[e['fn']](*e.get('args', []), **e.get('kw', {})), dtype='float64')
        if 'slice' in e: x = x[int(e['slice'][0] * SR):int(e['slice'][1] * SR)]
        if 'bp' in e: x = bp(x, *e['bp'])
        if 'lp' in e: x = lp(x, e['lp'])
        if 'hp' in e: x = hp(x, e['hp'])
        if e.get('reverse'): x = x[::-1]
        if 'fade_in' in e: x = x * np.minimum(1, (np.arange(len(x)) / SR) / e['fade_in'])
        return x * e.get('gain', 1.0)

    def build_event(e):
        x = layer(e)
        for m in e.get('mix', []):
            y = layer(m); n = max(len(x), len(y)); z = np.zeros(n); z[:len(x)] += x; z[:len(y)] += y; x = z
        return x

    # ---------- bed: a drone at bed.rel under the voice; drops (drop, then hit); thinned low end from thin_from; dips ----------
    B = snd['bed']
    bed = sfx.bgm(DUR, tense_ranges=[tuple(r) for r in B.get('tense', [])], heart_ranges=[tuple(r) for r in B.get('heart', [])], seed=B.get('seed', 7), key=B.get('key', 55.0))
    bed *= 10 ** ((VREF + B.get('rel', -15) - seg_rms(bed, *B.get('measure', [5, 60]))) / 20)
    bed_g = np.ones(N)
    for at, d in B.get('drops', []):
        i0, i1 = int((at - d) * SR), int(at * SR); bed_g[i0:i1] = 10 ** (B.get('drop_db', -30) / 20)
        n = int(0.04 * SR); bed_g[i0 - n:i0] = np.linspace(1, 10 ** (-1.5), n); bed_g[i1:i1 + n] = np.linspace(10 ** (-1.5), 1, n)
    if 'thin_from' in B:
        ro = win(B['thin_from'], B.get('thin_to', DUR), 0.25, 0.4 if 'thin_to' in B else 0.05); bed = bed * bed_g * (1 - ro) + hp(bed, 400) * bed_g * ro * B.get('thin_keep', 0.85)
    else: bed = bed * bed_g
    for d in B.get('dips', []): bed *= 1 - d['amt'] * win(d['from'], d['to'], d.get('fi', 0.3), d.get('fo', 0.3))

    R = snd.get('room', {'rel': -30})
    amb = lp(noise(DUR, 'pink'), 900) * 10 ** ((VREF + R['rel'] + 15) / 20) * R.get('gain', 0.18)
    for d in R.get('dips', []): amb *= 1 - d['amt'] * win(d['from'], d['to'], d.get('fi', 0.3), d.get('fo', 0.3))

    fx = np.zeros(N); hitbus = np.zeros(N)
    # ---------- motif: one sound repeating every ~`every` s, its level following keyed points (closer = more low body) ----------
    for M in snd.get('motifs', []):
        keys = M['keys']; tk = M['from']
        while tk < M['to']:
            rel = float(np.interp(tk, [k[0] for k in keys], [k[1] for k in keys]))
            if rel > M.get('floor', -35):
                c = layer(M); c = c if rel < M.get('close_db', -12) else lp(c, 9000) + lp(c, 400) * 0.6
                put(fx, c, tk, rel)
            tk += M['every'] * (1 - M.get('jitter', 0.3) / 2 + M.get('jitter', 0.3) * rng.random())
    if snd.get('stereo', True) is not False and not snd.get('stereo'): snd['stereo'] = {'bed': 3.6, 'room': 2.5}  # Dec 16: stereo is the default (mono read as 'narrow' in earshot); 'stereo': False keeps a mono mix
    side = np.zeros(N)  # stereo (snd.stereo): mid/side, L = M + S, R = M - S, so the mono sum is exactly the mono mix (phone speakers)
    for e in snd.get('events', []):
        x = build_event(e); put(hitbus if e.get('bus') == 'hits' else fx, x, e['at'], e['rel'])
        if snd.get('stereo') and e.get('bus') != 'hits':  # pan each fx event a little left or right, never the hits
            put(side, x * e.get('pan', 0.45 * np.sin(e['at'] * 1.7 + 0.6)), e['at'], e['rel'])
    W = snd.get('whoosh')
    if W:
        # Dec 16 fix: the whoosh is a sin^2 swell that peaks at len/2, so starting it `lead` before the cut put its peak ~0.1 s AFTER the cut
        # (earshot: 'no onset within 100 ms, strong sound at +118 ms'). Now `lead` is how far before the cut the PEAK lands.
        for at in W['at']: put(fx, sfx_extra.whoosh(W.get('len', 0.45)), at - W.get('len', 0.45) / 2 - W.get('lead', 0.04), W.get('rel', -12))
    # ---------- the big hits: each kind is a list of layers placed relative to the hit ----------
    for h in snd.get('hits', []):
        for k in snd['hit_kinds'][h['kind']]:
            put(hitbus if k.get('bus', 'hits') == 'hits' else fx, build_event(k), h['at'] + k.get('offset', 0), h['rel'] + k.get('rel_add', 0))

    # ---------- music played inside the scene (e.g. a tape through a small speaker); written as its own stem ----------
    mus_all = np.zeros(N); meta_mus = []
    for Mu in snd.get('music', []):
        c, sr = sf.read(Mu['file'], dtype='float64'); c = c.mean(1) if c.ndim > 1 else c
        if sr != SR: c = signal.resample_poly(c, SR, sr)
        c = c[:int((Mu['until'] - Mu['at']) * SR)]; tt = np.arange(len(c)) / SR + Mu['at']
        if Mu.get('through') == 'cassette_speaker':
            slow = np.interp(tt, *zip(*Mu['slow'])) if 'slow' in Mu else np.ones(len(c))
            if 'wobble' in Mu: wb = Mu['wobble']; slow = slow * (1 + wb['amt'] * np.sin(2 * np.pi * wb['hz'] * tt) * np.clip((tt - wb['from']) / wb.get('ramp', 1.5), 0, 1))
            spk = sfx_extra.cassette_speaker(c, slow, **Mu.get('speaker', {}))
            if 'open' in Mu:  # opens up to full range for a moment (e.g. on an impact frame), then back into the speaker
                full = bp(c, 70, 12000) * 0.9; f = np.interp(tt, Mu['open'], [0, 1, 1, 0])
                c = spk * (1 - f) + full * f * np.sqrt(np.mean(spk ** 2) / (np.mean(full ** 2) + 1e-12))
            else: c = spk
        n = np.arange(len(c)) / SR
        c = c * np.minimum(1, np.minimum(n / Mu.get('fade_in', 0.08), (len(c) / SR - n) / Mu.get('fade_out', 0.012)))
        c *= 10 ** ((VREF + Mu['rel'] - seg_rms(c, 0.2, min(2.4, len(c) / SR))) / 20)
        if 'gain_env' in Mu: c *= 10 ** (np.interp(tt, *zip(*Mu['gain_env'])) / 20)
        mu = np.zeros(N); place(mu, c, Mu['at'], 0); mus_all += mu
        if Mu.get('stem'): write(os.path.join(build, Mu['stem']), mu)
        meta_mus.append({'file': os.path.basename(Mu['file']), 'rms_re_voice_db': round(seg_rms(mu, Mu['at'] + 0.1, Mu.get('measure_to', Mu['until'])) - VREF, 1)})

    sfx_bus = bed + amb + fx + hitbus + mus_all
    write(os.path.join(build, 'sfx.wav'), sfx_bus)
    if snd.get('stereo'):  # width from the bed's own top end, delayed 15 ms against the mid, a separate room noise, and the panned fx
        st = snd['stereo']; d = int(0.015 * SR); bs = np.zeros(N); bs[d:] = hp(bed, 300)[:-d]
        side = side + bs * st.get('bed', 0.6) + lp(noise(DUR, 'pink'), 900) * 10 ** ((VREF + R['rel'] + 15) / 20) * R.get('gain', 0.18) * st.get('room', 1.0)
        M = sfx_bus + voice
        if not (np.isfinite(M).all() and np.isfinite(side).all()): sys.exit('SOUND FAIL: the mix has NaN/inf samples (check VREF and every level in sound_meta); refusing to write a broken mix')
        sf.write(os.path.join(build, 'mix_raw.wav'), np.stack([M + side, M - side], 1), SR, subtype='FLOAT')
    else:
        if not np.isfinite(sfx_bus + voice).all(): sys.exit('SOUND FAIL: the mix has NaN/inf samples (check VREF and every level in sound_meta); refusing to write a broken mix')
        write(os.path.join(build, 'mix_raw.wav'), sfx_bus + voice)
    w = int(0.4 * SR)
    def m400(x, at):
        s = x[max(0, int(at * SR) - int(0.1 * SR)):int(at * SR) + int(0.5 * SR)]; return 10 * np.log10(boxmean(s ** 2, w, 'valid').max() + 1e-12)
    e = boxmean(sfx_bus ** 2, int(0.05 * SR), 'same'); dead = 10 * np.log10(e + 1e-15) < VREF - 40
    runs, cur = [], 0
    for dv in dead[::int(0.01 * SR)]: cur = cur + 1 if dv else 0; runs.append(cur)
    meta = {'VREF_db': round(VREF, 2), 'bed_re_voice_db': round(seg_rms(bed, *B.get('measure', [5, 60])) - VREF, 1),
            'hits_re_voice_db': {f"{h['at']:.2f}": round(m400(hitbus + fx + bed, h['at']) - VREF, 1) for h in snd.get('hits', [])},
            'music': meta_mus, 'longest_quiet_s': round(max(runs) * 0.01, 2)}
    json.dump(meta, open(os.path.join(build, 'sound_meta.json'), 'w'), indent=1)
    print('sound:', json.dumps(meta))


if __name__ == '__main__': main()
