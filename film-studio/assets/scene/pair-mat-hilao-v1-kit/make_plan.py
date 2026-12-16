#!/usr/bin/env python3
"""Writes plan.json for पैर मत हिलाओ v1 (Dec 16 2026, horrorbypreet, DAY slot ~4 PM). Voice: Kalpa Arjun narrator, a paragraph per call
(tempo/pauses in /root/work/pair-mat-hilao/cfg.json), LOW -8 dB, WHISPER -11 dB, takes picked by Whisper.
Script: /channel_private/scripts/2026-12-16-pair-mat-hilao.md. Edit here, not in plan.json. usage: python3 make_plan.py [script.txt]"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from plan_common import lines_from
OUT = '/mnt/project-files/films/originals/pair-mat-hilao/v1'
SCRIPT = sys.argv[1] if len(sys.argv) > 1 else '/root/work/pair-mat-hilao/script.txt'
SCENE = {f'l{n:02d}': 'B1' if n <= 14 else 'B2' if n <= 21 else 'B3' if n <= 32 else 'B4' if n <= 36 else 'B5' for n in range(1, 45)}
LOWS = [8, 20, 28, 39, 44]; WHISPERS = [34, 35]
DELIV = {**{f'l{n:02d}': 'low' for n in LOWS}, **{f'l{n:02d}': 'whisper' for n in WHISPERS}}
lines = lines_from(SCRIPT, SCENE.get, DELIV)

anchors = {'CRONE': 'l08.start', 'TOE': 'l11.start', 'RULE1': 'l15.start', 'PEEK': 'l19.start', 'LONG': 'l21.start', 'RULE2': 'l22.start',
           'STOP': 'l26.start', 'CRY': 'l28.start', 'PULL': 'l29.start', 'NAILS': 'l32.start', 'TWIST': 'l33.start', 'RULE3': 'l37.start',
           'HAND': 'l40.start', 'LAST': 'l44.end+0.3', 'END': 'l44.end+3.6'}
L = lambda src, **o: {'source': src, **o}
DAY = {'skip': True}
shots = [
    ('S1', 0, None, L('afternoon sun through the study window, day', **DAY)),
    ('S2', '@l04.start', None, L('afternoon sun, push toward the dark under the desk, day', **DAY)),
    ('S3', '@l07.start', None, L('afternoon sun on the floor, black under the desk, day', **DAY)),
    ('S4', '@l09.start', None, L('sun on the floor, macro of the foot, day', **DAY)),
    ('S5', '@l14.start', None, L('day montage: class, reels, dinner', **DAY)),
    ('S6', '@RULE1', None, L('sun on the foot, then the desk, day', **DAY)),
    ('S7', '@l20.start', None, L('POV under the desk, sunlit floor beyond, day', **DAY)),
    ('S8', '@RULE2', None, L('afternoon sun, Mummy at the door, day', **DAY)),
    ('S9', '@l27.start', 0.1, L('afternoon sun, red rises', **DAY)),
    ('S10', '@TWIST', None, L('afternoon sun, the empty jholi', **DAY)),
    ('S11', '@RULE3', None, L('afternoon sun on the textbook, day', **DAY)),
    ('S12', '@l43.start', None, L('another bright room, a viewer at a table, day', **DAY)),
    ('S13', '@LAST', 0.0, L('black', **DAY)),
]
pshots = []
for i, st, lead, li in shots:
    s = {'id': i, 'start': st, 'light': li}
    if lead is not None: s['lead'] = lead
    pshots.append(s)

picture = {
    'shotpack': 'pair-mat-hilao', 'cap_y': 880, 'fade_in': 0.0,
    'params': {'scares': ['@CRONE', '@LONG', '@CRY', '@PULL', '@HAND', '@LAST']},
    'keywords': {'l02': ['अचानक', 'मत'], 'l04': ['तीन', 'नियम'], 'l07': ['मेज़'], 'l08': ['उकड़ूँ'], 'l09': ['झोली'], 'l11': ['अँगूठे'],
                 'l13': ['झूलती'], 'l15': ['पहला'], 'l16': ['लाल'], 'l17': ['झाँकना।'], 'l20': ['लंबा'], 'l21': ['बहुत', 'लंबा।'],
                 'l22': ['दूसरा'], 'l23': ['धीरे'], 'l25': ['लक्ष्मी'], 'l26': ['एकदम'], 'l28': ['रोने'], 'l29': ['खींचा।'],
                 'l32': ['नाख़ून'], 'l34': ['लोरी'], 'l36': ['जाग'], 'l37': ['तीसरा'], 'l39': ['झुला'], 'l40': ['ठंडा'], 'l42': ['सोना'], 'l44': ['हिल']},
    'hits': [{'at': '@CRONE', 'amt': 0.4, 'len': 0.5}, {'at': '@LONG', 'amt': 0.5, 'len': 0.5}, {'at': '@CRY', 'amt': 0.6, 'len': 0.6},
             {'at': '@PULL', 'amt': 1, 'len': 0.9}, {'at': '@TWIST', 'amt': 0.5, 'len': 0.6}, {'at': '@HAND', 'amt': 0.5, 'len': 0.6},
             {'at': '@LAST', 'amt': 1, 'len': 0.8}],
    'shots': pshots,
}
ev = lambda at, fn, rel, *args, **k: {'at': at, 'fn': fn, 'rel': rel, 'args': list(args), **k}
sound = {
    'seed': 216,
    'bed': {'key': 46.0, 'seed': 37, 'rel': -16, 'measure': [5, 55],
            'tense': [['@l07.start', '@l14.end'], ['@l19.start', '@l21.end'], ['@CRY', '@NAILS+2'], ['@RULE3', '@LAST+1']],
            'heart': [['@l24.start', '@CRY'], ['@HAND', '@l42.end']],
            'thin_from': '@l05.start', 'thin_to': '@l07.start', 'thin_keep': 0.9,
            'drops': [['@CRONE', 0.5], ['@LONG', 0.5], ['@CRY', 0.6], ['@PULL', 0.6], ['@TWIST', 0.6], ['@HAND', 0.6], ['@LAST', 0.6]], 'drop_db': -30},
    'room': {'rel': -30, 'gain': 0.18},
    'stereo': {'bed': 3.6, 'room': 2.5},
    'events': [
        ev(0, 'chirp', -28, note='afternoon birds outside the window'),
        ev('@l09.start', 'creak', -20, 0.5, 140, note='the jholi rope creaks with the swing'), ev('@l10.start', 'creak', -21, 0.5, 150),
        ev('@l12.start', 'creak', -20, 0.5, 140), ev('@l13.start', 'creak', -19, 0.5, 145),
        ev('@STOP+0.3', 'creak', -18, 0.8, 110, note='the jholi stops'),
        {'at': '@CRY', 'fn': 'reversed_scream_riser', 'rel': -9, 'args': [1.4], 'lp': 2200, 'reverse': True, 'note': 'a wet cry from under the table'},
        ev('@CRY+0.2', 'creature_breath', -12, 1.4),
        ev('@PULL', 'sheet_drag', -10, 1.2, note='dragged under'), ev('@PULL+0.5', 'slam', -10, 0.7, note='the chair goes back'),
        ev('@NAILS', 'nail_scratch', -12, 1.0, note='nails on the floor'), ev('@NAILS+0.6', 'nail_scratch', -14, 0.8),
        ev('@TWIST+0.2', 'creak', -22, 1.2, 90, note='the empty jholi still swinging'),
        ev('@HAND', 'ear_breath', -16, 1.2, note='cold hand on the knee'),
        ev('@l43.start', 'phone_reel_audio', -30, 3.0, note='the viewer\'s phone'),
        ev('@LAST-0.4', 'creak', -16, 0.6, 120, note='one creak from under the viewer\'s table'),
        ev('@LAST+0.65', 'thud', -12, 0.3, note='cut to black'),
        # earshot NO HIT cuts (Dec 16 v1 timeline): a soft hit on each picture change
        ev(28.40, 'tick', -16, note='cut'), ev(28.83, 'thud', -14, 0.25), ev(29.63, 'thud', -14, 0.25, note='rule 1 card slam'),
        ev(52.13, 'thud', -14, 0.25),
    ],
    'hit_kinds': {
        'big': [{'fn': 'boom', 'args': [3.0], 'offset': -0.03}, {'fn': 'stinger', 'args': [2.6], 'offset': -0.02, 'bus': 'fx', 'rel_add': -6}],
        'soft': [{'fn': 'boom', 'args': [2.0, 50], 'offset': -0.03}, {'fn': 'stinger', 'args': [1.8], 'bus': 'fx', 'rel_add': -6}],
        'last': [{'fn': 'sub_hit', 'args': [2.4]}, {'fn': 'boom', 'args': [2.6, 40], 'offset': 0.02}],
        'under': [{'fn': 'boom', 'args': [2.0, 45], 'offset': -0.03}],
        'after': [{'fn': 'stinger', 'args': [2.2], 'bus': 'fx', 'rel_add': -6}],
    },
    'hits': [{'at': '@CRONE', 'rel': -6, 'kind': 'under'}, {'at': '@LONG', 'rel': -5, 'kind': 'under'}, {'at': '@l21.end+0.05', 'rel': 2, 'kind': 'after'},
             {'at': '@CRY', 'rel': 3, 'kind': 'soft'}, {'at': '@PULL', 'rel': 7, 'kind': 'big'}, {'at': '@TWIST', 'rel': -6, 'kind': 'under'},
             {'at': '@HAND', 'rel': -5, 'kind': 'under'}, {'at': '@LAST', 'rel': 10.5, 'kind': 'last'}],
    'whoosh': {'rel': -12, 'lead': 0.04, 'len': 0.4, 'at': [f"{st}-{0.06 if ld is None else ld}" for _, st, ld, _ in shots if isinstance(st, str)]},
}
plan = {
    'slug': 'pair-mat-hilao-v1', 'title': 'पैर मत हिलाओ (first build)', 'kind': 'original', 'light': 'day', 'fps': 30,
    'build_dir': '/root/work/pair-mat-hilao/build', 'out_dir': OUT,
    'voice': {'file': '/root/work/pair-mat-hilao/voice/voice.wav', 'note': 'Kalpa Arjun narrator, voiced a paragraph per call (scripts/para_voice.py) and cut by Whisper; LOW -8 dB, WHISPER -11 dB'},
    'duration': '@END', 'captions': {'hold_after_s': 0.6}, 'lines': lines, 'anchors': anchors,
    'picture': picture, 'sound': sound, 'master': {'lufs': -15.8, 'tp': -2.0},
    'cover': {'at': 0.9, 'y': 1180, 'lines': ['पैर', '*अचानक मत रोकना*']},
    'ship': {
        'variety_slug': 'pair-mat-hilao-v1', 'posting': OUT + '/POSTING.md',
        'pace_band': [2.2, 3.9], 'key_words': ['झोली', 'अँगूठे', 'लोरी', 'मम्मी'],
        'key_heard_as': {'झोली': ['जोली', 'जोलि'], 'अँगूठे': ['अंगूठे', 'अंगुठे']},
        'variety': {'subgenre': 'everyday-habit horror (leg shaking)', 'format': 'SHAPE A three rules, second person', 'ending': 'test question to the viewer'},
        'twist_t': '@TWIST',
        'cover_no_twist': 'Frame 1: a sunlit study desk, a foot shaking under it, black under the table, nobody visible in it, with the rule text.',
        'listen_log': 'listen.md',
        'assets_used': ['pair-mat-hilao', 'originals-kit', 'rule-card-slam', 'sfx-core'],
        'reel_gate': {'night': False, 'max': 160, 'gates': 'GATES.md',
                      'threat': [['@CRONE', '@l14.start'], ['@CRY', '@NAILS']],
                      'holds': [['@LAST+0.6', '@END']]},
    },
}
json.dump(plan, open(os.path.join(HERE, 'plan.json'), 'w'), ensure_ascii=False, indent=1)
print('plan.json', len(lines), 'lines')
