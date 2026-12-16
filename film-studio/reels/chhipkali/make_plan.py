#!/usr/bin/env python3
"""Writes plan.json for छिपकली बनाम दीवार वाली v1 (Dec 16 2026, horrorbypreet, NIGHT 9-10 PM, SHAPE B). Voice: narrator picked
by take (tempo/pauses in /root/work/chhipkali/cfg.json), LOW -8 dB, WHISPER -11 dB, takes picked by Whisper.
Script: /channel_private/scripts/2026-12-16-chhipkali-banaam-deewar-wali.md. Edit here, not in plan.json. usage: python3 make_plan.py [script.txt]"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from plan_common import lines_from
OUT = '/mnt/project-files/films/originals/chhipkali/v1'
SCRIPT = sys.argv[1] if len(sys.argv) > 1 else '/root/work/chhipkali/script.txt'
SCENE = {f'l{n:02d}': 'B1' if n <= 11 else 'B2' if n <= 20 else 'B3' if n <= 33 else 'B4' if n <= 40 else 'B5' for n in range(1, 43)}
LOWS = [7, 11, 23, 40, 42]; WHISPERS = [32, 33]
DELIV = {**{f'l{n:02d}': 'low' for n in LOWS}, **{f'l{n:02d}': 'whisper' for n in WHISPERS}}
lines = lines_from(SCRIPT, SCENE.get, DELIV)

anchors = {'VS': 'l06.start', 'FACE': 'l11.start', 'PULL': 'l14.start', 'SPRAY': 'l19.start', 'ARM': 'l23.start', 'ELBOW': 'l25.start',
           'DROP': 'l27.start', 'OMEN': 'l32.start', 'TAIL': 'l35.start', 'YANK': 'l38.w2', 'CRACK': 'l40.start',
           'LAST': 'l42.end+0.3', 'END': 'l42.end+3.6'}
L = lambda src, **o: {'source': src, **o}
shots = [
    ('S1', 0, None, L('moonlight from the window across the wall and the lizard', lutGam=1.45)),
    ('S2', '@l05.start', None, L('VS card, its own light', lutGam=0.5)),
    ('S3', '@l08.start', None, L('moonlight raking across the damp patch', lutGam=1.5)),
    ('S4', '@l12.start', None, L('thermal scan: the only light is the scan colours', lutGam=0.6)),
    ('S5', '@l15.start', None, L('moonlight on the lizard high on the wall', lutGam=1.5)),
    ('S6', '@l19.start', None, L('warm bulb memory: the spray', warm=0.9, lutGam=1.0)),
    ('S7', '@l21.start', None, L('2 AM blue moonlight on the wet pillow')),
    ('S8', '@ARM', None, L('moonlight edge on the arm and your face', lutGam=1.35)),
    ('S9', '@l26.start', None, L('phone torch from below plus moonlight', lutGam=0.6)),
    ('S10', '@l31.start', None, L('warm Dadi memory, then dark moonlit wall', warm=0.6, lutGam=1.4)),
    ('S11', '@l34.start', None, L('moonlight shaft through plaster dust', lutGam=1.15)),
    ('S12', '@l39.start', None, L('morning blue light from the window', lutGam=0.9)),
    ('S13', '@l41.start', None, L('moonlight on the wall again', lutGam=1.5)),
    ('S14', '@LAST', 0.0, L('black')),
]
GRADE = {'amb': 0.35, 'gain': 2.9, 'pow': 1.05, 'lutGam': 1.3, 'lutFloor': 3}
pshots = []
for i, st, lead, li in shots:
    s = {'id': i, 'start': st, 'light': {**GRADE, **li}}
    if lead is not None: s['lead'] = lead
    pshots.append(s)

picture = {
    'shotpack': 'chhipkali', 'cap_y': 1330, 'fade_in': 0.0,
    'params': {'scares': ['@FACE', '@PULL', '@ARM', '@ELBOW', '@DROP', '@TAIL', '@CRACK', '@LAST']},
    'keywords': {'l02': ['भगाना', 'मत।'], 'l04': ['पहरेदार'], 'l05': ['रक्षक।'], 'l07': ['ख़ौफ़।'], 'l09': ['सीलन'], 'l11': ['चेहरा'],
                 'l12': ['प्लास्टर'], 'l14': ['अंदर'], 'l16': ['घूरती'], 'l18': ['बाहर'], 'l19': ['स्प्रे'], 'l20': ['ख़ाली'], 'l21': ['गीला'],
                 'l23': ['हाथ'], 'l25': ['कोहनी'], 'l27': ['सीने'], 'l29': ['बिल्ली'], 'l30': ['हिलना', 'मत।'], 'l32': ['अपशकुन'], 'l33': ['बचाने'],
                 'l35': ['पूँछ'], 'l37': ['उँगली'], 'l38': ['छूट'], 'l39': ['बिना', 'पूँछ।'], 'l40': ['दरार'], 'l41': ['गिनना।'], 'l42': ['हटा', 'लेना।']},
    'hits': [{'at': '@VS', 'amt': 0.5, 'len': 0.4}, {'at': '@FACE', 'amt': 0.6, 'len': 0.6}, {'at': '@PULL', 'amt': 0.6, 'len': 0.6},
             {'at': '@ARM', 'amt': 0.8, 'len': 0.7}, {'at': '@ELBOW', 'amt': 0.7, 'len': 0.6}, {'at': '@DROP', 'amt': 1, 'len': 0.8},
             {'at': '@TAIL', 'amt': 0.6, 'len': 0.5}, {'at': '@CRACK', 'amt': 0.6, 'len': 0.6}, {'at': '@LAST', 'amt': 1, 'len': 0.8}],
    'shots': pshots,
}
ev = lambda at, fn, rel, *args, **k: {'at': at, 'fn': fn, 'rel': rel, 'args': list(args), **k}
sound = {
    'seed': 171,
    'bed': {'key': 44.0, 'seed': 31, 'rel': -17, 'measure': [5, 50],
            'tense': [['@l12.start', '@l18.end'], ['@l21.start', '@l30.end'], ['@CRACK', '@LAST+1']],
            'heart': [['@l21.start', '@ARM'], ['@DROP', '@l31.start'], ['@TAIL', '@YANK']],
            'drops': [['@FACE', 0.6], ['@ARM', 0.6], ['@DROP', 0.8], ['@OMEN', 0.6], ['@LAST', 0.6]], 'drop_db': -30},
    'room': {'rel': -30, 'gain': 0.18},
    'stereo': {'bed': 3.6, 'room': 2.5},
    'events': [
        ev(0, 'crickets', -28, 10.0, note='night outside the window'),
        ev('@l02.start', 'chirp', -20, note='the lizard chirps'),
        ev('@VS', 'slam', -12, note='VS card slams in'),
        ev('@FACE-0.1', 'creature_breath', -16, 1.4, note='the damp face breathes'),
        ev('@PULL', 'sheet_drag', -14, 1.2, note='the pillow corner sinks into the wall'),
        ev('@PULL+0.03', 'thud', -16, 0.25, note='earshot: the pull lands with no onset'),
        ev('@l13.start', 'scrape', -18, 1.0, note='fingers press out against the paint'),
        ev('@l16.start', 'chirp', -22),
        ev('@SPRAY', 'brush', -12, 1.4, note='the repellent spray hiss'),
        ev('@l20.start', 'scrape', -22, 0.6, note='lizards scatter'),
        ev('@l22.start', 'sheet_drag', -18, 1.0, note='hair drawn to the wall'),
        ev('@ARM', 'scrape', -10, 1.6, note='plaster cracks round the arm'),
        ev('@ARM+0.3', 'creature_breath', -14, 1.6),
        ev('@ELBOW', 'joint_click', -8, note='the arm goes in to the elbow'),
        ev('@DROP', 'thud', -8, 0.35, note='the lizard lands on your chest'),
        ev('@l29.start', 'croak_clicks', -16, 1.0, note='lizard clicks in your face'),
        ev('@l34.start', 'nail_scratch', -18, 1.4, note='it crawls to your wrist'),
        ev('@TAIL', 'squeal', -18, 0.4, note='the tail drops'),
        ev('@l36.start', 'tick', -16, note='the tail twitches in her fist'),
        ev('@l36.start+0.35', 'tick', -18),
        ev('@l36.start+0.7', 'tick', -17),
        ev('@YANK', 'whoosh', -10, 0.5, note='she yanks the tail in'),
        ev('@l38.w5', 'sheet_drag', -12, 1.0, note='your arm slides free'),
        ev('@CRACK', 'tick', -18, note='tail tip twitching in the crack'),
        ev('@CRACK+0.4', 'tick', -20),
        ev('@l41.start', 'crickets', -30, 4.0),
        ev('@LAST+0.65', 'thud', -12, 0.3, note='cut to black'),
    ],
    'hit_kinds': {
        'big': [{'fn': 'boom', 'args': [3.0], 'offset': -0.03}, {'fn': 'stinger', 'args': [2.6], 'offset': -0.02, 'bus': 'fx', 'rel_add': -6}],
        'soft': [{'fn': 'boom', 'args': [2.0, 50], 'offset': -0.03}, {'fn': 'stinger', 'args': [1.8], 'bus': 'fx', 'rel_add': -6}],
        'reveal_under': [{'fn': 'riser', 'args': [1.8], 'offset': -1.8, 'bus': 'fx', 'rel_add': -14}, {'fn': 'boom', 'args': [3.5, 38], 'offset': -0.03}],
        'last': [{'fn': 'sub_hit', 'args': [2.4]}, {'fn': 'boom', 'args': [2.6, 40], 'offset': 0.02}],
        'under': [{'fn': 'boom', 'args': [2.0, 45], 'offset': -0.03}],
    },
    'hits': [{'at': '@FACE', 'rel': -4, 'kind': 'soft'}, {'at': '@PULL', 'rel': -6, 'kind': 'under'}, {'at': '@ARM', 'rel': 4, 'kind': 'big'},
             {'at': '@DROP', 'rel': 3, 'kind': 'big'}, {'at': '@OMEN', 'rel': -4, 'kind': 'reveal_under'}, {'at': '@CRACK', 'rel': -6, 'kind': 'under'},
             {'at': '@LAST', 'rel': 10.5, 'kind': 'last'}],
    'whoosh': {'rel': -13, 'lead': 0.04, 'len': 0.4, 'at': [f"{st}-{0.06 if ld is None else ld}" for _, st, ld, _ in shots if isinstance(st, str)]},
}
plan = {
    'slug': 'chhipkali-v1', 'title': 'छिपकली बनाम दीवार वाली (first build)', 'kind': 'original', 'light': 'night', 'fps': 30,
    'build_dir': '/root/work/chhipkali/build', 'out_dir': OUT,
    'voice': {'file': '/root/work/chhipkali/voice/voice.wav', 'note': 'Kalpa Arjun narrator, voiced a paragraph per call (scripts/para_voice.py) and cut by Whisper; LOW -8 dB, WHISPER -11 dB'},
    'duration': '@END', 'captions': {'hold_after_s': 0.6}, 'lines': lines, 'anchors': anchors,
    'picture': picture, 'sound': sound, 'master': {'lufs': -15.8, 'tp': -2.0},
    'cover': {'at': 0.9, 'y': 1040, 'lines': ['छिपकली को', '*भगाना मत*']},
    'ship': {
        'variety_slug': 'chhipkali-v1', 'posting': OUT + '/POSTING.md',
        'pace_band': [2.2, 3.9], 'key_words': ['छिपकली', 'दीवार', 'पूँछ'],
        'key_heard_as': {'पूँछ': ['पूँच', 'पूंच']},
        'variety': {'subgenre': 'protector vs fear (SHAPE B), wall creature', 'format': 'VS card, second person', 'ending': 'a count the viewer does tonight'},
        'twist_t': '@OMEN',
        'cover_no_twist': 'Frame 1: a lizard on the moonlit wall above the bed, with the rule text. No damp face, no hand, no tail.',
        'listen_log': 'listen.md',
        'assets_used': ['chhipkali', 'originals-kit', 'sfx-core'],
        'reel_gate': {'night': True, 'max': 100, 'gates': 'GATES.md',
                      'threat': [['@l12.start', '@l18.start'], ['@ARM', '@l30.end'], ['@CRACK', '@LAST']],
                      'holds': [['@LAST+0.6', '@END']]},
    },
}
json.dump(plan, open(os.path.join(HERE, 'plan.json'), 'w'), ensure_ascii=False, indent=1)
print('plan.json', len(lines), 'lines')
