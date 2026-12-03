#!/usr/bin/env python3
"""Build voiceover (edge-tts + ffmpeg) and real-timed timeline.json for a film project."""

from __future__ import annotations

import argparse
import asyncio
import base64
from dataclasses import dataclass, field
import hashlib
import json
import os
import pwd
import re
import shlex
import shutil
import subprocess
import sys
import tempfile
from typing import Callable
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path


class MissingEdgeTTSError(RuntimeError):
    """Raised when an Edge TTS voice is requested but edge-tts is not installed."""


def load_tts_env(env_path: Path | None = None) -> None:
    """Load missing TTS env keys from tts.env when KALPA_API_KEY is not already set."""
    if os.environ.get("KALPA_API_KEY"):
        return
    if env_path is not None:
        path = env_path
    else:
        path = Path.home() / ".config" / "code-video-studio" / "tts.env"
        if not path.is_file():
            # Under harnesses that override HOME, fall back to the OS user's passwd home.
            pw_home = Path(pwd.getpwuid(os.getuid()).pw_dir)
            pw_path = pw_home / ".config" / "code-video-studio" / "tts.env"
            if pw_path.is_file():
                path = pw_path
    if not path.is_file():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[len("export "):].strip()
        if "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip()
        if len(val) >= 2 and ((val[0] == val[-1] == '"') or (val[0] == val[-1] == "'")):
            val = val[1:-1]
        if key and (key not in os.environ or not os.environ[key]):
            os.environ[key] = val

DEFAULT_VOICES = [
    "N=hi-IN-MadhurNeural:+9%:-4Hz",
    "A=hi-IN-SwaraNeural:+6%:-2Hz",
    "W=hi-IN-MadhurNeural:-15%:-12Hz:whisper",
]

DEFAULT_SPEAKER_NAMES = {
    "N": "NARRATOR",
    "A": "CHARACTER",
    "W": "WHISPER",
}

WHISPER_FX_FILTER = "highpass=f=180,lowpass=f=3800,aecho=0.8:0.6:60|140:0.35|0.2,volume=1.6"

PUNCT_END_RE = re.compile(r"^(.*?)([।,.?!…]+)$")


def r3(val: float) -> float:
    return round(val, 3)


def grapheme_len(s: str) -> int:
    """Approximate Unicode grapheme cluster count (slightly conservative for Devanagari)."""
    return sum(
        1
        for ch in s
        if unicodedata.category(ch) not in ("Mn", "Mc", "Me") and ch != "\u094d"
    )


def parse_voice_specs(specs: list[str]) -> dict[str, dict]:
    """Parse LETTER=voice:rate:pitch[:whisper] or LETTER=kalpa:voice_id[:whisper] specs."""
    voice_map: dict[str, dict] = {}
    for spec in specs:
        if "=" not in spec:
            raise ValueError(f"Invalid --voice spec (expected LETTER=voice:rate:pitch[:whisper]): {spec}")
        letter, rest = spec.split("=", 1)
        letter = letter.strip()
        if not letter:
            raise ValueError(f"Empty speaker letter in --voice spec: {spec}")

        if rest.startswith("kalpa:"):
            kparts = rest[len("kalpa:"):].split(":")
            voice = kparts[0].strip()
            if not voice:
                raise ValueError(f"Empty Kalpa voice ID in --voice spec: {spec}")
            if voice in ("HI", "EN"):
                env_key = f"KALPA_VOICE_ID_{voice}"
                resolved = os.environ.get(env_key, "").strip()
                if not resolved:
                    raise ValueError(f"{env_key} environment variable is required for voice spec: {spec}")
                voice = resolved
            rate, pitch, is_whisper = "+0%", "+0Hz", False
            if len(kparts) == 1:
                pass
            elif len(kparts) == 2:
                flag = kparts[1].strip().lower()
                if flag == "whisper":
                    is_whisper = True
                else:
                    raise ValueError(f"Unknown --voice modifier '{kparts[1]}' in: {spec}")
            elif len(kparts) in (3, 4):
                rate, pitch = kparts[1].strip(), kparts[2].strip()
                if len(kparts) == 4:
                    flag = kparts[3].strip().lower()
                    if flag == "whisper":
                        is_whisper = True
                    elif flag:
                        raise ValueError(f"Unknown --voice modifier '{kparts[3]}' in: {spec}")
            else:
                raise ValueError(f"Invalid Kalpa --voice spec: {spec}")
            provider = "kalpa"
        else:
            parts = rest.split(":")
            if len(parts) not in (3, 4):
                raise ValueError(f"Invalid --voice spec (expected voice:rate:pitch[:whisper]): {spec}")
            voice, rate, pitch = parts[0].strip(), parts[1].strip(), parts[2].strip()
            is_whisper = False
            if len(parts) == 4:
                flag = parts[3].strip().lower()
                if flag == "whisper":
                    is_whisper = True
                elif flag:
                    raise ValueError(f"Unknown --voice modifier '{parts[3]}' in: {spec}")
            provider = "edge"

        speaker_name = DEFAULT_SPEAKER_NAMES.get(letter, "WHISPER" if is_whisper else f"SPEAKER_{letter}")
        voice_map[letter] = {
            "provider": provider,
            "voice": voice,
            "rate": rate,
            "pitch": pitch,
            "whisper": is_whisper,
            "speaker": speaker_name,
        }
    return voice_map


def parse_script(path: Path) -> list[dict]:
    """Parse script.txt into ordered items: scene, cue, line."""
    items = []
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("[SCENE "):
            parts = line[1:-1].split()
            if len(parts) != 3:
                raise ValueError(f"Invalid SCENE directive: {line}")
            items.append({"type": "scene", "id": parts[1], "mood": parts[2]})
        elif line.startswith("[KNOCK "):
            parts = line[1:-1].split()
            if len(parts) != 3:
                raise ValueError(f"Invalid KNOCK directive: {line}")
            items.append({"type": "cue", "name": "knock", "count": int(parts[1]), "kind": parts[2]})
        elif line.startswith("[CUE "):
            parts = line[1:-1].split()
            if len(parts) != 4:
                raise ValueError(f"Invalid CUE directive (expected [CUE name n kind]): {line}")
            items.append({"type": "cue", "name": parts[1], "count": int(parts[2]), "kind": parts[3]})
        else:
            parts = line.split(" | ", 3)
            if len(parts) != 4:
                raise ValueError(f"Invalid spoken line: {line}")
            items.append({
                "type": "line",
                "id": parts[0].strip(),
                "speaker_code": parts[1].strip(),
                "pause_before_s": float(parts[2].strip()),
                "text": parts[3].strip(),
            })
    return items


def line_cache_hash(text: str, cfg: dict) -> str:
    payload = f"{cfg['provider']}\0{text}\0{cfg['voice']}\0{cfg['rate']}\0{cfg['pitch']}"
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()[:8]


def _estimate_word_timings(text: str, start_s: float, end_s: float) -> list[dict]:
    """Distribute word timings proportionally by grapheme length when TTS has no WordBoundary."""
    cores = []
    for tok in text.split():
        m = PUNCT_END_RE.match(tok)
        core = m.group(1) if m else tok
        for part in (core.split("-") if "-" in core else [core]):
            if part:
                cores.append(part)
    if not cores:
        return []
    weights = [max(1, grapheme_len(c)) for c in cores]
    total_w = sum(weights)
    dur = max(0.05, end_s - start_s)
    cursor = start_s
    words = []
    for core, w in zip(cores, weights):
        wdur = dur * (w / total_w)
        words.append({"word": core, "start_s": cursor, "end_s": cursor + wdur})
        cursor += wdur
    return words


def _kalpa_post_wav(line_id: str, voice_id: str, request_payload: dict, wav_path: Path) -> None:
    """POST a TTS request to Kalpa Labs and atomically write the decoded WAV."""
    api_key = os.environ.get("KALPA_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("KALPA_API_KEY environment variable is required for kalpa: voices.")

    url = f"https://api.kalpalabs.ai/v1/tts/{voice_id}"
    body = json.dumps(request_payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    audio_b64 = payload.get("audio", {}).get("data_b64")
    if not audio_b64:
        raise RuntimeError(f"No audio.data_b64 returned by Kalpa TTS for {line_id}")

    tmp_wav = wav_path.with_suffix(".wav.tmp")
    tmp_wav.write_bytes(base64.b64decode(audio_b64))
    tmp_wav.replace(wav_path)


def _synth_kalpa_sync(line_id: str, text: str, cfg: dict, wav_path: Path, words_path: Path) -> list[dict]:
    """Synthesize a single line via Kalpa Labs TTS API (requires KALPA_API_KEY)."""
    _kalpa_post_wav(line_id, cfg["voice"], {"text": text}, wav_path)

    raw_dur = ffprobe_duration(wav_path)
    trim_start, trim_end = detect_silence_bounds(wav_path, raw_dur, [])
    words = _estimate_word_timings(text, trim_start, trim_end)
    tmp_words = words_path.with_suffix(".words.json.tmp")
    tmp_words.write_text(json.dumps(words, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp_words.replace(words_path)
    return words


async def _synth_edge(line_id: str, text: str, cfg: dict, audio_path: Path, words_path: Path) -> list[dict]:
    """Synthesize a single line via edge-tts (imported lazily)."""
    try:
        import edge_tts
    except ImportError as exc:
        raise MissingEdgeTTSError("edge-tts not installed: pip install edge-tts") from exc

    audio_chunks = bytearray()
    words = []
    comm = edge_tts.Communicate(
        text,
        cfg["voice"],
        rate=cfg["rate"],
        pitch=cfg["pitch"],
        boundary="WordBoundary",
    )
    async for chunk in comm.stream():
        ctype = chunk.get("type")
        if ctype == "audio":
            audio_chunks.extend(chunk["data"])
        elif ctype == "WordBoundary":
            start_s = chunk["offset"] / 1e7
            dur_s = chunk["duration"] / 1e7
            words.append({
                "word": chunk["text"],
                "start_s": start_s,
                "end_s": start_s + dur_s,
            })
    if not audio_chunks:
        raise RuntimeError(f"No audio bytes received for {line_id}")
    tmp_mp3 = audio_path.with_suffix(".mp3.tmp")
    tmp_words = words_path.with_suffix(".words.json.tmp")
    tmp_mp3.write_bytes(bytes(audio_chunks))
    tmp_words.write_text(json.dumps(words, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp_mp3.replace(audio_path)
    tmp_words.replace(words_path)
    return words


async def synth_line(line_id: str, text: str, cfg: dict, audio_path: Path, words_path: Path) -> list[dict]:
    """Synthesize a single line with edge_tts or Kalpa TTS, caching audio and word timings."""
    if audio_path.exists() and words_path.exists():
        return json.loads(words_path.read_text(encoding="utf-8"))

    last_err = None
    for attempt in range(1, 4):
        try:
            if cfg["provider"] == "kalpa":
                loop = asyncio.get_running_loop()
                return await loop.run_in_executor(
                    None, _synth_kalpa_sync, line_id, text, cfg, audio_path, words_path
                )
            return await _synth_edge(line_id, text, cfg, audio_path, words_path)
        except MissingEdgeTTSError:
            raise
        except Exception as exc:
            last_err = exc
            if attempt < 3:
                await asyncio.sleep(1.0 * attempt)
    raise RuntimeError(f"Failed to synthesize {line_id} after 3 attempts: {last_err}")


def ffprobe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v", "error",
            "-show_entries", "format=duration",
            "-of", "csv=p=0",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def detect_silence_bounds(mp3_path: Path, raw_dur: float, words: list[dict]) -> tuple[float, float]:
    """Detect safe leading/trailing trim bounds without clipping any word."""
    proc = subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-i", str(mp3_path),
            "-af", "silencedetect=noise=-45dB:d=0.04",
            "-f", "null",
            "-",
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    stderr = proc.stderr
    starts = [float(m.group(1)) for m in re.finditer(r"silence_start:\s*([0-9.]+)", stderr)]
    ends = [float(m.group(1)) for m in re.finditer(r"silence_end:\s*([0-9.]+)", stderr)]

    first_word_start = words[0]["start_s"] if words else raw_dur
    last_word_end = words[-1]["end_s"] if words else 0.0

    trim_start = 0.0
    if starts and starts[0] <= 0.02 and ends:
        trim_start = min(ends[0], max(0.0, first_word_start - 0.025))

    trim_end = raw_dur
    if starts:
        last_start = starts[-1]
        has_end_after = len(ends) >= len(starts) and ends[-1] > last_start
        if not has_end_after or (raw_dur - ends[-1]) <= 0.02:
            trim_end = max(last_start, min(raw_dur, last_word_end + 0.05))

    if trim_end <= trim_start + 0.05:
        trim_start = 0.0
        trim_end = raw_dur

    return trim_start, trim_end


def prepare_line_audio(
    cache_stem: str,
    lines_dir: Path,
    mp3_path: Path,
    words: list[dict],
    is_whisper: bool,
) -> tuple[Path, float, list[dict]]:
    """Trim leading/trailing silence into a 48kHz stereo wav (plus whisper fx) and shift words."""
    raw_dur = ffprobe_duration(mp3_path)
    trim_start, trim_end = detect_silence_bounds(mp3_path, raw_dur, words)

    trimmed_wav = lines_dir / f"{cache_stem}_trimmed.wav"
    subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-i", str(mp3_path),
            "-af", f"atrim=start={trim_start:.6f}:end={trim_end:.6f},asetpts=PTS-STARTPTS",
            "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
            str(trimmed_wav),
        ],
        check=True,
    )

    out_wav = trimmed_wav
    if is_whisper:
        fx_wav = lines_dir / f"{cache_stem}_fx.wav"
        subprocess.run(
            [
                "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                "-i", str(trimmed_wav),
                "-af", WHISPER_FX_FILTER,
                "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
                str(fx_wav),
            ],
            check=True,
        )
        out_wav = fx_wav

    dur = ffprobe_duration(out_wav)
    shifted_words = []
    for w in words:
        ws = max(0.0, w["start_s"] - trim_start)
        we = min(dur, max(ws + 0.01, w["end_s"] - trim_start))
        shifted_words.append({
            "word": w["word"],
            "start_s": ws,
            "end_s": we,
        })
    return out_wav, dur, shifted_words


def attach_punctuation(orig_text: str, line_words: list[dict]) -> list[dict]:
    """Align WordBoundary words with original text tokens to preserve punctuation."""
    subtokens = []
    for tok in orig_text.split():
        m = PUNCT_END_RE.match(tok)
        core = m.group(1) if m else tok
        punct = m.group(2) if m else ""
        parts = core.split("-") if "-" in core else [core]
        for idx, p in enumerate(parts):
            subtokens.append({
                "core": p,
                "punct": punct if idx == len(parts) - 1 else "",
            })

    texts = [w["word"] for w in line_words]
    if len(subtokens) == len(texts):
        return [
            {**w, "display": w["word"] + subtokens[i]["punct"]}
            for i, w in enumerate(line_words)
        ]

    result = []
    si = 0
    for w in line_words:
        wb = w["word"].strip("।,.?!…-")
        matched_punct = ""
        for look in range(si, min(len(subtokens), si + 3)):
            if subtokens[look]["core"] == wb:
                matched_punct = subtokens[look]["punct"]
                si = look + 1
                break
        else:
            if si < len(subtokens):
                matched_punct = subtokens[si]["punct"]
                si += 1
        result.append({**w, "display": w["word"] + matched_punct})
    return result


def format_caption_text(word_displays: list[str]) -> str:
    """Format a list of words into <= 2 lines, preferring 1 line <= 26 graphemes, max 42/line."""
    joined = " ".join(word_displays)
    if grapheme_len(joined) <= 26:
        return joined
    if len(word_displays) == 1:
        return joined

    best_split = None
    best_score = 1e9
    for i in range(1, len(word_displays)):
        l1 = " ".join(word_displays[:i])
        l2 = " ".join(word_displays[i:])
        g1, g2 = grapheme_len(l1), grapheme_len(l2)
        if g1 <= 42 and g2 <= 42:
            score = abs(g1 - g2) + (0 if max(g1, g2) <= 26 else 50)
            if score < best_score:
                best_score = score
                best_split = f"{l1}\n{l2}"
    if best_split is not None:
        return best_split
    return joined


def build_captions(lines_with_words: list[dict], duration_s: float) -> list[dict]:
    """Build captions with <= 2 lines, <= 42 chars/line, <= 15 CPS."""
    raw_caps = []
    for item in lines_with_words:
        line_id = item["id"]
        annotated = attach_punctuation(item["text"], item["abs_words"])
        if not annotated:
            continue

        clauses = []
        cur = []
        for w in annotated:
            cur.append(w)
            if re.search(r"[।,.?!…]$", w["display"]):
                clauses.append(cur)
                cur = []
        if cur:
            clauses.append(cur)

        chunks = []
        for cl in clauses:
            total_g = grapheme_len(" ".join(w["display"] for w in cl))
            if total_g <= 48 or len(cl) <= 2:
                chunks.append(cl)
            else:
                mid = len(cl) // 2
                chunks.append(cl[:mid])
                chunks.append(cl[mid:])

        for ch in chunks:
            text = format_caption_text([w["display"] for w in ch])
            raw_caps.append({
                "start_s": ch[0]["start_s"],
                "end_s": ch[-1]["end_s"],
                "text": text,
                "line_id": line_id,
            })

    captions = []
    for i, c in enumerate(raw_caps):
        start_s = c["start_s"]
        end_s = c["end_s"]
        next_start = raw_caps[i + 1]["start_s"] if i + 1 < len(raw_caps) else duration_s
        max_end = min(duration_s, next_start - 0.01)

        g_count = grapheme_len(c["text"].replace("\n", ""))
        min_dur_for_cps = g_count / 15.0
        target_end = max(end_s, start_s + min_dur_for_cps)
        extended_end = min(max_end, max(end_s + 0.6, target_end))
        if extended_end < end_s:
            extended_end = min(max_end, end_s)
        if extended_end <= start_s:
            extended_end = min(duration_s, start_s + 0.2)

        captions.append({
            "start_s": r3(start_s),
            "end_s": r3(extended_end),
            "text": c["text"],
            "line_id": c["line_id"],
        })
    return captions


def build_beats(scene_start: float, scene_end: float, mood: str, cues: list[dict]) -> list[dict]:
    """Split a scene into ~2-4s animated beats; flashes_per_sec=1 on beats containing a cue."""
    dur = scene_end - scene_start
    n_beats = max(1, int(round(dur / 3.0)))
    props = (
        ["camera.drift", "grain.seed"]
        if mood == "calm"
        else ["camera.drift", "grain.seed", "light.flicker"]
    )
    beats = []
    for i in range(n_beats):
        b_start = scene_start + (dur * i) / n_beats
        b_end = scene_start + (dur * (i + 1)) / n_beats
        has_cue = any(b_start - 0.001 <= c["t_s"] < b_end + 0.001 for c in cues)
        t_r = r3(b_start)
        e_r = r3(scene_end) if i == n_beats - 1 else r3(b_end)
        beats.append({
            "t_s": t_r,
            "dur_s": r3(max(0.05, e_r - t_r)),
            "hold": False,
            "flashes_per_sec": 1 if has_cue else 0,
            "animated_properties": list(props),
        })
    return beats


def assemble_voice_wav(line_placements: list[dict], duration_s: float, out_wav: Path) -> None:
    """Assemble 48kHz stereo pcm_s16le voice.wav of exact duration_s using ffmpeg."""
    inputs = ["-f", "lavfi", "-t", f"{duration_s:.6f}", "-i", "anullsrc=r=48000:cl=stereo"]
    filter_parts = []
    mix_labels = ["[0:a]"]

    for idx, lp in enumerate(line_placements, start=1):
        inputs.extend(["-i", str(lp["wav_path"])])
        delay_ms = int(round(lp["start_s"] * 1000))
        label = f"[a{idx}]"
        filter_parts.append(f"[{idx}:a]adelay={delay_ms}|{delay_ms}{label}")
        mix_labels.append(label)

    n_inputs = len(line_placements) + 1
    filter_parts.append(
        f"{''.join(mix_labels)}amix=inputs={n_inputs}:duration=first:normalize=0[out]"
    )
    filter_complex = ";".join(filter_parts)

    subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            *inputs,
            "-filter_complex", filter_complex,
            "-map", "[out]",
            "-t", f"{duration_s:.6f}",
            "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
            str(out_wav),
        ],
        check=True,
    )


def infer_aspect(width: int, height: int) -> str:
    if width * 16 == height * 9:
        return "9:16"
    if width * 9 == height * 16:
        return "16:9"
    if width == height:
        return "1:1"
    return f"{width}:{height}"


async def async_main(args: argparse.Namespace) -> None:
    load_tts_env()

    project_dir = Path(args.project).resolve()
    script_path = project_dir / "script.txt"
    voice_dir = project_dir / "voice"
    lines_dir = voice_dir / "lines"
    voice_wav = voice_dir / "voice.wav"
    timeline_json = project_dir / "timeline.json"

    if not script_path.exists():
        raise FileNotFoundError(f"script.txt not found at {script_path}")

    voice_specs = list(DEFAULT_VOICES)
    if args.voice:
        voice_specs.extend(args.voice)
    voice_map = parse_voice_specs(voice_specs)

    lines_dir.mkdir(parents=True, exist_ok=True)
    items = parse_script(script_path)

    # Validate all speaker codes up front before synthesizing
    for item in items:
        if item["type"] == "line" and item["speaker_code"] not in voice_map:
            known = ", ".join(sorted(voice_map))
            raise ValueError(
                f"Unknown speaker '{item['speaker_code']}' on line '{item['id']}'. "
                f"Configured speakers: {known}. Pass --voice {item['speaker_code']}=voice:rate:pitch[:whisper]."
            )

    # 1. Synthesize & prepare audio for all spoken lines
    prepared = {}
    for item in items:
        if item["type"] != "line":
            continue
        lid = item["id"]
        cfg = voice_map[item["speaker_code"]]
        h8 = line_cache_hash(item["text"], cfg)
        cache_stem = f"{lid}_{h8}"
        raw_ext = ".wav" if cfg["provider"] == "kalpa" else ".mp3"
        raw_audio_path = lines_dir / f"{cache_stem}{raw_ext}"
        words_path = lines_dir / f"{cache_stem}.words.json"
        raw_words = await synth_line(lid, item["text"], cfg, raw_audio_path, words_path)
        wav_path, dur, shifted_words = prepare_line_audio(
            cache_stem, lines_dir, raw_audio_path, raw_words, is_whisper=cfg["whisper"]
        )
        prepared[lid] = {
            "wav_path": wav_path,
            "dur": dur,
            "words": shifted_words,
            "speaker": cfg["speaker"],
        }

    # 2. Lay out timeline
    cursor = 0.0
    scenes = []
    lines_out = []
    lines_with_words = []
    words_out = []
    cues = []
    knocks = []
    line_placements = []
    cue_group = 0
    last_line_end = 0.0

    for item in items:
        itype = item["type"]
        if itype == "scene":
            if scenes:
                scenes[-1]["end_s"] = r3(cursor)
            scenes.append({
                "id": item["id"],
                "start_s": r3(cursor),
                "end_s": None,
                "mood": item["mood"],
                "ambient_motion": True,
            })
        elif itype == "line":
            lid = item["id"]
            info = prepared[lid]
            cursor += item["pause_before_s"] * args.pause_scale
            start_s = cursor
            end_s = start_s + info["dur"]
            cursor = end_s
            last_line_end = end_s
            current_scene_id = scenes[-1]["id"] if scenes else "unknown"

            lines_out.append({
                "id": lid,
                "speaker": info["speaker"],
                "text": item["text"],
                "start_s": r3(start_s),
                "end_s": r3(end_s),
                "scene_id": current_scene_id,
            })
            abs_words = []
            for w in info["words"]:
                ws = start_s + w["start_s"]
                we = start_s + w["end_s"]
                abs_words.append({"word": w["word"], "start_s": ws, "end_s": we})
                words_out.append({
                    "word": w["word"],
                    "start_s": r3(ws),
                    "end_s": r3(we),
                    "speaker": info["speaker"],
                    "line_id": lid,
                })
            lines_with_words.append({
                "id": lid,
                "text": item["text"],
                "abs_words": abs_words,
            })
            line_placements.append({
                "id": lid,
                "wav_path": info["wav_path"],
                "start_s": start_s,
            })
        elif itype == "cue":
            name = item["name"]
            kind = item["kind"]
            count = item["count"]
            if kind == "hidden":
                t_s = r3(last_line_end + 0.9)
                cues.append({"t_s": t_s, "name": name, "kind": "hidden", "group": cue_group, "index": 0})
                if name == "knock":
                    knocks.append({"t_s": t_s, "kind": "hidden", "group": cue_group, "index": 0})
                cursor = last_line_end + 1.3
            elif kind == "final":
                cue_t = cursor + 0.5
                t_s = r3(cue_t)
                cues.append({"t_s": t_s, "name": name, "kind": "final", "group": cue_group, "index": 0})
                if name == "knock":
                    knocks.append({"t_s": t_s, "kind": "final", "group": cue_group, "index": 0})
                cursor = cue_t + 0.6
            else:
                cursor += 0.30
                for i in range(count):
                    t_s = r3(cursor + i * 0.42)
                    cues.append({"t_s": t_s, "name": name, "kind": kind, "group": cue_group, "index": i})
                    if name == "knock":
                        knocks.append({"t_s": t_s, "kind": kind, "group": cue_group, "index": i})
                cursor = cursor + (count - 1) * 0.42 + 0.55
            cue_group += 1

    duration_s = r3(cursor)
    if scenes:
        scenes[-1]["end_s"] = duration_s

    for sc in scenes:
        sc["beats"] = build_beats(sc["start_s"], sc["end_s"], sc["mood"], cues)

    words_out.sort(key=lambda w: w["start_s"])
    captions = build_captions(lines_with_words, duration_s)

    # 3. Assemble voice.wav
    assemble_voice_wav(line_placements, duration_s, voice_wav)

    # 4. Write timeline.json
    timeline = {
        "version": "1.0",
        "slug": project_dir.name,
        "aspect": infer_aspect(args.width, args.height),
        "width": args.width,
        "height": args.height,
        "fps": args.fps,
        "duration_s": duration_s,
        "target_lufs": -14,
        "true_peak_dbtp": -1.5,
        "audio_file": "voice/voice.wav",
        "scenes": scenes,
        "words": words_out,
        "captions": captions,
        "lines": lines_out,
        "knocks": knocks,
        "cues": cues,
        "audio_cues": [],
    }
    timeline_json.write_text(json.dumps(timeline, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"Built {voice_wav} and {timeline_json} (duration_s={duration_s}s)")
    for l in lines_out:
        print(f"  {l['id']:>3} [{l['speaker']:9}] {l['start_s']:6.3f} -> {l['end_s']:6.3f}  {l['text']}")

    too_short = args.min > 0 and duration_s < args.min
    too_long = args.max > 0 and duration_s > args.max
    if too_short or too_long:
        print(
            f"WARNING: duration_s={duration_s}s is outside target range "
            f"[min={args.min}, max={args.max}]. "
            "Suggestion: shorten the script; don't speed the voice past +10%.",
            file=sys.stderr,
        )


KALPA_HINDI_VOICES: dict[str, str] = {
    "kiara": "5e0c5704-590f-483b-b291-00a2415cb67e",
    "sana": "902b3219-1f67-40f2-80b9-0c2a28600615",
    "arjun": "18c26f49-9f9c-400c-bec9-7467f28e1db5",
    "aman": "1eb6c010-34e0-477c-9d24-e915f853359e",
    "nikhil": "13604d2a-7a9e-4524-b3b7-32d6372f0e56",
    "dev": "bc22cae9-0935-4420-bd31-1fd360fc5e71",
}

DEFAULT_DIRECTED_GAP_MS = 250
DEFAULT_KALPA_MODEL = "kalpa-tts-1"
DEFAULT_KALPA_SAMPLE_RATE = 24000
DEFAULT_KALPA_TEMPERATURE = 0.9

FX_PRESETS: dict[str, str] = {
    "whisper": (
        "highpass=f=300,lowpass=f=3200,"
        "acompressor=threshold=-24dB:ratio=4:attack=5:release=60,"
        "volume=0.75,aecho=0.6:0.3:35:0.15"
    ),
    "shout": (
        "highpass=f=220,equalizer=f=2800:t=q:w=1.2:g=5,"
        "acompressor=threshold=-16dB:ratio=6:attack=2:release=40,"
        "acrusher=bits=12:mode=lin:mix=0.15,alimiter=limit=0.92"
    ),
    "exhausted": (
        "rubberband=tempo=0.88:pitch=0.97,"
        "highpass=f=150,lowpass=f=4200,tremolo=f=4.5:d=0.25,volume=0.85"
    ),
    "radio": (
        "highpass=f=400,lowpass=f=2600,"
        "acompressor=threshold=-18dB:ratio=8,"
        "aphaser=in_gain=0.6:out_gain=0.8:delay=2:decay=0.4:speed=1.5,"
        "acrusher=bits=8:samples=2:mix=0.3,aecho=0.8:0.7:18:0.25"
    ),
    "kid": "rubberband=pitch=1.122462:formant=preserved",
}

FX_PRESETS_NO_RUBBERBAND: dict[str, str] = {
    "exhausted": (
        "atempo=0.88,"
        "highpass=f=150,lowpass=f=4200,tremolo=f=4.5:d=0.25,volume=0.85"
    ),
    "kid": "asetrate=24000*1.122462,aresample=24000,atempo=0.890899",
}

DIRECTED_SEP_RE = re.compile(
    r"\|\|\s*([0-9]+(?:\.[0-9]+)?)\s*(ms|s)?\s*\|\||\|",
    re.IGNORECASE,
)

_HAS_RUBBERBAND: bool | None = None


def ffmpeg_has_rubberband() -> bool:
    """Detect once via `ffmpeg -filters` whether the rubberband filter is available."""
    global _HAS_RUBBERBAND
    if _HAS_RUBBERBAND is None:
        proc = subprocess.run(
            ["ffmpeg", "-hide_banner", "-filters"],
            capture_output=True,
            text=True,
            check=False,
        )
        _HAS_RUBBERBAND = bool(re.search(r"\brubberband\b", proc.stdout))
    return _HAS_RUBBERBAND


def resolve_kalpa_voice(voice: str) -> str:
    """Resolve a known Hindi voice name to its Kalpa UUID, or return UUID unchanged."""
    cleaned = voice.strip()
    if not cleaned:
        raise ValueError("Voice must not be empty.")
    return KALPA_HINDI_VOICES.get(cleaned.lower(), cleaned)


def parse_directed_text(
    text: str,
    default_gap_ms: int = DEFAULT_DIRECTED_GAP_MS,
) -> tuple[list[str], list[int | float]]:
    """Parse text where '|' separates beats and '||300ms||' sets a specific gap."""
    beats: list[str] = []
    gaps_ms: list[int | float] = []
    pos = 0
    pending_gap: int | float | None = None

    for m in DIRECTED_SEP_RE.finditer(text):
        chunk = text[pos:m.start()].strip()
        pos = m.end()
        if m.group(1) is None:
            gap: int | float = default_gap_ms
        else:
            val = float(m.group(1))
            unit = (m.group(2) or "ms").lower()
            if unit == "s":
                val *= 1000.0
            gap = int(val) if val.is_integer() else val
        if chunk:
            if beats and pending_gap is not None:
                gaps_ms.append(pending_gap)
            beats.append(chunk)
            pending_gap = gap
        elif pending_gap is not None and m.group(1) is not None:
            pending_gap = gap

    tail = text[pos:].strip()
    if tail:
        if beats and pending_gap is not None:
            gaps_ms.append(pending_gap)
        beats.append(tail)

    return beats, gaps_ms


_added_temp_mod = False
if __name__ not in sys.modules:
    import types as _types
    _tmp_mod = _types.ModuleType(__name__)
    _tmp_mod.__dict__.update(globals())
    sys.modules[__name__] = _tmp_mod
    _added_temp_mod = True
try:
    @dataclass
    class DirectedLineSpec:
        """Voice-actor direction spec for synthesizing a scripted line with beats, gaps, takes, and FX."""

        id: str
        voice: str
        beats: list[str]
        gaps_ms: list[int | float] = field(default_factory=list)
        temperature: float = DEFAULT_KALPA_TEMPERATURE
        takes: int = 1
        fx: list[str] = field(default_factory=list)
        pre_sfx: str | Path | None = None
        post_sfx: str | Path | None = None
        rate: float = 1.0

        def __post_init__(self) -> None:
            self.id = str(self.id).strip()
            if not self.id:
                raise ValueError("DirectedLineSpec.id must not be empty.")
            self.voice = resolve_kalpa_voice(str(self.voice))
            self.beats = [str(b) for b in self.beats]

            expected_gaps = max(0, len(self.beats) - 1)
            raw_gaps = [] if self.gaps_ms is None else list(self.gaps_ms)
            gaps: list[int | float] = []
            for g in raw_gaps[:expected_gaps]:
                gf = float(g)
                if gf < 0:
                    raise ValueError(f"Gap duration must be >= 0 ms, got {g}")
                gaps.append(int(gf) if gf.is_integer() else gf)
            while len(gaps) < expected_gaps:
                gaps.append(DEFAULT_DIRECTED_GAP_MS)
            self.gaps_ms = gaps

            self.temperature = float(self.temperature)
            if not (0.0 <= self.temperature <= 1.5):
                raise ValueError(f"temperature must be between 0.0 and 1.5, got {self.temperature}")

            self.takes = int(self.takes)
            if self.takes < 1:
                raise ValueError(f"takes must be >= 1, got {self.takes}")

            if isinstance(self.fx, str):
                self.fx = [p.strip() for p in self.fx.split(",") if p.strip()]
            else:
                self.fx = [str(p).strip() for p in (self.fx or []) if str(p).strip()]
            for preset in self.fx:
                if preset.lower() not in FX_PRESETS:
                    raise ValueError(
                        f"Unknown FX preset '{preset}'. Valid presets: {', '.join(sorted(FX_PRESETS))}"
                    )

            self.rate = float(self.rate)
            if self.rate <= 0:
                raise ValueError(f"rate must be > 0, got {self.rate}")

        @classmethod
        def from_text(cls, id: str, voice: str, text: str, **kwargs) -> DirectedLineSpec:
            """Construct a DirectedLineSpec from directed text ('|' / '||300ms||')."""
            beats, parsed_gaps = parse_directed_text(text)
            kwargs.setdefault("gaps_ms", parsed_gaps)
            return cls(id=id, voice=voice, beats=beats, **kwargs)

        @classmethod
        def from_dict(cls, data: dict) -> DirectedLineSpec:
            """Construct a DirectedLineSpec from a JSON-serializable dictionary."""
            if "id" not in data or "voice" not in data:
                raise ValueError("Directed line spec requires 'id' and 'voice'.")
            if data.get("beats") is not None:
                beats = [str(b) for b in data["beats"]]
                gaps_ms = data.get("gaps_ms", [])
            elif data.get("text") is not None:
                beats, parsed_gaps = parse_directed_text(str(data["text"]))
                gaps_ms = data["gaps_ms"] if data.get("gaps_ms") else parsed_gaps
            else:
                raise ValueError(f"Directed line '{data['id']}' must include 'beats' or 'text'.")
            return cls(
                id=data["id"],
                voice=data["voice"],
                beats=beats,
                gaps_ms=gaps_ms,
                temperature=data.get("temperature", DEFAULT_KALPA_TEMPERATURE),
                takes=data.get("takes", 1),
                fx=data.get("fx", []),
                pre_sfx=data.get("pre_sfx"),
                post_sfx=data.get("post_sfx"),
                rate=data.get("rate", 1.0),
            )
finally:
    if _added_temp_mod:
        sys.modules.pop(__name__, None)


def load_directed_specs(spec_path: Path) -> list[DirectedLineSpec]:
    """Load directed-line specs from a JSON file (list, {'lines': [...]}, or single object)."""
    raw = json.loads(spec_path.read_text(encoding="utf-8"))
    if isinstance(raw, list):
        items = raw
    elif isinstance(raw, dict) and isinstance(raw.get("lines"), list):
        items = raw["lines"]
    elif isinstance(raw, dict):
        items = [raw]
    else:
        raise ValueError(f"Invalid directed spec JSON in {spec_path}")
    return [DirectedLineSpec.from_dict(item) for item in items]


def _build_atempo_filters(rate: float) -> list[str]:
    if rate <= 0:
        raise ValueError(f"rate must be > 0, got {rate}")
    if abs(rate - 1.0) < 1e-6:
        return []
    filters: list[str] = []
    rem = rate
    while rem < 0.5:
        filters.append("atempo=0.5")
        rem /= 0.5
    while rem > 2.0:
        filters.append("atempo=2.0")
        rem /= 2.0
    if abs(rem - 1.0) >= 1e-6:
        filters.append(f"atempo={rem:.6g}")
    return filters


def build_fx_chain(fx: list[str], rate: float = 1.0, has_rubberband: bool | None = None) -> str:
    """Build an ffmpeg -af string combining rate (atempo) and chained FX presets."""
    parts = _build_atempo_filters(rate)
    if fx:
        use_rb = ffmpeg_has_rubberband() if has_rubberband is None else has_rubberband
        for name in fx:
            key = name.strip().lower()
            if key not in FX_PRESETS:
                raise ValueError(
                    f"Unknown FX preset '{name}'. Valid presets: {', '.join(sorted(FX_PRESETS))}"
                )
            if not use_rb and key in FX_PRESETS_NO_RUBBERBAND:
                parts.append(FX_PRESETS_NO_RUBBERBAND[key])
            else:
                parts.append(FX_PRESETS[key])
    return ",".join(parts)


def _build_kalpa_directed_payload(text: str, temperature: float) -> dict:
    return {
        "text": text,
        "model": DEFAULT_KALPA_MODEL,
        "output_format": "wav",
        "sample_rate": DEFAULT_KALPA_SAMPLE_RATE,
        "params": {
            "temperature": temperature,
        },
    }


def _synth_kalpa_directed(text: str, voice_id: str, temperature: float, wav_path: Path) -> Path:
    """Default directed synth_fn: synthesize one beat via Kalpa Labs TTS API."""
    payload = _build_kalpa_directed_payload(text, temperature)
    _kalpa_post_wav(text[:24], resolve_kalpa_voice(voice_id), payload, wav_path)
    return wav_path


def build_directed_ffmpeg_cmd(
    beat_wavs: list[Path],
    gaps_ms: list[int | float],
    out_wav: Path,
    *,
    pre_sfx: Path | None = None,
    post_sfx: Path | None = None,
    rate: float = 1.0,
    fx: list[str] | None = None,
    has_rubberband: bool | None = None,
) -> list[str]:
    """Build the ffmpeg command to join beats + silence gaps + optional SFX + rate + FX chain."""
    inputs: list[str] = []
    n_segments = 0

    def _add_file(path: Path) -> None:
        nonlocal n_segments
        inputs.extend(["-i", str(path)])
        n_segments += 1

    def _add_silence(ms: int | float) -> None:
        nonlocal n_segments
        if ms > 0:
            inputs.extend([
                "-f", "lavfi",
                "-t", f"{ms / 1000.0:.6f}",
                "-i", f"anullsrc=r={DEFAULT_KALPA_SAMPLE_RATE}:cl=mono",
            ])
            n_segments += 1

    if pre_sfx is not None:
        _add_file(pre_sfx)
    for idx, bw in enumerate(beat_wavs):
        _add_file(bw)
        if idx < len(gaps_ms):
            _add_silence(gaps_ms[idx])
    if post_sfx is not None:
        _add_file(post_sfx)

    norm_fmt = f"aresample={DEFAULT_KALPA_SAMPLE_RATE},aformat=sample_rates={DEFAULT_KALPA_SAMPLE_RATE}:channel_layouts=mono"
    if n_segments == 1:
        filter_parts = [f"[0:a]{norm_fmt}[joined]"]
    else:
        filter_parts = [f"[{i}:a]{norm_fmt}[s{i}]" for i in range(n_segments)]
        joined_labels = "".join(f"[s{i}]" for i in range(n_segments))
        filter_parts.append(f"{joined_labels}concat=n={n_segments}:v=0:a=1[joined]")

    af_chain = build_fx_chain(fx or [], rate=rate, has_rubberband=has_rubberband)
    if af_chain:
        filter_parts.append(f"[joined]{af_chain}[out]")
        out_label = "[out]"
    else:
        out_label = "[joined]"

    return [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        *inputs,
        "-filter_complex", ";".join(filter_parts),
        "-map", out_label,
        "-ar", str(DEFAULT_KALPA_SAMPLE_RATE),
        "-ac", "1",
        "-c:a", "pcm_s16le",
        str(out_wav),
    ]


def synth_directed(
    spec: DirectedLineSpec,
    out_path: str | Path,
    synth_fn: Callable[[str, str, float, Path], Path | None] | None = None,
) -> Path:
    """Synthesize a directed line (beats, gaps, SFX, rate, FX, takes) and write out_path."""
    if not spec.beats:
        raise ValueError(f"DirectedLineSpec '{spec.id}' has no beats.")
    if spec.takes < 1:
        raise ValueError(f"DirectedLineSpec '{spec.id}' takes must be >= 1.")

    out_p = Path(out_path)
    out_p.parent.mkdir(parents=True, exist_ok=True)
    voice_uuid = resolve_kalpa_voice(spec.voice)
    fn = synth_fn if synth_fn is not None else _synth_kalpa_directed

    pre_sfx = Path(spec.pre_sfx) if spec.pre_sfx else None
    post_sfx = Path(spec.post_sfx) if spec.post_sfx else None
    if pre_sfx is not None and not pre_sfx.is_file():
        raise FileNotFoundError(f"pre_sfx not found: {pre_sfx}")
    if post_sfx is not None and not post_sfx.is_file():
        raise FileNotFoundError(f"post_sfx not found: {post_sfx}")

    suffix = out_p.suffix or ".wav"
    take_paths: list[Path] = []
    with tempfile.TemporaryDirectory(prefix=f"directed_{spec.id}_") as tmp_str:
        tmp_dir = Path(tmp_str)
        for take_idx in range(1, spec.takes + 1):
            beat_wavs: list[Path] = []
            for beat_idx, beat_text in enumerate(spec.beats):
                beat_wav = tmp_dir / f"t{take_idx}_b{beat_idx}.wav"
                fn(beat_text, voice_uuid, spec.temperature, beat_wav)
                beat_wavs.append(beat_wav)

            target = (
                out_p
                if spec.takes == 1
                else out_p.parent / f"{out_p.stem}_t{take_idx}{suffix}"
            )
            cmd = build_directed_ffmpeg_cmd(
                beat_wavs,
                spec.gaps_ms,
                target,
                pre_sfx=pre_sfx,
                post_sfx=post_sfx,
                rate=spec.rate,
                fx=spec.fx,
            )
            subprocess.run(cmd, check=True)
            take_paths.append(target)

    if spec.takes > 1:
        shutil.copy2(take_paths[0], out_p)
    return out_p


def format_directed_plan(specs: list[DirectedLineSpec], out_dir: Path) -> str:
    """Format planned API calls and ffmpeg commands without executing them."""
    lines: list[str] = []
    for spec in specs:
        out_p = out_dir / f"{spec.id}.wav"
        suffix = out_p.suffix or ".wav"
        voice_uuid = resolve_kalpa_voice(spec.voice)
        pre_sfx = Path(spec.pre_sfx) if spec.pre_sfx else None
        post_sfx = Path(spec.post_sfx) if spec.post_sfx else None
        for take_idx in range(1, spec.takes + 1):
            target = (
                out_p
                if spec.takes == 1
                else out_p.parent / f"{out_p.stem}_t{take_idx}{suffix}"
            )
            lines.append(f"[{spec.id}] take {take_idx}/{spec.takes} -> {target}")
            beat_wavs: list[Path] = []
            for beat_idx, beat_text in enumerate(spec.beats):
                beat_wav = Path(f"<tmp>/{spec.id}_t{take_idx}_b{beat_idx}.wav")
                beat_wavs.append(beat_wav)
                payload = _build_kalpa_directed_payload(beat_text, spec.temperature)
                lines.append(
                    f"  POST https://api.kalpalabs.ai/v1/tts/{voice_uuid} "
                    f"body={json.dumps(payload, ensure_ascii=False)} -> {beat_wav}"
                )
            cmd = build_directed_ffmpeg_cmd(
                beat_wavs,
                spec.gaps_ms,
                target,
                pre_sfx=pre_sfx,
                post_sfx=post_sfx,
                rate=spec.rate,
                fx=spec.fx,
            )
            lines.append(f"  {shlex.join(cmd)}")
        if spec.takes > 1:
            take1 = out_p.parent / f"{out_p.stem}_t1{suffix}"
            lines.append(f"  cp {take1} -> {out_p}")
    return "\n".join(lines)


def directed_main(args: argparse.Namespace) -> None:
    specs = load_directed_specs(Path(args.spec))
    out_dir = Path(args.out_dir)
    if args.dry_run:
        print(format_directed_plan(specs, out_dir))
        return
    load_tts_env()
    out_dir.mkdir(parents=True, exist_ok=True)
    for spec in specs:
        out_path = out_dir / f"{spec.id}.wav"
        synth_directed(spec, out_path)
        print(f"Wrote {out_path}")


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    tokens = sys.argv[1:] if argv is None else list(argv)
    if tokens and tokens[0] == "directed":
        directed_parser = argparse.ArgumentParser(
            prog="voice.py directed",
            description="Synthesize directed Kalpa TTS lines from a JSON spec.",
        )
        directed_parser.add_argument("--spec", required=True, help="JSON file of directed line specs")
        directed_parser.add_argument("--out-dir", required=True, help="Output directory for WAV files")
        directed_parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Print planned API calls and ffmpeg commands without network calls",
        )
        ns = directed_parser.parse_args(tokens[1:])
        ns.command = "directed"
        return ns

    parser = argparse.ArgumentParser(
        description="Synthesize voiceover and build timeline.json. (Also supports: voice.py directed ...)",
    )
    parser.add_argument("--project", required=True, help="Project directory containing script.txt")
    parser.add_argument(
        "--voice",
        action="append",
        default=[],
        help="Speaker mapping LETTER=voice:rate:pitch[:whisper] (can be repeated)",
    )
    parser.add_argument("--pause-scale", type=float, default=1.0, help="Multiplier for pause_before_s")
    parser.add_argument("--min", type=float, default=0.0, help="Warn if duration_s < min (0=off)")
    parser.add_argument("--max", type=float, default=0.0, help="Warn if duration_s > max (0=off)")
    parser.add_argument("--width", type=int, default=1080, help="Video width")
    parser.add_argument("--height", type=int, default=1920, help="Video height")
    parser.add_argument("--fps", type=int, default=30, help="Video FPS")
    ns = parser.parse_args(tokens)
    ns.command = "build"
    return ns


def main() -> None:
    args = parse_args()
    try:
        if getattr(args, "command", "build") == "directed":
            directed_main(args)
        else:
            asyncio.run(async_main(args))
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
