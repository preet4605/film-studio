#!/usr/bin/env python3
"""Writes plan.json for नींद का झटका v1 (Dec 16 2026, doomsday_penguin, NIGHT 9-10 PM). Voice: Kalpa Aman narrator, a paragraph per call
(tempo/pauses in /root/work/neend-ka-jhatka/cfg.json), LOW -8 dB, WHISPER -11 dB, takes picked by Whisper.
Script: /channel_private/scripts/2026-12-16-neend-ka-jhatka.md. Edit here, not in plan.json. usage: python3 make_plan.py [script.txt]"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from plan_common import lines_from
OUT = '/mnt/project-files/films/originals/neend-ka-jhatka/v1'
SCRIPT = sys.argv[1] if len(sys.argv) > 1 else '/root/work/neend-ka-jhatka/script.txt'
SCENE = {f'l{n:02d}': 'B1' if n <= 14 else 'B2' if n <= 18 else 'B3' if n <= 33 else 'B4' if n <= 40 else 'B5' for n in range(1, 43)}
LOWS = [10, 18, 24, 38, 42]; WHISPERS = [30, 31]
DELIV = {**{f'l{n:02d}': 'low' for n in LOWS}, **{f'l{n:02d}': 'whisper' for n in WHISPERS}}
lines = lines_from(SCRIPT, SCENE.get, DELIV)

anchors = {'JOLT1': 'l01.w3', 'BODY': 'l10.start', 'RISE': 'l11.start', 'SNAP': 'l13.start', 'FACE': 'l18.start', 'EYES': 'l24.start',
           'GRIP': 'l27.start', 'CHHOTU': 'l28.start', 'INSIDE': 'l31.start', 'THIRD': 'l34.start', 'PULLED': 'l38.start', 'TURN': 'l40.start',
           'LAST': 'l42.end+0.3', 'END': 'l42.end+3.6'}
L = lambda src, **o: {'source': src, **o}
shots = [
    ('S1', 0, None, L('blue moonlight from the window across your bed; you jolt')),
    ('S2', '@l04.start', None, L('moonlight edge on your closed eyes, black around')),
    ('S3', '@l07.start', None, L('side view, moon shaft on the bed; your pale outline lifts')),
    ('S4', '@l09.start', None, L('thermal scan: the only light is the scan colours', lutGam=0.63)),
    ('S5', '@l12.start', 0.1, L('moon shaft on the bed as the outline snaps back')),
    ('S6', '@l15.start', None, L('edge light from the window through the sheet over a face', lutGam=0.95)),
    ('S7', '@l19.start', None, L('moonlight on Chhotu asleep on the floor mattress; Mummy as a warm memory', warm=0.9)),
    ('S8', '@l22.start', None, L('moonlight on the wall clock, then on Chhotu\'s face', lutGam=0.66)),
    ('S9', '@CHHOTU', None, L('thermal scan of Chhotu: scan colours only', lutGam=0.55)),
    ('S10', '@l32.start', None, L('house plan from above, moonlit blue', lutGam=0.6)),
    ('S11', '@THIRD', None, L('moon shaft on the bed, red under it', lutGam=0.64)),
    ('S12', '@l41.start', None, L('moonlight on your bed again; the last jolt')),
    ('S13', '@LAST', 0.0, L('black')),
]
GRADE = {'amb': 0.35, 'gain': 2.9, 'pow': 1.05, 'lutGam': 0.78, 'lutFloor': 3}
pshots = []
for i, st, lead, li in shots:
    s = {'id': i, 'start': st, 'light': {**GRADE, **li}}
    if lead is not None: s['lead'] = lead
    pshots.append(s)

picture = {
    'shotpack': 'neend-ka-jhatka', 'cap_y': 1330, 'fade_in': 0.0,
    'params': {'scares': ['@BODY', '@RISE', '@FACE', '@EYES', '@GRIP', '@INSIDE', '@PULLED', '@LAST']},
    'keywords': {'l01': ['झटका'], 'l02': ['आँख'], 'l04': ['तीन', 'नियम'], 'l06': ['न', 'लगे।'], 'l08': ['बाहर'], 'l10': ['नाप'], 'l11': ['ऊपर'],
                 'l13': ['वापस'], 'l14': ['रोज़'], 'l17': ['नीचे'], 'l18': ['चेहरे'], 'l20': ['हिलाकर'], 'l21': ['घोड़े'], 'l22': ['साँस'],
                 'l25': ['पीछे'], 'l26': ['उल्टा'], 'l27': ['कलाई'], 'l28': ['कभी'], 'l31': ['कोई', 'और'], 'l33': ['किसे'], 'l37': ['ख़ुद'],
                 'l38': ['खींचे'], 'l40': ['करवट'], 'l41': ['शुक्र'], 'l42': ['तुम', 'नहीं']},
    'hits': [{'at': '@JOLT1', 'amt': 0.5, 'len': 0.4}, {'at': '@BODY', 'amt': 0.6, 'len': 0.6}, {'at': '@RISE', 'amt': 0.5, 'len': 0.5},
             {'at': '@FACE', 'amt': 0.6, 'len': 0.6}, {'at': '@EYES', 'amt': 0.8, 'len': 0.7}, {'at': '@GRIP', 'amt': 0.7, 'len': 0.6},
             {'at': '@INSIDE', 'amt': 1, 'len': 0.9}, {'at': '@PULLED', 'amt': 0.8, 'len': 0.7}, {'at': '@LAST', 'amt': 1, 'len': 0.8}],
    'shots': pshots,
}
ev = lambda at, fn, rel, *args, **k: {'at': at, 'fn': fn, 'rel': rel, 'args': list(args), **k}
sound = {
    'seed': 162,
    'bed': {'key': 46.0, 'seed': 29, 'rel': -17, 'measure': [5, 50],
            'tense': [['@l09.start', '@l14.end'], ['@l22.start', '@l31.end'], ['@THIRD', '@LAST+1']],
            'heart': [['@l15.start', '@l18.end'], ['@l22.start', '@GRIP'], ['@l35.start', '@TURN']],
            'drops': [['@BODY', 0.6], ['@FACE', 0.6], ['@EYES', 0.6], ['@INSIDE', 0.8], ['@PULLED', 0.6], ['@LAST', 0.6]], 'drop_db': -30},
    'room': {'rel': -30, 'gain': 0.18},
    'stereo': {'bed': 3.6, 'room': 2.5},
    'motifs': [{'fn': 'tick', 'from': '@l04.start', 'to': '@l09.start', 'every': 1.0, 'jitter': 0.0, 'floor': -34, 'close_db': -2,
                'keys': [['@l04.start', -32]], 'note': 'the bedroom wall clock'}],
    'events': [
        ev(0, 'crickets', -28, 10.0, note='night outside the window'),
        ev('@JOLT1', 'bed_creak_weight', -12, 0.8, note='your body jerks'),
        ev('@l08.start', 'breath_in', -18, 0.8, note='the outline slips out'),
        ev('@RISE', 'sheet_drag', -14, 1.4, note='it slides up inside the mattress'),
        ev('@RISE+0.37', 'tick', -18, note='earshot: in-shot change as it rises'),
        ev('@SNAP', 'bed_creak_weight', -10, 0.8, note='the snap back'),
        ev('@SNAP+0.15', 'thud', -16, 0.25),
        ev('@l17.start', 'creature_breath', -14, 1.6, note='under the sheet, at your face'),
        ev('@l21.start', 'crickets', -30, 4.0),
        ev('@l23.start', 'sheet_drag', -16, 0.8, note='you shake him'),
        ev('@EYES-0.2', 'breath_in', -12, 0.6),
        ev('@l26.start', 'joint_click', -8, note='his arm bends the wrong way'),
        ev('@GRIP', 'thud', -14, 0.2, note='the grip'),
        ev('@GRIP+0.45', 'tick', -18, note='earshot: unsounded in-shot change after the grip'),
        ev('@THIRD-0.11', 'thud', -16, 0.25, note='earshot: cut to the third rule'),
        ev('@THIRD+0.32', 'tick', -18, note='earshot: in-shot change'),
        ev('@l36.start', 'sheet_drag', -14, 2.0, note='sinking through the mattress'),
        ev('@TURN', 'bed_creak_weight', -14, 1.2, note='your body turns on its side'),
        ev('@l42.start+0.2', 'bed_creak_weight', -12, 0.8, note='the last jolt'),
        ev('@LAST+0.41', 'thud', -12, 0.3, note='cut to black (earshot: the picture goes black at +0.41)'),
    ],
    'hit_kinds': {
        'big': [{'fn': 'boom', 'args': [3.0], 'offset': -0.03}, {'fn': 'stinger', 'args': [2.6], 'offset': -0.02, 'bus': 'fx', 'rel_add': -6}],
        'soft': [{'fn': 'boom', 'args': [2.0, 50], 'offset': -0.03}, {'fn': 'stinger', 'args': [1.8], 'bus': 'fx', 'rel_add': -6}],
        'reveal_under': [{'fn': 'riser', 'args': [1.8], 'offset': -1.8, 'bus': 'fx', 'rel_add': -14}, {'fn': 'boom', 'args': [3.5, 38], 'offset': -0.03}],
        'last': [{'fn': 'sub_hit', 'args': [2.4]}, {'fn': 'boom', 'args': [2.6, 40], 'offset': 0.02}],
        'under': [{'fn': 'boom', 'args': [2.0, 45], 'offset': -0.03}],
    },
    'hits': [{'at': '@BODY', 'rel': -6, 'kind': 'under'}, {'at': '@RISE', 'rel': 2, 'kind': 'soft'}, {'at': '@FACE', 'rel': -6, 'kind': 'under'},
             {'at': '@EYES', 'rel': -5, 'kind': 'under'}, {'at': '@GRIP', 'rel': 5, 'kind': 'big'}, {'at': '@INSIDE', 'rel': -4, 'kind': 'reveal_under'},
             {'at': '@PULLED', 'rel': -5, 'kind': 'under'}, {'at': '@LAST', 'rel': 10.5, 'kind': 'last'}],
    'whoosh': {'rel': -13, 'lead': 0.04, 'len': 0.4, 'at': [f"{st}-{0.06 if ld is None else ld}" for _, st, ld, _ in shots if isinstance(st, str)]},
}
plan = {
    'slug': 'neend-ka-jhatka-v1', 'title': 'नींद का झटका (first build)', 'kind': 'original', 'light': 'night', 'fps': 30,
    'build_dir': '/root/work/neend-ka-jhatka/build', 'out_dir': OUT,
    'voice': {'file': '/root/work/neend-ka-jhatka/voice/voice.wav', 'note': 'Kalpa Aman narrator, voiced a paragraph per call (scripts/para_voice.py) and cut by Whisper; LOW -8 dB, WHISPER -11 dB'},
    'duration': '@END', 'captions': {'hold_after_s': 0.6}, 'lines': lines, 'anchors': anchors,
    'picture': picture, 'sound': sound, 'master': {'lufs': -15.8, 'tp': -2.0},
    'cover': {'at': 0.9, 'y': 560, 'lines': ['झटका लगे तो', '*आँख मत खोलना*']},
    'ship': {
        'variety_slug': 'neend-ka-jhatka-v1', 'posting': OUT + '/POSTING.md',
        'pace_band': [2.2, 3.9], 'key_words': ['झटका', 'गद्दे', 'छोटू'],
        'key_heard_as': {'झटका': ['जटका', 'जटके']},
        'variety': {'subgenre': 'body horror, sleep (hypnic jerk)', 'format': 'three rules, second person', 'ending': 'a test the viewer takes tonight'},
        'twist_t': '@INSIDE',
        'cover_no_twist': 'Frame 1: you in bed in moonlight mid-jolt, with the rule text. No mattress body, no Chhotu.',
        'listen_log': 'listen.md',
        'assets_used': ['neend-ka-jhatka', 'originals-kit', 'rule-card-slam', 'sfx-core'],
        'reel_gate': {'night': True, 'max': 105, 'gates': 'GATES.md',
                      'threat': [['@l09.start', '@l14.start'], ['@EYES', '@CHHOTU'], ['@THIRD', '@l40.end']],
                      'holds': [['@LAST+0.6', '@END']]},
    },
}
json.dump(plan, open(os.path.join(HERE, 'plan.json'), 'w'), ensure_ascii=False, indent=1)
print('plan.json', len(lines), 'lines')
