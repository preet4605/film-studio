#!/usr/bin/env python3
"""Writes plan.json for Naai ki dukaan v3 (rebuilt from a plan; Kalpa Dev narrator, Aman for Dadaji and the customer).
Edit here, not in plan.json. usage: python3 make_plan.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))

# id, speaker, scene, delivery, caption chunks (Devanagari, as the old reel showed them)
LINES = [
    ('h1', 'N', 'rule', None, ['सुबह चार बजे', 'नाई की दुकान पर', 'कोई खटखटाए,', 'तो दरवाज़ा खोल देना।']),
    ('d1', 'D', 'rule', 'slow', ['और हजामत पूरी करना।', 'बीच में कभी मत छोड़ना।']),
    ('n1', 'N', 'rule', None, ['दादाजी हर रात', 'यही दोहराते थे।', 'उस सर्दी वो बीमार पड़े,', 'तो दुकान सोनू ने संभाली।']),
    ('n2', 'N', 'knock', None, ['पहली ही रात,', 'ठीक चार बजे...', 'खट।', 'खट।', 'खट।']),
    ('n3', 'N', 'knock', None, ['बाहर एक बूढ़ा खड़ा था।', 'सफ़ेद धोती,', 'आँखें बंद।']),
    ('n4', 'N', 'knock', None, ['वो चुपचाप कुर्सी पर बैठ गया।']),
    ('n5', 'N', 'mirror', None, ['सोनू ने झाग लगाया,', 'उस्तरा उठाया,', 'और शीशे में देखा।']),
    ('n6', 'N', 'mirror', 'slow', ['शीशे में कुर्सी खाली थी।']),
    ('n7', 'N', 'mirror', None, ['बस झाग,', 'हवा में एक चेहरे की', 'शक्ल में टँगा था।']),
    ('n8', 'N', 'mirror', None, ['सोनू का हाथ,', 'आधे गाल पर रुक गया।', 'तब कुर्सी से', 'बहुत धीमी आवाज़ आई,']),
    ('c1', 'C', 'mirror', 'whisper', ['रुक क्यों गया?', 'पूरा कर।']),
    ('n9', 'N', 'mirror', None, ['सोनू उस्तरा फेंककर', 'भाग गया।']),
    ('n10', 'N', 'reveal', None, ['सुबह घर से', 'रोने की आवाज़ आई।', 'दादाजी रात में', 'गुज़र गए थे।']),
    ('n11', 'N', 'reveal', None, ['आख़िरी स्नान के लिए', 'उन्हें लिटाया गया...']),
    ('n12', 'N', 'reveal', 'low, slow', ['तो सबने देखा,', 'दादाजी की आधी दाढ़ी', 'बनी हुई थी।']),
    ('n13', 'N', 'sting', None, ['और अगली सुबह चार बजे...', 'दरवाज़ा फिर खटखटाया।']),
]
TEXT = {}
for ln in open('/root/work/naai-plan/proj/script.txt', encoding='utf-8'):
    p = [x.strip() for x in ln.split('|')]
    if len(p) == 4: TEXT[p[0]] = p[3]
lines = []
for i, sp, sc, dl, ch in LINES:
    assert ' '.join(ch).split() == TEXT[i].split(), i
    l = {'id': i, 'speaker': sp, 'scene': sc, 'text': TEXT[i], 'captions': [{'dev': c, 'roman': c} for c in ch]}
    if dl: l['delivery'] = dl
    lines.append(l)

anchors = {'K1': 'n2.w6', 'K2': 'n2.w7', 'K3': 'n2.w8', 'HIT1': 'n6.w3', 'HIT2': 'c1.end+0.1', 'HIT3': 'n12.w5',
           'KF1': 'n13.end+0.35', 'KF2': 'n13.end+0.8', 'KF3': 'n13.end+1.25', 'END': 'n13.end+2.9'}

# every shot names its light (BIBLE rule 12): "source" is the motivated light; the numbers are the night grade's overrides
L = lambda src, **o: {'source': src, **o}
shots = [
    ('S1', 0, None, L('moonlight on the lane, the shop sign and the door slats lit amber from inside')),
    ('S2', '@h1.w9', None, L('one bulb over the shop wall clock, 3:59, the rest in shadow')),
    ('S3', '@d1.start', None, L('warm lantern from the left on Dadaji\'s face, side-lit, black corners')),
    ('S4', '@n1.w6', None, L('a single bedside diya, Dadaji sick in bed, Sonu takes the key')),
    ('S5', '@n1.end', -0.05, L('blue moonlight through the shop window, Sonu asleep on the bench, clock towards 4')),
    ('S6', '@K1', 0.02, L('moonlight on Sonu\'s face, eyes snap open on the first knock')),
    ('S7', '@K2', 0.08, L('moonlight through the door slats, the door rattles from outside')),
    ('S8', '@n3.start', None, L('cold moonlight behind the old man in the doorway, his face edge-lit only')),
    ('S9', '@n4.start', None, L('one bulb over the chair, mirror view, everything past the chair in shadow')),
    ('S10', '@n5.start', None, L('the same bulb, lather and razor, his closed eyes towards the mirror')),
    ('S11', '@n6.start', None, L('the bulb in the mirror: the chair empty in its reflection')),
    ('S12', '@n7.start', None, L('cold blue spill on the mirror, the lather face hanging in the air')),
    ('S13', '@n8.start', None, L('the bulb on Sonu\'s hand, razor stopped on half the cheek')),
    ('S14', '@c1.start', None, L('cold blue light on the customer, eyes closed, speaking')),
    ('S15', '@n9.start', None, L('moonlight through the open door, the razor on the floor, Sonu running out')),
    ('S16', '@n10.start', None, L('grey dawn at the house door, Sonu frozen in the doorway')),
    ('S17', '@n11.start', None, L('lamps around the mat, crane down from his feet to his head')),
    ('S18', '@n12.start', None, L('dawn window light on Dadaji\'s face: half the beard shaved')),
    ('S19', '@n13.start', None, L('moonlight on the shop door again, the knocking (loops to frame 1)')),
]
# night grade per shot, tuned on the render (gate: whole reel median luma 40-55, threat shots 40-59 with <= 25% black)
GRADE = {i: {'amb': 0.2, 'pow': 1.25, 'gain': 2.0} for i in ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S19']}
GRADE.update({i: {'amb': 0.22, 'pow': 1.15, 'gain': 2.1} for i in ['S8', 'S9', 'S10', 'S11', 'S12', 'S13', 'S14', 'S15', 'S18']})
GRADE.update({'S1': {'amb': 0.26, 'pow': 1.2, 'gain': 2.5}, 'S2': {'amb': 0.22, 'pow': 1.2, 'gain': 2.4},
              'S5': {'amb': 0.3, 'pow': 1.15, 'gain': 2.6}, 'S6': {'amb': 0.3, 'pow': 1.1, 'gain': 2.8}, 'S7': {'amb': 0.32, 'pow': 1.1, 'gain': 2.8},
              'S8': {'amb': 0.28, 'pow': 1.1, 'gain': 2.9}, 'S10': {'amb': 0.18, 'pow': 1.2, 'gain': 1.5}, 'S11': {'amb': 0.18, 'pow': 1.2, 'gain': 1.5},
              'S14': {'amb': 0.3, 'pow': 1.05, 'gain': 3.6}, 'S15': {'amb': 0.26, 'pow': 1.1, 'gain': 3.0},
              'S18': {'amb': 0.4, 'pow': 1.1, 'gain': 2.6}, 'S19': {'amb': 0.24, 'pow': 1.15, 'gain': 2.6}})
GRADE.update({'S5': {'amb': 0.38, 'pow': 1.1, 'gain': 3.0}, 'S6': {'amb': 0.4, 'pow': 1.05, 'gain': 3.4}, 'S7': {'amb': 0.4, 'pow': 1.05, 'gain': 3.4},
              'S8': {'amb': 0.34, 'pow': 1.1, 'gain': 2.1}, 'S14': {'amb': 0.34, 'pow': 1.0, 'gain': 4.2}})
# the pack's vignette crushes these two threat shots' corners; S8's doorway frame is drawn near-black, so a moonlit haze (screen) lifts it
OVR = {'S8': {'vig': 0.55, 'grade': ['#1c2848', 0.4, 'screen']}, 'S14': {'vig': 0.6, 'grade': ['#3050b0', 0.22]}}
pshots = []
for i, st, lead, li in shots:
    s = {'id': i, 'start': st, 'light': {**li, **GRADE.get(i, {})}}
    if lead is not None: s['lead'] = lead
    if i in OVR: s['override'] = OVR[i]
    pshots.append(s)

picture = {
    'shotpack': 'naai-barber-shop', 'cap_y': 1270, 'fade_in': 0.1,
    'params': {'scares': ['@K1', '@K2', '@K3', '@HIT1', '@HIT2', '@HIT3', '@KF1', '@KF2', '@KF3']},
    'keywords': {'h1': ['चार', 'खोल'], 'd1': ['पूरी', 'कभी'], 'n1': ['सोनू'], 'n2': ['चार', 'खट।'], 'n3': ['आँखें', 'बंद।'], 'n4': ['कुर्सी'],
                 'n5': ['शीशे'], 'n6': ['खाली'], 'n7': ['चेहरे'], 'n8': ['आधे'], 'c1': ['पूरा'], 'n9': ['भाग'], 'n10': ['गुज़र'],
                 'n11': ['आख़िरी'], 'n12': ['आधी', 'दाढ़ी'], 'n13': ['फिर']},
    'hits': [{'at': '@K1', 'amt': 0.5, 'len': 0.3}, {'at': '@K2', 'amt': 0.5, 'len': 0.3}, {'at': '@K3', 'amt': 0.5, 'len': 0.3},
             {'at': '@HIT1', 'amt': 1, 'len': 0.9}, {'at': '@HIT2', 'amt': 0.7, 'len': 0.6}, {'at': '@HIT3', 'amt': 1, 'len': 1.1},
             {'at': '@KF1', 'amt': 0.5, 'len': 0.35}, {'at': '@KF2', 'amt': 0.75, 'len': 0.35}, {'at': '@KF3', 'amt': 1.0, 'len': 0.35}],
    'no_captions': [['@KF1-0.2', 999]],
    'shots': pshots,
}

ev = lambda at, fn, rel, *args, **k: {'at': at, 'fn': fn, 'rel': rel, 'args': list(args), **k}
sound = {
    'seed': 41,
    'voice_fx': [{'line': 'c1', 'echo': [[0.22, 0.28], [0.45, 0.12]], 'echo_lp': 2200}],  # the dry take with a short cold tail: every whisper blend tried was heard as nonsense by Whisper
    'bed': {'key': 55.0, 'seed': 7, 'rel': -16, 'measure': [5, 55],
            'tense': [['@n5.start', '@n9.start'], ['@n11.start', '@HIT3+1']],
            'heart': [['@n5.start+0.5', '@HIT1-0.7'], ['@n7.start', '@c1.start']],
            'drops': [['@K1', 0.8], ['@HIT1', 0.7], ['@HIT2', 0.6], ['@HIT3', 0.6], ['@KF1', 0.6]], 'drop_db': -30},
    'room': {'rel': -30, 'gain': 0.18},
    'motifs': [{'fn': 'tick', 'from': '@n1.start', 'to': '@K1-0.9', 'every': 1.0, 'jitter': 0, 'floor': -35, 'close_db': 0,
                'keys': [['@n1.start', -20], ['@K1-1', -16]], 'note': 'the shop clock; stops dead before the first knock'}],
    'events': [
        ev('@K1-0.02', 'knock', 0, 1.0), ev('@K2-0.02', 'knock', 1, 1.15), ev('@K3-0.02', 'knock', 2, 1.3),
        ev('@n3.start-0.3', 'creak', -8, 1.8, note='the door opens'),
        ev('@n5.w2', 'brush', -12, 1.3, note='lather'), ev('@n5.w4', 'scrape', -14, 0.3, note='razor picked up'),
        ev('@n6.start-0.85', 'breath_in', -6, 0.8),
        ev('@n8.start+0.2', 'scrape', -10, 0.6, note='razor on the cheek'),
        ev('@n9.w2', 'metal_drop', -6, note='razor hits the floor'), ev('@n9.w3', 'footsteps', -8, 7, 0.2),
        ev('@KF1-1.4', 'riser', -10, 1.4, bus='fx'),
        ev('@KF1', 'knock', 2, 1.0), ev('@KF2', 'knock', 4, 1.3),
    ],
    'hit_kinds': {
        'big': [{'fn': 'boom', 'args': [3.0], 'offset': -0.03}, {'fn': 'stinger', 'args': [2.6], 'offset': -0.02, 'bus': 'fx', 'rel_add': -6}],
        'soft': [{'fn': 'boom', 'args': [2.0, 50], 'offset': -0.03}, {'fn': 'stinger', 'args': [1.8], 'bus': 'fx', 'rel_add': -6}],
        'reveal': [{'fn': 'riser', 'args': [1.8], 'offset': -1.8, 'bus': 'fx', 'rel_add': -14},
                   {'fn': 'boom', 'args': [3.5, 38], 'offset': -0.03}, {'fn': 'stinger', 'args': [3.0], 'offset': -0.02, 'bus': 'fx', 'rel_add': -6}],
        'last': [{'fn': 'knock', 'args': [1.6]}, {'fn': 'boom', 'args': [2.0, 40], 'offset': 0.02}],
    },
    'hits': [{'at': '@HIT1', 'rel': 7, 'kind': 'big'}, {'at': '@HIT2', 'rel': 5, 'kind': 'soft'},
             {'at': '@HIT3', 'rel': 9, 'kind': 'reveal'}, {'at': '@KF3', 'rel': 10.5, 'kind': 'last'}],
    'whoosh': {'rel': -14, 'lead': 0.3, 'len': 0.45, 'at': ['@d1.start', '@n1.w6', '@n1.end', '@n3.start', '@n4.start', '@n6.start', '@n7.start',
                                                             '@c1.start', '@n10.start', '@n12.start', '@n13.start']},
}

plan = {
    'slug': 'naai-ki-dukaan-v3', 'title': 'Naai ki dukaan (v3, rebuilt from a plan)', 'kind': 'original', 'light': 'night', 'fps': 30,
    'build_dir': '/root/work/naai-plan/build', 'out_dir': '/mnt/project-files/films/originals/naai/v3',
    'voice': {'file': '/mnt/project-files/films/originals/naai/v3/voice.wav',
              'note': 'Kalpa Dev narrator, Aman for Dadaji and the customer; takes picked by Whisper score; 1.3x with n6, n7, c1, n11, n12, n13 slower'},
    'duration': '@END', 'captions': {'hold_after_s': 0.6}, 'lines': lines, 'anchors': anchors,
    'picture': picture, 'sound': sound, 'master': {'lufs': -17, 'tp': -1.5},
    'cover': {'at': 0.9, 'y': 540, 'lines': ['सुबह *4 बजे*', 'दरवाज़ा खटखटाए तो...']},
    'ship': {
        'variety_slug': 'naai-ki-dukaan-v3', 'posting': '/mnt/project-files/films/originals/naai/v3/POSTING.md',
        'pace_band': [2.6, 3.8], 'key_words': ['हजामत', 'दाढ़ी'],
        'variety': {'subgenre': 'folk supernatural (family rule)', 'format': 'storyteller', 'ending': 'loop'},
        'twist_t': '@HIT3',
        'cover_no_twist': 'The barber shop door in the lane at 4 AM with the rule text (the hook, first 2 s). No customer, no mirror, no lather face, no Dadaji on the mat.',
        'listen_log': 'listen.md',
        'assets_used': ['sonu-barber', 'dada-naai', 'dada-ghost', 'originals-amber-room', 'originals-night-rooftops-road', 'naai-barber-shop'],
        'reel_gate': {'night': True, 'max': 90, 'gates': 'GATES.md',
                      'threat': [['@n3.start', '@n6.start'], ['@n7.start', '@n9.start'], ['@n12.start', '@n13.start']],
                      'holds': [['@KF3+0.6', '@END']]},
    },
}
json.dump(plan, open(os.path.join(HERE, 'plan.json'), 'w'), ensure_ascii=False, indent=1)
print('wrote plan.json:', len(lines), 'lines,', len(pshots), 'shots')
