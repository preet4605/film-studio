# Shamshan raakh v5: audit (Dec 15 2026)

Asked by Love (Dec 15, 4:05 PM IST): "Audit the shamshaan we need actual proven script as same pace as shamshan".
Reel: horrorbypreet, Instagram media 17915752437578966, posted Dec 13 11:10 PM IST. Remake on the creator's own audio at 1.0x (audio byte-identical to the source, md5 974d792ed918), so the script, narration and voice are the creator's. Our part is only the picture.

## How this was measured
- Audio: `films/reel-DgaQArjNn8U/source/audio.wav` (79.0 s).
- Line timing: `build/v5/lines_v5.json` (38 caption windows, re-timed to the voice onset in v5 from Whisper word times + speech-band onsets) plus a fresh Whisper medium pass with word timestamps today (it skipped 26-44 s on the full file, so that stretch was re-run on its own). Word counts come from the 38 script lines (193 words). Line start times are good to about ±0.15 s; line ends to about ±0.25 s.
- Level per line: RMS of the full mix inside each line window (the bed is under every line, so drops are understated).
- Character voices: earshot describe on six slices (hook, pandit, dadi, turn, maa, Raghav) + librosa pyin pitch. Pitch under a constant bed is rough; treat it as a hint.
- Numbers: Windsor Instagram, read Dec 15 2026 ~4:30 PM IST, lifetime per reel.
- Our own pace for comparison: Whisper on the clean `voice.wav` of Naai v3 and Kunde v3 (both posted), plus silencedetect at -40 dB.

## 1. The five findings that matter

**1. Shamshan wins on reach and shares, not on holding.**

| Reel (account) | Views | Reach | Avg watch | Skip <3 s | Shares | Shares/1k |
|---|---|---|---|---|---|---|
| Shamshan raakh, remake, 79 s (hbp) | 7,813 | 6,722 | 30.9 s (39%) | 33.3% | 75 | 9.6 |
| Naai ki dukaan v3, 63 s (hbp) | 4,066 | 2,792 | 32.8 s | 28.5% | 7 | 1.7 |
| Saas ki choti, ~88 s (hbp) | 2,896 | 1,982 | 46.9 s | 30.3% | 0 | 0 |
| Kamra 13, remake, 111 s (hbp) | 2,332 | 1,688 | 40.0 s | 29.4% | 5 | 2.1 |
| Pair neeche, remake, 60 s (dd) | 3,456 | 2,726 | 19.4 s | 35.2% | 170 | 49.2 |
| Avaaz matt dena (dd) | 4,075 | 2,947 | 30.6 s | 32.5% | 65 | 16.0 |
| Akhri visit, 155 s (dd) | 2,020 | 1,728 | 61.3 s | 22.3% | 2 | 1.0 |
| Kispe bharosa kroge (dd) | 1,988 | 1,621 | 53.0 s | 39.1% | 24 | 12.1 |
| Kunde ka kuan v3, 67 s (dd) | 1,841 | 1,554 | 23.6 s | 35.3% | 8 | 4.3 |

hbp = horrorbypreet, dd = doomsday_penguin. Its reach is 2.4x the next horrorbypreet reel, but its average watch is mid-table even on its own account (Saas ki choti held 16 s longer, Kamra 13 held 9 s longer) and its skip rate is average. So copying Shamshan's pace is not, on this evidence, a fix for watch time. What it shows is a shape that gets sent and pushed. Estimate (inferred): if the 33% who skip leave at ~1.5 s, the rest average about 45 s, which is the "home, maa opens the door" stretch.

**2. "Same pace as Shamshan" is slower than our planning number, not faster.**
- 193 words over 72.7 s of speech = **2.65 words/s overall**; 3.8 words/s inside lines; 51 s talking, 22 s pauses (30% of the speech span is pause).
- Our posted originals, measured the same way on clean voice: Naai v3 ~2.5 words/s, Kunde v3 ~2.2 words/s. So our speed is already close. BIBLE rule 20 plans at 3.25 words/s, which overestimates speed: Naai's 143 words planned at 3.25 = 44 s, the real reel ran 63 s.
- Section speeds (words/s): hook 2.5, setup 2.85, dadi's warning 3.4, the walk 3.4 (fastest, longest lines, 7 words/line), the turn 3.2, home and maa 2.7, proof and sofa 2.9, last line 2.9. It speeds up while walking and slows down for each reveal.

**3. The real difference from our scripts is line shape and pauses.**
- 38 lines in 73 s, one every 1.9 s. Median 5 words per line, mean 5.1, max 13; 18 of 38 lines are 4 words or fewer. Our script lines run 8.4 words (Naai, Kunde) to 10-11 (Saas ki choti, Nanaji).
- Normal gap between lines: median 0.6 s (mean 0.64). Five gaps of 1.0 s or more, and every one sits right after a reveal: after "मैंने देखा।" (1.1 s), around the pandit's "ये... अकेला नहीं जाएगा" (about 1.9-2.1 s, the longest), after "आग बुझ चुकी थी" (1.1 s), after "जो तेरे साथ आया है" (1.5 s), after "राघव बैठा था" (1.1 s).
- Lines are cut into fragments with "...": "और सोफ़े पर..." / "राघव बैठा था।"; "तेरा दोस्त..." / "जो तेरे साथ आया है।"; "मैं रुका..." / "वो कदम भी रुक गए।". Each reveal word gets its own line.

**4. Where each beat lands (79 s file, 73.5 s of speech)**

| Beat | Time | % of 79 s | Words |
|---|---|---|---|
| Hook: rule in 2 fragments + "मैंने देखा।" (violation, first person) | 0.8-4.4 s | 0-6% | 9 |
| Stake: best friend Raghav's pyre, "I lit it myself" | 5.5-9.9 | 7-13% | 16 |
| Omen: sound (wood cracks, hit 11.0 s) + a third person whispers "ये... अकेला नहीं जाएगा।" | 10.8-16.7 | 14-21% | 16 |
| The rule again, as an elder's instruction (dadi) | 18.8-22.9 | 24-29% | 14 |
| Walk alone: footsteps, two shadows, "I stopped, they stopped" | 23.2-35.6 | 29-45% | 42 |
| Break the rule: turns, nobody there, ash, the far pyre has gone out | 36.4-43.0 | 46-54% | 21 |
| Main reveal, said casually by someone he trusts: maa smiles past him, "तेरा दोस्त... जो तेरे साथ आया है।" | 44.1-56.3 (line at 54.1) | 56-71% | 33 |
| Physical proof leads to it: ash footprints to the sofa, "राघव बैठा था।" (loudest hit 66.6 s) | 57.8-67.6 | 73-86% | 28 |
| The dead speak the last line, echoing the omen word for word ("अकेला नहीं") | 68.7-73.5 | 87-93% | 14 |
| Their title card / hold | 74.6-79.0 | 94-100% | 0 |

A new fact lands every ~5 s; no stretch over 13 s without a turn (the walk, 23-36 s, is the longest). Main reveal at 69% fits our E2 target (60-75%). The ending re-reads the omen, so the last line is a callback, not new information.

**5. The delivery is dynamic; our voice tracks are flat.**
- Level per line (full mix, bed included) spans 13.6 dB (SD 3.0). Narration lines sit near -16 dB; the key lines drop: the pandit's "ये..." -28.5 dB, "अकेला नहीं जाएगा" -25.4, "पीछे कोई नहीं था" -24.5, "तेरा दोस्त..." -24.0, "आग बुझ चुकी थी" -23.1. The scariest words are whispered or dropped, never shouted.
- Our clean voice tracks: Naai v3 sentence levels span 4.1 dB (SD 1.0), Kunde v3 4.1 dB (SD 1.2). That is about a third of Shamshan's range, measured with Shamshan's bed flattening it.
- Sound: the bed never drops below about -33 dB; 0.47 designed hits per second (one every 2.1 s); 25 of 38 lines carry a hit or boom; hits sit in the gaps. Loudest seconds: the door (44 s), the footprints (58 s).

## 2. Voice vs script: what is copyable

Honest limit: this is one reel (n=1). Script and voice can't be separated with measurement on one reel; what follows splits by what we can and can't rebuild.

**From the script (we can copy the shape, not the lines):**
- Hook in three fragments: rule, rule, "मैंने ___।" Inside 4.4 s, 9 words.
- The same threat set up twice before anything happens: a third person's omen, then an elder's instruction.
- One mirror device in the escalation ("I stopped, it stopped").
- Breaking the rule gives absence, plus one thing that has changed.
- The main reveal is said casually by someone the narrator trusts, at ~70%.
- A physical trail leads to the thing; the thing is seen in one 3-word line.
- The thing speaks last, echoing the omen.
- Short lines, fragments with "...", pauses after reveals. These are writing decisions and transfer fully.

**From the voice and performance (we can only approximate):**
- One deep male performer appears to voice every part. earshot reads the dadi and maa lines as a man speaking; maa's line is pitched up (median ~123 Hz vs ~100 Hz narration). Pitch is rough under the bed.
- Real whispers and drops (the 12 dB swing above), held breaths ("ये..." then ~2 s), timing that follows meaning rather than punctuation.
- Processing per character: the omen line is bright and crackly (brightness 4.6 kHz, read as "crackling fire / distorted"), Raghav's last line is dark (1.0 kHz) and read as a man shouting.
- earshot realness 0.91, 0 of 20 windows synthesized. Our Kunde v3 reads 0.85, so the gap here is smaller than the dynamics gap.

**What we can't copy at all:** whatever reach came from the creator's own audio (whether Instagram treats an original creator audio differently, or people know it, is unknown: no data), and the posting-time luck. One reel is not enough to rule these out.

**Our voices against it:**
- Pace and pauses: fully matchable. We control gaps in the edit, so the script should mark them (Section 3). Don't rely on TTS punctuation pauses.
- Level drops: matchable in the mix. Record the 4-6 key lines as separate takes and drop them 8-12 dB under the narration, with the bed ducked so they still read.
- Whispers: Fish Deep Horror whispers need a +18 dB lift (BIBLE section 8) and sound thin; Kalpa has no emotion tags, so a cue in the text ("धीमी आवाज़ में...") is the only lever, and it's spoken aloud; Speechify (Aditya, simba-3.5) has no whisper style that we've tested. A true whisper is the weakest spot for all three.
- One actor doing every voice: we use different voices per character, which is clearer but less intimate. Keep one narrator for everything said by people in the story who aren't the threat; give the threat its own processed voice.
- Low register: Fish Deep Horror and Speechify Aditya are the closest; same-line test still decides per reel.

## 3. What this means for our scripts
- Plan length at 2.65 words/s including pauses (not 3.25). 190-200 words ≈ 75-80 s with a 4-5 s end hold.
- Write one sentence per line, median 5 words, max ~11. Split every reveal into a setup fragment with "..." and a 2-4 word payoff line.
- Mark pauses in the script: normal 0.4-0.7 s; after each of 4-5 reveals, 1.0-2.0 s.
- Mark 4-6 lines LOW/WHISPER, 8-12 dB under the narration.
- Use the beat map above as one template, not the only one (variety rule 9 still applies: Shamshan's devices, the trusted person greeting the invisible and the footprint trail, should not be copied as-is).

Drafts that apply this: `writing/drafts/2026-12-15-neend-mein-baat-v2.md`, `writing/drafts/2026-12-15-jinn-banaam-chudail-v2.md`. Proposed rule changes: `writing/PROPOSED-RULES-2026-12-15.md` (applied to BIBLE.md on Dec 15 after Love's "80 s, apply all rules").
