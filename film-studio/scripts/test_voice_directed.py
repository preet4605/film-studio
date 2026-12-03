#!/usr/bin/env python3
"""Unit tests for Kalpa TTS voice-actor direction in voice.py (no network / no API key)."""

from __future__ import annotations

import contextlib
import inspect
import io
import json
import math
import os
import struct
import subprocess
import sys
import tempfile
import unittest
import urllib.request
import wave
from pathlib import Path
from unittest import mock

SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import voice


def write_sine_wav(path: Path, duration_s: float = 0.25, freq_hz: float = 440.0, sample_rate: int = 24000) -> None:
    """Write a mono 16-bit PCM sine WAV at 24 kHz using stdlib only."""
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
        kid_fb = voice.build_fx_chain(["kid"], has_rubberband=False)
        exh_fb = voice.build_fx_chain(["exhausted"], has_rubberband=False)
        self.assertEqual(kid_fb, "asetrate=24000*1.122462,aresample=24000,atempo=0.890899")
        self.assertTrue(exh_fb.startswith("atempo=0.88,"))
        for fb_chain in (kid_fb, exh_fb):
            proc = subprocess.run(
                [
                    "ffmpeg", "-hide_banner", "-loglevel", "error",
                    "-f", "lavfi", "-i", "sine=f=440:r=24000:d=0.25",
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


if __name__ == "__main__":
    unittest.main()
