#!/usr/bin/env python3
"""Writes plan.json for Bed number 6 v2 (rebuilt from a plan; re-voiced after a same-line test Dec 12; 3 voice cues written in).
Edit here, not in plan.json. usage: python3 make_plan.py"""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = '/mnt/project-files/films/originals/bed6/v2'
SCRIPT = '/root/work/bed6v/proj/script.txt'
VOICE_NOTE = os.environ.get('VOICE_NOTE', 'see voice_cfg.json')

DELIV = {'n6': 'heavy voice', 'n13': 'slow, low', 'n16': 'slow, straight to the viewer'}
SCENE = {}
TEXT = {}; sc = None
for ln in open(SCRIPT, encoding='utf-8'):
    m = re.match(r'\[SCENE (\w+)', ln)
    if m: sc = m.group(1); continue
    p = [x.strip() for x in ln.split('|')]
    if len(p) == 4: TEXT[p[0]] = p[3]; SCENE[p[0]] = sc

def chunks(text):
    """caption chunks: split at , । ? ! and ..., then join pieces under 3 words to the next one"""
    parts = [x.strip() for x in re.split(r'(?<=[,।?!])\s+|(?<=\.\.\.)\s+', text) if x.strip()]
    out, carry = [], ''
    for p in parts:
        p = (carry + ' ' + p).strip(); carry = ''
        if len(p.split()) < 3 and p[-1] in '।?!' and out and len(out[-1].split()) < 6: out[-1] += ' ' + p
        elif len(p.split()) < 3: carry = p
        else: out.append(p)
    if carry: out.append(carry)
    if len(out) > 1 and len(out[-1].split()) < 2: out[-2] += ' ' + out.pop()
    return out

lines = []
for i, t in TEXT.items():
    ch = chunks(t); assert ' '.join(ch).split() == t.split(), i
    l = {'id': i, 'speaker': 'N', 'scene': SCENE[i], 'text': t, 'captions': [{'dev': c, 'roman': c} for c in ch]}
    if i in DELIV: l['delivery'] = DELIV[i]
    lines.append(l)

anchors = {'FEAR': 'n3.w3', 'RUN': 'n5.w5', 'CLICK': 'n9.start', 'STOP': 'n9.w12', 'CARD': 'n10.w12', 'FACE': 'n11.w11',
           'MERCY': 'n12.start', 'BED7': 'n15.w3', 'LAST': 'n16.w4', 'END': 'n16.end+2.4'}

L = lambda src, gam=1.0, lift=0: {'source': src, 'gam': gam, 'lift': lift}
shots = [
    ('S1', 0, None, L('bed 6 monitor, cold cyan, on an empty bed')),
    ('S2', '@h1.w8', 0.1, L('the monitor screen close, cyan trace')),
    ('S3', '@n1.start', None, L('corridor tube light, cold blue, flickering; relatives asleep on the bench')),
    ('S4', '@n2.start', None, L('Sister Mercy\'s desk lamp, the only warm source')),
    ('S5', '@n3.start', None, L('bed 6 monitor cyan on your frightened face')),
    ('S6', '@FEAR', 0.06, L('the monitor close, the line racing')),
    ('S7', '@n4.start', None, L('desk lamp warm on Sister Mercy laughing')),
    ('S8', '@n5.start', None, L('monitor cyan and the tea glass in lamp light')),
    ('S9', '@RUN', 0.06, L('corridor tube light, cold blue, you running')),
    ('S10', '@n6.start', None, L('monitor cyan side light on the new doctor with the file')),
    ('S11', '@n7.start', None, L('monitor cyan on the consent paper')),
    ('S12', '@n8.start', None, L('monitor cyan, you shouting, nobody turns')),
    ('S13', '@n9.start', 0.25, L('the switch under monitor cyan')),
    ('S14', '@n9.w5', 0.06, L('flat green line, cyan wash on your chest')),
    ('S15', '@n10.start', None, L('monitor cyan on your ID card')),
    ('S16', '@n11.start', None, L('monitor cyan on bed 6: a tube in the mouth, your face')),
    ('S17', '@n12.start', 0.3, L('desk lamp warm, Sister Mercy looking straight at you')),
    ('S18', '@n13.start', None, L('desk lamp warm, side light')),
    ('S19', '@n14.start', None, L('bed 7 monitor cyan, corridor blue, lamp spill')),
    ('S20', '@n15.start', None, L('bed 7 monitor cyan racing, lamp spill on the empty corner')),
    ('S21', '@n16.start', 0.3, L('two monitors cyan, a white sheet in between')),
]
pshots = []
for i, st, lead, li in shots:
    s = {'id': i, 'start': st, 'light': li}
    if lead is not None: s['lead'] = lead
    pshots.append(s)

picture = {
    'shotpack': 'icu-bed-six', 'cap_y': 1300, 'fade_in': 0.1, 'params': {},
    'keywords': {'h1': ['खाली', 'बीप'], 'n1': ['तीमारदार'], 'n2': ['हाथ', 'मत'], 'n3': ['तेज़'], 'n4': ['हँसते', 'डर'], 'n5': ['धीमी।', 'तेज़।'],
                 'n6': ['भारी'], 'n7': ['परमिशन'], 'n8': ['मत', 'करिए!'], 'n9': ['क्लिक।', 'रुक'], 'n10': ['मरीज़,'], 'n11': ['तुम्हारा', 'चेहरा।'],
                 'n12': ['तुम्हें'], 'n13': ['धीमी', 'ख़त्म।'], 'n14': ['ख़ाली'], 'n15': ['तेज़'], 'n16': ['किस', 'बेड']},
    'hits': [{'at': '@FEAR', 'amt': 0.4, 'len': 0.4}, {'at': '@CLICK', 'amt': 0.9, 'len': 0.6}, {'at': '@STOP', 'amt': 0.6, 'len': 0.5},
             {'at': '@CARD', 'amt': 0.8, 'len': 0.7}, {'at': '@FACE', 'amt': 0.8, 'len': 0.7}, {'at': '@MERCY', 'amt': 0.5, 'len': 0.6},
             {'at': '@LAST', 'amt': 0.4, 'len': 0.6}],
    'shots': pshots,
}

ev = lambda at, fn, rel, *args, **k: {'at': at, 'fn': fn, 'rel': rel, 'args': list(args), **k}
ecg = lambda a, b, bpm, near: {'fn': 'ecg_beep', 'from': a, 'to': b, 'every': 60 / bpm, 'jitter': 0.02, 'keys': [[a, near], [b, near]]}
sound = {
    'seed': 61,
    'voice_fx': [],
    'bed': {'key': 55.0, 'seed': 31, 'rel': -17, 'measure': [5, 55],
            'tense': [['@n6.start', '@n9.start'], ['@n14.start', '@END']],
            'heart': [['@n8.start', '@CLICK-0.8']],
            'drops': [['@CLICK', 0.8], ['@CARD', 0.6], ['@FACE', 0.6], ['@LAST', 0.5]], 'drop_db': -30},
    'room': {'rel': -32, 'gain': 0.16},
    'motifs': [  # bed 6's monitor follows your heartbeat: calm, scared, calm, still (tea), running, the doctor, shouting
        ecg(0.3, '@n1.start', 74, -14), ecg('@n1.start', '@FEAR', 74, -25), ecg('@FEAR', '@n4.start', 132, -14),
        ecg('@n4.start', '@n5.start', 84, -25), ecg('@n5.start', '@RUN', 62, -16), ecg('@RUN', '@n6.start', 140, -14),
        ecg('@n6.start', '@n8.start', 100, -16), ecg('@n8.start', '@CLICK-0.8', 150, -14),
        {'fn': 'ecg_beep', 'args': [1180, 0.1], 'from': '@n14.start+0.3', 'to': '@BED7', 'every': 60 / 78, 'jitter': 0.02, 'keys': [['@n14.start', -16], ['@BED7', -16]]},
        {'fn': 'ecg_beep', 'args': [1180, 0.1], 'from': '@BED7', 'to': '@END-0.8', 'every': 60 / 140, 'jitter': 0.02, 'keys': [['@BED7', -16], ['@END', -13]]},
    ],
    'events': [
        ev(0, 'icu_tone', -32, 130, note='ICU room tone with the ventilator, the whole reel'),
        ev('@n1.start-0.1', 'tube_buzz', -33, 4.0, note='corridor tube light'),
        ev('@RUN+0.05', 'footsteps', -16, 8, 0.17, note='running in the corridor'),
        ev('@n6.start+0.2', 'creak', -26, 1.0, 140, note='ward door'),
        ev('@CLICK-0.03', 'switch_click', -8, note='the machine switched off'),
        ev('@CLICK+0.25', 'flatline', -1, 4.0),
        *[ev(f'@n8.start+{0.3 + k * 0.4:.2f}', 'heart_thump', -16) for k in range(8)],
        ev('@n14.start+0.2', 'footsteps', -24, 5, 0.3, note='bed 7 wheeled in'),
    ],
    'hit_kinds': {
        'soft': [{'fn': 'boom', 'args': [2.2, 46], 'offset': -0.03}],
        'big': [{'fn': 'boom', 'args': [2.6, 42], 'offset': -0.02}, {'fn': 'stinger', 'args': [2.0], 'bus': 'fx', 'rel_add': -10}],
        'last': [{'fn': 'sub_hit', 'args': [2.4]}, {'fn': 'boom', 'args': [2.6, 38], 'offset': 0.02}],
    },
    'hits': [{'at': '@FEAR', 'rel': 2, 'kind': 'soft'}, {'at': '@STOP', 'rel': 5, 'kind': 'soft'}, {'at': '@CARD', 'rel': 7, 'kind': 'big'},
             {'at': '@FACE', 'rel': 8, 'kind': 'big'}, {'at': '@MERCY', 'rel': 4, 'kind': 'soft'}, {'at': '@LAST', 'rel': 10.5, 'kind': 'last'}],
    'whoosh': {'rel': -15, 'lead': 0.04, 'len': 0.4, 'at': [f"{st}-{0.12 if ld is None else ld}" for _, st, ld, _ in shots if isinstance(st, str)]},
}

plan = {
    'slug': 'bed-number-6-v2', 'title': 'Bed number 6 (v2, rebuilt from a plan)', 'kind': 'original', 'light': 'night', 'fps': 30,
    'build_dir': '/root/work/bed6v/build', 'out_dir': OUT,
    'voice': {'file': OUT + '/voice.wav', 'note': VOICE_NOTE},
    'duration': '@END', 'captions': {'hold_after_s': 0.6}, 'lines': lines, 'anchors': anchors,
    'picture': picture, 'sound': sound, 'master': {'lufs': -17, 'tp': -1.5},
    'cover': {'at': 1.6, 'y': 560, 'lines': ['बेड छह *ख़ाली* है', 'फिर भी मॉनिटर बीप करता है']},
    'ship': {
        'variety_slug': 'bed-number-6-v2', 'posting': OUT + '/POSTING.md',
        'pace_band': [2.6, 3.9], 'key_words': ['बेड', 'मर्सी'],
        'variety': {'subgenre': 'hospital night shift (psychological)', 'format': 'second person "tum"', 'ending': 'loop + open question'},
        'twist_t': '@CARD',
        'cover_no_twist': 'The empty bed 6 with its monitor beeping (the hook, first 2 s). No ID card, no patient face, no switch, no Sister Mercy, no bed 7.',
        'listen_log': 'listen.md',
        'assets_used': ['icu-bed-six', 'sfx-core', 'originals-kit2'],
        'reel_gate': {'night': True, 'max': 90, 'gates': OUT + '/GATES.md',
                      'threat': [['@n3.start', '@n4.start'], ['@n8.start', '@n12.start'], ['@n15.start', '@END']],
                      'holds': [['@n16.end+0.6', '@END']]},
    },
}
json.dump(plan, open(os.path.join(HERE, 'plan.json'), 'w'), ensure_ascii=False, indent=1)
