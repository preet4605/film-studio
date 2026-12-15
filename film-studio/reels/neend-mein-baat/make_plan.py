#!/usr/bin/env python3
"""Writes plan.json for नींद में बात v2.1 (Dec 15 2026, doomsday_penguin). Voice: Speechify Shlok narrator (tempo 1.18),
Kalpa Kiara for Nani (-2.5 st) and Mummy, Kalpa Sana for Chhotu (+2 st), Speechify Aditya (-3 st) for the thing.
Script: writing/drafts/2026-12-15-neend-mein-baat-v2.md. Edit here, not in plan.json. usage: python3 make_plan.py"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from plan_common import lines_from
OUT = '/mnt/project-files/films/originals/neend/v1'
SCRIPT = '/root/work/neend/proj/script.txt'
scene = {}; cur = None
for ln in open(SCRIPT, encoding='utf-8'):
    if ln.startswith('[SCENE'): cur = ln.split()[1]
    elif ' | ' in ln: scene[ln.split(' | ')[0].strip()] = cur
DELIV = {'l06': 'Nani, low', 'l07': 'Nani, low', 'l13': 'Chhotu, sleepy, low', 'l14': 'Chhotu, low', 'l22': 'low', 'l33': 'the thing, through the phone, low',
         'l42': 'low', 'l43': 'low', 'l44': 'the thing, whisper, at your ear', 'l45': 'the thing, whisper, at your ear'}
lines = lines_from(SCRIPT, scene.get, DELIV)

anchors = {'ANS': 'l03.start', 'BHAIYA': 'l13.start', 'TURN': 'l20.w3', 'HAAN': 'l22.w4', 'BED': 'l25.w3',
           'THIRD': 'l33.start', 'PILLOW': 'l42.start', 'EAR': 'l44.start', 'LAST': 'l45.end+0.35', 'END': 'l45.end+3.4'}
L = lambda src, **o: {'source': src, **o}
shots = [
    ('S1', 0, None, L('blue moonlight through the barred window across two beds; Chhotu\'s lips catch the edge light')),
    ('S2', '@l03.start', 0.1, L('moonlight bars across Bhaiya\'s face on the pillow, eyes half open')),
    ('S3', '@l04.start', None, L('moonlight from the window on Chhotu asleep, side-lit')),
    ('S4', '@l05.start', None, L('warm flashback: Nani\'s lantern from the left, sepia, black corners')),
    ('S5', '@l08.start', None, L('warm flashback: one diya on Mummy\'s face, finger to her lips')),
    ('S6', '@l11.start', None, L('moonlight on Bhaiya mumbling haan; the wall calendar in the window light')),
    ('S7', '@l12.start', None, L('extreme close on Chhotu\'s lips, edge-lit by the moon')),
    ('S8', '@l13.start', 0.2, L('moonlight on Chhotu\'s closed eyes as he speaks')),
    ('S9', '@l15.start', None, L('moonlight bars on Bhaiya\'s pressed lips')),
    ('S10', '@l16.start', None, L('wide: moon shaft from the window, Chhotu sits up in silhouette')),
    ('S11', '@l18.start', None, L('close: moonlight on Bhaiya holding his breath, black around')),
    ('S12', '@l20.start', None, L('back-lit by the window: Chhotu\'s head turns toward camera, rim light only')),
    ('S13', '@l22.start', None, L('moonlight on Bhaiya\'s lips whispering haan')),
    ('S14', '@l23.start', None, L('wide: moon shaft, Chhotu lies back down')),
    ('S15', '@l24.start', None, L('grey dawn from the window, top-down on the two beds pushed together, scrape marks')),
    ('S16', '@l26.start', None, L('kitchen tube light off, grey morning from the door; Mummy holds out her phone')),
    ('S17', '@l29.start', None, L('the phone screen is the only light: the recorder lanes in the dark room')),
    ('S18', '@l34.start', None, L('phone screen light only: the file list scrolls, red tails')),
    ('S19', '@l37.start', None, L('phone screen light only: the floor-plan map, red dots coming closer')),
    ('S20', '@l43.start', None, L('moonlight bars on Bhaiya\'s open eyes; behind the pillow a black shape with a thin rim light')),
    ('S21', '@LAST', 0.0, L('black')),
]
# lights-off grade lifted Dec 15 after gate run 2: the old 0.15/2.3 grade left the median pixel at 7 (65% black)
GRADE = {i: {'amb': 0.35, 'gain': 2.9, 'pow': 1.05, 'lutGam': 0.6, 'lutFloor': 3} for i, *_ in shots}
GRADE.update({i: {**GRADE[i], 'lutGam': 0.42, 'lutFloor': 2} for i in ('S17', 'S18')}); GRADE['S19'] = {**GRADE['S19'], 'lutGam': 0.55}
pshots = []
for i, st, lead, li in shots:
    s = {'id': i, 'start': st, 'light': {**li, **GRADE[i]}}
    if lead is not None: s['lead'] = lead
    pshots.append(s)

picture = {
    'shotpack': 'neend-mein-baat', 'cap_y': 1330, 'fade_in': 0.1,
    'params': {'scares': ['@ANS', '@BHAIYA', '@TURN', '@THIRD', '@PILLOW', '@EAR', '@LAST']},
    'keywords': {'l01': ['नींद'], 'l02': ['जवाब'], 'l03': ['दिया।'], 'l06': ['कोई', 'और'], 'l07': ['सुन'], 'l09': ['हाँ'], 'l11': ['छह', 'साल'],
                 'l13': ['भैया...'], 'l14': ['हाँ'], 'l15': ['चुप'], 'l17': ['बंद'], 'l20': ['मेरी'], 'l22': ['हाँ।'], 'l25': ['सटा'],
                 'l27': ['रिकॉर्ड'], 'l32': ['तीसरी'], 'l33': ['कदम'], 'l36': ['पास।'], 'l42': ['तकिए'], 'l44': ['हाँ'], 'l45': ['अंदर']},
    'hits': [{'at': '@ANS', 'amt': 0.4, 'len': 0.4}, {'at': '@BHAIYA', 'amt': 0.5, 'len': 0.5}, {'at': '@TURN', 'amt': 0.7, 'len': 0.6},
             {'at': '@BED', 'amt': 0.4, 'len': 0.5}, {'at': '@THIRD', 'amt': 1, 'len': 0.9}, {'at': '@PILLOW', 'amt': 0.8, 'len': 0.7},
             {'at': '@LAST', 'amt': 1, 'len': 0.8}],
    'shots': pshots,
}
ev = lambda at, fn, rel, *args, **k: {'at': at, 'fn': fn, 'rel': rel, 'args': list(args), **k}
sound = {
    'seed': 71,
    'voice_fx': [{'line': 'l33', 'echo': [[0.12, 0.25], [0.24, 0.12]], 'echo_lp': 2600},
                 {'line': 'l44', 'echo': [[0.09, 0.3], [0.18, 0.15]], 'echo_lp': 1800},
                 {'line': 'l45', 'echo': [[0.09, 0.3], [0.18, 0.15], [0.27, 0.07]], 'echo_lp': 1800}],
    'bed': {'key': 49.0, 'seed': 23, 'rel': -17, 'measure': [5, 60],
            'tense': [['@l12.start', '@l23.start'], ['@l29.start', '@l43.start'], ['@l43.start', '@LAST+1']],
            'heart': [['@l15.start', '@HAAN'], ['@l37.start', '@PILLOW']],
            'drops': [['@ANS', 0.6], ['@BHAIYA', 0.7], ['@TURN', 0.6], ['@THIRD', 0.8], ['@PILLOW', 0.7], ['@EAR', 0.6], ['@LAST', 0.6]], 'drop_db': -30},
    'room': {'rel': -30, 'gain': 0.18},
    # Dec 15 earshot fixes (Love: fix every issue a check finds): stereo width (mono sum unchanged) and a louder cut whooshes (below); cuts inside designed drops stay silent
    'stereo': {'bed': 3.6, 'room': 2.5},
    'motifs': [{'fn': 'tick', 'from': '@l04.start', 'to': '@l12.start', 'every': 1.0, 'jitter': 0.0, 'floor': -34, 'close_db': -2,
                'keys': [['@l04.start', -32], ['@l11.start', -30]], 'note': 'the bedroom wall clock'}],
    'events': [
        ev(0, 'crickets', -28, 12.0, note='night outside the window'),
        ev('@l15.start', 'crickets', -30, 6.0),
        ev('@l16.w2', 'sheet_drag', -14, 1.2, note='Chhotu sits up in bed'),
        ev('@l16.w3', 'bed_creak_weight', -14, 1.2),
        ev('@l18.start-0.1', 'breath_in', -12, 0.7, note='he holds his breath'),
        ev('@l19.w2', 'breath_in', -14, 0.5, note='Chhotu\'s breath stops too'),
        ev('@l23.w1', 'bed_creak_weight', -16, 1.2, note='he lies back down'),
        ev('@BED-0.4', 'sheet_drag', -18, 1.0, note='the bed was dragged'),
        ev('@l29.start', 'tape_click', -14, note='play'),
        ev('@l37.start', 'footsteps', -24, 3, 0.45, note='far away, in the lane'),
        ev('@l38.start', 'creak', -20, 1.0, note='the gate'),
        ev('@l39.start', 'footsteps', -18, 2, 0.4, note='on the stairs'),
        ev('@l40.start', 'knock', -16, 0.4, note='the bedroom door'),
        ev('@PILLOW-0.5', 'creature_breath', -14, 1.4),
        ev('@EAR-0.9', 'ear_breath', -8, 1.0),
        ev('@LAST+0.65', 'thud', -12, 0.3, note='cut to black'),
    ],
    'hit_kinds': {
        'big': [{'fn': 'boom', 'args': [3.0], 'offset': -0.03}, {'fn': 'stinger', 'args': [2.6], 'offset': -0.02, 'bus': 'fx', 'rel_add': -6}],
        'soft': [{'fn': 'boom', 'args': [2.0, 50], 'offset': -0.03}, {'fn': 'stinger', 'args': [1.8], 'bus': 'fx', 'rel_add': -6}],
        'reveal': [{'fn': 'riser', 'args': [1.8], 'offset': -1.8, 'bus': 'fx', 'rel_add': -14},
                   {'fn': 'boom', 'args': [3.5, 38], 'offset': -0.03}, {'fn': 'stinger', 'args': [3.0], 'offset': -0.02, 'bus': 'fx', 'rel_add': -6}],
        'last': [{'fn': 'sub_hit', 'args': [2.4]}, {'fn': 'boom', 'args': [2.6, 40], 'offset': 0.02}],
        # under a LOW line: a low boom only (no stinger in the speech band), so the quiet words stay heard
        'under': [{'fn': 'boom', 'args': [2.0, 45], 'offset': -0.03}],
        'reveal_under': [{'fn': 'riser', 'args': [1.8], 'offset': -1.8, 'bus': 'fx', 'rel_add': -14}, {'fn': 'boom', 'args': [3.5, 38], 'offset': -0.03}],
        'after': [{'fn': 'stinger', 'args': [2.2], 'bus': 'fx', 'rel_add': -6}],
    },
    'hits': [{'at': '@ANS', 'rel': -6, 'kind': 'under'}, {'at': '@BHAIYA', 'rel': -6, 'kind': 'under'}, {'at': '@TURN', 'rel': 5, 'kind': 'soft'},
             {'at': '@THIRD', 'rel': -4, 'kind': 'reveal_under'}, {'at': '@l33.end+0.05', 'rel': 2, 'kind': 'after'}, {'at': '@PILLOW', 'rel': 7, 'kind': 'big'}, {'at': '@LAST', 'rel': 10.5, 'kind': 'last'}],
    # every cut gets a whoosh; -16 -> -14 and one in-shot event added after earshot heard no sound there (Dec 15)
    'whoosh': {'rel': -14, 'lead': 0.04, 'len': 0.4, 'at': [f"{st}-{0.12 if ld is None else ld}" for _, st, ld, _ in shots if isinstance(st, str)] + [93.93]},
}
plan = {
    'slug': 'neend-mein-baat-v1', 'title': 'नींद में बात (v2.1 script, first build)', 'kind': 'original', 'light': 'night', 'fps': 30,
    'build_dir': '/root/work/neend/build', 'out_dir': OUT,
    'voice': {'file': OUT + '/voice.wav', 'note': 'Speechify Shlok narrator (tempo 1.18), Kalpa Kiara Nani (-2.5 st) / Mummy, Kalpa Sana Chhotu (+2 st), Speechify Aditya -3 st for the thing; LOW -8 dB, WHISPER -11 dB; takes picked by Whisper'},
    'duration': '@END', 'captions': {'hold_after_s': 0.6}, 'lines': lines, 'anchors': anchors,
    'picture': picture, 'sound': sound, 'master': {'lufs': -15.8, 'tp': -2.0},  # Dec 16: AAC adds up to ~0.6 dB of true peak; -1.5 came out -0.9 dBTP after the mux
    'cover': {'at': 0.9, 'y': 560, 'lines': ['नींद में *जवाब*', 'मत देना']},
    'ship': {
        'variety_slug': 'neend-mein-baat-v1', 'posting': OUT + '/POSTING.md',
        'pace_band': [2.2, 3.9], 'key_words': ['जवाब', 'हाँ', 'तीसरी'],
        'variety': {'subgenre': 'psychological, sleep-talk entity', 'format': 'first-person confession', 'ending': 'the threat whispers to you'},
        'twist_t': '@THIRD',
        'cover_no_twist': 'Two beds in moonlight with Chhotu murmuring in his sleep and the rule text (the hook, first 2 s). No phone, no third voice lane, no map, no shape behind the pillow.',
        'listen_log': 'listen.md',
        'assets_used': ['neend-mein-baat', 'originals-kit', 'sfx-core'],
        'reel_gate': {'night': True, 'max': 105, 'gates': 'GATES.md',
                      'threat': [['@l12.start', '@l23.start'], ['@l32.start', '@l36.end'], ['@l43.start', '@l45.end']],
                      'holds': [['@LAST+0.6', '@END']]},
    },
}
json.dump(plan, open(os.path.join(HERE, 'plan.json'), 'w'), ensure_ascii=False, indent=1)
print('plan.json', len(lines), 'lines')
