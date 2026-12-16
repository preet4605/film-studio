#!/usr/bin/env python3
"""para_voice.py: voice a whole script a paragraph at a time, then cut it into per-line takes with Whisper's word timestamps.

Why (Love, Dec 16 2026): the line-by-line Speechify loop (one call per line, retakes until Whisper is happy) was slow.
A paragraph per TTS call is a few calls for a whole reel, reads with natural flow between lines, and Whisper (the gate's
model) gives the word times to cut lines apart. Order of engines: Kalpa first (fast, through GitHub Actions), at most
2 retakes per failing line, then Edge TTS for any line still failing.

  para_voice.py make  <script.txt> <jobdir> --id ID [--voice Aman] [--para 6] [--temp 0.9]
      writes <jobdir>/job.json (mode directed, one Kalpa call per paragraph); run it with
      bash scripts/voice-remote.sh <jobdir> <outdir> --branch <branch>
  para_voice.py split <script.txt> <outdir> <takes_dir> [--key-words a,b] [--min 0.8]
      hears every paragraph WAV, cuts each line into <takes_dir>/<lid>_t1.wav at the quietest point between lines,
      scores each line (Whisper word match, key words) and writes <takes_dir>/split.json + retake.txt (failing ids)
  para_voice.py retake <script.txt> <jobdir> --id ID --lines l03,l17 [--voice Aman] [--takes 2]
      one Kalpa job with just those lines, takes t2..t(1+takes) (the 2-retake cap)
  para_voice.py score <script.txt> <takes_dir> --lines l03,l17 [--key-words ...]
      hears the retakes, keeps the best take per line in split.json, lists lines still failing (Edge fallback)
  para_voice.py cfg <script.txt> <takes_dir> <cfg.json> [--tempo 1.35 --pause 0.7 --low l10,l18 --whisper l30 --key-words ...]
      writes the assemble_multi.py config from split.json (best take per line)
"""
import argparse, json, os, re, subprocess, sys, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('HF_HUB_OFFLINE', '1')


def read_script(p):
    rows = []
    for ln in open(p, encoding='utf-8'):
        if '|' not in ln: continue
        lid, sp, pause, text = [x.strip() for x in ln.split('|', 3)]
        rows.append({'id': lid, 'speaker': sp, 'pause': float(pause or 0), 'text': text})
    return rows


def paragraphs(rows, n):
    """Break into paragraphs of about n lines, preferring a break before a long pause (a beat change)."""
    out, cur = [], []
    for r in rows:
        if cur and (len(cur) >= n or (len(cur) >= max(2, n // 2) and r['pause'] >= 1.0)):
            out.append(cur); cur = []
        cur.append(r)
    if cur: out.append(cur)
    return out


def speak_text(t):
    t = t.replace('|', ' ').strip()
    return t if re.search(r'[।?!….]$', t) else t + '।'  # a stop between lines so the voice pauses there


def cmd_make(a):
    rows = read_script(a.script); paras = paragraphs(rows, a.para); os.makedirs(a.jobdir, exist_ok=True)
    lines = [{'id': f'p{i:02d}', 'engine': 'kalpa', 'voice': a.voice, 'temperature': a.temp,
              'text': ' '.join(speak_text(r['text']) for r in p)} for i, p in enumerate(paras)]
    json.dump({'id': a.id, 'mode': 'directed', 'lines': lines}, open(os.path.join(a.jobdir, 'job.json'), 'w'), ensure_ascii=False, indent=1)
    json.dump([[r['id'] for r in p] for p in paras], open(os.path.join(a.jobdir, 'paras.json'), 'w'))
    print(f'{len(rows)} lines in {len(paras)} paragraphs -> {a.jobdir}/job.json')


def to16(src, dst):
    if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src): return  # a rewrite would make the Whisper cache look stale
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src, '-ac', '1', '-ar', '16000', dst], check=True)


def set_heard_as(G, spec):
    """--heard-as 'झटका=जटका|जटके;छत=छट': spellings Whisper writes for a key word even from a clean voice (check it on a
    second engine first: Dec 16, Kalpa Aman and Speechify shlok both came back 'जटका'); the same list goes in ship.json key_heard_as."""
    for part in [x for x in spec.split(';') if '=' in x]:
        k, v = part.split('=', 1); G.KEY_HEARD_AS[k.strip()] = [w.strip() for w in v.split('|') if w.strip()]


def line_score(G, text, heard, kws):
    sw = [w for w in re.split(r'[\s\-]+', text) if G.wn(w)]; m = G.align(sw, heard)
    score = sum(r for _, r in m.values()) / max(1, len(sw))
    # A doubled reading ("मम्मी तोड़ती थी, मम्मी तोड़ती थी") matches every script word and scored 1.00 (Dec 16 kaanch l46):
    # extra heard words beyond one Whisper split now cost the score, so the take goes to retake.txt.
    hw = [h for h in heard if G.wn(h[0])]
    if len(hw) > len(sw) + 1: score *= (len(sw) + 1) / len(hw)
    kmiss = [w for k, w in enumerate(sw) for kw in kws if G.wn(kw) and G.wn(kw) in G.wn(w)
             and (k not in m or m[k][1] < 0.8) and not G.heard_as(kw, heard[m[k][0]][0] if k in m else '')]
    return score, kmiss, m, sw


def quiet_point(x, sr, a, b):
    """Quietest 20 ms in [a, b] seconds (the cut between two lines)."""
    import numpy as np
    i0, i1 = max(0, int(a * sr)), min(len(x), int(b * sr)); w = int(0.02 * sr)
    if i1 - i0 <= w: return (a + b) / 2
    seg = x[i0:i1]; e = np.convolve(seg ** 2, np.ones(w) / w, mode='valid')
    return (i0 + int(np.argmin(e)) + w // 2) / sr


def cmd_split(a):
    import soundfile as sf, numpy as np, ship_gate as G
    set_heard_as(G, a.heard_as); rows = {r['id']: r for r in read_script(a.script)}; kws = [k for k in a.key_words.split(',') if k]
    job = os.path.dirname(os.path.abspath(a.script)) if not a.jobdir else a.jobdir
    paras = json.load(open(os.path.join(job, 'paras.json'))); os.makedirs(a.takes, exist_ok=True)
    res = {}
    for i, ids in enumerate(paras):
        src = os.path.join(a.out, f'p{i:02d}.wav'); w16 = os.path.join(a.takes, f'p{i:02d}.16k.wav'); to16(src, w16)
        heard = G.heard_words(w16, w16 + '.heard.json', False) or []
        x, sr = sf.read(src); x = x.mean(1) if x.ndim > 1 else x; dur = len(x) / sr
        sw, owner = [], []
        for lid in ids:
            for w in re.split(r'[\s\-]+', rows[lid]['text']):
                if G.wn(w): sw.append(w); owner.append(lid)
        m = G.align(sw, heard)
        span = {}
        for k, (j, r) in m.items(): s0, s1 = heard[j][1], heard[j][2]; o = owner[k]; span[o] = (min(span.get(o, (9e9, 0))[0], s0), max(span.get(o, (0, 0))[1], s1))
        # cut points between consecutive lines that were heard
        cuts = {}
        for n, lid in enumerate(ids):
            if lid not in span: continue
            prev = next((ids[q] for q in range(n - 1, -1, -1) if ids[q] in span), None)
            nxt = next((ids[q] for q in range(n + 1, len(ids)) if ids[q] in span), None)
            a0 = 0.0 if prev is None else quiet_point(x, sr, span[prev][1] - 0.05, span[lid][0] + 0.05)
            b0 = dur if nxt is None else quiet_point(x, sr, span[lid][1] - 0.05, span[nxt][0] + 0.05)
            cuts[lid] = (a0, b0)
        for lid in ids:
            if lid not in cuts: res[lid] = {'take': None, 'score': 0.0, 'kmiss': ['(not heard)'], 'para': i}; continue
            a0, b0 = cuts[lid]; out = os.path.join(a.takes, f'{lid}_t1.wav'); sf.write(out, x[int(a0 * sr):int(b0 * sr)], sr, subtype='PCM_24')
            hw = [(h[0], h[1] - a0, h[2] - a0) for h in heard if h[1] >= a0 - 0.05 and h[2] <= b0 + 0.05]
            score, kmiss, _, _ = line_score(G, rows[lid]['text'], hw, kws)
            res[lid] = {'take': out, 'score': round(score, 3), 'kmiss': kmiss, 'para': i, 'heard': ' '.join(h[0] for h in hw)}
    json.dump(res, open(os.path.join(a.takes, 'split.json'), 'w'), ensure_ascii=False, indent=1)
    bad = [lid for lid, r in res.items() if r['score'] < a.min or r['kmiss']]
    open(os.path.join(a.takes, 'retake.txt'), 'w').write(','.join(bad))
    for lid, r in res.items(): print(f"{lid} {r['score']:.2f} {'KEYMISS ' + str(r['kmiss']) if r['kmiss'] else ''} {r.get('heard', '')[:70]}")
    print(f'{len(res) - len(bad)}/{len(res)} lines clean; retake: {",".join(bad) or "none"}')


def cmd_retake(a):
    rows = {r['id']: r for r in read_script(a.script)}; os.makedirs(a.jobdir, exist_ok=True)
    lines = [{'id': lid, 'engine': 'kalpa', 'voice': a.voice, 'temperature': a.temp, 'takes': a.takes, 'text': speak_text(rows[lid]['text'])} for lid in a.lines.split(',') if lid]
    json.dump({'id': a.id, 'mode': 'directed', 'lines': lines}, open(os.path.join(a.jobdir, 'job.json'), 'w'), ensure_ascii=False, indent=1)
    print(f'{len(lines)} lines x {a.takes} takes -> {a.jobdir}/job.json')


def cmd_score(a):
    import shutil, ship_gate as G
    set_heard_as(G, a.heard_as); rows = {r['id']: r for r in read_script(a.script)}; kws = [k for k in a.key_words.split(',') if k]
    sp = os.path.join(a.takes, 'split.json'); res = json.load(open(sp)); left = []
    for lid in [x for x in a.lines.split(',') if x]:
        best = res.get(lid, {'score': 0, 'kmiss': ['-']})
        for n, src in enumerate(sorted(glob.glob(os.path.join(a.out, f'{lid}_t*.wav')))):
            dst = os.path.join(a.takes, f'{lid}_t{n + 2}.wav'); shutil.copyfile(src, dst); w16 = dst + '.16k.wav'; to16(dst, w16)
            heard = G.heard_words(w16, w16 + '.heard.json', False) or []
            score, kmiss, _, _ = line_score(G, rows[lid]['text'], heard, kws)
            if (not kmiss, score) > (not best.get('kmiss'), best.get('score', 0)):
                best = {'take': dst, 'score': round(score, 3), 'kmiss': kmiss, 'heard': ' '.join(h[0] for h in heard)}
        res[lid] = {**res.get(lid, {}), **best}
        if best['score'] < a.min or best.get('kmiss'): left.append(lid)
        print(f"{lid} {best['score']:.2f} {best.get('kmiss') or ''} {os.path.basename(best.get('take') or '-')} {best.get('heard', '')[:60]}")
    json.dump(res, open(sp, 'w'), ensure_ascii=False, indent=1)
    print(f'still failing after retakes (Edge next): {",".join(left) or "none"}')


def cmd_cfg(a):
    res = json.load(open(os.path.join(a.takes, 'split.json'))); low = set(a.low.split(',')) - {''}; wh = set(a.whisper.split(',')) - {''}
    cfg = {'tempo': a.tempo, 'pause_scale': a.pause, 'tail_s': 0, 'lines': {}}
    if a.key_words: cfg['key_words'] = [k for k in a.key_words.split(',') if k]
    for r in read_script(a.script):
        e = {'wav': res[r['id']]['take'], 'fx': 'none', 'lufs': -18}
        if r['id'] in low: e['gain_db'] = -8
        if r['id'] in wh: e['gain_db'] = -11
        cfg['lines'][r['id']] = e
    json.dump(cfg, open(a.cfg, 'w'), ensure_ascii=False, indent=1); print(f'wrote {a.cfg} ({len(cfg["lines"])} lines)')


ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest='cmd', required=True)
p = sp.add_parser('make'); p.add_argument('script'); p.add_argument('jobdir'); p.add_argument('--id', required=True); p.add_argument('--voice', default='Aman'); p.add_argument('--para', type=int, default=6); p.add_argument('--temp', type=float, default=0.9)
p = sp.add_parser('split'); p.add_argument('script'); p.add_argument('out'); p.add_argument('takes'); p.add_argument('--jobdir', default=''); p.add_argument('--key-words', default=''); p.add_argument('--min', type=float, default=0.8); p.add_argument('--heard-as', default='')
p = sp.add_parser('retake'); p.add_argument('script'); p.add_argument('jobdir'); p.add_argument('--id', required=True); p.add_argument('--lines', required=True); p.add_argument('--voice', default='Aman'); p.add_argument('--takes', type=int, default=2); p.add_argument('--temp', type=float, default=1.0)
p = sp.add_parser('score'); p.add_argument('script'); p.add_argument('out'); p.add_argument('takes'); p.add_argument('--lines', required=True); p.add_argument('--key-words', default=''); p.add_argument('--min', type=float, default=0.8); p.add_argument('--heard-as', default='')
p = sp.add_parser('cfg'); p.add_argument('script'); p.add_argument('takes'); p.add_argument('cfg'); p.add_argument('--tempo', type=float, default=1.35); p.add_argument('--pause', type=float, default=0.7); p.add_argument('--low', default=''); p.add_argument('--whisper', default=''); p.add_argument('--key-words', default='')
a = ap.parse_args(); {'make': cmd_make, 'split': cmd_split, 'retake': cmd_retake, 'score': cmd_score, 'cfg': cmd_cfg}[a.cmd](a)
