#!/usr/bin/env python3
"""Unit tests for Kalpa TTS voice-actor direction in voice.py (no network / no API key)."""

from __future__ import annotations

import array
import contextlib
import http.client
import inspect
import io
import json
import math
import os
import re
import struct
import subprocess
import sys
import tempfile
import time
import unittest
import urllib.error
import urllib.request
import wave
from pathlib import Path
from unittest import mock

SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import voice


def write_sine_wav(
    path: Path,
    duration_s: float = 0.25,
    freq_hz: float = 440.0,
    sample_rate: int = voice.DEFAULT_KALPA_SAMPLE_RATE,
) -> None:
    """Write a mono 16-bit PCM sine WAV at the requested sample rate using stdlib only."""
    n_frames = int(round(duration_s * sample_rate))
    buf = bytearray()
    amp = 12000
    for i in range(n_frames):
        sample = int(amp * math.sin(2.0 * math.pi * freq_hz * i / sample_rate))
        buf.extend(struct.pack("<h", sample))
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(bytes(buf))


def _measure_loudnorm(wav_path: Path) -> dict[str, str]:
    proc = subprocess.run(
        [
            "ffmpeg", "-hide_banner",
            "-i", str(wav_path),
            "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json",
            "-f", "null", "-",
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    match = re.search(r'\{[^{}]*"input_i"[^{}]*\}', proc.stderr, re.S)
    assert match is not None, f"Missing loudnorm JSON in stderr:\n{proc.stderr}"
    return json.loads(match.group(0))


def _probe_audio_stream(wav_path: Path) -> tuple[int, int]:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-select_streams", "a:0",
            "-show_entries", "stream=sample_rate,channels",
            "-of", "csv=p=0",
            str(wav_path),
        ],
        text=True,
    ).strip()
    sr_str, ch_str = out.split(",")
    return int(sr_str), int(ch_str)


def _probe_codec_name(audio_path: Path) -> str:
    return subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-select_streams", "a:0",
            "-show_entries", "stream=codec_name",
            "-of", "csv=p=0",
            str(audio_path),
        ],
        text=True,
    ).strip()


class TestVoiceDirected(unittest.TestCase):
    def setUp(self):
        self.tmpdir = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmpdir.cleanup)
        self.work = Path(self.tmpdir.name)

    def test_original_synth_kalpa_sync_signature_unchanged(self):
        self.assertTrue(hasattr(voice, "_synth_kalpa_sync"))
        sig = inspect.signature(voice._synth_kalpa_sync)
        self.assertEqual(
            list(sig.parameters.keys()),
            ["line_id", "text", "cfg", "wav_path", "words_path"],
        )

    def test_voice_name_mapping(self):
        expected = {
            "Kiara": "5e0c5704-590f-483b-b291-00a2415cb67e",
            "Sana": "902b3219-1f67-40f2-80b9-0c2a28600615",
            "Arjun": "18c26f49-9f9c-400c-bec9-7467f28e1db5",
            "Aman": "1eb6c010-34e0-477c-9d24-e915f853359e",
            "Nikhil": "13604d2a-7a9e-4524-b3b7-32d6372f0e56",
            "Dev": "bc22cae9-0935-4420-bd31-1fd360fc5e71",
        }
        for name, uuid in expected.items():
            spec = voice.DirectedLineSpec(id="vcheck", voice=name, beats=["नमस्ते"])
            self.assertEqual(spec.voice, uuid)
        custom_uuid = "11111111-2222-3333-4444-555555555555"
        spec_uuid = voice.DirectedLineSpec(id="vcheck2", voice=custom_uuid, beats=["नमस्ते"])
        self.assertEqual(spec_uuid.voice, custom_uuid)

    def test_text_form_parser_pipes_and_explicit_gaps(self):
        beats, gaps = voice.parse_directed_text("पहला | दूसरा ||300ms|| तीसरा")
        self.assertEqual(beats, ["पहला", "दूसरा", "तीसरा"])
        self.assertEqual(gaps, [250, 300])

        beats2, gaps2 = voice.parse_directed_text("सिर्फ एक बीट")
        self.assertEqual(beats2, ["सिर्फ एक बीट"])
        self.assertEqual(gaps2, [])

        spec = voice.DirectedLineSpec.from_text(
            "l1", "Kiara", "रुको || 450ms || सुनो | चलो"
        )
        self.assertEqual(spec.beats, ["रुको", "सुनो", "चलो"])
        self.assertEqual(spec.gaps_ms, [450, 250])

    def test_beats_join_with_right_gaps(self):
        beat_durations = [0.20, 0.30, 0.25]
        gaps_ms = [250, 400]
        calls = []

        def fake_synth(text: str, voice_id: str, temperature: float, out_wav: Path) -> None:
            idx = len(calls)
            calls.append((text, voice_id, temperature))
            write_sine_wav(out_wav, duration_s=beat_durations[idx], freq_hz=440 + idx * 110)

        spec = voice.DirectedLineSpec(
            id="gaps_test",
            voice="Aman",
            beats=["बीट एक", "बीट दो", "बीट तीन"],
            gaps_ms=gaps_ms,
            temperature=1.05,
        )
        out_path = self.work / "gaps_test.wav"
        env_no_key = {k: v for k, v in os.environ.items() if k != "KALPA_API_KEY"}
        with mock.patch.dict(os.environ, env_no_key, clear=True):
            voice.synth_directed(spec, out_path, synth_fn=fake_synth)

        self.assertTrue(out_path.is_file())
        self.assertEqual(len(calls), 3)
        self.assertEqual(calls[0][1], "1eb6c010-34e0-477c-9d24-e915f853359e")
        self.assertAlmostEqual(calls[0][2], 1.05)

        actual_dur = voice.ffprobe_duration(out_path)
        expected_dur = sum(beat_durations) + sum(g / 1000.0 for g in gaps_ms)
        self.assertLess(abs(actual_dur - expected_dur), 0.030)

    def test_takes_writes_numbered_files_and_copies_take1(self):
        call_count = 0

        def fake_synth(text: str, voice_id: str, temperature: float, out_wav: Path) -> None:
            nonlocal call_count
            call_count += 1
            # Make take 1 and take 2 slightly different durations so we can verify out_path == take 1
            dur = 0.20 if call_count == 1 else 0.35
            write_sine_wav(out_wav, duration_s=dur)

        spec = voice.DirectedLineSpec(
            id="takes_test",
            voice="Sana",
            beats=["एक लाइन"],
            takes=2,
            temperature=1.1,
        )
        out_path = self.work / "line_a.wav"
        voice.synth_directed(spec, out_path, synth_fn=fake_synth)

        t1 = self.work / "line_a_t1.wav"
        t2 = self.work / "line_a_t2.wav"
        self.assertTrue(t1.is_file())
        self.assertTrue(t2.is_file())
        self.assertTrue(out_path.is_file())
        self.assertEqual(out_path.read_bytes(), t1.read_bytes())
        self.assertNotEqual(t1.read_bytes(), t2.read_bytes())
        self.assertEqual(call_count, 2)

    def test_each_fx_preset_produces_non_empty_wav_and_fallbacks_work(self):
        def fake_synth(text: str, voice_id: str, temperature: float, out_wav: Path) -> None:
            write_sine_wav(out_wav, duration_s=0.30)

        for preset in ("whisper", "shout", "exhausted", "radio", "kid"):
            spec = voice.DirectedLineSpec(
                id=f"fx_{preset}",
                voice="Arjun",
                beats=["टेस्ट लाइन"],
                fx=[preset],
            )
            out_path = self.work / f"{preset}.wav"
            voice.synth_directed(spec, out_path, synth_fn=fake_synth)
            self.assertTrue(out_path.is_file(), f"Missing output for preset {preset}")
            self.assertGreater(out_path.stat().st_size, 44, f"Empty WAV for preset {preset}")
            self.assertGreater(voice.ffprobe_duration(out_path), 0.1)

        # Verify chained FX, rate, pre_sfx, post_sfx
        pre_sfx = self.work / "pre.wav"
        post_sfx = self.work / "post.wav"
        write_sine_wav(pre_sfx, duration_s=0.10, freq_hz=220)
        write_sine_wav(post_sfx, duration_s=0.10, freq_hz=880)

        chained_spec = voice.DirectedLineSpec(
            id="chained",
            voice="Dev",
            beats=["पहला", "दूसरा"],
            gaps_ms=[150],
            fx=["whisper", "radio"],
            rate=1.1,
            pre_sfx=pre_sfx,
            post_sfx=post_sfx,
        )
        chained_out = self.work / "chained.wav"
        voice.synth_directed(chained_spec, chained_out, synth_fn=fake_synth)
        self.assertGreater(chained_out.stat().st_size, 44)

        # Verify non-rubberband fallback filter strings execute cleanly in ffmpeg too
        default_sr = voice.DEFAULT_KALPA_SAMPLE_RATE
        kid_fb = voice.build_fx_chain(["kid"], has_rubberband=False)
        kid_fb_24k = voice.build_fx_chain(["kid"], has_rubberband=False, sample_rate=24000)
        exh_fb = voice.build_fx_chain(["exhausted"], has_rubberband=False)
        self.assertEqual(
            kid_fb,
            f"asetrate={default_sr}*1.122462,aresample={default_sr},atempo=0.890899",
        )
        self.assertEqual(
            kid_fb_24k,
            "asetrate=24000*1.122462,aresample=24000,atempo=0.890899",
        )
        self.assertTrue(exh_fb.startswith("atempo=0.88,"))
        for sr_in, fb_chain in ((default_sr, kid_fb), (24000, kid_fb_24k), (default_sr, exh_fb)):
            proc = subprocess.run(
                [
                    "ffmpeg", "-hide_banner", "-loglevel", "error",
                    "-f", "lavfi", "-i", f"sine=f=440:r={sr_in}:d=0.25",
                    "-af", fb_chain, "-f", "null", "-",
                ],
                capture_output=True,
                text=True,
            )
            self.assertEqual(proc.returncode, 0, proc.stderr)

    def test_cli_directed_dry_run_no_network(self):
        spec_file = self.work / "lines.json"
        spec_file.write_text(
            json.dumps([
                {
                    "id": "l1",
                    "voice": "Kiara",
                    "text": "दरवाज़ा मत खोलो | कोई बाहर खड़ा है",
                    "temperature": 1.1,
                    "takes": 2,
                    "fx": ["whisper"],
                },
                {
                    "id": "l2",
                    "voice": "Arjun",
                    "beats": ["कौन है?", "जवाब दो!"],
                    "gaps_ms": [350],
                    "fx": ["shout", "radio"],
                    "rate": 1.05,
                },
            ], ensure_ascii=False),
            encoding="utf-8",
        )
        out_dir = self.work / "out_dir"
        stdout_buf = io.StringIO()
        env_no_key = {k: v for k, v in os.environ.items() if k != "KALPA_API_KEY"}
        with mock.patch.object(urllib.request, "urlopen", side_effect=AssertionError("network called!")):
            with mock.patch.dict(os.environ, env_no_key, clear=True):
                with contextlib.redirect_stdout(stdout_buf):
                    args = voice.parse_args([
                        "directed", "--spec", str(spec_file), "--out-dir", str(out_dir), "--dry-run"
                    ])
                    voice.directed_main(args)

        output = stdout_buf.getvalue()
        self.assertIn("https://api.kalpalabs.ai/v1/tts/5e0c5704-590f-483b-b291-00a2415cb67e", output)
        self.assertIn("https://api.kalpalabs.ai/v1/tts/18c26f49-9f9c-400c-bec9-7467f28e1db5", output)
        self.assertIn("ffmpeg", output)
        self.assertIn("atempo=1.05", output)
        self.assertFalse(out_dir.exists())

    def test_whisper_fx_loudness_matches_target(self):
        def fake_synth(text: str, voice_id: str, temperature: float, out_wav: Path) -> None:
            write_sine_wav(out_wav, duration_s=1.0)

        for target_lufs in (-16.0, -19.0):
            spec = voice.DirectedLineSpec(
                id=f"whisper_lufs_{int(abs(target_lufs))}",
                voice="Aman",
                beats=["टेस्ट लाइन"],
                fx=["whisper"],
                loudness_lufs=target_lufs,
            )
            out_path = self.work / f"{spec.id}.wav"
            voice.synth_directed(spec, out_path, synth_fn=fake_synth)

            sr, ch = _probe_audio_stream(out_path)
            self.assertEqual((sr, ch), (spec.sample_rate, 1))
            stats = _measure_loudnorm(out_path)
            measured_i = float(stats["input_i"])
            self.assertLessEqual(
                abs(measured_i - target_lufs),
                2.0,
                f"whisper output I={measured_i} LUFS not within ±2 dB of {target_lufs}",
            )

    def test_kid_fx_loudness_matches_target(self):
        def fake_synth(text: str, voice_id: str, temperature: float, out_wav: Path) -> None:
            write_sine_wav(out_wav, duration_s=1.0)

        spec = voice.DirectedLineSpec(
            id="kid_lufs",
            voice="Arjun",
            beats=["टेस्ट लाइन"],
            fx=["kid"],
        )
        self.assertEqual(spec.loudness_lufs, -16.0)
        self.assertEqual(spec.sample_rate, voice.DEFAULT_KALPA_SAMPLE_RATE)
        out_path = self.work / "kid_lufs.wav"
        voice.synth_directed(spec, out_path, synth_fn=fake_synth)

        sr, ch = _probe_audio_stream(out_path)
        self.assertEqual((sr, ch), (spec.sample_rate, 1))
        stats = _measure_loudnorm(out_path)
        measured_i = float(stats["input_i"])
        self.assertLessEqual(
            abs(measured_i - (-16.0)),
            2.0,
            f"kid output I={measured_i} LUFS not within ±2 dB of -16.0",
        )

    def test_kalpa_payload_builders_default_high_quality_and_overrides(self):
        self.assertEqual(voice.DEFAULT_KALPA_AUDIO_QUALITY, "high")
        self.assertEqual(voice.DEFAULT_KALPA_SAMPLE_RATE, 48000)

        sync_default = voice._build_kalpa_sync_payload("नमस्ते")
        self.assertEqual(
            sync_default,
            {
                "text": "नमस्ते",
                "model": voice.DEFAULT_KALPA_MODEL,
                "output_format": "wav",
                "sample_rate": 48000,
                "params": {"audio_quality": "high"},
            },
        )
        self.assertNotIn("temperature", sync_default["params"])

        sync_override = voice._build_kalpa_sync_payload(
            "नमस्ते",
            {"sample_rate": 24000, "audio_quality": "medium", "temperature": 1.05},
        )
        self.assertEqual(sync_override["sample_rate"], 24000)
        self.assertEqual(
            sync_override["params"],
            {"audio_quality": "medium", "temperature": 1.05},
        )

        directed_default = voice._build_kalpa_directed_payload("नमस्ते", 0.9)
        self.assertEqual(
            directed_default,
            {
                "text": "नमस्ते",
                "model": voice.DEFAULT_KALPA_MODEL,
                "output_format": "wav",
                "sample_rate": 48000,
                "params": {"temperature": 0.9, "audio_quality": "high"},
            },
        )

        directed_override = voice._build_kalpa_directed_payload(
            "नमस्ते", 1.1, sample_rate=24000, audio_quality="medium"
        )
        self.assertEqual(directed_override["sample_rate"], 24000)
        self.assertEqual(
            directed_override["params"],
            {"temperature": 1.1, "audio_quality": "medium"},
        )

    def test_directed_spec_and_downstream_respect_sample_rate_and_quality_overrides(self):
        spec_default = voice.DirectedLineSpec(id="sr_def", voice="Aman", beats=["एक"])
        self.assertEqual(spec_default.sample_rate, 48000)
        self.assertEqual(spec_default.audio_quality, "high")

        spec_custom = voice.DirectedLineSpec.from_dict({
            "id": "sr_24k",
            "voice": "Aman",
            "beats": ["एक", "दो"],
            "gaps_ms": [200],
            "sample_rate": 24000,
            "audio_quality": "medium",
        })
        self.assertEqual(spec_custom.sample_rate, 24000)
        self.assertEqual(spec_custom.audio_quality, "medium")

        with self.assertRaises(ValueError):
            voice.DirectedLineSpec(id="bad_sr", voice="Aman", beats=["एक"], sample_rate=12345)
        with self.assertRaises(ValueError):
            voice.DirectedLineSpec(id="bad_aq", voice="Aman", beats=["एक"], audio_quality="ultra")

        plan = voice.format_directed_plan([spec_custom], self.work / "plan")
        self.assertIn('"sample_rate": 24000', plan)
        self.assertIn('"audio_quality": "medium"', plan)
        self.assertIn("anullsrc=r=24000:cl=mono", plan)
        self.assertIn("aresample=24000", plan)

        seen_kwargs = []

        def fake_synth(
            text: str,
            voice_id: str,
            temperature: float,
            out_wav: Path,
            sample_rate: int = 0,
            audio_quality: str = "",
        ) -> None:
            seen_kwargs.append((sample_rate, audio_quality))
            write_sine_wav(out_wav, duration_s=0.25, sample_rate=sample_rate)

        out_24k = self.work / "out_24k.wav"
        voice.synth_directed(spec_custom, out_24k, synth_fn=fake_synth)
        self.assertEqual(seen_kwargs, [(24000, "medium"), (24000, "medium")])
        self.assertEqual(_probe_audio_stream(out_24k), (24000, 1))

    def test_fx_presets_clean_no_acrusher_or_aecho_except_radio(self):
        self.assertIn("radio", voice.FX_PRESETS)
        for name, filt in voice.FX_PRESETS.items():
            if name == "radio":
                continue
            self.assertNotIn("acrusher", filt, f"Preset '{name}' must not contain acrusher")
            self.assertNotIn("aecho", filt, f"Preset '{name}' must not contain aecho")
        for name, filt in voice.FX_PRESETS_NO_RUBBERBAND.items():
            if name == "radio":
                continue
            self.assertNotIn("acrusher", filt, f"Fallback preset '{name}' must not contain acrusher")
            self.assertNotIn("aecho", filt, f"Fallback preset '{name}' must not contain aecho")
        self.assertNotIn("acrusher", voice.WHISPER_FX_FILTER)
        self.assertNotIn("aecho", voice.WHISPER_FX_FILTER)

        whisper = voice.FX_PRESETS["whisper"]
        self.assertIn("highshelf", whisper)
        ratio_m = re.search(r"ratio=([0-9.]+)", whisper)
        self.assertIsNotNone(ratio_m)
        self.assertLessEqual(float(ratio_m.group(1)), 2.5)

        self.assertNotIn("alimiter", voice.FX_PRESETS["shout"])
        self.assertIn("formant=preserved", voice.FX_PRESETS["kid"])
        self.assertIn("pitchq=quality", voice.FX_PRESETS["kid"])

    def test_final_output_never_undithered_16bit_and_m4a_quality(self):
        in_wav = self.work / "in.wav"
        write_sine_wav(in_wav, duration_s=0.3)

        default_cmd = voice.build_directed_ffmpeg_cmd([in_wav], [], self.work / "out.wav")
        codec_idx = default_cmd.index("-c:a") + 1
        fc_idx = default_cmd.index("-filter_complex") + 1
        self.assertNotEqual(default_cmd[codec_idx], "pcm_s16le")
        self.assertEqual(default_cmd[codec_idx], "pcm_s24le")
        self.assertIn("sample_fmts=flt", default_cmd[fc_idx])

        for kwargs in (
            {"output_codec": "pcm_s16le"},
            {"output_codec": "pcm_s16le", "loudness_lufs": None},
            {"output_codec": "pcm_s16le", "linear_gain_db": -2.0},
        ):
            cmd16 = voice.build_directed_ffmpeg_cmd([in_wav], [], self.work / "out16.wav", **kwargs)
            fc = cmd16[cmd16.index("-filter_complex") + 1]
            self.assertIn("dither_method=triangular", fc)

        def fake_synth(text: str, voice_id: str, temperature: float, out_wav: Path) -> None:
            write_sine_wav(out_wav, duration_s=0.3)

        spec = voice.DirectedLineSpec(id="bitdepth", voice="Aman", beats=["एक"], fx=["shout"])
        out_p = self.work / "bitdepth.wav"
        voice.synth_directed(spec, out_p, synth_fn=fake_synth)
        self.assertEqual(_probe_codec_name(out_p), "pcm_s24le")

        m4a_out = self.work / "test.m4a"
        m4a_cmd = voice.build_m4a_ffmpeg_cmd(out_p, m4a_out)
        self.assertEqual(m4a_cmd[m4a_cmd.index("-c:a") + 1], "aac")
        self.assertEqual(m4a_cmd[m4a_cmd.index("-ar") + 1], "48000")
        b_idx = m4a_cmd.index("-b:a") + 1
        self.assertGreaterEqual(voice._parse_bitrate_kbps(m4a_cmd[b_idx]), 160)

        voice.encode_m4a(out_p, m4a_out)
        m4a_info = json.loads(
            subprocess.check_output(
                [
                    "ffprobe", "-v", "error", "-select_streams", "a:0",
                    "-show_entries", "stream=codec_name,sample_rate,bit_rate",
                    "-of", "json", str(m4a_out),
                ],
                text=True,
            )
        )["streams"][0]
        self.assertEqual(m4a_info["codec_name"], "aac")
        self.assertEqual(int(m4a_info["sample_rate"]), 48000)
        self.assertGreater(int(m4a_info["bit_rate"]), 0)

        with self.assertRaises(ValueError):
            voice.build_m4a_ffmpeg_cmd(out_p, m4a_out, bitrate="128k")
        with self.assertRaises(ValueError):
            voice.build_m4a_ffmpeg_cmd(out_p, m4a_out, sample_rate=24000)

    def test_whisper_on_padded_sine_silent_noise_floor_below_minus_70_dbfs(self):
        # Two 0.8s sine beats separated by an 800ms silent gap -> >2s total with silent padding
        def fake_synth(text: str, voice_id: str, temperature: float, out_wav: Path) -> None:
            write_sine_wav(out_wav, duration_s=0.8)

        spec = voice.DirectedLineSpec(
            id="whisper_nf",
            voice="Aman",
            beats=["पहला", "दूसरा"],
            gaps_ms=[800],
            fx=["whisper"],
            rate=0.9,
            loudness_lufs=-16.0,
        )
        out_path = self.work / "whisper_nf.wav"
        voice.synth_directed(spec, out_path, synth_fn=fake_synth)

        raw_f32 = subprocess.check_output(
            [
                "ffmpeg", "-hide_banner", "-loglevel", "error",
                "-i", str(out_path), "-f", "f32le", "-",
            ]
        )
        samples = array.array("f")
        samples.frombytes(raw_f32)
        sr = spec.sample_rate
        # At rate=0.9: first beat ~0.889s, 800ms gap ~0.889s (from ~0.89s to ~1.78s).
        # Inspect inner 0.45s of the silent gap (1.10s .. 1.55s) well clear of edges.
        pad = samples[int(1.10 * sr):int(1.55 * sr)]
        self.assertGreater(len(pad), int(0.4 * sr))
        rms = math.sqrt(sum(s * s for s in pad) / len(pad) + 1e-24)
        noise_floor_db = 20.0 * math.log10(rms)
        self.assertLess(
            noise_floor_db,
            -70.0,
            f"Silent padding noise floor {noise_floor_db:.2f} dBFS is not below -70 dBFS",
        )

    def test_spec_with_engine_letters_parses(self):
        spec_file = self.work / "mixed.json"
        spec_file.write_text(
            json.dumps([
                {
                    "id": "line_a",
                    "engine": "A",
                    "voice": "Kiara",
                    "beats": ["बचाओ!"],
                },
                {
                    "id": "line_b",
                    "engine": "B",
                    "fish_voice_id": "b080019dc38545f39def724726386d30",
                    "fish_tags": "[quiet, tired]",
                    "beats": ["ठीक है।", "चलते हैं।"],
                    "gaps_ms": [300],
                    "rate": 0.9,
                },
                {
                    "id": "line_c",
                    "engine": "C",
                    "voice": "Aman",
                    "beats": ["सुनो।"],
                },
            ], ensure_ascii=False),
            encoding="utf-8",
        )
        specs = voice.load_directed_specs(spec_file)
        self.assertEqual([s.id for s in specs], ["line_a", "line_b", "line_c"])
        self.assertEqual(specs[0].engine, "studio")
        self.assertEqual(specs[1].engine, "fish_free")
        self.assertEqual(specs[1].fish_voice_id, "b080019dc38545f39def724726386d30")
        self.assertEqual(specs[1].fish_model, "s3-pro-free")
        self.assertEqual(specs[1].fish_tags, "[quiet, tired]")
        self.assertEqual(specs[2].engine, "kalpa")

        # Also parses when engine=B omits 'voice' and provides only 'fish_voice_id'
        only_fish = voice.DirectedLineSpec.from_dict({
            "id": "fish_only",
            "engine": "B",
            "fish_voice_id": "1021386b765a4c25bd3e167c1a552875",
            "text": "अरे वाह",
        })
        self.assertEqual(only_fish.engine, "fish_free")
        self.assertEqual(only_fish.fish_voice_id, "1021386b765a4c25bd3e167c1a552875")

    def test_non_free_fish_model_rejected(self):
        for bad_model in ("s3-pro", "drama-3", "s2.1-pro", "s2-pro", "s1", ""):
            with self.assertRaises(ValueError):
                voice.DirectedLineSpec(
                    id="bad_model",
                    voice="b080019dc38545f39def724726386d30",
                    beats=["ठीक है।"],
                    engine="B",
                    fish_model=bad_model,
                )
            with self.assertRaises(ValueError):
                with mock.patch.dict(os.environ, {"FISH_AUDIO_API_KEY": "test-key"}):
                    voice._synth_fish_free(
                        "ठीक है।",
                        "b080019dc38545f39def724726386d30",
                        bad_model,
                        0.7,
                        self.work / "never.wav",
                    )

    def test_over_500_byte_text_rejected(self):
        long_hindi = "अ" * 170  # 170 * 3 = 510 UTF-8 bytes > 500
        self.assertGreater(len(long_hindi.encode("utf-8")), 500)
        with self.assertRaises(ValueError):
            voice.DirectedLineSpec(
                id="too_long",
                voice="b080019dc38545f39def724726386d30",
                beats=[long_hindi],
                engine="B",
            )
        # Tags + beat together exceeding 500 bytes must also be rejected
        near_limit = "a" * 490
        with self.assertRaises(ValueError):
            voice.DirectedLineSpec(
                id="tags_push_over",
                voice="b080019dc38545f39def724726386d30",
                beats=[near_limit],
                engine="B",
                fish_tags="[whispering softly]",
            )
        with self.assertRaises(ValueError):
            with mock.patch.dict(os.environ, {"FISH_AUDIO_API_KEY": "test-key"}):
                voice._synth_fish_free(
                    long_hindi,
                    "b080019dc38545f39def724726386d30",
                    "s3-pro-free",
                    0.7,
                    self.work / "never_long.wav",
                )

    def test_engine_routing_and_render_report_and_cli_filters(self):
        fish_calls: list[tuple[str, str, str, float]] = []
        kalpa_calls: list[tuple[str, str, float]] = []

        def fake_fish(text: str, voice_id: str, model: str, temperature: float, out_wav: Path) -> None:
            fish_calls.append((text, voice_id, model, temperature))
            write_sine_wav(out_wav, duration_s=0.25, sample_rate=44100)

        def fake_kalpa(text: str, voice_id: str, temperature: float, out_wav: Path) -> None:
            kalpa_calls.append((text, voice_id, temperature))
            write_sine_wav(out_wav, duration_s=0.25, sample_rate=48000)

        specs = [
            voice.DirectedLineSpec(
                id="l_studio",
                voice="Kiara",
                beats=["बचाओ!"],
                engine="A",
            ),
            voice.DirectedLineSpec(
                id="l_fish",
                voice="Aman",
                beats=["पहला बीट", "दूसरा बीट"],
                gaps_ms=[200],
                engine="B",
                fish_voice_id="b080019dc38545f39def724726386d30",
                fish_tags="[quiet, tired]",
                fx=["whisper"],
                rate=0.95,
            ),
            voice.DirectedLineSpec(
                id="l_kalpa",
                voice="Aman",
                beats=["सीधा संवाद"],
                engine="C",
            ),
        ]

        out_dir = self.work / "batch_out"
        stdout_buf = io.StringIO()
        with contextlib.redirect_stdout(stdout_buf):
            report = voice.run_directed_specs(
                specs,
                out_dir,
                fish_synth_fn=fake_fish,
                kalpa_synth_fn=fake_kalpa,
            )

        # B -> fish_synth_fn (with tags on each beat), C -> kalpa_synth_fn, A -> skipped
        self.assertEqual(len(fish_calls), 2)
        self.assertEqual(fish_calls[0][0], "[quiet, tired] पहला बीट")
        self.assertEqual(fish_calls[1][0], "[quiet, tired] दूसरा बीट")
        self.assertEqual(fish_calls[0][1], "b080019dc38545f39def724726386d30")
        self.assertEqual(fish_calls[0][2], "s3-pro-free")
        self.assertEqual(len(kalpa_calls), 1)
        self.assertEqual(kalpa_calls[0][0], "सीधा संवाद")

        # Studio line skipped with clear message, Fish/Kalpa written as 48 kHz 24-bit WAVs
        self.assertIn("SKIP [l_studio]", stdout_buf.getvalue())
        self.assertFalse((out_dir / "l_studio.wav").exists())
        fish_wav = out_dir / "l_fish.wav"
        kalpa_wav = out_dir / "l_kalpa.wav"
        self.assertTrue(fish_wav.is_file())
        self.assertTrue(kalpa_wav.is_file())
        self.assertEqual(_probe_audio_stream(fish_wav), (48000, 1))
        self.assertEqual(_probe_codec_name(fish_wav), "pcm_s24le")

        # render_report.json written with expected structure and per-line fields
        report_path = out_dir / "render_report.json"
        self.assertTrue(report_path.is_file())
        disk_report = json.loads(report_path.read_text(encoding="utf-8"))
        self.assertEqual(disk_report, report)
        self.assertEqual(disk_report["counts"], {"total": 3, "ok": 2, "skipped_studio": 1, "failed": 0})
        self.assertEqual([n["id"] for n in disk_report["needs_studio"]], ["l_studio"])

        by_id = {row["id"]: row for row in disk_report["lines"]}
        self.assertEqual(by_id["l_studio"]["engine"], "studio")
        self.assertEqual(by_id["l_studio"]["status"], "skipped_studio")
        self.assertIsNone(by_id["l_studio"]["output_path"])
        self.assertEqual(by_id["l_studio"]["attempts"], 0)
        self.assertIsNone(by_id["l_studio"]["error"])

        self.assertEqual(by_id["l_fish"]["engine"], "fish_free")
        self.assertEqual(by_id["l_fish"]["model"], "s3-pro-free")
        self.assertEqual(by_id["l_fish"]["status"], "ok")
        self.assertEqual(by_id["l_fish"]["output_path"], str(fish_wav))
        self.assertEqual(by_id["l_fish"]["attempts"], 2)
        self.assertIsNone(by_id["l_fish"]["error"])

        self.assertEqual(by_id["l_kalpa"]["engine"], "kalpa")
        self.assertEqual(by_id["l_kalpa"]["model"], voice.DEFAULT_KALPA_MODEL)
        self.assertEqual(by_id["l_kalpa"]["status"], "ok")
        self.assertEqual(by_id["l_kalpa"]["attempts"], 1)

        # CLI --engine and --only-ids filtering with --dry-run (no network, no dir created)
        spec_file = self.work / "cli_filter.json"
        spec_file.write_text(
            json.dumps([
                {"id": "a1", "engine": "A", "voice": "Kiara", "beats": ["एक"]},
                {
                    "id": "b1",
                    "engine": "B",
                    "fish_voice_id": "b080019dc38545f39def724726386d30",
                    "fish_tags": "[soft]",
                    "beats": ["दो"],
                },
                {
                    "id": "b2",
                    "engine": "B",
                    "fish_voice_id": "1021386b765a4c25bd3e167c1a552875",
                    "beats": ["तीन"],
                },
                {"id": "c1", "engine": "C", "voice": "Aman", "beats": ["चार"]},
            ], ensure_ascii=False),
            encoding="utf-8",
        )
        dry_out = self.work / "dry_out"
        dry_buf = io.StringIO()
        with mock.patch.object(urllib.request, "urlopen", side_effect=AssertionError("network called!")):
            with contextlib.redirect_stdout(dry_buf):
                args = voice.parse_args([
                    "directed",
                    "--spec", str(spec_file),
                    "--out-dir", str(dry_out),
                    "--dry-run",
                    "--engine", "B",
                    "--only-ids", "b2",
                ])
                voice.directed_main(args)
        dry_txt = dry_buf.getvalue()
        self.assertIn("[b2]", dry_txt)
        self.assertIn("https://api.fish.audio/v1/tts", dry_txt)
        self.assertNotIn("[b1]", dry_txt)
        self.assertNotIn("[a1]", dry_txt)
        self.assertNotIn("[c1]", dry_txt)
        self.assertFalse(dry_out.exists())

    def test_fish_retry_backoff_and_fallback_order(self):
        wav_bytes_path = self.work / "sample_44k.wav"
        write_sine_wav(wav_bytes_path, duration_s=0.2, sample_rate=44100)
        valid_wav_bytes = wav_bytes_path.read_bytes()

        class _FakeResp:
            def __init__(self, data: bytes):
                self._data = data

            def read(self) -> bytes:
                return self._data

            def __enter__(self):
                return self

            def __exit__(self, *exc):
                return False

        def _http_err(req, code: int, body: bytes):
            return urllib.error.HTTPError(req.full_url, code, f"HTTP {code}", {}, io.BytesIO(body))

        # 1) Fails 3 times (429, 503, IncompleteRead) then succeeds on 4th attempt of s3-pro-free
        seen_models: list[str] = []
        sleeps: list[float] = []

        def fake_urlopen_retry_success(req, timeout=90):
            seen_models.append(req.headers.get("Model") or req.get_header("Model"))
            n = len(seen_models)
            if n == 1:
                raise _http_err(req, 429, b"rate limit")
            if n == 2:
                raise _http_err(req, 503, b"upstream unavailable")
            if n == 3:
                raise http.client.IncompleteRead(b"partial")
            return _FakeResp(valid_wav_bytes)

        out1 = self.work / "retry_ok.wav"
        meta1: dict = {}
        with mock.patch.dict(os.environ, {"FISH_AUDIO_API_KEY": "test-key"}):
            with mock.patch.object(urllib.request, "urlopen", side_effect=fake_urlopen_retry_success):
                voice._synth_fish_free(
                    "[quiet] ठीक है।",
                    "b080019dc38545f39def724726386d30",
                    "s3-pro-free",
                    0.7,
                    out1,
                    sleep_fn=sleeps.append,
                    meta=meta1,
                )
        self.assertTrue(out1.is_file())
        self.assertEqual(seen_models, ["s3-pro-free"] * 4)
        self.assertEqual(sleeps, [1.0, 2.0, 4.0])
        self.assertEqual(meta1, {"attempts": 4, "model": "s3-pro-free"})

        # 2) Fails 4 times on s3-pro-free -> falls back once to s2.1-pro-free and succeeds
        seen_models_fb: list[str] = []
        sleeps_fb: list[float] = []

        def fake_urlopen_fallback(req, timeout=90):
            m = req.headers.get("Model") or req.get_header("Model")
            seen_models_fb.append(m)
            if m == "s3-pro-free":
                raise _http_err(req, 502, b"bad gateway")
            return _FakeResp(valid_wav_bytes)

        out2 = self.work / "fallback_ok.wav"
        meta2: dict = {}
        with mock.patch.dict(os.environ, {"FISH_AUDIO_API_KEY": "test-key"}):
            with mock.patch.object(urllib.request, "urlopen", side_effect=fake_urlopen_fallback):
                voice._synth_fish_free(
                    "ठीक है।",
                    "b080019dc38545f39def724726386d30",
                    "s3-pro-free",
                    0.7,
                    out2,
                    sleep_fn=sleeps_fb.append,
                    meta=meta2,
                )
        self.assertEqual(seen_models_fb, ["s3-pro-free"] * 4 + ["s2.1-pro-free"])
        self.assertEqual(sleeps_fb, [1.0, 2.0, 4.0])
        self.assertEqual(meta2, {"attempts": 5, "model": "s2.1-pro-free"})

        # 3) HTTP 402 raises FishPlanError immediately with no retries or fallback (and never Kalpa)
        seen_402: list[str] = []

        def fake_urlopen_402(req, timeout=90):
            seen_402.append(req.full_url)
            raise _http_err(req, 402, b'{"message": "Insufficient credit"}')

        with mock.patch.dict(os.environ, {"FISH_AUDIO_API_KEY": "test-key"}):
            with mock.patch.object(urllib.request, "urlopen", side_effect=fake_urlopen_402):
                with self.assertRaises(voice.FishPlanError):
                    voice._synth_fish_free(
                        "ठीक है।",
                        "b080019dc38545f39def724726386d30",
                        "s3-pro-free",
                        0.7,
                        self.work / "plan_fail.wav",
                        sleep_fn=lambda _: self.fail("Should not sleep on 402"),
                    )
        self.assertEqual(seen_402, [voice.FISH_TTS_URL])

        # 4) Failed fish_free line is recorded in render_report.json and never falls back to Kalpa
        kalpa_called = False

        def fake_kalpa_never(*args, **kwargs):
            nonlocal kalpa_called
            kalpa_called = True

        fail_spec = voice.DirectedLineSpec(
            id="fish_all_fail",
            voice="b080019dc38545f39def724726386d30",
            beats=["ठीक है।"],
            engine="B",
        )
        fail_dir = self.work / "fail_report_dir"
        with mock.patch.dict(os.environ, {"FISH_AUDIO_API_KEY": "test-key"}):
            with mock.patch.object(urllib.request, "urlopen", side_effect=lambda req, timeout=90: (_ for _ in ()).throw(_http_err(req, 503, b"down"))):
                with mock.patch.object(time, "sleep", return_value=None):
                    with self.assertRaises(RuntimeError):
                        voice.run_directed_specs([fail_spec], fail_dir, kalpa_synth_fn=fake_kalpa_never)
        self.assertFalse(kalpa_called)
        fail_report = json.loads((fail_dir / "render_report.json").read_text(encoding="utf-8"))
        self.assertEqual(fail_report["counts"]["failed"], 1)
        self.assertEqual(fail_report["lines"][0]["status"], "failed")
        self.assertEqual(fail_report["lines"][0]["attempts"], 5)
        self.assertEqual(fail_report["lines"][0]["model"], "s2.1-pro-free")
        self.assertIsNotNone(fail_report["lines"][0]["error"])


if __name__ == "__main__":
    unittest.main()
