#!/usr/bin/env python3
"""plan.json -> build/timeline.json + build/times.json, timed from the HEARD voice (never from typed seconds).
Whisper large-v3-turbo word times on the clean voice track, aligned to the plan's script words, each word start moved to the
speech-energy onset. Lines, captions and every named anchor follow from those words.
usage: timeline.py <plan.json> [--build DIR]"""
import json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, 'scripts')); sys.path.insert(0, HERE)
import ship_gate as G  # heard_words, align, wn, energy_onset, refine: the same code the gate measures with
from anchors import Anchors


def load(plan_path):
    plan = json.load(open(plan_path, encoding='utf-8')); base = os.path.dirname(os.path.abspath(plan_path))
    P = lambda p: p if os.path.isabs(p) else os.path.normpath(os.path.join(base, p))
    build = P(plan.get('build_dir', 'build')); os.makedirs(build, exist_ok=True)
    return plan, P, build


def offset(ed, s0, h_end):
    """a word's end: the last 10 ms frame above the speech floor (30 dB under the speech level) before Whisper's end + 0.1 s.
    Whisper stretches a word's end over the silence after it, so its own end can't be used."""
    import numpy as np
    floor = np.percentile(ed, 90) - 30; i0, i1 = int(s0 * 100), int((h_end + 0.1) * 100); seg = ed[i0:i1]
    above = np.nonzero(seg > floor)[0]
    return round((i0 + above[-1]) / 100 + 0.03, 3) if len(above) else min(h_end, s0 + 0.9)


def draft(plan, build):
    """Planned timeline from the script's seconds (lines[].plan_t, else 2.65 words/s), words spread by length. For drawing and
    checking a shot pack before the voice exists (Dec 16). Never ship from it: build.py --draft marks it."""
    lines = plan['lines']; t = 0.0; words = []; TL = []; caps = []
    for i, l in enumerate(lines):
        ws = l['text'].split(); st = float(l.get('plan_t', t)); nxt = float(lines[i + 1].get('plan_t', st + len(ws) / 2.65 + 0.5)) if i + 1 < len(lines) else st + len(ws) / 2.65
        en = max(st + 0.3, nxt - float(l.get('pause', 0.4))); tot = sum(len(w) for w in ws); c = st; lw = []
        for w in ws:
            d = (en - st) * len(w) / tot; lw.append({'word': w, 'start_s': round(c, 3), 'end_s': round(c + d * 0.9, 3), 'line_id': l['id'], 'speaker': l.get('speaker', 'N')}); c += d
        words += lw; t = nxt
        TL.append({'id': l['id'], 'speaker': l.get('speaker', 'N'), 'text': l['text'], 'start_s': lw[0]['start_s'], 'end_s': lw[-1]['end_s'], 'scene_id': l.get('scene', '')})
        k = 0
        for ch in l.get('captions') or [{'dev': l['text'], 'roman': l['text']}]:
            n = len(ch['dev'].split()); caps.append({'start_s': lw[k]['start_s'], 'end_s': lw[k + n - 1]['end_s'] + 0.4, 'text': ch['roman'], 'text_dev': ch['dev'], 'line_id': l['id']}); k += n
    tl = {'version': '1.0', 'slug': plan['slug'], 'width': 1080, 'height': 1920, 'fps': plan.get('fps', 30), 'source': 'DRAFT planned times',
          'lines': TL, 'words': words, 'captions': caps, 'cues': [], 'scenes': []}
    A = Anchors(tl); T = A.resolve_named(plan.get('anchors', {})); tl['duration_s'] = A(str(plan['duration']).lstrip('@'))
    json.dump(tl, open(os.path.join(build, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
    json.dump(T, open(os.path.join(build, 'times.json'), 'w'), indent=1)
    print(f"timeline DRAFT: {len(TL)} lines, duration {tl['duration_s']:.2f} s")


def main():
    plan, P, build = load(sys.argv[1])
    if '--draft' in sys.argv: return draft(plan, build)
    voice = P(plan['voice']['file']); wav16 = os.path.join(build, 'voice16.wav')
    if not os.path.exists(wav16) or os.path.getmtime(wav16) < os.path.getmtime(voice):
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', voice, '-ac', '1', '-ar', '16000', wav16], check=True)
    heard = G.heard_words(wav16, os.path.join(build, 'voice_heard.json'), False)
    ed = G.energy_onset(wav16)
    lines = plan['lines']; toks = [(li, w) for li, l in enumerate(lines) for w in l['text'].split() if G.wn(w)]
    m = G.align([w for _, w in toks], heard)
    starts = [None] * len(toks); ends = [None] * len(toks)
    for k in range(len(toks)):
        if k in m:
            h = heard[m[k][0]]; starts[k] = G.refine(ed, h[1], h[2]); ends[k] = offset(ed, starts[k], h[2])
    # lines Whisper dropped in the long pass (it skips short repeated shouts and echoes in context): hear that line's own stretch alone
    for li, l in enumerate(lines):
        ks = [k for k, (lj, _) in enumerate(toks) if lj == li]
        if not ks or sum(starts[k] is not None for k in ks) >= max(1, 0.5 * len(ks)): continue
        prev = [ends[k] for k in range(ks[0]) if ends[k] is not None]; nxt = [starts[k] for k in range(ks[-1] + 1, len(toks)) if starts[k] is not None]
        a = (prev[-1] if prev else 0) + 0.05; b = (nxt[0] if nxt else a + 6) - 0.05
        if b - a < 0.3: continue
        import soundfile as sf
        x, sr = sf.read(wav16); clip = os.path.join(build, f'reheard_{l["id"]}.wav'); sf.write(clip, x[int(a * sr):int(b * sr)], sr)
        h2 = [[w, s0 + a, s1 + a] for w, s0, s1 in G.heard_words(clip, clip + '.json', False)]
        m2 = G.align([toks[k][1] for k in ks], h2)
        for j, k in enumerate(ks):
            if j in m2 and starts[k] is None:
                h = h2[m2[j][0]]; starts[k] = G.refine(ed, h[1], h[2]); ends[k] = offset(ed, starts[k], h[2])
        print(f"timeline: {l['id']} re-heard alone ({a:.2f}-{b:.2f} s): {sum(starts[k] is not None for k in ks)}/{len(ks)} words")
    # words Whisper missed: spread between their heard neighbours inside the same line
    problems = []
    for li, l in enumerate(lines):
        ks = [k for k, (lj, _) in enumerate(toks) if lj == li]; got = [k for k in ks if starts[k] is not None]
        if len(got) < max(1, 0.5 * len(ks)): problems.append(f"{l['id']}: only {len(got)}/{len(ks)} words heard")
        if not got: continue
        for k in ks:
            if starts[k] is not None: continue
            prev = max([g for g in got if g < k], default=None); nxt = min([g for g in got if g > k], default=None)
            if prev is not None and nxt is not None:
                f = (k - prev) / (nxt - prev); starts[k] = starts[prev] + f * (starts[nxt] - starts[prev])
            elif prev is not None: starts[k] = ends[prev] + 0.3 * (k - prev - 1) + 0.05
            else: starts[k] = starts[nxt] - 0.3 * (nxt - k)
            ends[k] = starts[k] + 0.25
    if problems: sys.exit('TIMELINE FAIL (voice not heard; re-voice these lines): ' + '; '.join(problems))
    for k in range(len(toks) - 1):  # monotonic inside the voice
        if toks[k + 1][0] == toks[k][0] and starts[k + 1] < starts[k] + 0.05: starts[k + 1] = starts[k] + 0.05
    # Dec 16 fix: an unheard first word is placed 0.3 s per word before the next heard one, which could go below 0 (nimbu l01 at -0.08 s);
    # a negative start made sound.py slice an empty array, VREF became NaN and the whole mix went NaN (silent reel that still 'built').
    starts = [max(0.0, x) for x in starts]; ends = [max(0.08, x) for x in ends]
    words = [{'word': w, 'start_s': round(starts[k], 3), 'end_s': round(max(ends[k], starts[k] + 0.08), 3), 'line_id': lines[li]['id'], 'speaker': lines[li].get('speaker', 'N')} for k, (li, w) in enumerate(toks)]
    TL = []
    for li, l in enumerate(lines):
        ws = [w for w in words if w['line_id'] == l['id']]
        TL.append({'id': l['id'], 'speaker': l.get('speaker', 'N'), 'text': l['text'], 'start_s': ws[0]['start_s'], 'end_s': ws[-1]['end_s'], 'scene_id': l.get('scene', '')})
    # captions: the plan splits each line into chunks (Devanagari as spoken + roman as shown); each chunk starts on its own first word
    caps = []
    for li, l in enumerate(lines):
        ws = [w for w in words if w['line_id'] == l['id']]; i = 0
        for ch in l.get('captions') or [{'dev': l['text'], 'roman': l['text']}]:
            n = len([w for w in ch['dev'].split() if G.wn(w)])
            if i + n > len(ws): sys.exit(f"TIMELINE FAIL: captions of {l['id']} have more words than the line")
            caps.append({'start_s': ws[i]['start_s'], 'last_end': ws[i + n - 1]['end_s'], 'text': ch['roman'], 'text_dev': ch['dev'], 'line_id': l['id']}); i += n
        if i != len(ws): sys.exit(f"TIMELINE FAIL: captions of {l['id']} cover {i} of {len(ws)} words")
    # caption starts from the gate's own measure, so a caption the gate would call early or late is never written (Dec 16)
    for cp, hs in zip(caps, G.caption_onsets(caps, heard, ed)):
        if hs is not None and abs(cp['start_s'] - hs) > 0.1 and hs < cp['last_end'] - 0.1: cp['start_s'] = round(hs, 3)
    for a, b in zip(caps, caps[1:]):
        if b['start_s'] < a['start_s'] + 0.2: b['start_s'] = round(a['start_s'] + 0.2, 3)
    hold = plan.get('captions', {}).get('hold_after_s', 0.6)
    for a, b in zip(caps, caps[1:] + [None]):
        a['end_s'] = round(min(b['start_s'] - 0.01, a['last_end'] + hold) if b else a['last_end'] + hold, 3); a.pop('last_end')
    tl = {'version': '1.0', 'slug': plan['slug'], 'width': 1080, 'height': 1920, 'fps': plan.get('fps', 30), 'source': 'whisper-large-v3-turbo on ' + os.path.basename(voice),
          'lines': TL, 'words': words, 'captions': caps, 'cues': [], 'scenes': []}
    A = Anchors(tl); T = A.resolve_named(plan.get('anchors', {}))
    tl['duration_s'] = A(str(plan['duration']).lstrip('@'))
    json.dump(tl, open(os.path.join(build, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
    json.dump(T, open(os.path.join(build, 'times.json'), 'w'), indent=1)
    print(f"timeline: {len(TL)} lines, {len(words)} words ({len(m)} heard), {len(caps)} captions, duration {tl['duration_s']:.2f} s")


if __name__ == '__main__': main()
