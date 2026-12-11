#!/usr/bin/env python3
"""Writes plan.json for Kunde ka kuan v3 (rebuilt from a plan; Speechify Aditya narrator, Kalpa Kiara for Bunty, Kalpa Sana for Dadi).
Edit here, not in plan.json. usage: python3 make_plan.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = '/mnt/project-files/films/originals/kuan/v3'

# id, speaker, scene, delivery, caption chunks (Devanagari)
LINES = [
    ('h1', 'N', 'rule', None, ['सूखे कुएँ में झाँककर,', 'कभी अपना नाम मत लेना।']),
    ('h2', 'N', 'rule', None, ['दादी ये बात हमेशा', 'धीमी आवाज़ में कहती थीं,']),
    ('d1', 'D', 'rule', 'slow', ['कुआँ नाम याद रख लेता है।']),
    ('n1', 'N', 'dare', None, ['बंटी ने शर्त लगाई।', 'सारे बच्चों के सामने,', 'उसने कुएँ में सिर डाला,', 'और चिल्लाया...']),
    ('b1', 'B', 'dare', None, ['बंटी!']),
    ('n2', 'N', 'dare', None, ['आवाज़ लौटी।']),
    ('e1', 'B', 'dare', None, ['बंटी।', 'बंटी।', 'बंटी।']),
    ('n3', 'N', 'dare', None, ['पर तीसरी आवाज़', 'नीचे से नहीं आई थी।', 'वो ऊपर चढ़ रही थी।']),
    ('n4', 'N', 'night', None, ['उस रात,', 'खिड़की के बाहर से,', 'किसी ने बहुत धीरे से कहा...', 'बंटी।']),
    ('n5', 'N', 'night', None, ['बंटी की ही आवाज़ में।']),
    ('n6', 'N', 'night', None, ['सुबह माँ ने पुकारा,', 'बंटी!', 'उसने मुड़कर नहीं देखा।']),
    ('n7', 'N', 'night', None, ['कोई भी उसे बंटी कहता,', 'तो वो ऐसे देखता,', 'जैसे किसी और को बुलाया हो।']),
    ('n8', 'N', 'night', None, ['दादी ने उसे गौर से देखा,', 'और काँपती आवाज़ में पुकारा...']),
    ('d2', 'D', 'night', None, ['कुएँ।']),
    ('n9', 'N', 'night', None, ['बंटी मुस्कुराकर मुड़ गया।']),
    ('n10', 'N', 'end', None, ['उस दिन से,', 'गाँव वाले रात को', 'कुएँ के पास से नहीं गुज़रते।']),
    ('n11', 'N', 'end', None, ['क्योंकि अंदर से,', 'कोई बच्चा रो रोकर', 'एक ही बात कहता है...']),
    ('c1', 'B', 'end', 'crying, from the well', ['मेरा नाम', 'मुझे वापस दे दो।']),
    ('n12', 'N', 'end', 'slow, to the viewer', ['अगर कभी किसी कुएँ में झाँको,', 'तो अपना नाम मत लेना।', 'नीचे वाले को,', 'अभी भी एक नाम चाहिए।']),
]
TEXT = {}
for ln in open('/root/work/kuan-plan/proj/script.txt', encoding='utf-8'):
    p = [x.strip() for x in ln.split('|')]
    if len(p) == 4: TEXT[p[0]] = p[3]
lines = []
for i, sp, sc, dl, ch in LINES:
    assert ' '.join(ch).split() == TEXT[i].split(), i
    l = {'id': i, 'speaker': sp, 'scene': sc, 'text': TEXT[i], 'captions': [{'dev': c, 'roman': c} for c in ch]}
    if dl: l['delivery'] = dl
    lines.append(l)

anchors = {'E1': 'e1.w0', 'E2': 'e1.w1', 'E3': 'e1.w2', 'CLIMB': 'n3.w10', 'WIN': 'n4.w12', 'TURN': 'n9.w1',
           'CRY': 'c1.start', 'LAST': 'n12.end+0.35', 'END': 'n12.end+2.6'}

L = lambda src, **o: {'source': src, **o}
shots = [
    ('S1', 0, None, L('blue moonlight on the dry well at the edge of the village, the pulley frame edge-lit')),
    ('S2', '@h1.w4', None, L('moonlight down the shaft, ring after ring into black')),
    ('S3', '@h2.start', None, L('one lantern from the left on Dadi\'s face, side-lit, black corners')),
    ('S4', '@n1.start', None, L('last dusk light, blue, on the kids around the well; Bunty leans in')),
    ('S5', '@b1.start', 0.25, L('from inside the well: his face in the circle of moonlit sky')),
    ('S6', '@n2.start', None, L('moonlight down the shaft, the echo rings pulse')),
    ('S7', '@E2', 0.0, L('from just inside the well mouth: moonlight behind the kids\' heads, faces rim-lit')),
    ('S8', '@n3.start', None, L('cold light from below the rim on Bunty\'s face, eyes widen')),
    ('S9', '@n3.w8', None, L('deep in the shaft: something pale climbs toward the circle of light')),
    ('S10', '@n4.start', None, L('moonlight through the window bars on the charpai, a small head at the window')),
    ('S11', '@n5.start', None, L('window-bar moonlight across Bunty\'s face on the pillow, eyes open')),
    ('S12', '@n6.start', None, L('grey morning through the doorway, Maa calls, he does not turn')),
    ('S13', '@n7.start', None, L('flat morning light, his blank face')),
    ('S14', '@n8.start', None, L('the chulha fire on Dadi\'s face, everything behind her dark')),
    ('S15', '@d2.start', 0.3, L('over Dadi\'s shoulder, the fire on his back')),
    ('S16', '@n9.start', None, L('cold flash on his face as he turns, eyes black')),
    ('S17', '@n10.start', None, L('villagers\' lanterns swinging wide of the dark well')),
    ('S18', '@n11.start', None, L('moonlight dying down the shaft, at the bottom a pale face')),
    ('S19', '@c1.start', 0.2, L('the circle of moonlit sky far above the real Bunty, crying')),
    ('S20', '@n12.start', None, L('your own view down a well in moonlight, two small grey hands climbing')),
]
# night grade per shot, tuned on the render (gate: whole reel median luma 40-55, threat shots 40-59 with <= 25% black).
# The shaft shots are drawn near-black (#020204 behind nine rings), so a moonlit haze (screen) lifts them and the vignette eases.
SHAFT = {'amb': 0.4, 'pow': 1.0, 'gain': 3.2}
GRADE = {i: dict(SHAFT) for i in ['S2', 'S5', 'S6', 'S7', 'S9', 'S18', 'S20']}
GRADE.update({'S1': {'amb': 0.3, 'pow': 1.1, 'gain': 2.8}, 'S4': {'amb': 0.3, 'pow': 1.1, 'gain': 2.8}, 'S8': {'amb': 0.32, 'pow': 1.05, 'gain': 3.0},
              'S10': {'amb': 0.4, 'pow': 1.0, 'gain': 3.4}, 'S11': {'amb': 0.38, 'pow': 1.0, 'gain': 3.2}, 'S16': {'amb': 0.42, 'pow': 1.0, 'gain': 3.6},
              'S17': {'amb': 0.32, 'pow': 1.05, 'gain': 3.0}, 'S19': {'amb': 0.42, 'pow': 1.0, 'gain': 3.4},
              'S12': {'amb': 0.15, 'pow': 1.3, 'gain': 1.5}, 'S13': {'amb': 0.15, 'pow': 1.3, 'gain': 1.4}, 'S15': {'amb': 0.15, 'pow': 1.25, 'gain': 1.9}})
HAZE = {'vig': 0.5, 'grade': ['#1c2848', 0.42, 'screen']}
OVR = {i: dict(HAZE) for i in ['S2', 'S5', 'S6', 'S7', 'S9', 'S10', 'S11', 'S16', 'S18', 'S19', 'S20']}
GRADE.update({'S12': {'amb': 0.12, 'pow': 1.4, 'gain': 1.15}, 'S13': {'amb': 0.12, 'pow': 1.4, 'gain': 1.1}, 'S15': {'amb': 0.12, 'pow': 1.3, 'gain': 1.45},
              'S19': {'amb': 0.5, 'pow': 0.95, 'gain': 3.6}, 'S7': {'amb': 0.5, 'pow': 0.95, 'gain': 3.4}})
GRADE.update({'S12': {'amb': 0.12, 'pow': 1.45, 'gain': 1.05}, 'S18': {'amb': 0.46, 'pow': 1.0, 'gain': 3.7}, 'S19': {'amb': 0.58, 'pow': 0.9, 'gain': 4.4}})
OVR.update({'S19': {'vig': 0.3, 'grade': ['#34466e', 0.6, 'screen']}, 'S7': {'vig': 0.4, 'grade': ['#1c2848', 0.55, 'screen']}})
pshots = []
for i, st, lead, li in shots:
    s = {'id': i, 'start': st, 'light': {**li, **GRADE.get(i, {})}}
    if lead is not None: s['lead'] = lead
    if i in OVR: s['override'] = OVR[i]
    pshots.append(s)

picture = {
    'shotpack': 'kunde-well', 'cap_y': 1270, 'fade_in': 0.1,
    'params': {'scares': ['@E3', '@CLIMB', '@WIN', '@TURN', '@CRY', '@LAST']},
    'keywords': {'h1': ['नाम'], 'h2': ['धीमी'], 'd1': ['याद'], 'n1': ['शर्त'], 'b1': ['बंटी!'], 'n2': ['लौटी।'], 'e1': ['बंटी।'],
                 'n3': ['ऊपर', 'चढ़'], 'n4': ['बंटी।'], 'n5': ['आवाज़'], 'n6': ['नहीं'], 'n7': ['और'], 'n8': ['काँपती'], 'd2': ['कुएँ।'],
                 'n9': ['मुस्कुराकर'], 'n10': ['रात'], 'n11': ['बच्चा'], 'c1': ['नाम'], 'n12': ['नाम', 'चाहिए।']},
    'hits': [{'at': '@b1.start', 'amt': 0.4, 'len': 0.4}, {'at': '@E3', 'amt': 0.5, 'len': 0.5}, {'at': '@CLIMB', 'amt': 1, 'len': 0.9},
             {'at': '@WIN', 'amt': 0.6, 'len': 0.6}, {'at': '@TURN', 'amt': 1, 'len': 1.0}, {'at': '@CRY', 'amt': 0.5, 'len': 0.7},
             {'at': '@LAST', 'amt': 1, 'len': 0.8}],
    'shots': pshots,
}

ev = lambda at, fn, rel, *args, **k: {'at': at, 'fn': fn, 'rel': rel, 'args': list(args), **k}
sound = {
    'seed': 43,
    'voice_fx': [{'line': 'e1', 'echo': [[0.33, 0.45], [0.66, 0.25], [0.99, 0.12]], 'echo_lp': 1800},
                 {'line': 'c1', 'echo': [[0.18, 0.35], [0.36, 0.2], [0.54, 0.1]], 'echo_lp': 2000},
                 {'line': 'b1', 'echo': [[0.3, 0.3], [0.6, 0.14]], 'echo_lp': 2200}],
    'bed': {'key': 52.0, 'seed': 11, 'rel': -16, 'measure': [5, 55],
            'tense': [['@n2.start', '@n4.start'], ['@n8.start', '@n10.start'], ['@n11.start', '@LAST+1']],
            'heart': [['@n4.start', '@n6.start'], ['@n8.start', '@TURN']],
            'drops': [['@E3', 0.6], ['@CLIMB', 0.7], ['@WIN', 0.6], ['@TURN', 0.8], ['@CRY', 0.6], ['@LAST', 0.6]], 'drop_db': -30},
    'room': {'rel': -30, 'gain': 0.18},
    'motifs': [{'fn': 'scrape', 'from': '@n3.w5', 'to': '@n4.start-0.5', 'every': 0.9, 'jitter': 0.1, 'floor': -32, 'close_db': -4,
                'keys': [['@n3.w5', -24], ['@n4.start-1', -12]], 'note': 'stones scraping in the shaft: the thing climbing, closer each time'}],
    'events': [
        ev(0, 'crickets', -26, 14.0, note='night outside the village'),
        ev('@n1.start', 'crickets', -28, 8.0),
        ev('@h1.w4', 'creak', -16, 1.6, note='the pulley'),
        ev('@n4.start', 'crickets', -28, 6.0),
        ev('@n4.w9', 'knock', -10, 0.5, note='a tap on the window bars'),
        ev('@WIN-0.8', 'ear_breath', -8, 1.0),
        ev('@n9.start-0.6', 'breath_in', -8, 0.7),
        ev('@n10.w5', 'footsteps', -14, 6, 0.3, note='villagers walking wide'),
        ev('@n11.w3', 'crickets', -30, 5.0),
        ev('@LAST-1.4', 'riser', -10, 1.4, bus='fx'),
        ev('@n9.w3', 'thud', -14, 0.3, note='his head stops turning'), ev('@n12.end-0.2', 'thud', -16, 0.3), ev('@LAST+0.65', 'thud', -12, 0.3, note='cut to black'),
    ],
    'hit_kinds': {
        'big': [{'fn': 'boom', 'args': [3.0], 'offset': -0.03}, {'fn': 'stinger', 'args': [2.6], 'offset': -0.02, 'bus': 'fx', 'rel_add': -6}],
        'soft': [{'fn': 'boom', 'args': [2.0, 50], 'offset': -0.03}, {'fn': 'stinger', 'args': [1.8], 'bus': 'fx', 'rel_add': -6}],
        'reveal': [{'fn': 'riser', 'args': [1.8], 'offset': -1.8, 'bus': 'fx', 'rel_add': -14},
                   {'fn': 'boom', 'args': [3.5, 38], 'offset': -0.03}, {'fn': 'stinger', 'args': [3.0], 'offset': -0.02, 'bus': 'fx', 'rel_add': -6}],
        'last': [{'fn': 'sub_hit', 'args': [2.4]}, {'fn': 'boom', 'args': [2.6, 40], 'offset': 0.02}],
    },
    'hits': [{'at': '@E3', 'rel': 4, 'kind': 'soft'}, {'at': '@CLIMB', 'rel': 7, 'kind': 'big'}, {'at': '@WIN', 'rel': 5, 'kind': 'soft'},
             {'at': '@TURN', 'rel': 9, 'kind': 'reveal'}, {'at': '@LAST', 'rel': 10.5, 'kind': 'last'}],
    # a soft whoosh whose attack sits on every cut (earshot: 29 of 41 visual events had no onset with the old 0.3 s lead)
    'whoosh': {'rel': -15, 'lead': 0.04, 'len': 0.4, 'at': [f"{st}-{0.12 if ld is None else ld}" for _, st, ld, _ in shots if isinstance(st, str)]},

}

plan = {
    'slug': 'kunde-ka-kuan-v3', 'title': 'Kunde ka kuan (v3, rebuilt from a plan)', 'kind': 'original', 'light': 'night', 'fps': 30,
    'build_dir': '/root/work/kuan-plan/build', 'out_dir': OUT,
    'voice': {'file': OUT + '/voice.wav',
              'note': 'Speechify Aditya narrator at natural speed (no stretch), Kalpa Kiara for Bunty (+3 st), Kalpa Sana for Dadi; takes picked by Whisper score'},
    'duration': '@END', 'captions': {'hold_after_s': 0.6}, 'lines': lines, 'anchors': anchors,
    'picture': picture, 'sound': sound, 'master': {'lufs': -17, 'tp': -1.5},
    'cover': {'at': 0.9, 'y': 560, 'lines': ['कुएँ में *अपना नाम*', 'मत लेना']},
    'ship': {
        'variety_slug': 'kunde-ka-kuan-v3', 'posting': OUT + '/POSTING.md',
        'pace_band': [2.6, 3.9], 'key_words': ['नाम', 'कुएँ'],
        'variety': {'subgenre': 'folk supernatural (name theft)', 'format': 'storyteller', 'ending': 'instruction to the viewer'},
        'twist_t': '@TURN',
        'cover_no_twist': 'The dry well at the edge of the village in moonlight with the rule text (the hook, first 2 s). No black eyes, no smile, no hands, no child in the well.',
        'listen_log': 'listen.md',
        'assets_used': ['bunty', 'bunty-possessed', 'dadi-kuan', 'maa-kuan', 'well-ring', 'well-side', 'originals-night-rooftops-road', 'kuan-sound-design', 'kunde-well'],
        'reel_gate': {'night': True, 'max': 90, 'gates': 'GATES.md',
                      'threat': [['@n3.start', '@n6.start'], ['@d2.start', '@n10.start'], ['@n11.start', '@n12.end']],
                      'holds': [['@LAST+0.6', '@END']]},
    },
}
json.dump(plan, open(os.path.join(HERE, 'plan.json'), 'w'), ensure_ascii=False, indent=1)
