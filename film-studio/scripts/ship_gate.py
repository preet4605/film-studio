#!/usr/bin/env python3
"""ship_gate.py: the one gate every reel passes before hosting or POSTING.md. Exit 1 on any FAIL, with the reason.

  tools/ship_gate.sh films/<name>/ship.json [--push] [--skip-whisper]

ship.json (all paths absolute or relative to the json):
  {"slug": "bore-reel-v2c", "kind": "original"|"remake", "light": "night"|"day", "video": "out/reel.mp4",
   "script": "script.txt", "timeline": "timeline.json", "posting": "POSTING.md",
   "pace_band": [2.9, 3.6], "key_words": ["बोरिंग"], "variety": {"subgenre": "tech/app horror", "format": "storyteller", "ending": "instruction"},
   "reel_gate": ["--night", "--max", "90", "--voice", "out/voice.wav", "--sfx", "out/sfx.wav", "--threat", "0-3.6", "--cover", "c.jpg", "--cover-t", "3.6", "--gates", "GATES.md"],
   "cover": "out/cover.jpg", "cover_t": 3.6, "twist_t": 58.0, "cover_text_y": [560, 700], "cover_no_twist": "what the cover shows and why it gives nothing away",
   "review": ["contact-sheet.png", "frames/"], "listen_log": "listen.md",
   "src_dir": ".", "assets_used": ["aashu", "aashu-bedroom-night"],
   "source_audio": "creator.m4a" (remake only), "creator_audio": ["voice/chalisa_love.wav"] (audio that is not ours: must never be in the library)}

Checks (each prints PASS/FAIL/WARN with the measured reason):
 1 script   banned slop words; "इस <place> में" only on DAY; variety vs the last 3 shipped (references/variety.json); 2-4 voice cues
 2 voice    Whisper large-v3-turbo on the delivered audio vs the script, per line; key words heard; pace in band; remake audio byte-identical
 3 sync     every caption starts within 0.15 s of its heard first word; shot cuts land on the line map (caption/scene/beat edges)
 4 picture  reel_gate.py: luma band, threat windows seen, black cap, no frozen frame > 1 s, camera speed; plus depth-parallax share
 5 sound    reel_gate.py: -17 LUFS, -1.5 dBTP, bed under voice, hits, dead air; an earshot listen log newer than the video
 6 cover    frame from the first 20%; before the twist; text inside y 420-1500; a written no-twist note
 7 caption  1-8 words, exactly 3 hashtags (POSTING.md)
 8 review   contact sheet and per-line frames exist and are newer than the video
 9 library  every reel source file and own sound is in assets/INDEX.json with a thumb (auto-registers what is missing), assets_used exist;
            then syncs the durable copy (and with --push commits and pushes the library)
10 rights   no creator/remake audio and no keys in the library; POSTING.md complete
"""
import argparse, glob, hashlib, json, os, re, shutil, subprocess, sys, time, unicodedata
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DURABLE = '/mnt/project-files/film-studio'
R = []
def res(group, ok, name, detail, warn=False):
    R.append((group, 'PASS' if ok else ('WARN' if warn else 'FAIL'), name, detail))
def sh(*a, **k): return subprocess.run(list(a), capture_output=True, text=True, **k)
def md5(p):
    h = hashlib.md5()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()
def norm(s):
    s = unicodedata.normalize('NFC', s.lower()); s = re.sub(r'[़ँंः]', '', s); return s

BANNED = ['अजीब सी आवाज', 'रहस्यमयी', 'खौफनाक', 'डरावना माहौल', 'सन्नाटा छा गया', 'रूह कांप गई', 'रूह काप गई', 'खून जम गया', 'दिल धक-धक', 'कुछ तो गड़बड़ थी',
          'कुछ तो गडबड थी', 'तभी कुछ ऐसा हुआ', 'होश उड़ गए', 'होश उड गए', 'क्या आप जानते हैं', 'कहानी यहीं खत्म नहीं होती', 'एक अजीब एहसास', 'अधेरा ही अधेरा',
          'कमेंट करो', 'ajeeb si awaaz', 'rahasyamayi', 'khaufnaak', 'daravna mahaul', 'sannata chha gaya', 'rooh kaanp gayi', 'khoon jam gaya',
          'kuch toh gadbad thi', 'tabhi kuch aisa hua', 'kya aap jaante hain', 'kahani yahin khatam nahi hoti', 'comment karo', '—']
CUES = ['धीमी आवाज', 'धीरे से', 'कापती आवाज', 'फुसफुसा', 'जोर से', 'चीख', 'रोते हुए', 'हसते हुए', 'धीमे', 'भारी आवाज', 'कांपती आवाज']

def script_lines(path):
    out = []
    for ln in open(path, encoding='utf-8'):
        ln = ln.strip()
        if not ln or ln.startswith('#') or ln.startswith('['): continue
        parts = [p.strip() for p in ln.split('|')]
        out.append(parts[-1] if len(parts) >= 3 else ln)
    return out

def check_script(c, P):
    lines = script_lines(P(c['script'])); text = norm(' '.join(lines))
    hits = [b for b in BANNED if norm(b) in text]
    n_achanak = text.count(norm('अचानक'))
    res('1 script', not hits and n_achanak <= 1, 'anti-slop', ('banned: ' + ', '.join(hits) if hits else 'none of the BIBLE section 3 list') + f'; अचानक x{n_achanak} (max 1)')
    first = norm(lines[0]) if lines else ''
    is_place = bool(re.match(r'^इस \S+ (में|मे)', first))
    res('1 script', not (is_place and c['light'] != 'day'), '"इस <place> में" only on DAY', f'first line: {lines[0][:50] if lines else ""} ({c["light"]})')
    # Delivery cues (BIBLE 7 + 24). Spoken cues are written into the narration ("धीमी आवाज़ में...", spellings that normalise
    # alike count once): at most 4, or they read as a tic. Marked deliveries are (...) notes on a line: LOW (4-6 asked, up to 8
    # with dialogue lines) and at most 2 WHISPER. Dec 16: the old row counted spoken only (the marks term had slipped into a
    # comment), then marks and spoken together against 2-6, which a script that follows BIBLE 24 can never pass.
    marks = re.findall(r'\(([^)]*)\)', open(P(c['script']), encoding='utf-8').read())
    spoken = sum(text.count(k) for k in dict.fromkeys(norm(k) for k in CUES))
    low = sum(1 for mk in marks if re.search(r'\b(low|slow)\b', mk, re.I)); wh = sum(1 for mk in marks if re.search(r'\bwhisper', mk, re.I))
    if c['kind'] == 'remake': res('1 script', True, 'voice cues', 'remake: creator audio, not scored')
    else: res('1 script', spoken <= 4 and low <= 8 and wh <= 2 and spoken + low + wh >= 2, 'voice cues (spoken <= 4, LOW <= 8, WHISPER <= 2)',
              f'{spoken} spoken, {low} LOW, {wh} WHISPER marks')
    vf = os.path.join(ROOT, 'references', 'variety.json'); v = c.get('variety')
    if c['kind'] == 'remake': res('1 script', True, 'variety', 'remake: story is the creator\'s'); return
    if not v: res('1 script', False, 'variety vs last 3', 'ship.json has no "variety" {subgenre, format, ending}'); return
    allr = json.load(open(vf)) if os.path.exists(vf) else []
    own = [i for i, r in enumerate(allr) if r.get('slug') == c['slug']]
    recent = allr[:own[0]][-3:] if own else allr[-3:]  # a rebuild is checked against what came before the reel it rebuilds
    clash = [f"{r['slug']}:{k}" for r in recent for k in ('subgenre', 'format', 'ending') if norm(str(r.get(k, ''))) == norm(str(v.get(k, '')))]
    res('1 script', not clash, 'variety vs last 3', ('same as ' + ', '.join(clash) if clash else f'differs from {[r["slug"] for r in recent] or "nothing recorded yet"}') + ' (references/variety.json)')

def extract_audio(video, out):
    if os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime(video): return out
    sh('ffmpeg', '-y', '-v', 'error', '-i', video, '-vn', '-ac', '1', '-ar', '16000', out); return out

KEY_HEARD_AS = {}  # filled from ship.json "key_heard_as": {"छत": ["छट"]}
def heard_as(kw, got):
    """A key word Whisper spells another way even from a clean reference voice (Dec 16: Edge Madhur's correct छत is heard छट
    too). Only spellings proven that way belong in ship.json "key_heard_as"; a real mispronunciation is re-voiced, never listed."""
    return bool(got) and wn(got) in {wn(x) for x in KEY_HEARD_AS.get(kw, [])}

_HI_N = {0: 'शून्य', 1: 'एक', 2: 'दो', 3: 'तीन', 4: 'चार', 5: 'पाँच', 6: 'छह', 7: 'सात', 8: 'आठ', 9: 'नौ', 10: 'दस', 11: 'ग्यारह', 12: 'बारह', 13: 'तेरह',
         14: 'चौदह', 15: 'पंद्रह', 16: 'सोलह', 17: 'सत्रह', 18: 'अठारह', 19: 'उन्नीस', 20: 'बीस', 25: 'पच्चीस', 30: 'तीस', 40: 'चालीस', 50: 'पचास',
         60: 'साठ', 70: 'सत्तर', 80: 'अस्सी', 90: 'नब्बे'}


def _hi_words(n):
    """Hindi words for the numbers a narrator says (0-20, round tens, N hundred/thousand/lakh + those); None if not covered."""
    if n in _HI_N: return [_HI_N[n]]
    for base, w in ((100000, 'लाख'), (1000, 'हज़ार'), (100, 'सौ')):
        if n >= base:
            q, r = divmod(n, base); hq = _hi_words(q); hr = _hi_words(r) if r else []
            return None if hq is None or hr is None else hq + [w] + hr
    return None


def expand_nums(heard):
    """Dec 16: Whisper writes a spoken number as digits ('पाँच सौ रुपये' -> '500 रुपे'), which aligned 0/3 words and failed the timeline.
    Split each digit token into its Hindi words, sharing the token's time evenly."""
    out = []
    for w, s, e in heard:
        d = re.sub(r'[,.।]', '', w)
        hw = _hi_words(int(d)) if d.isdigit() and len(d) < 7 else None
        if not hw: out.append([w, s, e]); continue
        step = (e - s) / len(hw)
        out += [[x, round(s + i * step, 3), round(s + (i + 1) * step, 3)] for i, x in enumerate(hw)]
    return out


def heard_words(wav, cache, skip):
    if os.path.exists(cache) and os.path.getmtime(cache) > os.path.getmtime(wav): return expand_nums(json.load(open(cache)))
    if skip: return None
    os.environ.setdefault('HF_HUB_OFFLINE', '1')
    import soundfile as sf, torch
    from transformers import pipeline
    global _ASR  # one Whisper per process: re-hearing single lines used to load a fresh model each time and ran the container out of memory
    if globals().get('_ASR') is None: _ASR = pipeline('automatic-speech-recognition', model='openai/whisper-large-v3-turbo', dtype=torch.float32, device='cpu')
    p = _ASR
    x, sr = sf.read(wav); x = x.astype('float32'); heard = []; W, O = 8.0, 1.0; t0 = 0.0; dur = len(x) / sr
    while t0 < dur:
        a, b = max(0, t0 - O), min(dur, t0 + W + O)
        with torch.inference_mode():  # no autograd buffers; cap tokens so a looping window can't grow without bound
            r = p({'raw': x[int(a * sr):int(b * sr)], 'sampling_rate': sr}, return_timestamps='word', generate_kwargs={'language': 'hi', 'task': 'transcribe', 'max_new_tokens': 200})
        if os.environ.get('HEARD_DEBUG'): print(f'heard {a:.1f}-{b:.1f}: {len(r["chunks"])} words', flush=True)
        for ch in r['chunks']:
            s, e = ch['timestamp']; s = a + (s or 0); e = a + (e if e is not None else (s - a) + 0.3)
            if t0 <= s < t0 + W or (t0 + W >= dur and s >= t0): heard.append([ch['text'].strip(), round(s, 3), round(e, 3)])
        t0 += W
    json.dump(heard, open(cache, 'w'), ensure_ascii=False); return expand_nums(heard)

def wn(w): return norm(re.sub(r'[*।,.!?…"“”‘’\'\-—:;()]', '', w)).replace('ॉ', 'ा').strip()

def align(script_words, heard):
    import difflib
    sn = [wn(w) for w in script_words]; hn = [wn(h[0]) for h in heard]
    sm = difflib.SequenceMatcher(None, sn, hn, autojunk=False); m = {}
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == 'equal':
            for k in range(i2 - i1): m[i1 + k] = (j1 + k, 1.0)
        elif op == 'replace':
            for k in range(min(i2 - i1, j2 - j1)):
                r = difflib.SequenceMatcher(None, sn[i1 + k], hn[j1 + k]).ratio()
                if r >= 0.5: m[i1 + k] = (j1 + k, r)
    return m

def energy_onset(wav):
    import soundfile as sf, scipy.signal as ss
    x, sr = sf.read(wav); b, a = ss.butter(4, [300 / (sr / 2), 3000 / (sr / 2)], 'band'); y = ss.filtfilt(b, a, x)
    hop = int(sr * 0.01); e = np.sqrt(np.convolve(y ** 2, np.ones(hop * 3) / (hop * 3), 'same')[::hop]); return 20 * np.log10(e + 1e-9)

def refine(ed, s0, s_end):
    # Whisper stretches a word's start back over the silence before it, so search the whole heard span, and never call
    # anything quieter than 30 dB under the voice's speech level an onset (a breath tail or noise in a pause is not the word)
    i0, i1 = int(max(0, s0 - 0.05) * 100), int(max(s0 + 1.2, s_end) * 100); seg = ed[i0:i1]
    if len(seg) < 3: return s0
    lo = np.percentile(seg, 10); hi = np.percentile(ed[i0:i1 + 100], 90); thr = max(lo + 0.5 * (hi - lo), np.percentile(ed, 90) - 30)
    k = int(np.argmax(seg > thr)) if (seg > thr).any() else 0
    # Dec 16: a stretched span (Whisper gave वो 51.06-52.58 over a 0.9 s pause) can open on the previous word's tail. If the
    # span starts loud and then goes quiet for >= 0.15 s, that was the tail: the word starts at the next rise.
    if k == 0 and s_end - s0 > 0.7:
        loud = seg > thr; q = int(np.argmax(~loud)) if (~loud).any() else len(seg)
        r = q + int(np.argmax(loud[q:])) if loud[q:].any() else len(seg)
        if q < len(seg) and r < len(seg) and r - q >= 15: k = r
    return min((i0 + k) / 100, s_end - 0.2)

def caption_onsets(caps, heard, ed):
    """Where each caption's first word is heard (None when none of its words were). One measure for the gate and for
    timeline.py, which writes caption starts from it (Dec 16: the two used different windows and disagreed by 0.5-1.5 s)."""
    cw = [(ci, w) for ci, cp in enumerate(caps) for w in (cp.get('text_dev') or cp.get('text', '')).split() if wn(w)]
    m2 = align([w for _, w in cw], heard); out = []
    for ci, cp in enumerate(caps):
        ks = [k for k, (cj, _) in enumerate(cw) if cj == ci]; got = sorted(m2[k][0] for k in ks if k in m2)
        if not got: out.append(None); continue
        while len(got) > 1 and heard[got[1]][1] - min(heard[got[0]][2], heard[got[0]][1] + 0.6) > 0.8: got = got[1:]
        first_k = min(k for k in ks if k in m2 and m2[k][0] == got[0]) if any(k in m2 and m2[k][0] == got[0] for k in ks) else ks[0]
        i0 = ks.index(first_k); hs = heard[got[0]][1] - 0.3 * i0
        # the caption's first words were heard but spelled differently (नींद -> मींद): take the start of the unmatched heard
        # words just before, when they run straight into the first matched one and no other caption claims them
        if i0:
            used = {v[0] for v in m2.values()}; j = got[0]
            while j > 0 and got[0] - j < i0 and (j - 1) not in used and heard[j][1] - heard[j - 1][2] < 0.4: j -= 1
            if j < got[0]: hs = heard[j][1]
        out.append(refine(ed, hs, heard[max(got)][2]))
    return out

def stem_offset(stem, mix):
    # where the voice stem sits in the mix, by cross-correlating band-passed envelopes (10 ms hop, +/- 1 s), refined to 1 ms
    import soundfile as sf, scipy.signal as ss
    x, sr = sf.read(stem); y, _ = sf.read(mix); n = min(len(x), len(y)); x, y = x[:n], y[:n]
    b, a = ss.butter(4, [300 / (sr / 2), 3000 / (sr / 2)], 'band'); x, y = ss.filtfilt(b, a, x), ss.filtfilt(b, a, y)
    # Full FFT cross-correlation over +/- 1 s at every sample. (A 10 ms coarse grid on raw band-passed waveforms aliased on
    # voices near 100 Hz f0, whose period is ~10 ms: Dhund FM v4 read -0.080 s for a true 2 ms limiter delay, Dec 12.)
    L = sr; xs = x[L:n - L]; cc = ss.correlate(y, xs, mode='valid', method='fft')  # cc[k] = dot(xs, y[k:k+len(xs)]), lag = k - L
    return (int(np.argmax(cc)) - L) / sr

def check_voice_sync(c, P, a, work, stage='full'):
    vs = P(c['voice_stem']) if c.get('voice_stem') and c['kind'] != 'remake' else None
    if stage == 'voice':  # before any picture: the voice take alone, so a bad line is re-voiced before 4 minutes of render
        if not vs or not os.path.exists(vs):
            res('2 voice', False, 'voice stem', 'stage voice needs "voice_stem" in the config'); return 0
        video = vs; wav = extract_audio(vs, os.path.join(work, 'gate_voice16.wav'))
    else:
        video = P(c['video']); wav = extract_audio(video, os.path.join(work, 'gate_audio.wav'))
    dur = float(sh('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video).stdout)
    if c['kind'] == 'remake' and c.get('source_audio') and stage != 'voice':
        def adts(p): return hashlib.md5(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-vn', '-c', 'copy', '-f', 'adts', '-'], capture_output=True).stdout).hexdigest()
        s, d = adts(P(c['source_audio'])), adts(video)
        res('2 voice', s == d, 'remake audio byte-identical', f'source {s[:12]} vs reel {d[:12]}')
    tl = json.load(open(P(c['timeline']))) if c.get('timeline') else {}
    caps = tl.get('captions') or [{'start_s': l['start_s'], 'end_s': l['end_s'], 'text_dev': l['text'], 'line_id': l['id']} for l in tl.get('lines', [])]
    hcache = os.path.join(work, 'gate_voice_heard.json' if stage == 'voice' else 'gate_heard.json')
    if stage == 'voice' and c.get('timeline'):  # Dec 16: timeline.py has just heard this same stem; reuse its transcript instead of 5 more minutes of Whisper
        tdir = os.path.dirname(P(c['timeline'])); t16, th = os.path.join(tdir, 'voice16.wav'), os.path.join(tdir, 'voice_heard.json')
        if os.path.exists(t16) and os.path.exists(th) and os.path.getmtime(th) >= os.path.getmtime(t16) and not (os.path.exists(hcache) and os.path.getmtime(hcache) > os.path.getmtime(wav)):
            import soundfile as _sf, numpy as _np
            x1, _ = _sf.read(wav); x2, _ = _sf.read(t16)
            if len(x1) == len(x2) and _np.allclose(x1, x2, atol=1e-4):
                shutil.copyfile(th, hcache); os.utime(hcache)
                R.append(('2 voice', 'NOTE', 'transcript', 'reused timeline.py\'s Whisper pass on the same stem'))
    heard = heard_words(wav, hcache, a.skip_whisper)
    if heard is None:
        res('2 voice', False, 'whisper transcript', 'skipped (--skip-whisper and no cached transcript): run without it'); res('3 sync', False, 'captions vs heard', 'needs the transcript'); return dur
    # per line: words heard
    # Dec 16 (Nimbu l41): Whisper hears a hyphenated word as two words ('नींबू-मिर्ची' -> 'नीम्बु मिर्ची'); split script words and key
    # words on hyphens so each part is matched on its own. key_heard_as entries then name the part ('नींबू': [...]).
    lines = tl.get('lines', []); sw = [(li, w) for li, l in enumerate(lines) for w in re.split(r'[\s\-]+', l['text']) if wn(w)]
    KW = [p for k in c.get('key_words', []) for p in re.split(r'[\s\-]+', k) if wn(p)]
    m = align([w for _, w in sw], heard); bad = []; keymiss = []
    for li, l in enumerate(lines):
        ks = [k for k, (lj, _) in enumerate(sw) if lj == li]; got = sum(1 for k in ks if k in m)
        frac = got / max(1, len(ks)); alone = None
        kmiss = any(wn(kw) and wn(kw) in wn(sw[k][1]) and (k not in m or m[k][1] < 0.8) and not heard_as(kw, heard[m[k][0]][0] if k in m else '') for k in ks for kw in KW)
        if (frac < 0.6 or kmiss) and l.get('end_s', 0) - l.get('start_s', 0) > 0.2:  # Whisper drops short repeated shouts/echoes (and a key word at a line's edge) in the long pass: hear the line's own span alone
            import soundfile as _sf
            x, sr = _sf.read(wav); a0, b0 = max(0, l['start_s'] - 0.15), l['end_s'] + 0.25
            clip = os.path.join(work, f"gate_line_{l['id']}{'_v' if stage == 'voice' else ''}.wav"); _sf.write(clip, x[int(a0 * sr):int(b0 * sr)], sr)
            h2 = heard_words(clip, clip + '.json', a.skip_whisper) or []; m2 = align([sw[k][1] for k in ks], h2); got2 = len(m2)
            if got2 / max(1, len(ks)) >= 0.6 and got2 >= got:
                R.append(('2 voice', 'NOTE', f"line {l['id']} heard alone", f"{got}/{len(ks)} in the long pass, {got2}/{len(ks)} when its own span is heard alone: {' '.join(h[0] for h in h2)[:60]}")); got, frac = got2, got2 / max(1, len(ks)); alone = (m2, h2)
        if frac < 0.6: bad.append(f"{l['id']} {got}/{len(ks)}")
        for j, k in enumerate(ks):
            w = wn(sw[k][1]); mm, hh, kk = (alone[0], alone[1], j) if alone else (m, heard, k)  # a line heard alone is judged on that hearing
            for kw in KW:
                if wn(kw) and wn(kw) in w and (kk not in mm or mm[kk][1] < 0.8) and not heard_as(kw, hh[mm[kk][0]][0] if kk in mm else ''):
                    keymiss.append(f"{l['id']}: '{sw[k][1]}' heard '{hh[mm[kk][0]][0] if kk in mm else '-'}'")
        mis = [f"{sw[k][1]}->{heard[m[k][0]][0]}" for k in ks if k in m and m[k][1] < 1.0 and len(wn(sw[k][1])) > 2]
        if mis: R.append(('2 voice', 'NOTE', f"line {l['id']} near-miss words", ', '.join(mis[:6])))
    res('2 voice', not bad, 'every line heard (Whisper turbo)', f'{len(lines) - len(bad)}/{len(lines)} lines >= 60% of words heard' + (f'; low: {", ".join(bad)}' if bad else ''))
    if c.get('key_words'): res('2 voice', not keymiss, 'key words heard', '; '.join(keymiss) if keymiss else f'{c["key_words"]} heard every time')
    if c['kind'] != 'remake' and lines:
        nw = len(sw); lo, hi = c.get('pace_band', [2.9, 3.6]); inside = 0.0
        for li in range(len(lines)):
            hk = [m[k][0] for k, (lj, _) in enumerate(sw) if lj == li and k in m]
            if hk: inside += heard[max(hk)][2] - heard[min(hk)][1]
        span = (heard[-1][2] - heard[0][1]) if heard else dur
        wps = nw / max(1, inside); res('2 voice', lo <= wps <= hi, 'pace inside lines', f'{wps:.2f} words/s inside lines ({inside:.1f} s of speech; {nw / max(1, span):.2f} over the whole span {span:.1f} s incl. pauses and silent beats; band {lo}-{hi}, originals 1.3x = 3.25)', warn=c.get('pace_warn_only', False))
    # captions vs heard first word. On an original with its voice stem, measure on the stem: Whisper and the onset finder
    # are pulled off the words by the bed and hits in the mix (a scrape or whoosh before a line reads as its onset).
    # First prove the stem sits in the mix where the captions think it does (cross-correlation offset).
    if stage == 'voice': sync_src = 'voice stem'
    elif vs and os.path.exists(vs):
        swav = extract_audio(vs, os.path.join(work, 'gate_voice16.wav')); off = stem_offset(swav, wav)
        res('3 sync', abs(off) <= 0.04, 'voice stem sits in the mix', f'offset {off:+.3f} s (max 0.04)')
        heard = [[h[0], round(h[1] + off, 3), round(h[2] + off, 3)] for h in heard_words(swav, os.path.join(work, 'gate_voice_heard.json'), a.skip_whisper) or []]
        wav = swav; sync_src = 'voice stem'
    else: sync_src = 'mix'
    ed = energy_onset(wav)
    drifts = [(cp['start_s'] - hs, cp['start_s'], (cp.get('text') or '')[:30]) for cp, hs in zip(caps, caption_onsets(caps, heard, ed)) if hs is not None]
    over = [d for d in drifts if abs(d[0]) > 0.15]
    med = float(np.median([abs(d[0]) for d in drifts])) if drifts else 0
    res('3 sync', drifts and len(over) <= max(1, len(drifts) // 20), 'captions start on the heard word (<= 0.15 s)',
        f'measured on the {sync_src}; {len(drifts)} captions, median drift {med:.2f} s, {len(over)} over 0.15 s' + (': ' + '; '.join(f'{d[1]:.1f}s {d[0]:+.2f}' for d in sorted(over, key=lambda d: -abs(d[0]))[:6]) if over else ''))
    # cuts on the line map
    p = subprocess.run(['ffmpeg', '-v', 'info', '-i', video, '-vf', "select='gt(scene,0.32)',showinfo", '-f', 'null', '-'], capture_output=True, text=True)
    cuts = [float(x) for x in re.findall(r'pts_time:([0-9.]+)', p.stderr)]
    anchors = [x for cp in caps for x in (cp['start_s'], cp['end_s'])] + [s['start_s'] for s in tl.get('scenes', [])] + [b['t_s'] for s in tl.get('scenes', []) for b in s.get('beats', [])] + c.get('cut_anchors', [])
    off = [t for t in cuts if not anchors or min(abs(t - x) for x in anchors) > 0.3]
    res('3 sync', not cuts or len(off) <= 0.2 * len(cuts), 'cuts land on the line map', f'{len(cuts)} cuts, {len(off)} more than 0.3 s from a caption/scene/beat edge' + (': ' + ', '.join(f'{t:.1f}' for t in off[:8]) if off else ''), warn=True)
    return dur

def parallax(video):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-vf', 'fps=5,scale=270:480,format=gray', '-f', 'rawvideo', '-'], capture_output=True)
    f = np.frombuffer(p.stdout, np.uint8).reshape(-1, 480, 270).astype(np.float32)
    def shift(a, b):
        A, B = np.fft.fft2(a - a.mean()), np.fft.fft2(b - b.mean()); r = A * np.conj(B); r /= np.abs(r) + 1e-6
        cc = np.abs(np.fft.ifft2(r)); y, x = np.unravel_index(np.argmax(cc), cc.shape)
        y = y - cc.shape[0] if y > cc.shape[0] // 2 else y; x = x - cc.shape[1] if x > cc.shape[1] // 2 else x; return np.array([x, y], float)
    moving = depth = 0
    for i in range(0, len(f) - 1):
        a, b = f[i], f[i + 1]
        if np.abs(a - b).mean() > 25: continue  # cut
        top, bot = shift(a[40:200], b[40:200]), shift(a[300:460], b[300:460])
        if np.abs(top).max() + np.abs(bot).max() == 0 and np.abs(a - b).mean() < 0.4: continue
        moving += 1; depth += int(np.abs(top - bot).max() >= 1 or (np.abs(a[40:200] - b[40:200]).mean() > 1.3 * np.abs(a[300:460] - b[300:460]).mean() + 0.3) or (np.abs(a[300:460] - b[300:460]).mean() > 1.3 * np.abs(a[40:200] - b[40:200]).mean() + 0.3))
    return depth, moving

def check_reel_gate(c, P, dur, stage='full'):
    args = [P(x) if isinstance(x, str) and ('/' in x or x.endswith(('.wav', '.jpg', '.md', '.mp4'))) and not x.startswith('-') else str(x) for x in c.get('reel_gate', [])]
    if c['kind'] == 'remake' and '--remake' not in args: args.append('--remake')
    video = picture_file(c, P) if stage == 'picture' else P(c['video'])
    if stage == 'picture': args.append('--only=picture')
    p = sh(sys.executable, os.path.join(ROOT, 'scripts', 'reel_gate.py'), '--video', video, *args, cwd=P('.'))
    for ln in p.stdout.splitlines():
        m = re.match(r'\s*(PASS|FAIL|WARN)\s+(.+?)\s{2,}(.*)', ln)
        if not m: continue
        st, name, det = m.groups(); g = '5 sound' if re.search(r'loud|peak|range|hit|bed|dead|stem', name) else ('6 cover' if 'cover' in name else ('8 review' if 'GATES' in name or 'manual' in name else '4 picture'))
        R.append((g, st, name, det))
    if not any(r[0] == '4 picture' for r in R): res('4 picture', False, 'reel_gate.py', (p.stdout + p.stderr)[-300:])
    if stage == 'sound': return
    d, mv = parallax(video)
    if stage == 'picture':
        res('4 picture', mv and d / mv >= 0.4, 'fake-3D parallax', f'{100 * d / max(1, mv):.0f}% of moving frame pairs (need >= 40%)'); per_shot(c, P, video); check_chars(c, P)
        check_sharp(c, P, video, os.path.join(os.path.dirname(P(c['timeline'])), '.gate')); return
    res('4 picture', mv and d / mv >= 0.4, 'fake-3D parallax', f'depth motion (top and bottom of frame move differently) in {d}/{mv} moving frame pairs = {100 * d / max(1, mv):.0f}% (need >= 40%)')
    ll = c.get('listen_log'); ok = ll and os.path.exists(P(ll)) and os.path.getmtime(P(ll)) >= os.path.getmtime(P(c['video'])) - 60
    res('5 sound', bool(ok), 'earshot listen pass logged', f'{ll} newer than the video' if ok else f'no listen log newer than the video ({ll or "none given"}): run the earshot listen pass and write what was heard')

SHARP_REF = '/mnt/project-files/films/reel-DgaQArjNn8U/shamshan-raakh-v5.mp4'  # posted, known-good picture (Dec 13)

def check_sharp(c, P, video, work):
    # Love, Dec 16: "Make sure the videos you generating doesn't feel blurr, pixelated". Per shot: Laplacian sharpness against the
    # reference reel, 8x8 blockiness and dark-gradient banding (scripts/sharp_check.py). A failing shot: fix it and re-render only it.
    os.makedirs(work, exist_ok=True); spec_p = os.path.join(os.path.dirname(P(c['timeline'])), 'spec.json'); ref = c.get('sharp_ref', SHARP_REF)
    cmd = [sys.executable, os.path.join(ROOT, 'scripts', 'sharp_check.py'), video, '--json', os.path.join(work, 'sharp.json')]
    if os.path.exists(spec_p): cmd += ['--spec', spec_p]
    if ref and os.path.exists(P(ref)): cmd += ['--ref', P(ref)]
    p = sh(*cmd); last = [l for l in p.stdout.splitlines() if l.startswith('SHARP CHECK')]
    try: J = json.load(open(os.path.join(work, 'sharp.json')))
    except Exception: return res('4 picture', False, 'sharp, not blocky, not banded', (p.stdout + p.stderr)[-300:])
    S = J['shots']; lo = min(S, key=lambda r: r['sharp']); bk = max(S, key=lambda r: r['block']); bd = max(S, key=lambda r: r['band'])
    det = (f"{len(S)} shots; softest {lo['shot']} {lo['sharp']:.0f} (ref median {J['ref_sharp']:.0f}); " if J.get('ref_sharp') else f"{len(S)} shots, no reference reel; softest {lo['shot']} {lo['sharp']:.0f}; ") + \
          f"worst block {bk['shot']} {bk['block']:.2f} (max 1.25); worst band {bd['shot']} {bd['band']:.2f} (max 0.45)"
    bad = [r['shot'] for r in S if r['fail']]
    res('4 picture', bool(last) and 'PASS' in last[0], 'sharp, not blocky, not banded', det if not bad else det + f'; FAIL {bad}: fix and re-render only those shots')

def picture_file(c, P):
    return P(c.get('picture') or os.path.join(os.path.dirname(P(c['timeline'])), 'picture.mp4'))

def per_shot(c, P, video):
    # which shots to re-render: each shot's median luma and black % on the picture; a threat window that fails names its shots
    spec_p = os.path.join(os.path.dirname(P(c['timeline'])), 'spec.json')
    if not os.path.exists(spec_p): return
    S = json.load(open(spec_p)); ts = [s['t0'] for s in S['shots']] + [S['duration']]
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-vf', 'fps=10,scale=135:240,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
    F = np.frombuffer(raw, np.uint8).reshape(-1, 240, 135); med = np.median(F.reshape(len(F), -1), 1); blk = (F < 16).reshape(len(F), -1).mean(1) * 100
    rg = c.get('reel_gate', []); thr = []
    for i, x in enumerate(rg):
        if x == '--threat': thr = [tuple(map(float, w.split('-'))) for w in rg[i + 1].split(',') if w]
    lo, hi = 40, 55; bad = []; rows = []; bright = []; horror = c.get('genre', 'horror') == 'horror'; ex = c.get('luma_exempt', {})
    for i, s in enumerate(S['shots']):
        a_, b_ = int(ts[i] * 10), max(int(ts[i] * 10) + 1, int(ts[i + 1] * 10)); mm, bb = float(np.median(med[a_:b_])), float(np.median(blk[a_:b_]))
        hot = any(w0 < ts[i + 1] and w1 > ts[i] for w0, w1 in thr)
        if hot and (c.get('light') == 'night' or horror) and not (lo <= mm <= hi + 4 and bb <= 25): bad.append(s['id'])
        # Love, Dec 16: "if video is horror then use dark not light". Every horror shot, threat or not, lands at median <= 60
        # (Neend ka jhatka's shots that read right: 26-58). Over it = a room lit like daytime. luma_exempt {Sx: reason} for a flash.
        if horror and mm > 60 and s['id'] not in ex and 'black' not in str((s.get('light') or {}).get('source', '')).lower(): bright.append(f"{s['id']} {mm:.0f}")
        rows.append(f"{s['id']} {mm:.0f}/{bb:.0f}%" + ('*' if hot else ''))
    R.append(('4 picture', 'NOTE', 'per shot luma/black (* = threat)', ', '.join(rows)))
    res('4 picture', not bad, 'threat shots seen (per shot)', 'all threat shots inside luma 40-59, black <= 25%' if not bad else
        f'fix light on {bad}, then re-render only those: node engine/plan/render.mjs <build> --only {",".join(bad)}')
    if horror: res('4 picture', not bright, 'horror is dark (every shot <= 60)', 'every shot at median luma <= 60' if not bright else
        f'too bright for horror: {", ".join(bright)}. Darken their light presets, re-render only those: render.mjs <build> --only {",".join(b.split()[0] for b in bright)}')

def check_chars(c, P):
    # Love, Dec 16: "many places characters body is Missing". render.mjs --chars draws 3 frames per shot with kit/chars.mjs
    # logging lone heads, lone hands (no arm), bodies ending mid-frame and people vanishing mid-shot; flags in shots the plan's
    # crops declares are allowed. Then the builder looks at chars_sheet.png and writes characters.md (next to the sheet, or
    # c['characters_review']): one line per shot with people saying what is seen whole. It must be newer than the sheet.
    build = os.path.dirname(P(c['timeline']))
    if not os.path.exists(os.path.join(build, 'spec.json')): return res('4 picture', False, 'characters whole', f'no spec.json in {build}')
    p = sh('node', os.path.join(ROOT, 'engine', 'plan', 'render.mjs'), build, '--chars', cwd=ROOT)
    try: J = json.load(open(os.path.join(build, 'chars.json')))
    except Exception: return res('4 picture', False, 'characters whole', (p.stdout + p.stderr)[-300:])
    und = [r for r in J['shots'] if r['flags'] and not r['declared']]; dec = [r['id'] for r in J['shots'] if r['flags'] and r['declared']]
    res('4 picture', not und, 'characters whole (no floating heads/hands)', ('every person whole' + (f'; declared crops {dec}' if dec else '')) if not und else
        '; '.join(f"{r['id']}: {r['flags'][0]}" for r in und[:5]) + ' -> draw them whole (drawCharacter with legs / drawArm / drawSleeper) or declare the crop in plan crops, re-render only those shots')
    sheet = os.path.join(build, 'chars_sheet.png'); rv = P(c.get('characters_review') or os.path.join(build, 'characters.md'))
    need = [r['id'] for r in J['shots'] if r['people']]
    txt = open(rv, encoding='utf-8').read() if os.path.exists(rv) else ''
    miss = [i for i in need if not re.search(rf'\b{re.escape(i)}\b', txt)]
    fresh = bool(txt) and os.path.getmtime(rv) >= os.path.getmtime(sheet) - 5
    res('8 review', fresh and not miss, 'character sheet looked at', f'{rv} lists all {len(need)} shots with people' if fresh and not miss else
        (f'write {rv} after looking at {sheet}: one line per shot with people' + (f'; missing {miss[:8]}' if miss else '') + ('' if fresh or not txt else '; it is older than the sheet')))

def check_plan(c, P):
    # before rendering: every asset named exists with a thumb, every shot exists in the pack and names its light, cover timing
    check_assets_used(c)
    build = os.path.dirname(P(c['timeline'])); spec_p = os.path.join(build, 'spec.json')
    if not os.path.exists(spec_p): res('3 plan', False, 'spec.json', f'missing in {build}: run build.py --skip picture,sound,cover,review'); return 0
    S = json.load(open(spec_p)); dur = S['duration']
    nolight = [s['id'] for s in S['shots'] if not s.get('light')]
    res('3 plan', not nolight, 'every shot names its light', f'{len(S["shots"])} shots' + (f'; no light: {nolight}' if nolight else ''))
    order = [s['t0'] for s in S['shots']]
    res('3 plan', order == sorted(order) and order[0] <= 0.05 and order[-1] < dur, 'shots in order and inside the reel', f'first {order[0]:.2f} s, last {order[-1]:.2f} s of {dur:.2f} s')
    p = sh('node', os.path.join(ROOT, 'engine', 'plan', 'render.mjs'), build, '--check', cwd=ROOT)
    res('3 plan', p.returncode == 0, 'every shot draws (one frame each)', (p.stdout.strip().splitlines() or [''])[-1][:200] if p.returncode == 0 else (p.stdout + p.stderr).strip()[-300:])
    return dur

def check_cover(c, P, dur, stage='full'):
    ct, tw = c.get('cover_t'), c.get('twist_t')
    res('6 cover', ct is not None and ct <= 0.2 * dur, 'cover frame from the first 20%', f'{ct} s of {dur:.1f} s = {100 * (ct or 0) / dur:.0f}%')
    res('6 cover', ct is not None and tw is not None and ct < tw, 'cover before the twist', f'cover {ct} s, twist {tw} s')
    if stage == 'plan': return
    ys = c.get('cover_text_y', [])
    if c.get('cover') and os.path.exists(P(c['cover'])):  # measure the caption block: bright white + key yellow rows
        from PIL import Image
        im = np.asarray(Image.open(P(c['cover'])).convert('RGB').resize((1080, 1920))).astype(int); r_, g_, b_ = im[..., 0], im[..., 1], im[..., 2]
        m = ((r_ > 220) & (g_ > 170) & (b_ < 110)) | ((r_ > 240) & (g_ > 240) & (b_ > 240)); rows = np.where(m.sum(1) > 25)[0]
        if len(rows): ys = [int(rows.min()), int(rows.max())]
    res('6 cover', bool(ys) and min(ys) >= 410 and max(ys) <= 1510, 'cover text inside y 420-1500', f'text rows y {ys} (measured on the cover; 10 px tolerance)')
    res('6 cover', bool(c.get('cover_no_twist', '').strip()) and os.path.exists(P(c.get('cover', '') or '/nonexistent')), 'no twist object (manual tick)', c.get('cover_no_twist', 'missing: write what the cover shows and why it gives nothing away'))

def check_caption(c, P):
    t = open(P(c['posting']), encoding='utf-8').read() if c.get('posting') and os.path.exists(P(c['posting'])) else ''
    cap = re.search(r'^Caption:\s*(.+)$', t, re.M); tags = re.search(r'^Hashtags:\s*(.+)$', t, re.M)
    words = [w for w in re.sub(r'[^\w\s\']', ' ', cap.group(1)).split()] if cap else []
    res('7 caption', cap and 1 <= len(words) <= 8, 'caption 1-8 words', f'"{cap.group(1).strip() if cap else "none"}" = {len(words)} words')
    n = len(re.findall(r'#\w+', tags.group(1))) if tags else 0
    res('7 caption', n == 3, 'exactly 3 hashtags', tags.group(1).strip() if tags else 'no Hashtags: line')
    return t

def check_review(c, P):
    v = os.path.getmtime(P(c['video'])); need = c.get('review', [])
    bad = [r for r in need if not os.path.exists(P(r)) or os.path.getmtime(P(r)) < v - 60]
    res('8 review', need and not bad, 'contact sheet + per-line frames looked at', f'{len(need) - len(bad)}/{len(need)} present and newer than the video' + (f'; stale or missing: {bad}' if bad else ''))

def index(): return json.load(open(os.path.join(ROOT, 'assets', 'INDEX.json')))

def mirror(src, dst, skip=('node_modules',)):
    """Copy new or changed files src -> dst and delete files gone from src (no rsync in this container)."""
    n_cp = n_rm = 0; keep = set()
    for d, dirs, fs in os.walk(src):
        dirs[:] = [x for x in dirs if x not in skip]
        for f in fs:
            s = os.path.join(d, f); rel = os.path.relpath(s, src); t = os.path.join(dst, rel); keep.add(rel)
            if not os.path.exists(t) or os.path.getsize(t) != os.path.getsize(s) or os.path.getmtime(t) < os.path.getmtime(s) - 1:
                os.makedirs(os.path.dirname(t), exist_ok=True); shutil.copy2(s, t); n_cp += 1
    for d, dirs, fs in os.walk(dst):
        dirs[:] = [x for x in dirs if x not in skip]
        for f in fs:
            t = os.path.join(d, f)
            if os.path.relpath(t, dst) not in keep: os.remove(t); n_rm += 1
    return n_cp, n_rm

def check_assets_used(c):
    names = {x['name']: x for x in index()['assets']}
    miss = [n for n in c.get('assets_used', []) if n not in names or not names[n].get('thumb') or not os.path.exists(os.path.join(ROOT, names[n]['thumb']))]
    res('9 library', not miss, 'assets used are in the library with a thumb', f'{len(c.get("assets_used", []))} named' + (f'; missing: {miss}' if miss else ''))

def check_library(c, P, a):
    d = index(); check_assets_used(c)
    src = P(c.get('src_dir', '.')); creator = {md5(P(x)) for x in c.get('creator_audio', []) if os.path.exists(P(x))}
    have = {}
    for f in glob.glob(os.path.join(ROOT, 'assets', '**', '*'), recursive=True):
        if os.path.isfile(f) and f.endswith(('.mjs', '.py')): have.setdefault(md5(f), f)
    files = [f for f in sorted(glob.glob(os.path.join(src, '*.mjs')) + glob.glob(os.path.join(src, '*.py'))) if os.path.getsize(f) < 2_000_000]
    new = [f for f in files if md5(f) not in have]
    kit = os.path.join(ROOT, 'assets', 'scene', f"{c['slug']}-kit")
    if new:
        os.makedirs(kit, exist_ok=True); fns = []
        for f in new:
            shutil.copy2(f, kit); fns += [f"{os.path.basename(f)}#{n}" for n in re.findall(r'^(?:export )?(?:async )?function (\w+)|^def (\w+)', open(f, encoding='utf-8', errors='ignore').read(), re.M) for n in n if n]
        th = os.path.join(kit, 'thumb.jpg')
        sh('ffmpeg', '-y', '-v', 'error', '-ss', str(c.get('cover_t', 1.0)), '-i', P(c['video']), '-frames:v', '1', '-vf', 'scale=360:640', th)
        e = {'name': f"{c['slug']}-kit", 'type': 'scene', 'tags': ['reel kit', c['light'], c['kind'], c['slug']], 'from': c['slug'], 'path': os.path.relpath(kit, ROOT), 'thumb': os.path.relpath(th, ROOT),
             'variants': [], 'notes': f'Auto-registered by ship_gate {time.strftime("%Y-%m-%d")}: {len(new)} source files. Functions: ' + ', '.join(fns[:80])}
        d['assets'] = [x for x in d['assets'] if x['name'] != e['name']] + [e]; json.dump(d, open(os.path.join(ROOT, 'assets', 'INDEX.json'), 'w'), ensure_ascii=False, indent=1)
    res('9 library', True, 'reel sources and own sound registered', f'{len(files)} source files; {len(files) - len(new)} already in the library' + (f'; auto-registered {len(new)} into {os.path.relpath(kit, ROOT)} ({", ".join(os.path.basename(f) for f in new[:8])})' if new else ''))
    nothumb = [x['name'] for x in index()['assets'] if not x.get('thumb') or not os.path.exists(os.path.join(ROOT, x['thumb']))]
    res('9 library', not nothumb, 'every library entry has a thumb', f'{len(index()["assets"])} entries' + (f'; no thumb: {nothumb[:10]}' if nothumb else ''))
    # durable copy + push
    if os.path.isdir(DURABLE):
        try: n_cp, n_rm = mirror(os.path.join(ROOT, 'assets'), os.path.join(DURABLE, 'assets')); ok, msg = True, f'{DURABLE}/assets ({n_cp} copied, {n_rm} removed)'
        except OSError as e: ok, msg = False, f'{DURABLE}/assets: {e}'
        res('9 library', ok, 'durable copy synced', msg)
    else: res('9 library', False, 'durable copy synced', f'{DURABLE} not mounted')
    if a.push:
        sh('git', '-C', ROOT, 'add', 'assets', 'scripts', 'tools', 'references')
        cm = sh('git', '-C', ROOT, 'commit', '-m', f"library: ship_gate {c['slug']}\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>")
        br = sh('git', '-C', ROOT, 'rev-parse', '--abbrev-ref', 'HEAD').stdout.strip(); pu = sh('git', '-C', ROOT, 'push', '-u', 'origin', br)
        res('9 library', pu.returncode == 0, 'library pushed', f'{br}: ' + ((cm.stdout.splitlines() or ['nothing new'])[0][:80]) + ('' if pu.returncode == 0 else f' | push failed: {pu.stderr[-160:]}'))
    return creator

KEYPAT = re.compile(r'(sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{30,}|xox[bp]-[A-Za-z0-9-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY|(?:api[_-]?key|secret|token)\s*[=:]\s*["\'][A-Za-z0-9_\-]{24,}["\'])', re.I)
def check_rights(c, P, creator, posting):
    lib = os.path.join(ROOT, 'assets'); bad_audio = []; keys = []
    for f in glob.glob(os.path.join(lib, '**', '*'), recursive=True):
        if not os.path.isfile(f) or 'node_modules' in f: continue
        if f.endswith(('.wav', '.mp3', '.m4a', '.aac', '.flac', '.ogg', '.mp4')) and md5(f) in creator: bad_audio.append(os.path.relpath(f, ROOT))
        if f.endswith(('.mjs', '.js', '.py', '.json', '.md', '.sh', '.txt')) and os.path.getsize(f) < 3_000_000 and KEYPAT.search(open(f, encoding='utf-8', errors='ignore').read()): keys.append(os.path.relpath(f, ROOT))
    res('10 rights', not bad_audio, 'no creator/remake audio in the library', f'checked against {len(creator)} creator files' + (f'; FOUND: {bad_audio}' if bad_audio else ''))
    res('10 rights', not keys, 'no keys in the library', 'pattern scan clean' if not keys else f'key-like strings in {keys[:5]} (not printed)')
    need = {'reel URL': r'(?i)reel url:\s*https://', 'cover URL': r'(?i)cover url:\s*https://', 'caption': r'(?m)^Caption:', 'hashtags': r'(?m)^Hashtags:', 'is_ai_generated': r'is_ai_generated'}
    miss = [k for k, p in need.items() if not re.search(p, posting)]
    res('10 rights', not miss, 'POSTING.md complete', 'reel URL, cover URL, caption, hashtags, is_ai_generated' if not miss else f'missing: {miss}')

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('config'); ap.add_argument('--push', action='store_true'); ap.add_argument('--skip-whisper', action='store_true')
    ap.add_argument('--stage', default='full', choices=['script', 'voice', 'plan', 'picture', 'sound', 'full'],
                    help='gate one build step as soon as it exists (script, voice take, plan/spec, picture-only render, mixed sound); full = before hosting')
    a = ap.parse_args(); c = json.load(open(a.config)); base = os.path.dirname(os.path.abspath(a.config))
    KEY_HEARD_AS.update(c.get('key_heard_as', {}))
    P = lambda p: p if os.path.isabs(p) else os.path.normpath(os.path.join(base, p))
    work = os.path.join(base, '.gate'); os.makedirs(work, exist_ok=True)
    t0 = time.time()
    if a.stage != 'full': return stage_main(a, c, P, work, t0)
    check_script(c, P)
    dur = check_voice_sync(c, P, a, work)
    check_reel_gate(c, P, dur)
    check_sharp(c, P, P(c['video']), work)
    per_shot(c, P, P(c['video'])); check_chars(c, P)
    check_cover(c, P, dur)
    posting = check_caption(c, P)
    check_review(c, P)
    creator = check_library(c, P, a)
    check_rights(c, P, creator, posting)
    R.sort(key=lambda r: int(r[0].split()[0]))
    for g, st, n, dt in R: print(f'{st:4}  {g:10}  {n:44}  {dt}')
    fails = [r for r in R if r[1] == 'FAIL']
    out = {'config': os.path.abspath(a.config), 'video': P(c['video']), 'when': time.strftime('%Y-%m-%d %H:%M:%S'), 'seconds': round(time.time() - t0), 'results': R, 'pass': not fails}
    json.dump(out, open(P(c['video']) + '.ship.json', 'w'), ensure_ascii=False, indent=1)
    if not fails and c.get('variety'):  # the next script's variety check reads this
        vf = os.path.join(ROOT, 'references', 'variety.json'); os.makedirs(os.path.dirname(vf), exist_ok=True)
        rec = json.load(open(vf)) if os.path.exists(vf) else []; mine = dict(slug=c['slug'], **c['variety'])
        rec = [mine if r.get('slug') == c['slug'] else r for r in rec] if any(r.get('slug') == c['slug'] for r in rec) else rec + [mine]  # a rebuild keeps its place
        json.dump(rec, open(vf, 'w'), ensure_ascii=False, indent=1)
    print(f"\nSHIP GATE: {'PASS' if not fails else 'FAIL'}  ({len(R) - len(fails)} ok, {len(fails)} FAIL)  {c['slug']}  -> {P(c['video'])}.ship.json")
    if fails: print('Fix before hosting or POSTING.md:\n' + '\n'.join(f'  - [{g}] {n}: {dt}' for g, _, n, dt in fails))
    sys.exit(1 if fails else 0)

def stage_main(a, c, P, work, t0):
    st = a.stage
    if st == 'script': check_script(c, P)
    elif st == 'voice': check_voice_sync(c, P, a, work, 'voice')
    elif st == 'plan': dur = check_plan(c, P); dur and check_cover(c, P, dur, 'plan')
    elif st == 'picture': check_reel_gate(c, P, 0, 'picture')
    elif st == 'sound':
        check_reel_gate(c, P, 0, 'sound'); R[:] = [r for r in R if r[0] == '5 sound']
        ll = c.get('listen_log'); ok = ll and os.path.exists(P(ll)) and os.path.getmtime(P(ll)) >= os.path.getmtime(P(c['video'])) - 60
        res('5 sound', bool(ok), 'earshot listen pass logged', f'{ll} newer than the video' if ok else f'no listen log newer than the video ({ll or "none given"})')
    R.sort(key=lambda r: int(r[0].split()[0]))
    for g, s_, n, dt in R: print(f'{s_:4}  {g:10}  {n:44}  {dt}')
    fails = [r for r in R if r[1] == 'FAIL']
    json.dump({'config': os.path.abspath(a.config), 'stage': st, 'when': time.strftime('%Y-%m-%d %H:%M:%S'), 'seconds': round(time.time() - t0), 'results': R, 'pass': not fails},
              open(os.path.join(work, f'stage-{st}.json'), 'w'), ensure_ascii=False, indent=1)
    print(f"\nSTAGE {st.upper()}: {'PASS' if not fails else 'FAIL'}  ({len(R) - len(fails)} ok, {len(fails)} FAIL)  {c['slug']}")
    if fails: print('Fix before the next step:\n' + '\n'.join(f'  - [{g}] {n}: {dt}' for g, _, n, dt in fails))
    sys.exit(1 if fails else 0)

if __name__ == '__main__': main()
