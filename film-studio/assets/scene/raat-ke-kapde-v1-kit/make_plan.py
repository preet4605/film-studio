#!/usr/bin/env python3
"""Writes plan.json for रात के कपड़े v1 (Dec 16 2026, doomsday_penguin, DAY slot ~10 AM). Voice: Speechify shlok narrator
(tempo 1.35, pauses x0.75), LOW -8 dB, WHISPER -11 dB, takes picked by Whisper. Script: /channel_private/scripts/2026-12-16-raat-ke-kapde.md.
Edit here, not in plan.json. usage: python3 make_plan.py [script.txt]"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from plan_common import lines_from
OUT = '/mnt/project-files/films/originals/raat-ke-kapde/v1'
SCRIPT = sys.argv[1] if len(sys.argv) > 1 else '/root/work/raat-ke-kapde/script.txt'
SCENE = {}
for n in range(1, 47):
    SCENE[f'l{n:02d}'] = 'B1' if n <= 9 else 'B2' if n <= 21 else 'B3' if n <= 31 else 'B4' if n <= 37 else 'B5'
LOWS = [8, 13, 21, 37, 43, 46]; WHISPERS = [34, 35]
DELIV = {**{f'l{n:02d}': 'low' for n in LOWS}, **{f'l{n:02d}': 'whisper' for n in WHISPERS}}
lines = lines_from(SCRIPT, SCENE.get, DELIV)

anchors = {'FINGERS': 'l13.start', 'RULE1': 'l15.start', 'SLEEVES': 'l21.w2', 'RULE2': 'l22.start', 'ELBOW': 'l26.start',
           'SQUEEZE': 'l28.w2', 'DOORS': 'l29.start', 'TWIST': 'l35.start', 'RULE3': 'l38.start', 'SIX': 'l43.start',
           'LAST': 'l46.end+0.3', 'END': 'l46.end+3.6'}
L = lambda src, **o: {'source': src, **o}
DAY = {'skip': True}
MOON = {'amb': 0.3, 'gain': 2.8, 'pow': 1.1, 'lutGam': 0.66, 'lutFloor': 3}
shots = [
    ('S1', 0, None, L('dawn day sun on the balcony line, a dripping shirt', **DAY)),
    ('S2', '@l04.start', None, L('morning day sun, push into the dark collar', **DAY)),
    ('S3', '@l07.start', None, L('warm day memory of Dadi', **DAY)),
    ('S4', '@l08.start', None, L('moonlight on the balcony line, night time-lapse', **MOON)),
    ('S5', '@l10.start', None, L('morning sun through the window, day', **DAY)),
    ('S6', '@l12.start', None, L('morning sun on the neck, macro, day', **DAY)),
    ('S7', '@l14.start', None, L('morning sun, day', **DAY)),
    ('S8', '@l16.start', None, L('day kitchen, morning sun on the scale', **DAY)),
    ('S9', '@l18.start', None, L('office lift fluorescent day light, mirror wall', **DAY)),
    ('S10', '@l23.start', None, L('office lift fluorescent day light', **DAY)),
    ('S11', '@l27.start', 0.1, L('office lift fluorescent day light, red rises', **DAY)),
    ('S12', '@DOORS', None, L('bright office day light on floor 9', **DAY)),
    ('S13', '@l32.start', None, L('bright metro day light', **DAY)),
    ('S14', '@RULE3', None, L('morning sun on the arm and scissors, day', **DAY)),
    ('S15', '@l44.start', None, L('moonlight on the balcony line at night', **MOON)),
    ('S16', '@LAST', 0.0, L('black', **DAY)),
]
pshots = []
for i, st, lead, li in shots:
    s = {'id': i, 'start': st, 'light': li}
    if lead is not None: s['lead'] = lead
    pshots.append(s)

picture = {
    'shotpack': 'raat-ke-kapde', 'cap_y': 1330, 'fade_in': 0.0,
    'params': {'scares': ['@FINGERS', '@SLEEVES', '@ELBOW', '@SQUEEZE', '@SIX', '@LAST']},
    'keywords': {'l01': ['बालकनी'], 'l02': ['मत', 'पहनना।'], 'l03': ['ओस'], 'l04': ['तीन', 'नियम'], 'l06': ['मना'], 'l07': ['भूत'],
                 'l08': ['बिना', 'हड्डियों'], 'l09': ['सो'], 'l10': ['ठंडी'], 'l13': ['उँगलियाँ'], 'l15': ['पहला'], 'l16': ['भारी'],
                 'l17': ['आईना'], 'l21': ['आस्तीनें'], 'l22': ['दूसरा'], 'l23': ['लंबी'], 'l24': ['मोड़ना'], 'l26': ['कोहनी'],
                 'l28': ['गर्दन'], 'l29': ['नौवें'], 'l33': ['नहीं'], 'l35': ['भूत'], 'l37': ['खाल'], 'l38': ['तीसरा'],
                 'l40': ['खींचना'], 'l41': ['कैंची'], 'l42': ['गिनना।'], 'l43': ['उँगलियाँ'], 'l46': ['कल', 'रात']},
    'hits': [{'at': '@FINGERS', 'amt': 0.5, 'len': 0.5}, {'at': '@SLEEVES', 'amt': 0.4, 'len': 0.4}, {'at': '@ELBOW', 'amt': 0.6, 'len': 0.6},
             {'at': '@SQUEEZE', 'amt': 1, 'len': 0.9}, {'at': '@TWIST', 'amt': 0.5, 'len': 0.6}, {'at': '@SIX', 'amt': 0.7, 'len': 0.7},
             {'at': '@LAST', 'amt': 1, 'len': 0.8}],
    'shots': pshots,
}
ev = lambda at, fn, rel, *args, **k: {'at': at, 'fn': fn, 'rel': rel, 'args': list(args), **k}
sound = {
    'seed': 116,
    'bed': {'key': 44.0, 'seed': 31, 'rel': -16, 'measure': [5, 55],
            'tense': [['@l08.start', '@l09.end'], ['@l12.start', '@l14.start'], ['@l18.start', '@l31.end'], ['@l38.start', '@LAST+1']],
            'heart': [['@l12.start', '@FINGERS+1'], ['@l26.start', '@DOORS']],
            'thin_from': '@l10.start', 'thin_to': '@l12.start', 'thin_keep': 0.9,
            'drops': [['@FINGERS', 0.6], ['@SLEEVES', 0.5], ['@ELBOW', 0.6], ['@SQUEEZE', 0.6], ['@TWIST', 0.6], ['@SIX', 0.6], ['@LAST', 0.6]], 'drop_db': -30},
    'room': {'rel': -30, 'gain': 0.18},
    'stereo': {'bed': 3.6, 'room': 2.5},
    'events': [
        ev(0, 'chirp', -26, note='dawn birds on the balcony'),
        ev(0.4, 'clink', -30, hp=3500, note='a drop off the shirt'),
        ev(1.3, 'clink', -30, hp=3500), ev(2.2, 'clink', -30, hp=3500),
        ev('@l08.start', 'crickets', -30, 3.0, note='the night insert'),
        ev('@l10.start', 'chirp', -26, note='morning again'),
        ev('@FINGERS-0.1', 'sheet_drag', -14, 0.9, note='wet cloth slide at the collar'),
        ev('@l18.start', 'switch_click', -22, note='lift button'),
        ev('@SQUEEZE', 'breath_in', -10, 0.8, note='choking gasp'), ev('@ELBOW', 'joint_click', -12, note='the second elbow bends'),
        ev('@DOORS-0.3', 'ding', -16, note='lift on 9'),
        ev('@l41.w0', 'tick', -18, note='scissors snip'), ev('@l42.w2', 'tick', -18), ev('@l42.w5', 'tick', -18),
        ev('@l44.start', 'crickets', -30, 6.0, note='night again'),
        ev('@LAST+0.65', 'thud', -12, 0.3, note='cut to black'),
        ev('@l17.start-0.17', 'tick', -16, note='the scale card changes (earshot: unsounded visual event)'),
        ev('@l35.start+0.43', 'tick', -16, note='the twist frame changes (earshot: unsounded visual event)'),
    ],
    'hit_kinds': {
        'big': [{'fn': 'boom', 'args': [3.0], 'offset': -0.03}, {'fn': 'stinger', 'args': [2.6], 'offset': -0.02, 'bus': 'fx', 'rel_add': -6}],
        'soft': [{'fn': 'boom', 'args': [2.0, 50], 'offset': -0.03}, {'fn': 'stinger', 'args': [1.8], 'bus': 'fx', 'rel_add': -6}],
        'reveal': [{'fn': 'riser', 'args': [1.8], 'offset': -1.8, 'bus': 'fx', 'rel_add': -14},
                   {'fn': 'boom', 'args': [3.5, 38], 'offset': -0.03}, {'fn': 'stinger', 'args': [3.0], 'offset': -0.02, 'bus': 'fx', 'rel_add': -6}],
        'last': [{'fn': 'sub_hit', 'args': [2.4]}, {'fn': 'boom', 'args': [2.6, 40], 'offset': 0.02}],
        'under': [{'fn': 'boom', 'args': [2.0, 45], 'offset': -0.03}],
        'after': [{'fn': 'stinger', 'args': [2.2], 'bus': 'fx', 'rel_add': -6}],
    },
    'hits': [{'at': '@FINGERS', 'rel': -5, 'kind': 'under'}, {'at': '@l13.end+0.05', 'rel': 2, 'kind': 'after'},
             {'at': '@SLEEVES', 'rel': -6, 'kind': 'under'}, {'at': '@ELBOW', 'rel': 4, 'kind': 'soft'}, {'at': '@SQUEEZE', 'rel': 7, 'kind': 'big'},
             {'at': '@TWIST', 'rel': -6, 'kind': 'under'}, {'at': '@SIX', 'rel': -5, 'kind': 'under'}, {'at': '@l43.end+0.05', 'rel': 2, 'kind': 'after'},
             {'at': '@LAST', 'rel': 10.5, 'kind': 'last'}],
    'whoosh': {'rel': -12, 'lead': 0.04, 'len': 0.4, 'at': [f"{st}-{0.06 if ld is None else ld}" for _, st, ld, _ in shots if isinstance(st, str)]},
}
plan = {
    'slug': 'raat-ke-kapde-v1', 'title': 'रात के कपड़े (first build)', 'kind': 'original', 'light': 'day', 'fps': 30,
    'build_dir': '/root/work/raat-ke-kapde/build', 'out_dir': OUT,
    'voice': {'file': '/root/work/raat-ke-kapde/voice/voice.wav', 'note': 'Speechify shlok narrator (tempo 1.35, pauses x0.75); LOW -8 dB, WHISPER -11 dB; takes picked by Whisper'},
    'duration': '@END', 'captions': {'hold_after_s': 0.6}, 'lines': lines, 'anchors': anchors,
    'picture': picture, 'sound': sound, 'master': {'lufs': -15.8, 'tp': -2.0},
    'cover': {'at': 0.9, 'y': 560, 'lines': ['रात का कपड़ा', '*सुबह मत पहनना*']},
    'ship': {
        'variety_slug': 'raat-ke-kapde-v1', 'posting': OUT + '/POSTING.md',
        'pace_band': [2.2, 3.9], 'key_words': ['बालकनी', 'आस्तीनें', 'कोहनी', 'कैंची'],
        'key_heard_as': {'सुबह': ['सुभा']},  # Dec 16 voice test: all 3 Speechify voices' clean सुबह is heard सुभा
        'variety': {'subgenre': 'everyday-object body horror (night-dried clothes)', 'format': 'SHAPE A three rules, second person', 'ending': 'test question to the viewer'},
        'twist_t': '@TWIST',
        'cover_no_twist': 'Frame 1: a dripping shirt on a balcony line at dawn, nothing in it, with the rule text. No fingers, no lift, no sleeves on a throat.',
        'listen_log': 'listen.md',
        'assets_used': ['raat-ke-kapde', 'originals-kit', 'rule-card-slam', 'sfx-core'],
        'reel_gate': {'night': False, 'max': 160, 'gates': 'GATES.md',
                      'threat': [['@l12.start', '@l14.start'], ['@l26.start', '@l31.end']],
                      'holds': [['@LAST+0.6', '@END']]},
    },
}
json.dump(plan, open(os.path.join(HERE, 'plan.json'), 'w'), ensure_ascii=False, indent=1)
print('plan.json', len(lines), 'lines')
