#!/usr/bin/env python3
"""Narration table -> voice job -> picked, assembled voice.wav, in three steps (Dec 16, from the 10 AM pair's loops).

The writer's script has a markdown table: | # | t | line | w | pause | mark |   (mark: LOW / WHISPER / empty).
Save just those rows to a file (the table.md below) and run:

  voice_table.py job    <table.md> <job_dir> --prefix kc --voice shlok [--mode speechify]
      one take per line, plus a JOINED take for every line of 3 words or fewer (that line + the next one, said as one
      sentence). Speechify mumbles 2-word lines said alone ("पहला नियम।" heard 0.38) but says them clearly inside a
      longer sentence. Run the job with scripts/voice-remote.sh.
  voice_table.py takes  <table.md> <job_out_dir> <proj> --prefix kc
      links <proj>/takes/lNN_t1.wav, cuts each joined take at its longest inner silence into lNN_t2 + lMM_t2, and
      writes <proj>/script.txt (pause_before = the previous row's pause; the end hold is not voiced).
  (then: engine/plan/pick_takes.py <proj>/takes <proj>/script.txt '' <proj>/cfg.json --tempo 1.35 --pause 0.75)
  voice_table.py finish <table.md> <proj> [--tempo 1.35 --pause 0.75]
      LOW -8 dB / WHISPER -11 dB gains, assemble_multi -> <proj>/voice/voice.wav, then prints the length against the
      table's planned length and the tempo/pause that would hit it (Speechify at 1.15 ran 20-25% long).
"""
import argparse, json, os, subprocess, sys
import numpy as np, soundfile as sf

FS = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def read_table(p):
    rows = []
    for ln in open(p, encoding='utf-8'):
        c = [x.strip() for x in ln.strip().strip('|').split('|')]
        if len(c) >= 5 and c[0].isdigit():
            rows.append(dict(n=int(c[0]), t=float(c[1] or 0), text=c[2], pause=float(c[4].split()[0]), mark=(c[5] if len(c) > 5 else '')))
    return rows


def nwords(t): return len([w for w in t.split() if any(ch.isalpha() for ch in w)])


def job(a):
    rows = read_table(a.table); lines = []
    for i, r in enumerate(rows):
        lines.append({'id': f"{a.prefix}{r['n']:02d}", 'voice_id': a.voice, 'text': r['text']})
        if nwords(r['text']) <= 3 and i + 1 < len(rows):
            nx = rows[i + 1]; lines.append({'id': f"{a.prefix}{r['n']:02d}j{nx['n']:02d}", 'voice_id': a.voice, 'text': r['text'] + ' ' + nx['text']})
    os.makedirs(a.job_dir, exist_ok=True)
    jid = os.path.basename(os.path.abspath(a.job_dir))
    json.dump({'id': jid, 'mode': a.mode, 'lines': lines}, open(os.path.join(a.job_dir, 'job.json'), 'w'), ensure_ascii=False, indent=1)
    print(f'{jid}: {len(lines)} takes ({len(lines) - len(rows)} joined)')


def split_at_gap(x, sr):
    m = x if x.ndim == 1 else x.mean(1); hop = int(sr * 0.01)
    e = np.array([np.sqrt(np.mean(m[i:i + hop] ** 2)) for i in range(0, len(m) - hop, hop)])
    quiet = e < e.max() * 0.03; loud = np.where(~quiet)[0]
    if len(loud) == 0: return None
    best = (0, 0, 0); i, end = loud[0], loud[-1]
    while i < end:
        if quiet[i]:
            j = i
            while j < end and quiet[j]: j += 1
            if j - i > best[0]: best = (j - i, i, j)
            i = j
        else: i += 1
    return None if best[0] < 15 else (best[1] + best[2]) // 2 * hop


def takes(a):
    rows = read_table(a.table); td = os.path.join(a.proj, 'takes'); os.makedirs(td, exist_ok=True); out = []; prev = 0.0
    for r in rows:
        lid = f"l{r['n']:02d}"; src = os.path.abspath(os.path.join(a.out_dir, f"{a.prefix}{r['n']:02d}.wav")); dst = os.path.join(td, f'{lid}_t1.wav')
        if os.path.exists(src) and not os.path.lexists(dst): os.symlink(src, dst)
        out.append(f"{lid} | N | {prev:.2f} | {r['text']}"); prev = r['pause'] if r['pause'] < 4 else 0.0
    for i, r in enumerate(rows[:-1]):
        jp = os.path.join(a.out_dir, f"{a.prefix}{r['n']:02d}j{rows[i + 1]['n']:02d}.wav")
        if not os.path.exists(jp): continue
        x, sr = sf.read(jp); cut = split_at_gap(x, sr)
        if cut is None: print(f'{os.path.basename(jp)}: no inner silence, skipped'); continue
        sf.write(os.path.join(td, f"l{r['n']:02d}_t2.wav"), x[:cut], sr); sf.write(os.path.join(td, f"l{rows[i + 1]['n']:02d}_t2.wav"), x[cut:], sr)
    open(os.path.join(a.proj, 'script.txt'), 'w').write('\n'.join(out) + '\n')
    print(f"{a.proj}/script.txt: {len(rows)} lines; takes in {td}")


def finish(a):
    rows = read_table(a.table); cp = os.path.join(a.proj, 'cfg.json'); cfg = json.load(open(cp))
    cfg['tempo'], cfg['pause_scale'] = a.tempo, a.pause
    for r in rows:
        lid = f"l{r['n']:02d}"
        if lid not in cfg['lines']: continue
        if 'WHISPER' in r['mark'].upper(): cfg['lines'][lid]['gain_db'] = -11
        elif 'LOW' in r['mark'].upper(): cfg['lines'][lid]['gain_db'] = -8
    json.dump(cfg, open(cp, 'w'), ensure_ascii=False, indent=1)
    subprocess.run([sys.executable, os.path.join(FS, 'scripts', 'assemble_multi.py'), a.proj, cp], check=True, stdout=subprocess.DEVNULL, cwd=os.path.dirname(os.path.abspath(a.proj)))  # cfg wav paths are relative to the proj's parent
    tl = json.load(open(os.path.join(a.proj, 'timeline.json')))['lines']
    speech = sum(l['end_s'] - l['start_s'] for l in tl); total = tl[-1]['end_s']; gaps = total - speech
    plan = rows[-1]['t'] + (rows[-1]['t'] - rows[-2]['t']) if len(rows) > 1 else total  # planned end of the last line, roughly
    W = sum(nwords(r['text']) for r in rows)
    print(f"voice: {total:.1f} s ({speech:.1f} s speech, {gaps:.1f} s pauses), {W / total:.2f} words/s overall, {W / speech:.2f} inside lines; table plans ~{plan:.0f} s")
    if abs(total - plan) > 6:
        t2 = min(1.45, a.tempo * speech / max(1.0, plan - gaps)); p2 = a.pause
        if t2 >= 1.45: p2 = max(0.5, a.pause * (plan - speech * a.tempo / t2) / max(1.0, gaps))
        print(f"  off the plan by {total - plan:+.0f} s: try --tempo {t2:.2f} --pause {p2:.2f} (keep tempo <= 1.45; Love: 1.3x is right, 'too slowed' is wrong)")


ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest='cmd', required=True)
j = sp.add_parser('job'); j.add_argument('table'); j.add_argument('job_dir'); j.add_argument('--prefix', required=True); j.add_argument('--voice', required=True); j.add_argument('--mode', default='speechify')
t = sp.add_parser('takes'); t.add_argument('table'); t.add_argument('out_dir'); t.add_argument('proj'); t.add_argument('--prefix', required=True)
f = sp.add_parser('finish'); f.add_argument('table'); f.add_argument('proj'); f.add_argument('--tempo', type=float, default=1.35); f.add_argument('--pause', type=float, default=0.75)
a = ap.parse_args(); {'job': job, 'takes': takes, 'finish': finish}[a.cmd](a)
