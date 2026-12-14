#!/usr/bin/env python3
"""Writes plan.json for Nanaji ka voice note v4 (v3 picture cleaned up; v3 is in git history) (rebuilt from a plan; Speechify Aditya narrator, Kalpa Aman for Nanaji's voice notes,
Kalpa Arjun for Mama's note). Edit here, not in plan.json. usage: python3 make_plan.py"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = '/mnt/project-files/films/originals/nanaji/v4'  # v4 (Dec 14, Love): v3 picture cleaned up, same voice, sound, captions, cover
SCRIPT = '/root/work/nanaji-plan/proj/script.txt'

# id, speaker, scene, delivery, caption chunks (Devanagari)
LINES = [
    ('h1', 'N', 'hook', None, ['नानाजी की तेरहवीं की रात,', 'फ़ैमिली ग्रुप में उनका वॉइस नोट आया।']),
    ('n1', 'N', 'hook', None, ['उनका फ़ोन तो,', 'उनकी अलमारी में बंद पड़ा था।', 'स्विच ऑफ़।']),
    ('o1', 'O', 'hook', 'voice note, phone speaker', ['पिंकी...', 'खाना खा लिया बेटा?']),
    ('n2', 'N', 'hook', None, ['नानाजी हर वॉइस नोट\nऐसे ही शुरू करते थे।', 'ग्रुप में बस पिंकी ही\nउन्हें जवाब देती थी।']),
    ('n3', 'N', 'hook', None, ['मामा ने हँसते हुए कहा,', 'किसी ने नंबर हैक किया है।', 'और नानाजी को ग्रुप से हटा दिया।']),
    ('n4', 'N', 'night', None, ['अगली रात,', 'तीन बजकर दस मिनट पर,', 'नानाजी फिर ग्रुप में थे।']),
    ('n5', 'N', 'night', None, ['तीन बजकर दस।', 'इसी वक़्त वो गुज़रे थे।', 'नींद में,', 'डॉक्टर ने कहा था।', 'इस बार नानाजी,', 'बहुत धीमी आवाज़ में बोले,']),
    ('o2', 'O', 'night', 'slow, voice note, phone speaker', ['पिंकी...', 'मेरी दवाई की पत्ती...', 'किसने बदली थी?']),
    ('n6', 'N', 'night', None, ['सबने नानी की तरफ़ देखा।', 'दवाई हमेशा नानी ही देती थीं।']),
    ('n7', 'N', 'night', None, ['नानी चुप रहीं।', 'बस मामा को देखती रहीं।']),
    ('n8', 'N', 'night', None, ['उसी रात मामा ने अलमारी\nसे नानाजी का फ़ोन निकाला,', 'और आँगन में पटककर तोड़ दिया।']),
    ('n9', 'N', 'third', None, ['तीसरी रात,', 'तीन बजकर दस मिनट पर,', 'ग्रुप में फिर वॉइस नोट आया।', 'इस बार,', 'मामा के नंबर से।', 'काँपती आवाज़ में।']),
    ('m1', 'M', 'third', 'shaking, voice note, phone speaker', ['पिंकी...', 'मैंने बदली थी।']),
    ('n10', 'N', 'end', None, ['सुबह मामा,', 'नानाजी की कुर्सी पर मिले।', 'आँखें खुली।', 'फ़ोन हाथ में।']),
    ('n11', 'N', 'end', None, ['डॉक्टर ने कहा,', 'मामा रात ढाई बजे ही गुज़र गए थे।', 'नींद में।']),
    ('o3', 'O', 'end', 'whisper, voice note, phone speaker', ['पिंकी...']),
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

anchors = {'NOTE1': 'h1.w9', 'PAD': 'n1.w6', 'REMOVED': 'n3.w16', 'JOIN': 'n4.w7', 'SMASH': 'n8.w13+0.2', 'MAMA': 'n9.w15',
           'CONF': 'm1.start', 'DOC': 'n11.w5', 'REC': 'o3.start', 'LAST': 'o3.end+0.25', 'END': 'o3.end+2.6'}

L = lambda src, **o: {'source': src, **o}
shots = [
    ('S1', 0, None, L('two diyas under the garlanded photo, warm; the room beyond in shadow')),
    ('S2', '@h1.w5', 0.1, L('the phone screen lights Pinky\'s hand, the diya glow behind')),
    ('S3', '@n1.start', None, L('cold moonlight from the window on the padlocked steel almirah')),
    ('S4', '@n1.w9', 0.15, L('a thin moon line through the almirah crack on his switched-off phone')),
    ('S5', '@o1.start', 0.25, L('phone light on Pinky\'s face, black room')),
    ('S6', '@n2.start', None, L('flashback: one amber lamp on Nanaji in his armchair, recording')),
    ('S7', '@n2.w9', 0.1, L('phone screen, amber room behind')),
    ('S8', '@n3.start', None, L('moonlit aangan, the tulsi edge-lit, Mama laughing at his phone')),
    ('S9', '@n3.w11', 0.1, L('phone screen glow on Mama\'s hand')),
    ('S10', '@n4.start', None, L('cold blue moonlight on the wall clock ticking to 3:10')),
    ('S11', '@n4.w7', 0.1, L('phone glow on Pinky in bed, eyes wide')),
    ('S12', '@n5.start', None, L('3:10 moonlight on his bedside: medicine strip, glass, his hand off the bed')),
    ('S13', '@o2.start', 0.3, L('phone light on Pinky\'s face, black room')),
    ('S14', '@o2.w2', 0.1, L('moonlight glint on the medicine strip, rack focus')),
    ('S15', '@o2.w5', 0.1, L('phone screen in the dark')),
    ('S16', '@n6.start', None, L('one tube light at 3 AM, green-grey, every face turns to Nani')),
    ('S17', '@n7.start', None, L('tube light from the side on Nani\'s face, eyes slide to Mama')),
    ('S18', '@n7.w4', 0.1, L('tube light from above on Mama\'s sweating face')),
    ('S19', '@n8.start', None, L('moonlight through the window on the almirah, Mama pulls the phone out')),
    ('S20', '@n8.w10', 0.1, L('low angle in the moonlit aangan, the phone hits the stone')),
    ('S21', '@n9.start', None, L('cold light with a red cast on the clock, third night')),
    ('S22', '@n9.w13', 0.1, L('phone glow in the dark: the note from Mama\'s number')),
    ('S23', '@m1.start', 0.3, L('phone light on Pinky\'s face, black room')),
    ('S24', '@n10.start', 0.2, L('grey dawn through the window on Mama in the armchair under the photo')),
    ('S25', '@n10.w7', 0.05, L('grey dawn on his open eyes')),
    ('S26', '@n10.w9', 0.05, L('grey dawn on his hand, the phone screen still on')),
    ('S27', '@o3.start-0.35', 0.3, L('the phone screen lights his dead hand; rack to the photo')),
]
# night grade per shot, tuned on the render (gate: whole reel median luma 40-55, threat shots 40-59 with <= 25% black).
# The phone and bedroom shots are drawn on near-black rooms, so a moonlit haze (screen) lifts the room and the vignette eases.
DARK = ['S2', 'S3', 'S4', 'S5', 'S7', 'S9', 'S10', 'S11', 'S12', 'S13', 'S14', 'S15', 'S21', 'S22', 'S23']
MID = ['S8', 'S16', 'S17', 'S18', 'S19', 'S20', 'S27']
GRADE = {i: {'amb': 0.4, 'pow': 1.0, 'gain': 3.2} for i in DARK}
GRADE.update({i: {'amb': 0.3, 'pow': 1.05, 'gain': 2.8} for i in MID})
GRADE.update({'S24': {'amb': 0.12, 'pow': 1.4, 'gain': 1.1}, 'S26': {'amb': 0.25, 'pow': 1.1, 'gain': 2.2}})
OVR = {i: {'vig': 0.5, 'grade': ['#1c2848', 0.42, 'screen']} for i in DARK}
GRADE.update({i: {'amb': 0.48, 'pow': 0.95, 'gain': 3.6} for i in ['S10', 'S11', 'S14']})
GRADE.update({i: {'amb': 0.55, 'pow': 0.9, 'gain': 4.0} for i in ['S13', 'S23']})
GRADE['S26'] = {'amb': 0.24, 'pow': 1.12, 'gain': 2.05}
GRADE['S14'] = {'amb': 0.72, 'pow': 0.85, 'gain': 4.8}
OVR['S14'] = {'vig': 0.35, 'grade': ['#1c2848', 0.6, 'screen']}
OVR.update({i: {'vig': 0.4, 'grade': ['#1c2848', 0.55, 'screen']} for i in ['S13', 'S23']})
OVR['S26'] = {'vig': 0.6, 'grade': ['#2a3040', 0.12, 'screen']}
# v4: the lighter grain no longer lifts the third-night window, so lift S21-S23 a touch to keep it in the 40-55 threat band
GRADE.update({i: {'amb': 0.45, 'pow': 0.97, 'gain': 3.5} for i in ['S21', 'S22']})
GRADE['S23'] = {'amb': 0.6, 'pow': 0.88, 'gain': 4.3}
pshots = []
for i, st, lead, li in shots:
    s = {'id': i, 'start': st, 'light': {**li, **GRADE.get(i, {})}}
    if lead is not None: s['lead'] = lead
    if i in OVR: s['override'] = OVR[i]
    pshots.append(s)

picture = {
    'shotpack': 'nanaji-voice-note', 'cap_y': 1270, 'fade_in': 0.1,
    'params': {'grain': 0.027, 'grain_fine': True, 'bg_blur_max': 4, 'dust': 0.5, 'sharp_phone': True, 'still_drift': True,  # v4: grain a third of v3's 0.08 and 1 px fine, background blur capped, dust halved, last-shot phone sharp
               'scares': ['@JOIN', '@o2.start', '@SMASH', '@MAMA', '@CONF', '@DOC', '@LAST']},
    'keywords': {'h1': ['तेरहवीं', 'वॉइस'], 'n1': ['बंद', 'स्विच'], 'o1': ['पिंकी...'], 'n2': ['पिंकी'], 'n3': ['हटा'], 'n4': ['तीन', 'दस'],
                 'n5': ['गुज़रे', 'धीमी'], 'o2': ['दवाई', 'बदली'], 'n6': ['नानी'], 'n7': ['मामा'], 'n8': ['तोड़'], 'n9': ['मामा', 'काँपती'],
                 'm1': ['बदली'], 'n10': ['कुर्सी', 'खुली।'], 'n11': ['ढाई'], 'o3': ['पिंकी...']},
    'hits': [{'at': '@JOIN', 'amt': 0.6, 'len': 0.7}, {'at': '@o2.start', 'amt': 0.5, 'len': 0.6}, {'at': '@SMASH', 'amt': 1, 'len': 0.9},
             {'at': '@MAMA', 'amt': 0.7, 'len': 0.7}, {'at': '@CONF', 'amt': 1, 'len': 1.0}, {'at': '@DOC', 'amt': 0.6, 'len': 0.7},
             {'at': '@REC', 'amt': 0.7, 'len': 0.8}, {'at': '@LAST', 'amt': 1, 'len': 1.0}],
    'shots': pshots,
}

ev = lambda at, fn, rel, *args, **k: {'at': at, 'fn': fn, 'rel': rel, 'args': list(args), **k}
ticks = lambda a, b, step, rel: [ev(f'{a}+{k * step:.2f}', 'tick', rel) for k in range(int(b / step) + 1)]
sound = {
    'seed': 47,
    'voice_fx': [{'line': i, 'phone': True, 'drive': 1.3, 'lo': 220, 'hi': 6000, 'room': 0.08} for i in ['o1', 'o2', 'm1']]
                + [],  # the last note (o3) comes out close and clean: no speaker any more
    'bed': {'key': 49.0, 'seed': 17, 'rel': -16, 'measure': [5, 55],
            'tense': [['@n4.start', '@n6.start'], ['@n9.start', '@CONF+1'], ['@n11.start', '@LAST']],
            'heart': [['@n5.start+0.5', '@o2.start-0.4'], ['@n9.start+2', '@CONF-0.6'], ['@n11.start', '@REC-0.5']],
            'drops': [['@SMASH', 0.6], ['@CONF-0.7', 0.8], ['@o3.end+0.05', 1.25], ['@LAST', 0.6]], 'drop_db': -30},
    'room': {'rel': -30, 'gain': 0.18},
    'events': [
        ev('@NOTE1', 'ding', -12, note='the first voice note arrives'),
        ev('@o1.start-0.25', 'blip', -16, note='play tap'),
        ev('@PAD-0.1', 'metal_drop', -20, note='padlock on the almirah'),
        ev('@REMOVED', 'blip', -18, note='removed from the group'),
        ev('@n4.start', 'crickets', -28, 5.0),
        *ticks('@n4.start', 2.4, 1.0, -14),
        ev('@JOIN', 'ding', -10, note='Nanaji joined, 3:10 AM'),
        *ticks('@n5.start', 4.0, 1.0, -20),
        ev('@o2.start-0.25', 'blip', -16),
        ev('@n7.w3', 'creak', -16, 1.2, 90, note='Nani\'s chair'),
        ev('@n8.start+0.3', 'metal_drop', -18), ev('@n8.start+0.6', 'creak', -14, 1.4, 70),
        ev('@SMASH', 'smash', -6, note='the phone on the aangan stone'),
        ev('@n9.start', 'crickets', -28, 4.0),
        *ticks('@n9.start', 4.0, 0.85, -13),
        ev('@MAMA', 'ding', -9, note='a note from Mama\'s number'),
        ev('@CONF-0.9', 'breath_in', -10, 0.8),
        ev('@n10.start+0.2', 'creak', -14, 1.6, 80, note='morning: the armchair'),
        ev('@REC-1.2', 'blip', -14, note='recording starts'),
        ev('@LAST+0.05', 'ding', -14),
    ],
    'hit_kinds': {
        'big': [{'fn': 'boom', 'args': [2.4, 44], 'offset': -0.02}],
        'soft': [{'fn': 'boom', 'args': [2.2, 46], 'offset': -0.03}],
        'reveal': [{'fn': 'boom', 'args': [3.0, 40], 'offset': -0.03}, {'fn': 'stinger', 'args': [2.4], 'bus': 'fx', 'rel_add': -8}],
        'sting': [{'fn': 'stinger', 'args': [2.0], 'bus': 'fx'}],
        'last': [{'fn': 'sub_hit', 'args': [2.4]}, {'fn': 'boom', 'args': [2.6, 38], 'offset': 0.02}],
    },
    'hits': [{'at': '@SMASH', 'rel': 7, 'kind': 'big'}, {'at': '@CONF-0.7', 'rel': 9, 'kind': 'reveal'}, {'at': '@DOC', 'rel': 5, 'kind': 'soft'},
             {'at': '@REC-1.0', 'rel': 2, 'kind': 'sting'}, {'at': '@LAST', 'rel': 10.5, 'kind': 'last'}],
    # a soft whoosh whose attack sits on every cut (earshot counts cuts with no onset)
    'whoosh': {'rel': -15, 'lead': 0.04, 'len': 0.4, 'at': [f"{st}-{0.12 if ld is None else ld}" for _, st, ld, _ in shots if isinstance(st, str)]},
}

plan = {
    'slug': 'nanaji-ka-voice-note-v4', 'title': 'Nanaji ka voice note (v4: less grain, no soft frame, readable phone, lighter dust)', 'kind': 'original', 'light': 'night', 'fps': 30,
    'build_dir': '/root/work/nanaji-v4/build', 'out_dir': OUT,
    'voice': {'file': OUT + '/voice.wav',
              'note': 'Speechify Aditya narrator at natural speed, Kalpa Aman for Nanaji (voice notes through a phone speaker), Kalpa Arjun for Mama; takes picked by Whisper score'},
    'duration': '@END', 'captions': {'hold_after_s': 0.6}, 'lines': lines, 'anchors': anchors,
    'picture': picture, 'sound': sound, 'master': {'lufs': -17, 'tp': -1.5},
    'cover': {'at': 2.4, 'y': 560, 'lines': ['तेरहवीं की रात', 'नानाजी का *वॉइस नोट*']},
    'ship': {
        'variety_slug': 'nanaji-ka-voice-note-v3', 'posting': OUT + '/POSTING.md',
        'pace_band': [2.6, 3.9], 'key_words': ['नानाजी', 'पिंकी'],
        'variety': {'subgenre': 'tech/app horror (a dead man\'s voice notes)', 'format': 'storyteller with chat screens', 'ending': 'reveal by a timestamp'},
        'twist_t': '@CONF',
        'cover_no_twist': 'The family group on the phone with Nanaji\'s first voice note, the diya behind (the hook, first 3 s). No Mama, no Nani, no medicine strip, no armchair, no 2:30.',
        'listen_log': 'listen.md',
        'assets_used': ['nanaji', 'nani', 'mama-nanaji', 'pinky', 'photo-nanaji', 'originals-amber-room', 'nanaji-sound-design', 'nanaji-voice-note'],
        'reel_gate': {'night': True, 'max': 90, 'gates': 'GATES.md',
                      'threat': [['@n4.start', '@n6.start'], ['@n9.start', '@n10.start'], ['@n11.start', '@o3.end']],
                      'holds': [['@LAST+0.6', '@END']]},
    },
}
json.dump(plan, open(os.path.join(HERE, 'plan.json'), 'w'), ensure_ascii=False, indent=1)
