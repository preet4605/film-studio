#!/usr/bin/env python3
"""Writes plan.json for जिन्न बनाम चुड़ैल v2.1 (Dec 15 2026, horrorbypreet). Voice: Speechify Aditya narrator (tempo 1.18),
Kalpa Kiara for Dadi (-2.5 st), Speechify Shlok -6 st with an echo for the jinn.
Script: writing/drafts/2026-12-15-jinn-banaam-chudail-v2.md. Edit here, not in plan.json. usage: python3 make_plan.py"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
from plan_common import lines_from
OUT = '/mnt/project-files/films/originals/jinn/v1'
SCRIPT = '/root/work/jinn/proj/script.txt'
scene = {}; cur = None
for ln in open(SCRIPT, encoding='utf-8'):
    if ln.startswith('[SCENE'): cur = ln.split()[1]
    elif ' | ' in ln: scene[ln.split(' | ')[0].strip()] = cur
DELIV = {'l03': 'low', 'l07': 'payal hit under the word', 'l08': 'payal hit under the word', 'l09': 'low', 'l11': 'Dadi', 'l12': 'Dadi, low',
         'l15': 'low', 'l20': 'low', 'l28': 'Dadi, amused', 'l31': 'Dadi', 'l32': 'Dadi, low', 'l33': 'Dadi', 'l38': 'low',
         'l41': 'the jinn, deep, from the smoke', 'l42': 'the jinn, deep, whisper'}
lines = lines_from(SCRIPT, scene.get, DELIV)

anchors = {'WENT': 'l03.start', 'CH1': 'l07.start', 'CH2': 'l08.start', 'LIT': 'l09.w7', 'STOP': 'l15.start', 'WOMAN': 'l17.w3',
           'FEET': 'l20.start', 'HAND': 'l22.w3', 'THROW': 'l23.w2', 'AGAIN': 'l28.start', 'SAVE': 'l32.start', 'TOES': 'l38.start',
           'EYES': 'l41.start', 'LAST': 'l42.end+0.35', 'END': 'l42.end+3.4'}
L = lambda src, **o: {'source': src, **o}
shots = [
    ('S1', 0, None, L('the dark stairwell; cold moonlight in the crack of the roof door is the key')),
    ('S2', '@l03.start', 0.1, L('moonlight from the roof door down the stairs on a bare foot')),
    ('S3', '@l04.start', None, L('moonlight into the open courtyard, power cut, every window black')),
    ('S4', '@l05.start', None, L('warm flashback: one lantern on the stairs, sepia, black corners')),
    ('S5', '@l06.start', None, L('moonlight from the courtyard on Dadi\'s wall clock at 3:00')),
    ('S6', '@CH1', 0.15, L('moonlight through the roof door crack pulses with each chhan')),
    ('S7', '@l09.start', None, L('the agarbatti ember is the only light in the dark wall niche')),
    ('S8', '@l10.start', None, L('warm flashback: evening light at the gate on Dadi')),
    ('S9', '@l13.start', None, L('moonlight from the roof door down the stairs on climbing feet')),
    ('S10', '@STOP', None, L('moonlight from the roof door, brighter, on the stopped feet')),
    ('S11', '@l17.start', None, L('the moon behind her through the roof door: she is a silhouette with a rim light')),
    ('S12', '@l19.start', None, L('moonlight on the floor at the door: her feet, toes toward camera')),
    ('S13', '@l21.start', None, L('moonlight from the roof door ahead; behind him, smoke catches the edge light')),
    ('S14', '@l23.start', None, L('the stairwell blurs past, moonlight streaks')),
    ('S15', '@l24.start', None, L('moonlight on the courtyard floor, the niche dark, one thread of smoke')),
    ('S16', '@l26.start', None, L('morning sun through the courtyard, day')),
    ('S17', '@l28.start', None, L('warm morning light on Dadi\'s face, day')),
    ('S18', '@l33.start', None, L('a fresh agarbatti ember, warm, Dadi\'s hand')),
    ('S19', '@l34.start', None, L('daylight in the mirror: the blue bruise of four fingers')),
    ('S20', '@l35.start', None, L('grey daylight on the roof parapet, footprints')),
    ('S21', '@l39.start', None, L('evening: the agarbatti ember is the only light; the smoke opens two ember eyes')),
    ('S22', '@LAST', 0.0, L('black')),
]
# lights-off grade lifted Dec 15 after gate run 2: the old 0.15/2.3 grade left the median pixel at 7 (65% black)
GRADE = {i: {'amb': 0.3, 'gain': 2.8, 'pow': 1.1, 'lutGam': 0.66, 'lutFloor': 3} for i, *_ in shots}  # j5 test: median 46, stairs stay blue
GRADE['S21'] = {**GRADE['S21'], 'lutGam': 0.56}  # the evening smoke shot read 38 luma (threat window needs 40-55)
DAY = {'skip': True}
for i in ['S16', 'S17', 'S19', 'S20']: GRADE[i] = DAY
pshots = []
for i, st, lead, li in shots:
    s = {'id': i, 'start': st, 'light': {**li, **GRADE[i]}}
    if lead is not None: s['lead'] = lead
    pshots.append(s)

picture = {
    'shotpack': 'jinn-banaam-chudail', 'cap_y': 1330, 'fade_in': 0.1,
    'params': {'scares': ['@WENT', '@CH1', '@CH2', '@LIT', '@WOMAN', '@FEET', '@THROW', '@TOES', '@EYES', '@LAST']},
    'keywords': {'l01': ['पायल'], 'l02': ['छत'], 'l03': ['गया।'], 'l05': ['फेंका'], 'l06': ['तीन'], 'l09': ['अगरबत्ती,'], 'l11': ['छत'], 'l12': ['बुझने'],
                 'l13': ['पैर,'], 'l15': ['रुकी...'], 'l17': ['औरत'], 'l19': ['पंजे'], 'l20': ['उल्टे'], 'l22': ['धुएँ'], 'l23': ['फेंक'],
                 'l25': ['बुझ'], 'l28': ['फेंका'], 'l31': ['बचपन'], 'l32': ['बचाने'], 'l33': ['उसी'], 'l34': ['चार'], 'l38': ['आँगन'],
                 'l41': ['पूरा', 'पैकेट'], 'l42': ['नीचे']},
    'hits': [{'at': '@WENT', 'amt': 0.4, 'len': 0.4}, {'at': '@CH1', 'amt': 0.3, 'len': 0.3}, {'at': '@CH2', 'amt': 0.4, 'len': 0.3},
             {'at': '@WOMAN', 'amt': 0.6, 'len': 0.6}, {'at': '@FEET', 'amt': 0.8, 'len': 0.7}, {'at': '@THROW', 'amt': 1, 'len': 0.9},
             {'at': '@TOES', 'amt': 0.7, 'len': 0.7}, {'at': '@LAST', 'amt': 1, 'len': 0.8}],
    'shots': pshots,
}
ev = lambda at, fn, rel, *args, **k: {'at': at, 'fn': fn, 'rel': rel, 'args': list(args), **k}
payal = lambda at, rel: ev(at, 'clink', rel, hp=1800, note='payal step')
sound = {
    'seed': 83,
    'voice_fx': [{'line': 'l41', 'echo': [[0.16, 0.35], [0.32, 0.18], [0.48, 0.08]], 'echo_lp': 1500},
                 {'line': 'l42', 'echo': [[0.16, 0.35], [0.32, 0.18], [0.48, 0.08]], 'echo_lp': 1500}],
    'bed': {'key': 46.0, 'seed': 29, 'rel': -16, 'measure': [5, 55],
            'tense': [['@l06.start', '@l10.start'], ['@l13.start', '@l25.end'], ['@l34.start', '@LAST+1']],
            'heart': [['@l13.start', '@WOMAN'], ['@l35.start', '@TOES']],
            'thin_from': '@l26.start', 'thin_to': '@l34.start', 'thin_keep': 0.9,  # morning only; earshot run 1: music in 56% of windows, 7.1 s quiet; Dec 16 run 3 (new l01/l15 takes): 61%, so keep 0.9 and bed -16
            'drops': [['@WENT', 0.6], ['@CH1', 0.5], ['@CH2', 0.5], ['@WOMAN', 0.6], ['@FEET', 0.7], ['@THROW', 0.6], ['@TOES', 0.7], ['@EYES', 0.6], ['@LAST', 0.6]], 'drop_db': -30},
    'room': {'rel': -30, 'gain': 0.18},
    # Dec 15 earshot fixes (Love: fix every issue a check finds): stereo width (mono sum unchanged) and a louder cut whooshes (below); cuts inside designed drops stay silent
    'stereo': {'bed': 3.6, 'room': 2.5},
    'events': [
        ev(0, 'crickets', -28, 12.0, note='night outside the courtyard'),
        payal(0.6, -22), payal(1.0, -24),
        ev('@l06.start', 'crickets', -30, 5.0),
        payal('@CH1-0.02', -8), payal('@CH2-0.02', -5),
        ev('@LIT-0.05', 'switch_click', -18, note='the ember catches'),
        ev('@l13.w3', 'bare_steps', -16, 3, 0.45, note='climbing'),
        ev('@l14.w0', 'bare_steps', -16, 1), ev('@l14.w1', 'bare_steps', -15, 1), ev('@l14.w2', 'bare_steps', -14, 1),
        payal('@l14.w0+0.2', -20), payal('@l14.w1+0.2', -18), payal('@l14.w2+0.2', -16),
        ev('@HAND-0.3', 'creature_breath', -14, 1.2, note='the smoke behind you'),
        ev('@THROW+0.5', 'thud', -6, 0.4, note='you hit the courtyard floor'),
        ev('@l26.start', 'chirp', -26, note='morning birds'),
        ev('@l33.w1', 'switch_click', -22, note='matchstick'),
        ev('@EYES-0.8', 'breath_in', -12, 0.7),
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
    'hits': [{'at': '@WENT', 'rel': -6, 'kind': 'under'}, {'at': '@WOMAN', 'rel': 5, 'kind': 'soft'}, {'at': '@FEET', 'rel': -4, 'kind': 'reveal_under'},
             {'at': '@l20.end+0.05', 'rel': 2, 'kind': 'after'}, {'at': '@THROW', 'rel': 7, 'kind': 'big'}, {'at': '@TOES', 'rel': -5, 'kind': 'under'}, {'at': '@LAST', 'rel': 10.5, 'kind': 'last'}],
    # every cut gets a whoosh; -16 -> -14 and one in-shot event added after earshot heard no sound there (Dec 15)
    # Dec 16: anchored (was 76.13 s, which slid off the move when the new l01/l15 takes moved the lines); -12 after the bed went to -16
    'whoosh': {'rel': -12, 'lead': 0.04, 'len': 0.4, 'at': [f"{st}-{0.06 if ld is None else ld}" for _, st, ld, _ in shots if isinstance(st, str)] + ['@TOES-0.2']},
}
plan = {
    'slug': 'jinn-banaam-chudail-v1', 'title': 'जिन्न बनाम चुड़ैल (v2.1 script, first build)', 'kind': 'original', 'light': 'night', 'fps': 30,
    'build_dir': '/root/work/jinn/build', 'out_dir': OUT,
    'voice': {'file': OUT + '/voice.wav', 'note': 'Speechify Aditya narrator (tempo 1.18), Kalpa Kiara Dadi (-2.5 st), Speechify Shlok -6 st + echo for the jinn; LOW -8 dB, WHISPER -11 dB; takes picked by Whisper'},
    'duration': '@END', 'captions': {'hold_after_s': 0.6}, 'lines': lines, 'anchors': anchors,
    'picture': picture, 'sound': sound, 'master': {'lufs': -15.8, 'tp': -2.0},  # Dec 16: AAC adds up to ~0.6 dB of true peak; -1.5 came out -0.9 dBTP after the mux
    'cover': {'at': 0.9, 'y': 560, 'lines': ['रात को *पायल* बजे', 'तो छत पर मत जाना']},
    'ship': {
        'variety_slug': 'jinn-banaam-chudail-v1', 'posting': OUT + '/POSTING.md',
        'pace_band': [2.2, 3.9], 'key_words': ['पायल', 'छत', 'उल्टे'],
        'key_heard_as': {'छत': ['छट']},  # Whisper spells Edge Madhur's clean छत as छट too (Dec 16 test)
        'variety': {'subgenre': 'folk (churel vs house jinn)', 'format': 'first-person account with three voices (Dadi, the jinn)', 'ending': 'protector twist + threat'},
        'twist_t': '@SAVE',
        'cover_no_twist': 'The dark stairwell with moonlight in the roof door crack and the rule text (the hook, first 2 s). No woman, no smoke, no feet, no agarbatti.',
        'listen_log': 'listen.md',
        'assets_used': ['jinn-banaam-chudail', 'originals-kit', 'sfx-core'],
        'reel_gate': {'night': True, 'max': 95, 'gates': 'GATES.md',
                      'threat': [['@l15.start', '@l23.end'], ['@l39.start', '@l42.end']],  # l35-l38 is the morning footprints shot: daylight, no threat on screen
                      'holds': [['@LAST+0.6', '@END']]},
    },
}
json.dump(plan, open(os.path.join(HERE, 'plan.json'), 'w'), ensure_ascii=False, indent=1)
print('plan.json', len(lines), 'lines')
