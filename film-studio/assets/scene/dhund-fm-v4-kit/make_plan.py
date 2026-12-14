#!/usr/bin/env python3
"""Writes plan.json for Dhund FM v4 (rebuilt from a plan; Speechify Aditya narrator, Speechify Alok RJ, Kalpa Aman trucker,
Kalpa Sana caller; same-line test Dec 12). Edit here, not in plan.json. usage: python3 make_plan.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = '/mnt/project-files/films/originals/dhund/v4'
SCRIPT = '/root/work/dhund4/proj/script.txt'

# id, speaker, scene, delivery, caption chunks
LINES = [
    ('n1', 'N', 'hook', None, ['धुंध वाली रात,', 'गाड़ी की हेडलाइट कभी बंद मत करना।']),
    ('n2', 'N', 'hook', None, ['क्योंकि धुंध में जो चलते हैं,', 'वो सिर्फ़ अँधेरे में चलते हैं।']),
    ('n3', 'N', 'hook', None, ['हाईवे के पेट्रोल पंप', 'रात भर जगमगाते हैं।']),
    ('n4', 'N', 'hook', None, ['और धुंध में कोई अकेले', 'गाड़ी नहीं चलाता।', 'पीछे की सीट पर,', 'कोई न कोई ज़रूर बैठता है।']),
    ('n5', 'N', 'hook', None, ['आज रात तुम अकेले हो।', 'करनाल बाईपास।', 'पीछे की सीट ख़ाली है।']),
    ('r1', 'R', 'radio', 'cheerful, through the car radio', ['रात के दो बजकर दस मिनट।', 'आप सुन रहे हैं धुंध एफ़एम।', 'धुंध में अकेले हैं?', 'हम हैं ना।']),
    ('t1', 'T', 'radio', 'caller on the line', ['पाजी, किलोमीटर सैंतालीस।', 'कोई मेरे ट्रक के साथ-साथ', 'दौड़ रहा है।', 'अस्सी की स्पीड पे।']),
    ('r2', 'R', 'radio', 'through the car radio', ['शीशा मत खोलना पाजी।', 'हम हैं ना।']),
    ('w1', 'W', 'radio', 'shaking, caller on the line', ['भैया, मेरे शीशे पर', 'हथेलियों के निशान हैं...', 'अंदर की तरफ़ से।']),
    ('r3', 'R', 'radio', 'through the car radio', ['घबराइए मत दीदी।', 'हम हैं ना।']),
    ('n6', 'N', 'radio', None, ['और फिर, रेडियो ने धीरे से', 'तुम्हारा नाम लिया।']),
    ('r4', 'R', 'radio', 'soft, close, no crackle', ['किलोमीटर सैंतालीस वाले भाई साहब...', 'आपकी बैटरी कम है।', 'हेडलाइट बंद कर दीजिए।', 'बस दो मिनट।', 'हम हैं ना।']),
    ('n7', 'N', 'reveal', None, ['तुमने रेडियो देखा।', 'डिस्प्ले पर लिखा था,', 'ज़ीरो ज़ीरो पॉइंट ज़ीरो।', 'फिर ट्रक वाला', 'काँपती आवाज़ में बोला,']),
    ('t2', 'T', 'reveal', 'static, very close', ["पाजी... लाइट मत बुझाना।", "ये रेडियो वाला कभी 'मैं' नहीं कहता।", "'हम' कहता है।"]),
    ('n8', 'N', 'reveal', None, ['और तभी वो आवाज़', 'स्पीकर से नहीं आई।', 'पीछे की ख़ाली सीट से आई,', 'बहुत धीमी आवाज़ में।']),
    ('x1', 'R', 'reveal', 'whisper, right behind the listener', ['लाइट बंद कर दो।']),
    ('n9', 'N', 'reveal', None, ['हेडलाइट की रोशनी के ठीक बाहर,', 'धुंध में,', 'बहुत सारे लोग खड़े हैं।', 'सब तुम्हारी तरफ़ देख रहे हैं।']),
    ('n10', 'N', 'reveal', None, ['बैटरी में दो मिनट बचे हैं।']),
    ('n11', 'N', 'reveal', 'slow, straight to the viewer', ['इस धुंध में अगर रेडियो कहे,', "'हम हैं ना'...", 'तो रेडियो बंद करना।', 'लाइट नहीं।']),
]
TEXT = {}
for ln in open(SCRIPT, encoding='utf-8'):
    p = [x.strip() for x in ln.split('|')]
    if len(p) == 4: TEXT[p[0]] = p[3]
lines = []
for i, sp, sc, dl, ch in LINES:
    assert ' '.join(ch).split() == TEXT[i].split(), i
    l = {'id': i, 'speaker': sp, 'scene': sc, 'text': TEXT[i], 'captions': [{'dev': c, 'roman': c} for c in ch]}
    if dl: l['delivery'] = dl
    lines.append(l)

anchors = {'DARK': 'n2.w8', 'RACE': 't1.w9', 'INSIDE': 'w1.w8', 'LIGHTOFF': 'r4.w9', 'ZERO': 'n7.w7-0.05', 'HUM': 't2.w11',
           'SEAT': 'n8.w8', 'WHISPER': 'x1.start', 'CROWD': 'n9.w10', 'KNOB': 'n11.w11', 'CUT': 'n11.end+1.3', 'END': 'n11.end+2.5'}

L = lambda src, gam=1.12, lift=4: {'source': src, 'gam': gam, 'lift': lift}
shots = [
    ('S1', 0, None, L('our headlights, cold white-blue cones full of fog; red taillights')),
    ('S2', '@n2.start', None, L('headlight pool on the road, a figure walking in the dark band beyond it')),
    ('S3', '@n3.start', None, L('petrol pump canopy tubes, cold white through fog')),
    ('S4', '@n4.start', None, L('their dashboard glow on the family car; our headlight spill')),
    ('S5', '@n5.start', None, L('our dashboard glow on hands; moon rim through the rear glass in the mirror')),
    ('S6', '@r1.start', 0.25, L('the radio display, amber, the one warm source')),
    ('S7', '@t1.start', None, L('truck cab dashboard green; orange side-marker on the shape outside')),
    ('S8', '@r2.start', None, L('the radio display, amber')),
    ('S9', '@w1.start', None, L('phone-screen blue on her face; her headlights through the handprints')),
    ('S10', '@r3.start', None, L('the radio display, amber')),
    ('S11', '@n6.start', None, L('headlights on the milestone in fog')),
    ('S12', '@r4.start', None, L('battery icon flashing red on the dashboard')),
    ('S13', '@n7.start', None, L('the radio display reading 00.0, amber')),
    ('S14', '@t2.start', None, L('the radio display through static, amber')),
    ('S15', '@n8.start', None, L('rear-view mirror: black back seat, two dim amber points')),
    ('S16', '@x1.start', 0.25, L('the dark cabin, amber display rim only')),
    ('S17', '@n9.start', None, L('our headlight cone; a ring of silhouettes lit only by the beam edge')),
    ('S18', '@n10.start', None, L('battery icon at 2%, red; the headlight flickers')),
    ('S19', '@n11.start', None, L('the radio display, amber; then only the headlights')),
    ('S20', '@n11.w13-0.05', 0.05, L('the headlight beam held on the fog')),
    ('S21', '@CUT', 0.0, L('black')),
]
# Per-shot tone curve, measured Dec 12 (tools tune_light.py on the v4 render: median luma was 24, threat windows 14-23;
# each shot lifted to ~46 with black under 18%).
TUNED = {"S1": {"gam": 1.3, "lift": 2}, "S2": {"gam": 1.05, "lift": 0}, "S3": {"gam": 1.35, "lift": 4}, "S4": {"gam": 1.6, "lift": 0}, "S5": {"gam": 1.55, "lift": 4}, "S6": {"gam": 1.65, "lift": 4}, "S7": {"gam": 2.1, "lift": 0}, "S8": {"gam": 1.5, "lift": 2}, "S9": {"gam": 1.0, "lift": 0}, "S10": {"gam": 1.5, "lift": 0}, "S11": {"gam": 1.5, "lift": 2}, "S12": {"gam": 1.85, "lift": 2}, "S13": {"gam": 1.75, "lift": 0}, "S14": {"gam": 2.05, "lift": 0}, "S15": {"gam": 1.65, "lift": 2}, "S16": {"gam": 1.55, "lift": 2}, "S17": {"gam": 1.45, "lift": 0}, "S18": {"gam": 1.5, "lift": 0}, "S19": {"gam": 1.65, "lift": 2}, "S20": {"gam": 1.6, "lift": 0}}
shots = [(i, st, lead, {**li, **TUNED.get(i, {})}) for i, st, lead, li in shots]
pshots = []
for i, st, lead, li in shots:
    s = {'id': i, 'start': st, 'light': li}
    if lead is not None: s['lead'] = lead
    pshots.append(s)

picture = {
    'shotpack': 'dhund-fog-highway', 'cap_y': 1290, 'fade_in': 0.1, 'params': {},
    'keywords': {'n1': ['हेडलाइट'], 'n2': ['अँधेरे'], 'n3': ['जगमगाते'], 'n4': ['पीछे', 'सीट'], 'n5': ['अकेले', 'ख़ाली'], 'r1': ['धुंध', 'एफ़एम।'],
                 't1': ['सैंतालीस।'], 'r2': ['शीशा'], 'w1': ['हथेलियों', 'अंदर'], 'r3': ['हम'], 'n6': ['नाम'], 'r4': ['हेडलाइट', 'बंद'],
                 'n7': ['ज़ीरो', 'काँपती'], 't2': ["'हम'"], 'n8': ['ख़ाली', 'धीमी'], 'x1': ['लाइट'], 'n9': ['लोग'], 'n10': ['दो', 'मिनट'],
                 'n11': ['रेडियो', 'लाइट']},
    'hits': [{'at': '@ZERO', 'amt': 0.6, 'len': 0.7}, {'at': '@SEAT', 'amt': 0.8, 'len': 0.8}, {'at': '@WHISPER', 'amt': 0.6, 'len': 0.7},
             {'at': '@CROWD', 'amt': 0.8, 'len': 0.8}, {'at': '@CUT', 'amt': 1, 'len': 0.6}],
    'shots': pshots,
}

ev = lambda at, fn, rel, *args, **k: {'at': at, 'fn': fn, 'rel': rel, 'args': list(args), **k}
RADIO = dict(phone=True, drive=1.4, lo=240, hi=5200, room=0.06)
sound = {
    'seed': 53,
    'voice_fx': [{'line': i, **RADIO} for i in ['r1', 'r2', 'r3', 't1', 'w1', 't2']]
                + [{'line': 'x1', 'whisper': True, 'whisper_db': -6, 'dry_db': 0}],  # r4 comes out dry and close: the voice is in the car now
    'bed': {'key': 55.0, 'seed': 29, 'rel': -17, 'measure': [5, 55],
            'tense': [['@t1.start', '@r3.end'], ['@n7.start', '@n11.end']],
            'heart': [['@n8.start', '@x1.end'], ['@n10.start', '@KNOB']],
            'drops': [['@INSIDE', 0.5], ['@ZERO', 0.7], ['@SEAT', 0.7], ['@WHISPER', 0.6], ['@CROWD', 0.5], ['@CUT', 0.8]], 'drop_db': -30},
    'room': {'rel': -32, 'gain': 0.16},
    'motifs': [{'fn': 'wiper', 'from': '@n3.start', 'to': '@n9.start', 'every': 1.6, 'jitter': 0.05, 'keys': [['@n3.start', -28], ['@n9.start', -28]]}],
    'events': [
        ev(0, 'road_hiss', -30, 130, note='inside the car: tyres and engine, the whole reel'),
        ev('@n2.start+0.2', 'truck_pass', -28, 3.2),
        ev('@t1.start-0.4', 'truck_pass', -28, 3.6),
        ev('@r1.start-0.35', 'knob_click', -16, note='radio tuned in'),
        *[ev(f'@{k}.start-0.15', 'radio_crackle', -30, 6.0) for k in ['r1', 't1', 'r2', 'w1', 'r3']],
        *[ev(f'@r4.start+{0.4 + k * 0.9:.2f}', 'battery_tick', -30) for k in range(6)],
        *[ev(f'@n10.start+{0.2 + k * 0.9:.2f}', 'battery_tick', -26) for k in range(4)],
        ev('@t2.start-0.2', 'radio_static', -22, 1.2),
        ev('@WHISPER-0.6', 'ear_breath', -14, 1.0),
        ev('@KNOB-0.05', 'knob_click', -10, note='thumb on the knob: radio off'),
    ],
    'hit_kinds': {
        'soft': [{'fn': 'boom', 'args': [2.2, 46], 'offset': -0.03}],
        'big': [{'fn': 'boom', 'args': [2.6, 42], 'offset': -0.02}, {'fn': 'stinger', 'args': [2.0], 'bus': 'fx', 'rel_add': -10}],
        'last': [{'fn': 'sub_hit', 'args': [2.4]}, {'fn': 'boom', 'args': [2.6, 38], 'offset': 0.02}],
    },
    'hits': [{'at': '@DARK', 'rel': 2, 'kind': 'soft'}, {'at': '@INSIDE', 'rel': 4, 'kind': 'soft'}, {'at': '@LIGHTOFF', 'rel': 3, 'kind': 'soft'},
             {'at': '@ZERO', 'rel': 6, 'kind': 'big'}, {'at': '@SEAT', 'rel': 7, 'kind': 'big'}, {'at': '@WHISPER', 'rel': 2, 'kind': 'soft'},
             {'at': '@CROWD', 'rel': 8, 'kind': 'big'}, {'at': '@CUT', 'rel': 10.5, 'kind': 'last'}],
    'whoosh': {'rel': -15, 'lead': 0.04, 'len': 0.4, 'at': [f"{st}-{0.12 if ld is None else ld}" for _, st, ld, _ in shots if isinstance(st, str) and st != '@CUT']},
}

plan = {
    'slug': 'dhund-fm-v4', 'title': 'Dhund FM (v4, rebuilt from a plan)', 'kind': 'original', 'light': 'night', 'fps': 30,
    'build_dir': '/root/work/dhund4/build', 'out_dir': OUT,
    'voice': {'file': OUT + '/voice.wav',
              'note': 'Speechify Aditya narrator and Alok RJ at natural speed; Kalpa Aman trucker and Kalpa Sana caller (best of 3 by Whisper); same-line test Dec 12'},
    'duration': '@END', 'captions': {'hold_after_s': 0.6}, 'lines': lines, 'anchors': anchors,
    'picture': picture, 'sound': sound, 'master': {'lufs': -17, 'tp': -1.7},
    'cover': {'at': 2.0, 'y': 600, 'lines': ['धुंध वाली रात', 'हेडलाइट *बंद* मत करना']},
    'ship': {
        'variety_slug': 'dhund-fm-v4', 'posting': OUT + '/POSTING.md',
        'pace_band': [2.6, 3.9], 'key_words': ['हेडलाइट', 'रेडियो'],
        'variety': {'subgenre': 'urban survival (fog highway)', 'format': 'night radio show + second person', 'ending': 'protective instruction (radio off, lights on)'},
        'twist_t': '@ZERO',
        'cover_no_twist': 'The car from behind in fog with both headlight cones lit (the opening rule, frame at 2 s, the walkers taken out of the still). No figures, no radio display, no 00.0, no back seat or mirror, no ring of people.',
        'listen_log': 'listen.md',
        'assets_used': ['dhund-fog-highway', 'sfx-core'],
        'reel_gate': {'night': True, 'max': 90, 'gates': OUT + '/GATES.md',
                      'threat': [['@t1.start', '@r2.start'], ['@w1.start', '@r3.start'], ['@n8.start', '@n10.start']],
                      'holds': [['@n11.w13', '@END']]},
    },
}
json.dump(plan, open(os.path.join(HERE, 'plan.json'), 'w'), ensure_ascii=False, indent=1)
