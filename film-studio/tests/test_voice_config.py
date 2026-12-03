#!/usr/bin/env python3
"""Unit tests for voice.py lazy edge_tts import, tts.env loading, and voice spec parsing."""

from __future__ import annotations

import asyncio
import contextlib
import importlib.util
import io
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

VOICE_PY = Path(__file__).resolve().parent.parent / "scripts" / "voice.py"


def load_voice_module():
    spec = importlib.util.spec_from_file_location("film_studio_voice", VOICE_PY)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


class TestVoiceConfig(unittest.TestCase):
    def setUp(self):
        self.tmpdir = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmpdir.cleanup)
        self.fake_home = Path(self.tmpdir.name)
        env_dir = self.fake_home / ".config" / "code-video-studio"
        env_dir.mkdir(parents=True, exist_ok=True)
        self.tts_env = env_dir / "tts.env"
        self.tts_env.write_text(
            "\n"
            "# Comment line should be ignored\n"
            'KALPA_API_KEY="fake123"\n'
            "KALPA_VOICE_ID_HI=abc\n"
            "KALPA_VOICE_ID_EN='en_voice_1'\n",
            encoding="utf-8",
        )

    def test_imports_without_edge_tts_and_prints_nothing(self):
        out = io.StringIO()
        err = io.StringIO()
        with mock.patch.dict(sys.modules, {"edge_tts": None}):
            with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
                mod = load_voice_module()
        self.assertTrue(hasattr(mod, "parse_voice_specs"))
        self.assertTrue(hasattr(mod, "load_tts_env"))
        self.assertEqual(out.getvalue(), "")
        self.assertEqual(err.getvalue(), "")

    def test_load_tts_env_fills_missing_without_overriding_and_silent(self):
        clean_env = {
            k: v
            for k, v in os.environ.items()
            if k not in ("KALPA_API_KEY", "KALPA_VOICE_ID_HI", "KALPA_VOICE_ID_EN")
        }
        clean_env["HOME"] = str(self.fake_home)
        clean_env["KALPA_VOICE_ID_HI"] = "keep_existing"

        out = io.StringIO()
        err = io.StringIO()
        with mock.patch.dict(sys.modules, {"edge_tts": None}):
            mod = load_voice_module()
        with mock.patch.dict(os.environ, clean_env, clear=True):
            with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
                mod.load_tts_env()
                self.assertEqual(os.environ.get("KALPA_API_KEY"), "fake123")
                self.assertEqual(os.environ.get("KALPA_VOICE_ID_HI"), "keep_existing")
                self.assertEqual(os.environ.get("KALPA_VOICE_ID_EN"), "en_voice_1")
        self.assertEqual(out.getvalue(), "")
        self.assertEqual(err.getvalue(), "")
        self.assertNotIn("fake123", out.getvalue() + err.getvalue())
        self.assertNotIn("abc", out.getvalue() + err.getvalue())

    def test_kalpa_shorthand_and_parse_voice_specs(self):
        clean_env = {
            k: v
            for k, v in os.environ.items()
            if k not in ("KALPA_API_KEY", "KALPA_VOICE_ID_HI", "KALPA_VOICE_ID_EN")
        }
        clean_env["HOME"] = str(self.fake_home)

        out = io.StringIO()
        err = io.StringIO()
        with mock.patch.dict(sys.modules, {"edge_tts": None}):
            mod = load_voice_module()
        with mock.patch.dict(os.environ, clean_env, clear=True):
            with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
                mod.load_tts_env()
                vmap = mod.parse_voice_specs([
                    "N=kalpa:HI",
                    "W=kalpa:HI:whisper",
                    "E=kalpa:EN:+5%:-2Hz",
                    "A=hi-IN-SwaraNeural:+6%:-2Hz",
                ])
        self.assertEqual(vmap["N"]["provider"], "kalpa")
        self.assertEqual(vmap["N"]["voice"], "abc")
        self.assertFalse(vmap["N"]["whisper"])

        self.assertEqual(vmap["W"]["provider"], "kalpa")
        self.assertEqual(vmap["W"]["voice"], "abc")
        self.assertTrue(vmap["W"]["whisper"])

        self.assertEqual(vmap["E"]["provider"], "kalpa")
        self.assertEqual(vmap["E"]["voice"], "en_voice_1")
        self.assertEqual(vmap["E"]["rate"], "+5%")
        self.assertEqual(vmap["E"]["pitch"], "-2Hz")

        self.assertEqual(vmap["A"]["provider"], "edge")
        self.assertEqual(vmap["A"]["voice"], "hi-IN-SwaraNeural")
        self.assertEqual(out.getvalue(), "")
        self.assertEqual(err.getvalue(), "")

    def test_edge_voice_raises_clear_error_when_edge_tts_missing(self):
        with mock.patch.dict(sys.modules, {"edge_tts": None}):
            mod = load_voice_module()
            cfg = mod.parse_voice_specs(["N=hi-IN-MadhurNeural:+9%:-4Hz"])["N"]
            with tempfile.TemporaryDirectory() as tmpdir:
                p = Path(tmpdir)
                with self.assertRaises(RuntimeError) as ctx:
                    asyncio.run(
                        mod.synth_line("h1", "नमस्ते", cfg, p / "a.mp3", p / "w.json")
                    )
            self.assertIn("edge-tts not installed: pip install edge-tts", str(ctx.exception))


if __name__ == "__main__":
    unittest.main()
