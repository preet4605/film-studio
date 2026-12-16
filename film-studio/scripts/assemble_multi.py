#!/usr/bin/env python3
"""assemble_multi.py <project> <config.json>
# config: {"tempo":1.3, "pause_scale":0.65 (originals standard pace, Dec 11 2026), "lines": {"<lid>": {"wav": path, "fx": "radio|phone|close|none", "gain_db": 0, "lufs": -18, "tempo": optional per-line override, "pitch_st": optional pitch shift in semitones (formants move with it: +3 reads younger), "pause_scale": optional per-line override (mixed pace: setup 1.3/0.65, scares 1.0/1.0)}}, "tail_s": 0}
Builds <project>/voice/voice.wav + timeline.json from script.txt using per-line WAVs from any provider.
Word timings are spread over each trimmed line by grapheme weight (no provider gives word marks here)."""
import json, sys, subprocess, re, importlib.util
from pathlib import Path
import os  # voice.py sits beside this script (Dec 16 fix: the old fixed /root/.cache path broke on a fresh container)
spec = importlib.util.spec_from_file_location("v", os.path.join(os.path.dirname(os.path.abspath(__file__)), "voice.py"))
v = importlib.util.module_from_spec(spec); spec.loader.exec_module(v)
proj = Path(sys.argv[1]).resolve(); cfg = json.load(open(sys.argv[2]))
FX = {"radio": "highpass=f=320,lowpass=f=3200,acompressor=threshold=-20dB:ratio=4,volume=2dB",
      "phone": "highpass=f=420,lowpass=f=2800,acompressor=threshold=-22dB:ratio=5,volume=3dB",
      "close": "lowshelf=g=3:f=180,highshelf=g=2:f=6000", "none": "anull"}
lines_dir = proj / "voice" / "lines"; lines_dir.mkdir(parents=True, exist_ok=True)
items = v.parse_script(proj / "script.txt")
def lufs(p):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(p), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r); return float(m[-1]) if m else -20.0
def align_words(text, wav, dur):
    """Phrase-level alignment: split at punctuation, match phrase breaks to the longest silences, spread words inside."""
    phrases = [p.strip() for p in re.split(r"(?<=[,।?!…])\s+|(?<=\.\.\.)\s*", text) if p.strip()]
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(wav), "-af", "silencedetect=noise=-38dB:d=0.09", "-f", "null", "-"], capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r"silence_start:\s*([0-9.]+)", r)]; en = [float(x) for x in re.findall(r"silence_end:\s*([0-9.]+)", r)]
    gaps = [(b - a, a, b) for a, b in zip(st, en) if a > 0.05 and b < dur - 0.05]
    k = len(phrases) - 1
    if k <= 0 or len(gaps) < k:
        return v._estimate_word_timings(text, 0.03, max(0.1, dur - 0.05))
    # choose the k longest gaps, keep time order
    sel = sorted(sorted(gaps, reverse=True)[:k], key=lambda g: g[1])
    bounds = [0.03] + [x for g in sel for x in (g[1], g[2])] + [dur - 0.05]
    words = []
    for i, ph in enumerate(phrases):
        words += v._estimate_word_timings(ph, bounds[2 * i], max(bounds[2 * i] + 0.05, bounds[2 * i + 1]))
    return words
prepared = {}
# Dec 16 (Nimbu l34/l37/l41): at tempo 1.35 a short line's key word gets mushed ("नींबू" heard "निल्बू"/"पूम्बू", "छत से" heard "चाट से").
# cfg "key_words" (hyphenated words are split into parts) + "key_tempo" (default 1.15): a line that holds a key word and sets no tempo
# of its own is sped up only to key_tempo, and marked keep_time. A keep_time line (also settable per line) takes its extra length out
# of its own pause and then the next line's pause, so the rest of the timeline (and every shot after it) barely moves.
KW = [p for k in cfg.get("key_words", []) for p in re.split(r"[\s\-]+", k) if p]
for it in items:
    if it["type"] == "line" and KW and "tempo" not in cfg["lines"][it["id"]] and any(k in it["text"] for k in KW):
        cfg["lines"][it["id"]].update(tempo=min(cfg.get("tempo", 1.0), cfg.get("key_tempo", 1.15)), keep_time=True)
for it in items:
    if it["type"] != "line": continue
    lid = it["id"]; lc = cfg["lines"][lid]; src = Path(lc["wav"])
    # trim silence first (estimate words over the full file, then trim)
    raw_dur = v.ffprobe_duration(src)
    words = v._estimate_word_timings(it["text"], 0.0, raw_dur)
    wav, dur, _ = v.prepare_line_audio(lid, lines_dir, src, words, is_whisper=False)
    target = lc.get("lufs", -18.0); g = target - lufs(wav) + lc.get("gain_db", 0)
    out = lines_dir / f"{lid}_final.wav"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-af", f"{FX[lc.get('fx','none')]},{'rubberband=pitch=%.5f,' % 2 ** (lc['pitch_st'] / 12) if lc.get('pitch_st') else ''}atempo={lc.get('tempo', cfg.get('tempo', 1.0))},volume={g:.2f}dB,alimiter=limit=0.89",
                    "-ar", "48000", "-ac", "2", "-c:a", "pcm_s24le", str(out)], check=True)
    dur = v.ffprobe_duration(out)
    t_line, t_all = lc.get("tempo", cfg.get("tempo", 1.0)), cfg.get("tempo", 1.0)
    extra = dur * (1 - t_line / t_all) if lc.get("keep_time") and t_line < t_all else 0.0
    prepared[lid] = {"wav_path": out, "dur": dur, "extra": extra, "words": align_words(it["text"], out, dur), "speaker": it["speaker_code"]}
ps = cfg.get("pause_scale", 1.0)
cursor = 0.0; scenes = []; lines_out = []; lww = []; words_out = []; place = []; owe = 0.0  # keep_time: length still to take back
for it in items:
    if it["type"] == "scene":
        if scenes: scenes[-1]["end_s"] = v.r3(cursor)
        scenes.append({"id": it["id"], "start_s": v.r3(cursor), "end_s": None, "mood": it["mood"], "ambient_motion": True})
    elif it["type"] == "line":
        if not scenes: scenes.append({"id": "S1", "start_s": 0.0, "end_s": None, "mood": "tense", "ambient_motion": True})  # Dec 16: a script.txt with no [SCENE] line crashed here
        info = prepared[it["id"]]; pz = it["pause_before_s"] * cfg["lines"][it["id"]].get("pause_scale", ps); owe += info.get("extra", 0.0)
        if owe > 0: take = min(owe, max(0.0, pz - 0.08)); pz -= take; owe -= take  # keep a 0.08 s breath; the rest comes out of the next pause
        cursor += pz; s0 = cursor; cursor += info["dur"]
        lines_out.append({"id": it["id"], "speaker": info["speaker"], "text": it["text"], "start_s": v.r3(s0), "end_s": v.r3(cursor), "scene_id": scenes[-1]["id"]})
        aw = [{"word": w["word"], "start_s": s0 + w["start_s"], "end_s": s0 + w["end_s"]} for w in info["words"]]
        for w in aw: words_out.append({"word": w["word"], "start_s": v.r3(w["start_s"]), "end_s": v.r3(w["end_s"]), "speaker": info["speaker"], "line_id": it["id"]})
        lww.append({"id": it["id"], "text": it["text"], "abs_words": aw}); place.append({"id": it["id"], "wav_path": info["wav_path"], "start_s": s0})
dur = v.r3(cursor + cfg.get("tail_s", 0))
scenes[-1]["end_s"] = dur
for sc in scenes: sc["beats"] = v.build_beats(sc["start_s"], sc["end_s"], sc["mood"], [])
caps = v.build_captions(lww, dur)
v.assemble_voice_wav(place, dur, proj / "voice" / "voice.wav")
tl = {"version": "1.0", "slug": proj.name, "aspect": "9:16", "width": 1080, "height": 1920, "fps": 30, "duration_s": dur, "target_lufs": -14, "true_peak_dbtp": -1.5,
      "audio_file": "voice/voice.wav", "scenes": scenes, "words": words_out, "captions": caps, "lines": lines_out, "knocks": [], "cues": [], "audio_cues": []}
(proj / "timeline.json").write_text(json.dumps(tl, ensure_ascii=False, indent=1), encoding="utf-8")
for l in lines_out: print(f"{l['id']:>4} {l['speaker']} {l['start_s']:6.2f}-{l['end_s']:6.2f} {l['text'][:50]}")
print("duration", dur)
