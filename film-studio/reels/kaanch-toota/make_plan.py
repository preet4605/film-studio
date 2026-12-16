#!/usr/bin/env python3
"""Writes plan.json for काँच टूटा, बला टली v1 (Dec 16 2026, doomsday_penguin, DAY slot ~4 PM). Voice: Kalpa Aman narrator, a paragraph per call
(tempo/pauses in /root/work/kaanch-toota/cfg.json), LOW -8 dB, WHISPER -11 dB, takes picked by Whisper.
Script: /channel_private/scripts/2026-12-16-kaanch-toota-bala-tali.md. Edit here, not in plan.json. usage: python3 make_plan.py [script.txt]"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from plan_common import lines_from
OUT = '/mnt/project-files/films/originals/kaanch-toota/v1'
SCRIPT = sys.argv[1] if len(sys.argv) > 1 else '/root/work/kaanch-toota/script.txt'
SCENE = {f'l{n:02d}': 'B1' if n <= 17 else 'B2' if n <= 26 else 'B3' if n <= 43 else 'B4' if n <= 53 else 'B5' for n in range(1, 62)}
LOWS = [9, 17, 30, 53, 61]; WHISPERS = [46, 57]
DELIV = {**{f'l{n:02d}': 'low' for n in LOWS}, **{f'l{n:02d}': 'whisper' for n in WHISPERS}}
lines = lines_from(SCRIPT, SCENE.get, DELIV)

anchors = {'WOMAN': 'l09.start', 'BED': 'l17.start', 'HAND': 'l30.start', 'CRACK': 'l32.start', 'GRIP': 'l33.start', 'SMASH': 'l38.start',
           'LINES': 'l40.start', 'REVEAL': 'l46.start', 'STARE': 'l53.start', 'SCREEN': 'l55.start', 'CRACK2': 'l59.start',
           'LAST': 'l61.end+0.3', 'END': 'l61.end+3.6'}
L = lambda src, **o: {'source': src, **o}
DAY = {'skip': True}
shots = [
    ('S1', 0, None, L('bright kitchen floor in afternoon sun, day', **DAY)),
    ('S2', '@l04.start', None, L('bright home, day montage of the breaks', **DAY)),
    ('S3', '@l08.start', None, L('sun on the floor, shard macro, day', **DAY)),
    ('S4', '@l10.start', None, L('sun on the floor, the shard row, day', **DAY)),
    ('S5', '@l18.start', None, L('bright hall, Mummy and the dustbin, day', **DAY)),
    ('S6', '@l22.start', None, L('warm lamp-lit room, mirrors turned (warm and bright)', **DAY)),
    ('S7', '@l27.start', None, L('bright bathroom tube light, morning', **DAY)),
    ('S8', '@CRACK', None, L('bright bathroom tube light, red rises', **DAY)),
    ('S9', '@l37.start', 0.1, L('bright bathroom, the smash', **DAY)),
    ('S10', '@l39.start', None, L('bright bathroom floor, day', **DAY)),
    ('S11', '@l44.start', None, L('bright home, the breaks again, red', **DAY)),
    ('S12', '@l51.start', None, L('sun on the floor, the shard row again', **DAY)),
    ('S13', '@l54.start', None, L('bright wall of empty frames, day', **DAY)),
    ('S14', '@SCREEN', None, L('a phone screen in daylight', **DAY)),
    ('S15', '@LAST', 0.0, L('black', **DAY)),
]
pshots = []
for i, st, lead, li in shots:
    s = {'id': i, 'start': st, 'light': li}
    if lead is not None: s['lead'] = lead
    pshots.append(s)

picture = {
    'shotpack': 'kaanch-toota', 'cap_y': 1330, 'fade_in': 0.0,
    'params': {'scares': ['@WOMAN', '@BED', '@HAND', '@GRIP', '@SMASH', '@LAST']},
    'keywords': {'l01': ['काँच'], 'l03': ['बला'], 'l04': ['छह'], 'l06': ['चश्मा।'], 'l07': ['मुस्कुराईं।'], 'l09': ['औरत'], 'l11': ['अंदर।'],
                 'l12': ['गीले।'], 'l17': ['छोटू'], 'l21': ['देर', 'तक'], 'l23': ['उल्टा'], 'l25': ['छूट'], 'l26': ['बाथरूम'], 'l30': ['हाथ'],
                 'l33': ['गर्दन'], 'l36': ['दरार'], 'l37': ['बेलन'], 'l38': ['तोड़'], 'l40': ['लाल'], 'l43': ['बला'], 'l46': ['तोड़ती'],
                 'l50': ['बच'], 'l52': ['देर', 'तक'], 'l53': ['देखा'], 'l54': ['काँच'], 'l55': ['स्क्रीन'], 'l57': ['देखते'], 'l59': ['दरार'], 'l61': ['आ', 'रही']},
    'hits': [{'at': '@WOMAN', 'amt': 0.4, 'len': 0.5}, {'at': '@BED', 'amt': 0.6, 'len': 0.6}, {'at': '@HAND', 'amt': 0.5, 'len': 0.5},
             {'at': '@GRIP', 'amt': 0.8, 'len': 0.8}, {'at': '@SMASH', 'amt': 1, 'len': 0.9}, {'at': '@REVEAL', 'amt': 0.5, 'len': 0.6},
             {'at': '@CRACK2', 'amt': 0.4, 'len': 0.5}, {'at': '@LAST', 'amt': 1, 'len': 0.8}],
    'shots': pshots,
}
ev = lambda at, fn, rel, *args, **k: {'at': at, 'fn': fn, 'rel': rel, 'args': list(args), **k}
sound = {
    'seed': 316,
    'bed': {'key': 46.0, 'seed': 41, 'rel': -15, 'measure': [5, 55],
            'tense': [['@l09.start', '@l17.end'], ['@l27.start', '@l40.end'], ['@REVEAL', '@LAST+1']],
            'heart': [['@l29.start', '@SMASH'], ['@SCREEN', '@l60.end']],
            'thin_from': '@l07.start', 'thin_to': '@l09.start', 'thin_keep': 0.9,
            'drops': [['@WOMAN', 0.5], ['@BED', 0.6], ['@HAND', 0.5], ['@GRIP', 0.6], ['@SMASH', 0.6], ['@REVEAL', 0.6], ['@LAST', 0.6]], 'drop_db': -30},
    'room': {'rel': -30, 'gain': 0.18},
    'stereo': {'bed': 3.6, 'room': 2.5},
    'events': [
        ev(0.05, 'smash', -10, note='the glass breaks on the floor'),
        ev('@l02.start', 'brush', -22, 1.2, note='broom'),
        ev('@l05.start', 'clink', -18), ev('@l05.w2', 'clink', -18), ev('@l05.w4', 'clink', -18), ev('@l06.start', 'clink', -18),
        ev('@l08.start', 'clink', -24, hp=3500, note='shards picked up'),
        ev('@l20.start', 'brush', -20, 1.0, note='swept into the dustbin'),
        ev('@l23.start', 'thud', -18, 0.3, note='a mirror turned to the wall'), ev('@l24.start', 'thud', -18, 0.3),
        ev('@l27.start', 'brush', -26, 2.0, hp=2500, note='brushing teeth'),
        {'at': '@CRACK', 'fn': 'scrape', 'rel': -12, 'args': [0.6], 'hp': 3000, 'note': 'the hairline crack runs'},
        ev('@GRIP', 'breath_in', -10, 0.8, note='choke'),
        {'at': '@l36.start', 'fn': 'scrape', 'rel': -12, 'args': [0.8], 'hp': 2800},
        ev('@SMASH+0.2', 'smash', -4, note='the belan through the mirror (the glass bursts at l38+0.2 in S9)'),
        ev('@l39.start', 'breath_in', -14, 0.7, note='coughing'), ev('@l39.start+0.8', 'breath_in', -16, 0.6),
        ev('@l41.start', 'brush', -22, 1.2),
        {'at': '@CRACK2', 'fn': 'scrape', 'rel': -16, 'args': [1.4], 'hp': 3200, 'note': 'a crack across your screen'},
        ev('@LAST+0.65', 'thud', -12, 0.3, note='cut to black'),
        # earshot NO HIT cuts (Dec 16 v1 timeline): a soft hit on each shot change
        ev(5.0, 'tick', -18, note='cut'), ev(30.33, 'tick', -18), ev(33.70, 'thud', -14, 0.25), ev(43.10, 'thud', -14, 0.25), ev(67.53, 'thud', -14, 0.25), ev(74.80, 'thud', -14, 0.25), 
        ev(94.7, 'thud', -16, 0.25), ev(124.37, 'thud', -16, 0.25),
    ],
    'hit_kinds': {
        'big': [{'fn': 'boom', 'args': [3.0], 'offset': -0.03}, {'fn': 'stinger', 'args': [2.6], 'offset': -0.02, 'bus': 'fx', 'rel_add': -6}],
        'soft': [{'fn': 'boom', 'args': [2.0, 50], 'offset': -0.03}, {'fn': 'stinger', 'args': [1.8], 'bus': 'fx', 'rel_add': -6}],
        'last': [{'fn': 'sub_hit', 'args': [2.4]}, {'fn': 'boom', 'args': [2.6, 40], 'offset': 0.02}],
        'under': [{'fn': 'boom', 'args': [2.0, 45], 'offset': -0.03}],
        'after': [{'fn': 'stinger', 'args': [2.2], 'bus': 'fx', 'rel_add': -6}],
    },
    'hits': [{'at': '@WOMAN', 'rel': -6, 'kind': 'under'}, {'at': '@BED', 'rel': 3, 'kind': 'soft'}, {'at': '@HAND', 'rel': -5, 'kind': 'under'},
             {'at': '@GRIP', 'rel': 5, 'kind': 'big'}, {'at': '@REVEAL', 'rel': -6, 'kind': 'under'}, {'at': '@LAST', 'rel': 10.5, 'kind': 'last'}],
    'whoosh': {'rel': -12, 'lead': 0.04, 'len': 0.4, 'at': [f"{st}-{0.06 if ld is None else ld}" for _, st, ld, _ in shots if isinstance(st, str)] + ['@SMASH']},  # + the belan swing (Dec 16 earshot NO HIT at 76.3)
}
plan = {
    'slug': 'kaanch-toota-v1', 'title': 'काँच टूटा, बला टली (first build)', 'kind': 'original', 'light': 'day', 'fps': 30,
    'build_dir': '/root/work/kaanch-toota/build', 'out_dir': OUT,
    'voice': {'file': '/root/work/kaanch-toota/voice/voice.wav', 'note': 'Kalpa Aman narrator, voiced a paragraph per call (scripts/para_voice.py) and cut by Whisper; LOW -8 dB, WHISPER -11 dB'},
    'duration': '@END', 'captions': {'hold_after_s': 0.6}, 'lines': lines, 'anchors': anchors,
    'picture': picture, 'sound': sound, 'master': {'lufs': -15.8, 'tp': -2.0},
    'cover': {'at': 0.9, 'y': 560, 'lines': ['काँच टूटा,', '*बला टली?*']},
    'ship': {
        'variety_slug': 'kaanch-toota-v1', 'posting': OUT + '/POSTING.md',
        'pace_band': [2.2, 3.9], 'key_words': ['काँच', 'किरच', 'आईना', 'बेलन'],
        'key_heard_as': {'आईना': ['आइना'], 'किरच': ['किर्च', 'किर्चे', 'किर्चें', 'किरचे']},
        'variety': {'subgenre': 'superstition re-read (broken glass)', 'format': 'account storyteller, first person', 'ending': 'turn on the viewer (your screen)'},
        'twist_t': '@REVEAL',
        'cover_no_twist': 'Frame 1: a broken glass on a bright kitchen floor and a broom, with the title. No woman, no mirror, no Chhotu.',
        'listen_log': 'listen.md',
        'assets_used': ['kaanch-toota', 'originals-kit', 'sfx-core'],
        'reel_gate': {'night': False, 'max': 160, 'gates': 'GATES.md',
                      'threat': [['@l14.start', '@l18.start'], ['@GRIP', '@SMASH']],
                      'holds': [['@LAST+0.6', '@END']]},
    },
}
json.dump(plan, open(os.path.join(HERE, 'plan.json'), 'w'), ensure_ascii=False, indent=1)
print('plan.json', len(lines), 'lines')
