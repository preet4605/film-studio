#!/usr/bin/env python3
"""Unit tests for scripts/lint_script.py (Devanagari ZWJ safety, raw digits, timing)."""

import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))
import lint_script as ls


class TestLintScript(unittest.TestCase):
    def test_preserves_devanagari_zwj_and_zwnj(self):
        eyelash_ra = "र\u094d\u200dय"
        zwnj_word = "क\u094d\u200cष"
        dirty = f"{eyelash_ra}\u200b — {zwnj_word}\ufeff"
        cleaned = ls.clean_text(dirty)
        self.assertIn("\u200d", cleaned)
        self.assertIn("\u200c", cleaned)
        self.assertNotIn("\u200b", cleaned)
        self.assertNotIn("\ufeff", cleaned)
        self.assertNotIn("\u2014", cleaned)
        self.assertEqual(ls.find_invisible(eyelash_ra), [])
        self.assertEqual(ls.find_invisible(zwnj_word), [])

    def test_strips_non_indic_zwj(self):
        dirty = "hello\u200dworld"
        self.assertTrue(ls.find_invisible(dirty))
        self.assertEqual(ls.clean_text(dirty), "helloworld")

    def test_flags_raw_digits_in_hindi_tts(self):
        bad = "[SCENE hook suspense]\nh1 | N | 0.00 | रात 2 बजे, दादी के घर में ५ नियम मिले।\n"
        res = ls.lint_script(bad)
        self.assertFalse(res["ok"])
        self.assertTrue(any("raw digits" in e for e in res["errors"]))

    def test_counts_devanagari_words_accurately(self):
        line = "रात दो बजे, दादी के घर की दीवार पर मुझे पाँच नियम मिले।"
        self.assertEqual(ls.count_words(line), 13)

    def test_clean_hindi_script_passes(self):
        good = (
            "[SCENE hook suspense]\n"
            "h1 | N | 0.00 | रात दो बजे, दादी के घर की दीवार पर मुझे पाँच नियम मिले।\n"
            "h2 | N | 0.35 | पाँचवाँ नियम पढ़कर मेरे हाथ काँपने लगे।\n"
        )
        res = ls.lint_script(good, target_s=10)
        self.assertTrue(res["ok"])
        self.assertEqual(res["stats"]["words"], 20)

    def test_flags_slop_and_long_cards(self):
        cap = "यह केवल एक कहानी नहीं है। follow for more #a #b #c #d #e #f"
        res = ls.lint_caption(cap)
        self.assertTrue(res["ok"])
        self.assertGreaterEqual(len(res["warnings"]), 3)
        cards = "तीन दस्तक मतलब मत खोलना\nयह कार्ड बहुत ज़्यादा लंबा है पढ़ने के लिए\n"
        cres = ls.lint_cards(cards, max_words=6)
        self.assertEqual(len(cres["warnings"]), 1)


if __name__ == "__main__":
    unittest.main()
