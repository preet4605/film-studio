#!/usr/bin/env python3
"""Writes plan.json for नींबू-मिर्ची v1 (Dec 16 2026, horrorbypreet, DAY slot ~10 AM). Voice: Speechify kathan narrator
(tempo 1.15), LOW -8 dB, WHISPER -11 dB, takes picked by Whisper. Script: /channel_private/scripts/2026-12-16-nimbu-mirchi.md.
Edit here, not in plan.json. usage: python3 make_plan.py [script.txt]"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from plan_common import lines_from
OUT = '/mnt/project-files/films/originals/nimbu-mirchi/v1'
SCRIPT = sys.argv[1] if len(sys.argv) > 1 else '/root/work/nimbu-mirchi/script.txt'
SCENE = {}
for n in range(1, 62):
    SCENE[f'l{n:02d}'] = 'B1' if n <= 9 else 'B2' if n <= 27 else 'B3' if n <= 40 else 'B4' if n <= 49 else 'B5'
LOWS = [11, 20, 25, 34, 61]; WHISPERS = [42, 49]
DELIV = {**{f'l{n:02d}': 'low' for n in LOWS}, **{f'l{n:02d}': 'whisper' for n in WHISPERS}}
lines = lines_from(SCRIPT, SCENE.get, DELIV)

anchors = {'BITES': 'l08.start', 'WOMAN': 'l11.w5', 'DADI': 'l14.start', 'LOCK': 'l21.start', 'CAM': 'l28.start', 'CRY': 'l31.start',
           'OPEN': 'l33.start', 'DOWN': 'l34.start', 'WRING': 'l37.start', 'FEEDING': 'l40.start', 'TONGUE': 'l48.start', 'PILLOW': 'l60.start',
           'LAST': 'l61.end+0.3', 'END': 'l61.end+3.6'}
L = lambda src, **o: {'source': src, **o}
DAY = {'skip': True}
FRIDGE = {'amb': 0.3, 'gain': 2.6, 'pow': 1.1, 'lutGam': 0.66, 'lutFloor': 3}
NV = {'amb': 0.34, 'gain': 2.8, 'pow': 1.05, 'lutGam': 0.64, 'lutFloor': 3, 'tint': [0.82, 1.0, 0.86]}
shots = [
    ('S1', 0, None, L('bright day corridor: notice board and a door with an empty nail', **DAY)),
    ('S2', '@l03.start', None, L('day kitchen, macro lemon in morning sun', **DAY)),
    ('S3', '@l05.start', None, L('warm day memory of Dadi threading the charm', **DAY)),
    ('S4', '@l06.start', None, L('bright day corridor at the door', **DAY)),
    ('S5', '@l07.start', None, L('day kitchen counter, macro lemons', **DAY)),
    ('S6', '@l10.start', 0.1, L('night memory: the open fridge is the only light', **FRIDGE)),
    ('S7', '@l13.start', None, L('kitchen light on, day-bright', **DAY)),
    ('S8', '@l17.start', None, L('day kitchen, padlock', **DAY)),
    ('S9', '@l23.start', None, L('three mornings, day', **DAY)),
    ('S10', '@CAM', None, L('phone night vision in the dark room', **NV)),
    ('S11', '@DOWN', 0.1, L('phone night vision in the dark room', **NV)),
    ('S12', '@l41.start', None, L('day door with the empty nail; then the night door of my room', **DAY)),
    ('S13', '@l50.start', None, L('morning sun, day', **DAY)),
    ('S14', '@l55.start', None, L('morning sun on my window and pillow, day', **DAY)),
    ('S15', '@LAST', 0.0, L('black', **DAY)),
]
pshots = []
for i, st, lead, li in shots:
    s = {'id': i, 'start': st, 'light': li}
    if lead is not None: s['lead'] = lead
    pshots.append(s)

picture = {
    'shotpack': 'nimbu-mirchi', 'cap_y': 1330, 'fade_in': 0.0,
    'params': {'scares': ['@BITES', '@WOMAN', '@DADI', '@DOWN', '@WRING', '@PILLOW', '@LAST']},
    'keywords': {'l01': ['नींबू-मिर्ची', 'जुर्माना'], 'l03': ['सूख'], 'l04': ['रस'], 'l05': ['चालीस'], 'l06': ['उतरवा'], 'l08': ['दाँतों'],
                 'l09': ['बहुत', 'सारे'], 'l10': ['खुला'], 'l11': ['पतली', 'औरत'], 'l12': ['चूस'], 'l14': ['दादी'], 'l16': ['निचोड़ा'],
                 'l17': ['उम्र'], 'l20': ['खट्टा'], 'l21': ['ताला'], 'l25': ['धँसता'], 'l27': ['फीका।'], 'l28': ['कैमरा'], 'l29': ['तीन'],
                 'l31': ['रोईं।'], 'l33': ['मुँह'], 'l34': ['छत'], 'l35': ['पीली'], 'l36': ['जीभ'], 'l37': ['निचोड़ने'], 'l40': ['खिला'],
                 'l42': ['खाना'], 'l45': ['अंदर'], 'l48': ['ज़बान'], 'l49': ['कमरे'], 'l51': ['पाँच', 'सौ'], 'l55': ['कमरा'],
                 'l57': ['खिड़की'], 'l59': ['खट्टे'], 'l61': ['दाँतों']},
    'hits': [{'at': '@BITES', 'amt': 0.4, 'len': 0.4}, {'at': '@WOMAN', 'amt': 0.6, 'len': 0.6}, {'at': '@DADI', 'amt': 0.5, 'len': 0.5},
             {'at': '@DOWN', 'amt': 0.7, 'len': 0.7}, {'at': '@WRING', 'amt': 1, 'len': 0.9}, {'at': '@FEEDING', 'amt': 0.5, 'len': 0.6},
             {'at': '@PILLOW', 'amt': 0.6, 'len': 0.6}, {'at': '@LAST', 'amt': 1, 'len': 0.8}],
    'shots': pshots,
}
ev = lambda at, fn, rel, *args, **k: {'at': at, 'fn': fn, 'rel': rel, 'args': list(args), **k}
sound = {
    'seed': 117,
    'bed': {'key': 43.0, 'seed': 33, 'rel': -14.5, 'measure': [5, 55],
            'tense': [['@l07.start', '@l16.end'], ['@l24.start', '@l27.end'], ['@CAM', '@l49.end'], ['@l55.start', '@LAST+1']],
            'heart': [['@l10.start', '@WOMAN+1'], ['@l29.start', '@WRING+1.5']],
            'thin_from': '@l50.start', 'thin_to': '@l55.start', 'thin_keep': 0.9,
            'drops': [['@BITES', 0.5], ['@WOMAN', 0.6], ['@DADI', 0.5], ['@DOWN', 0.6], ['@WRING', 0.7], ['@FEEDING', 0.6], ['@PILLOW', 0.6], ['@LAST', 0.6]], 'drop_db': -30},
    'room': {'rel': -30, 'gain': 0.18},
    'stereo': {'bed': 3.6, 'room': 2.5},
    'events': [
        ev('@TONGUE-0.03', 'thud', -16, 0.25, note='Dadi presses my door shut (earshot: unsounded in-shot cut at l48)'),
        ev(0, 'chirp', -26, note='morning society'),
        ev('@l04.start', 'sheet_drag', -20, 0.6, note='dry peel crackle'),
        ev('@l06.w3', 'scrape', -18, 0.5, note='charm pulled off the nail'),
        ev('@l10.start', 'creak', -16, 0.9, note='fridge door'),
        ev('@l12.w2', 'creature_breath', -14, 1.0, note='wet suck'),
        ev('@l13.w2', 'switch_click', -16, note='light switch'),
        ev('@LOCK+0.3', 'metal_drop', -18, note='padlock clicks shut'),
        ev('@l30.w2', 'metal_drop', -18), ev('@l30.w3', 'metal_drop', -20, note='tugging the lock'),
        ev('@CRY', 'breath_in', -16, 0.6, note='a sob'),
        ev('@DOWN-0.4', 'creature_breath', -12, 1.4, note='she comes down'),
        ev('@WRING', 'joint_click', -10, note='the wring'), ev('@WRING+0.4', 'creature_breath', -14, 1.0),
        ev('@l50.start', 'chirp', -26, note='morning again'),
        ev('@l52.w2', 'clink', -22, note='charm hung'),
        ev('@LAST+0.65', 'thud', -12, 0.3, note='cut to black'),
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
    'hits': [{'at': '@BITES', 'rel': -6, 'kind': 'under'}, {'at': '@WOMAN', 'rel': -5, 'kind': 'under'}, {'at': '@l11.end+0.05', 'rel': 3, 'kind': 'after'},
             {'at': '@DADI', 'rel': 3, 'kind': 'soft'}, {'at': '@DOWN', 'rel': -5, 'kind': 'under'}, {'at': '@WRING', 'rel': 7, 'kind': 'big'},
             {'at': '@FEEDING', 'rel': 4, 'kind': 'soft'}, {'at': '@PILLOW', 'rel': -6, 'kind': 'under'}, {'at': '@LAST', 'rel': 10.5, 'kind': 'last'}],
    'whoosh': {'rel': -12, 'lead': 0.04, 'len': 0.4, 'at': [f"{st}-{0.06 if ld is None else ld}" for _, st, ld, _ in shots if isinstance(st, str)]},
}
plan = {
    'slug': 'nimbu-mirchi-v1', 'title': 'नींबू-मिर्ची (first build)', 'kind': 'original', 'light': 'day', 'fps': 30,
    'build_dir': '/root/work/nimbu-mirchi/build', 'out_dir': OUT,
    'voice': {'file': '/root/work/nimbu-mirchi/voice/voice.wav', 'note': 'Speechify kathan narrator (tempo 1.35, pauses x0.7); LOW -8 dB, WHISPER -11 dB; takes picked by Whisper'},
    'duration': '@END', 'captions': {'hold_after_s': 0.6}, 'lines': lines, 'anchors': anchors,
    'picture': picture, 'sound': sound, 'master': {'lufs': -15.8, 'tp': -2.0},
    'cover': {'at': 0.9, 'y': 1150, 'lines': ['नींबू-मिर्ची', '*उतरवा दी*']},
    'ship': {
        'variety_slug': 'nimbu-mirchi-v1', 'posting': OUT + '/POSTING.md',
        'pace_band': [2.2, 3.9], 'key_words': ['नींबू-मिर्ची', 'दादी', 'ताला'],
        'key_heard_as': {'नींबू': ['नीम्बू', 'नीम्बु'], 'नींबू-मिर्ची': ['नीम्बू', 'नीम्बू-मिर्ची']},
        'variety': {'subgenre': 'household charm horror (nimbu-mirchi)', 'format': 'first-person storyteller, family', 'ending': 'quiet re-read: bite marks on my pillow'},
        'twist_t': '@FEEDING',
        'cover_no_twist': 'Frame 1: the society notice board banning the charm beside a clean door with an empty nail. No Dadi, no woman, no fridge.',
        'listen_log': 'listen.md',
        'assets_used': ['nimbu-mirchi', 'originals-kit', 'sfx-core'],
        'reel_gate': {'night': False, 'max': 160, 'gates': 'GATES.md',
                      'threat': [['@l10.start', '@l13.start'], ['@DOWN', '@l40.end']],
                      'holds': [['@LAST+0.6', '@END']]},
    },
}
json.dump(plan, open(os.path.join(HERE, 'plan.json'), 'w'), ensure_ascii=False, indent=1)
print('plan.json', len(lines), 'lines')
