# hits.py: one hit list for picture (shots.mjs) and sound (sound.py). Levels in dB over the voice, last one loudest.
import json
tl = json.load(open('/root/work/dhund2/timeline.json')); L = {l['id']: l for l in tl['lines']}
def W(lid, i): return [w for w in tl['words'] if w['line_id'] == lid][i]['start_s']
H = [  # (time, dB over voice, picture amt, drop before s)
    (W('n2', 8), 5.4, 0.3, 0),      # अँधेरे: the walkers in the dark band
    (W('t1', 8), 5.4, 0.3, 0),      # दौड़ रहा है: it keeps pace with the truck
    (W('w1', 8), 6.0, 0.4, 0.5),    # अंदर की तरफ़ से
    (W('r4', 9), 6.5, 0.45, 0),     # हेडलाइट बंद कर दीजिए: the helper asks you to break the rule
    (W('n7', 7), 8.0, 0.8, 0.7),    # ज़ीरो: 00.0
    (W('t2', 11), 7.0, 0.55, 0),    # 'हम' कहता है
    (W('n8', 8), 8.5, 0.75, 0.7),   # पीछे की ख़ाली सीट से
    (L['x1']['start_s'], 9.0, 0.8, 0.6),  # लाइट बंद कर दो (whisper behind you)
    (W('n9', 10), 9.5, 0.7, 0.5),   # बहुत सारे लोग
    (L['n11']['end_s'] + 1.3, 11.0, 1.0, 0.8),  # cut to black, the loudest
]
json.dump([{'at': round(t, 3), 'db': d, 'amt': a, 'drop': p} for t, d, a, p in H], open('/root/work/dhund2/hits.json', 'w'), indent=1)
print(json.dumps(H))
# Whisper word-timestamp override (measured on voice/voice.wav, Dec 11): grapheme estimates ran up to 0.34 s late
import json as _j
_h=_j.load(open('/root/work/dhund2/hits.json'))
for _i,_t in enumerate([5.24,25.08,32.44,43.08,49.96,56.62,60.52,64.49,70.44]): _h[_i]['at']=_t
_j.dump(_h,open('/root/work/dhund2/hits.json','w'),indent=1)
