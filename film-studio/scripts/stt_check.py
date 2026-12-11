#!/usr/bin/env python3
"""stt_check.py: the word-level pronunciation gate. Transcribe every voice line with Whisper and compare it with the script.

  python3 scripts/stt_check.py --voice films/<name>/out/voice.wav --timeline films/<name>/timeline.json \
      [--key "बोरिंग,चालीसा"] [--min-sim 0.6] [--model openai/whisper-large-v3-turbo] [--lang hi] [--json out.json]

Why: on the Boring reel an acoustic check of the vowel said "bor" was fine; Love heard "bog". Only words decide.
- Every line: transcript, similarity to the script text (0-1, letters only, Devanagari and Latin folded), verdict.
- Every --key word: must appear in the transcript of each line whose script has it (fuzzy, by letters), else FAIL.
  Pass the words the story turns on: names, the rule's key word, the payoff word, and every risky word that
  scripts/story_gate.py flags (word-final र before र, rare loanwords, numbers).
- Takes the voice STEM (no music): mix minus the sfx bus is fine.
Exit 1 on any FAIL. Whisper is a second listener, not Love's ear: list the key words for Love in the hand-off anyway.
Setup (once per container, ~1.6 GB): scripts/setup_listen.sh
"""
import argparse, json, os, re, sys, unicodedata
from difflib import SequenceMatcher
import numpy as np

def norm(s):
    s = unicodedata.normalize('NFC', s.lower())
    s = re.sub(r'[़ँंः]', '', s)          # nukta, chandrabindu, anusvara, visarga: Whisper drops them freely
    return re.sub(r'[^ऀ-ॿa-z0-9]', '', s)

def sim(a, b):
    a, b = norm(a), norm(b)
    return SequenceMatcher(None, a, b).ratio() if a and b else 0.0

def has_word(word, text):
    w, t = norm(word), norm(text)
    if not w: return True
    if w in t: return True
    n = len(w)  # fuzzy: best window of the same length
    best = max((SequenceMatcher(None, w, t[i:i + n]).ratio() for i in range(max(1, len(t) - n + 1))), default=0)
    return best >= 0.8

BURST = set('कखगघचछजझटठडढतथदधपफबभसशषह')  # line-initial stops and fricatives: their first 10-30 ms is quiet or a short burst

def onset_check(d, T):
    import glob, soundfile as sf
    bad = 0
    for L in T['lines']:
        f = [g for pat in ('_final.wav', '.wav', '_*.wav', '.mp3') for g in sorted(glob.glob(os.path.join(d, L['id'] + pat)))]
        if not f: continue
        y, r = sf.read(f[0], dtype='float32'); y = y.mean(1) if y.ndim > 1 else y
        if not len(y): continue
        e = np.array([np.sqrt(np.mean(y[i:i + r // 200] ** 2)) for i in range(0, min(len(y), r), r // 200)])  # 5 ms frames
        on = np.argmax(e > np.abs(y).max() * 10 ** (-35 / 20)) * 5
        first = next((c for c in L['text'] if unicodedata.category(c).startswith('L')), '')
        if on < 40 and first in BURST: bad += 1; print(f"ONSET {L['id']:<5} speech starts at {on} ms in {os.path.basename(f[0])}: the first consonant may be cut; re-trim with 60-80 ms pre-roll and no fade over speech")
    print('ONSET', 'PASS' if not bad else f'FLAG ({bad} lines)')

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--voice', required=True); ap.add_argument('--timeline', required=True)
    ap.add_argument('--key', default=''); ap.add_argument('--min-sim', type=float, default=0.6)
    ap.add_argument('--model', default='openai/whisper-large-v3-turbo'); ap.add_argument('--lang', default='hi')
    ap.add_argument('--pad', type=float, default=0.15); ap.add_argument('--json')
    ap.add_argument('--whole', action='store_true', help='transcribe the whole file (a finished/sped-up reel whose timeline no longer matches) and align the script to it word by word')
    ap.add_argument('--speed', type=float, default=1.0, help='with --whole: the file runs this much faster than the timeline (1.3x reel = 1.27-1.3); FAIL lines are re-heard alone in their window, because whole-file chunking can drop lines that are really there')
    ap.add_argument('--lines', help='folder of the per-line voice files (<id>*.wav): flags lines whose speech starts in the first 30 ms, where a trim or fade eats the first consonant (Dhund: पेट्रोल heard एट्रोल, फिर heard थिर)')
    a = ap.parse_args()
    if a.lines: onset_check(a.lines, json.load(open(a.timeline, encoding='utf-8')))
    if os.path.isdir(os.path.expanduser('~/.cache/huggingface/hub/models--' + a.model.replace('/', '--'))): os.environ.setdefault('HF_HUB_OFFLINE', '1')  # cached: no Hub calls (429s)
    import soundfile as sf, torch
    from scipy import signal
    from transformers import pipeline
    x, sr = sf.read(a.voice, dtype='float32'); x = x.mean(1) if x.ndim > 1 else x
    if sr != 16000: x = signal.resample_poly(x, 16000, sr).astype(np.float32); sr = 16000
    torch.set_num_threads(4)
    asr = pipeline('automatic-speech-recognition', model=a.model, device='cpu', torch_dtype=torch.float32)
    T = json.load(open(a.timeline, encoding='utf-8')); keys = [k.strip() for k in a.key.split(',') if k.strip()]
    out = []; fails = 0
    if a.whole:
        r = asr({'raw': x, 'sampling_rate': sr}, chunk_length_s=28, stride_length_s=4, batch_size=1, generate_kwargs={'language': a.lang, 'task': 'transcribe'})
        heard = r['text'].strip(); hw = [w for w in heard.split() if norm(w)]
        sw = []; owner = []
        for L in T['lines']:
            for w in L['text'].split():
                if norm(w): sw.append(w); owner.append(L['id'])
        sm = SequenceMatcher(None, [norm(w) for w in sw], [norm(w) for w in hw], autojunk=False)
        bad = {}
        for op, i1, i2, j1, j2 in sm.get_opcodes():
            if op == 'equal': continue
            for k in range(i1, i2):
                # near-miss spellings (nukta, aspiration dropped by Whisper) count as soft
                cand = ' '.join(hw[j1:j2]); soft = any(SequenceMatcher(None, norm(sw[k]), norm(h)).ratio() >= 0.6 for h in hw[j1:j2])
                bad.setdefault(owner[k], []).append((sw[k], cand, 'soft' if soft else 'HARD'))
        for L in T['lines']:
            b = bad.get(L['id'], []); hard = [z for z in b if z[2] == 'HARD']; miss = [k for k in keys if has_word(k, L['text']) and any(has_word(k, z[0]) for z in hard)]
            n = max(1, len([w for w in L['text'].split() if norm(w)])); st = 'FAIL' if (len(hard) / n > 1 - a.min_sim or miss) else ('FLAG' if b else 'PASS')
            note = ''
            if st == 'FAIL' and 'start_s' in L:  # hear the line alone before calling it missing
                s0 = max(0, L['start_s'] / a.speed - 0.4); s1 = L['end_s'] / a.speed + 0.4
                got = asr({'raw': x[int(s0 * sr):int(s1 * sr)], 'sampling_rate': sr}, generate_kwargs={'language': a.lang, 'task': 'transcribe'})['text'].strip()
                if sim(L['text'], got) >= a.min_sim and not [k for k in keys if has_word(k, L['text']) and not has_word(k, got)]:
                    st, note = 'FLAG', f'  (whole-file pass dropped it; alone it reads: {got})'
            fails += st == 'FAIL'
            out.append({'id': L['id'], 'script': L['text'], 'diffs': b, 'verdict': st, 'note': note})
            print(f"{st}  {L['id']:<5} " + ('; '.join(f'{w} -> {c or "(nothing)"} [{t}]' for w, c, t in b) if b else 'as written') + note)
        print('\nHEARD:', heard)
        if a.json: json.dump({'heard': heard, 'lines': out}, open(a.json, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
        print('STT', 'PASS' if not fails else f'FAIL ({fails})', f'model {a.model}; whole-file alignment; a second listener, not Love\'s ear')
        sys.exit(1 if fails else 0)
    for L in T['lines']:
        s0, s1 = max(0, L['start_s'] - a.pad), L['end_s'] + a.pad
        seg = x[int(s0 * sr):int(s1 * sr)]
        r = asr({'raw': seg, 'sampling_rate': sr}, generate_kwargs={'language': a.lang, 'task': 'transcribe'})
        got = r['text'].strip(); sc = sim(L['text'], got)
        miss = [k for k in keys if has_word(k, L['text']) and not has_word(k, got)]
        st = 'FAIL' if (sc < a.min_sim or miss) else 'PASS'; fails += st == 'FAIL'
        out.append({'id': L['id'], 'start_s': L['start_s'], 'script': L['text'], 'heard': got, 'sim': round(sc, 2), 'missing_keys': miss, 'verdict': st})
        print(f"{st}  {L['id']:<5} {L['start_s']:6.2f}s sim {sc:.2f}" + (f"  MISSING {miss}" if miss else ''))
        print(f"      script: {L['text']}\n      heard : {got}")
    if a.json: json.dump(out, open(a.json, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print('STT', 'PASS' if not fails else f'FAIL ({fails})', f'model {a.model}; a second listener, not Love\'s ear')
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    main()
