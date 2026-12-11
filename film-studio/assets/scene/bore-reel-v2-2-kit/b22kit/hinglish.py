# Swap each caption's Devanagari words for the Hinglish (Roman) words of the same line, word for word, keeping the timings.
import json, sys
ROMAN = {
 'n1': 'Horror reel ka niyam aadha suna, toh raat ko aadha hi bachayega.',
 'n2': 'Aur do baje ke baad, har reel ka niyam sach hota hai.',
 'n3': 'Aashu har reel aadhi dekhkar likhti, "boring." Bas ek reel poori dekhi thi, mazaak udaane ko.',
 'n4': 'Us raat, agli reel mein uska apna kamra tha.',
 'n5': 'Gadde ke neeche se, theek uske seene ke neeche, kisi ne khurcha.',
 'n6': 'Pehla niyam. Woh rengey, toh roshni uski taraf mat karna. Ye reel, Aashu ne skip ki thi.',
 'n7': 'Roshni mein, woh aur tez chalta hai.',
 'n8': 'Phir chaadar neeche khisakne lagi. Doosra niyam. Woh chaadar kheenche, toh chhod dena. Ye bhi, usne skip ki thi.',
 'n9': 'Phir palang ke neeche se, Aashu ki hi awaaz mein, kisi ne phusphusaya,',
 'm1': '"Ye kya boring reel."',
 'n10': 'Ulta phone kaanpa, aur bujh gaya.',
 'n11': 'Aur jab koi niyam yaad nahi aaya, tab yaad aaya, aakhri, teesra niyam. Usi boring reel se, jo usne poori dekhi thi. Woh jhatke se uthi, aur Dadi ke tape recorder ki taraf bhaagi.',
 'n12': 'Tape atak gaya.',
 'n13': 'Us raat ke baad, Aashu har reel aakhir tak dekhti hai. Aur like bhi karti hai.',
 'a2': '"Tum bhi, reel poori dekhna."',
}
p = sys.argv[1]; tl = json.load(open(p)); pos = {}
for c in tl['captions']:
    lid = c['line_id']; n = len(c['text'].split())
    rw = ROMAN[lid].split(); dw = ' '.join(x['text'] for x in tl['captions'] if x['line_id'] == lid).split()
    if len(rw) != len(dw): sys.exit(f'{lid}: {len(rw)} roman words vs {len(dw)} devanagari words')
    i = pos.get(lid, 0); c['text_dev'] = c['text']; c['text'] = ' '.join(rw[i:i + n]); pos[lid] = i + n
json.dump(tl, open(p, 'w'), ensure_ascii=False, indent=1)
print('captions in Hinglish:', len(tl['captions']))
