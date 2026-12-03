#!/usr/bin/env python3
"""
lint_script.py - Deterministic pre-TTS & caption linter for film-studio.

Zero fake creativity scores. Checks only mechanical failures that actually
break Hindi/Hinglish/English Reels before spending TTS or render time:
  1. Raw digits (0-9 / ०-९) inside Devanagari spoken lines (breaks Hindi TTS).
  2. Invisible watermark characters & em-dash/curly-quote AI tells — while
     explicitly preserving U+200C (ZWNJ) and U+200D (ZWJ) inside Indic text.
  3. Real Unicode/Devanagari word counts, hook timing, and runtime estimate.
  4. Caption sentence length (<= 84 chars = 2 lines x 42 chars) and optional
     on-screen card word cap (<= 6 words/card).
  5. Mechanical English + Hindi/Hinglish slop phrases.

Usage:
  python3 scripts/lint_script.py films/<name>/script.txt [--target 50] [--wpm 145] [--json]
  python3 scripts/lint_script.py --caption films/<name>/POSTING.md [--json]
  python3 scripts/lint_script.py --cards cards.txt [--max-words 6] [--json]
  python3 scripts/lint_script.py --fix <file>
"""

import argparse
import json
import re
import sys

INDIC_RE = re.compile(r"[\u0900-\u0D7F]")
DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")
DIGIT_RE = re.compile(r"[0-9\u0966-\u096F]+")
WORD_RE = re.compile(
    r"(?:[\u0900-\u097F][\u0900-\u097F\u200c\u200d]*|[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*)"
)
SENT_SPLIT_RE = re.compile(r"[।.!?]+")
CLAUSE_SPLIT_RE = re.compile(r"[,।.!?—]+")

# Always-junk invisible chars (never valid in normal scripts/captions)
JUNK_INVISIBLE = {
    "\u200b": "U+200B ZERO WIDTH SPACE",
    "\u2060": "U+2060 WORD JOINER",
    "\ufeff": "U+FEFF BOM / ZERO WIDTH NO-BREAK SPACE",
    "\u00ad": "U+00AD SOFT HYPHEN",
    "\u200e": "U+200E LEFT-TO-RIGHT MARK",
    "\u200f": "U+200F RIGHT-TO-LEFT MARK",
    "\u180e": "U+180E MONGOLIAN VOWEL SEPARATOR",
}

# Context-sensitive joiners: VALID when touching Indic chars, junk otherwise
JOINERS = {
    "\u200c": "U+200C ZWNJ",
    "\u200d": "U+200D ZWJ",
}

SLOP_PATTERNS = [
    (re.compile(r"\bstop scrolling\b", re.I), "cliche opener: 'stop scrolling'"),
    (re.compile(r"\bin today'?s video\b", re.I), "preamble: 'in today's video'"),
    (re.compile(r"\bfollow for more\b", re.I), "reflex bait: 'follow for more'"),
    (re.compile(r"\btag someone who\b", re.I), "reflex bait: 'tag someone who'"),
    (re.compile(r"\bdouble tap if\b", re.I), "reflex bait: 'double tap if'"),
    (re.compile(r"\b(?:delve|testament to)\b", re.I), "AI stock word (delve / testament to)"),
    (re.compile(r"\bit'?s not just\b.+\bit'?s\b", re.I), "AI antithesis: 'it's not just X, it's Y'"),
    (re.compile(r"^\s*(?:the result|the catch|the twist|why|how)\?\s*$", re.I), "stacked rhetorical bait question"),
    (re.compile(r"यह केवल .+ नहीं"), "Hindi AI antithesis: 'यह केवल X नहीं'"),
    (re.compile(r"सिर्फ़? .+ ही नहीं.+बल्कि"), "Hindi AI antithesis: 'सिर्फ X ही नहीं, बल्कि'"),
    (re.compile(r"आज के इस वीडियो में"), "Hindi preamble: 'आज के इस वीडियो में'"),
    (re.compile(r"वीडियो को (?:अंत|आख़िर|आखिर) तक देखें"), "Hindi retention bait: 'वीडियो को अंत तक देखें'"),
    (re.compile(r"(?:फॉलो|लाइक) करें और शेयर करें"), "Hindi reflex bait: 'फॉलो/लाइक करें और शेयर करें'"),
]


def count_words(text):
    return len(WORD_RE.findall(text))


def is_indic_adjacent(text, idx):
    left = text[idx - 1] if idx > 0 else ""
    right = text[idx + 1] if idx + 1 < len(text) else ""
    return bool(INDIC_RE.match(left) or INDIC_RE.match(right))


def find_invisible(text):
    hits = []
    for i, ch in enumerate(text):
        if ch in JUNK_INVISIBLE:
            hits.append((i, JUNK_INVISIBLE[ch]))
        elif ch in JOINERS and not is_indic_adjacent(text, i):
            hits.append((i, f"{JOINERS[ch]} (non-Indic)"))
    return hits


def clean_text(text):
    out = []
    for i, ch in enumerate(text):
        if ch in JUNK_INVISIBLE:
            continue
        if ch in JOINERS and not is_indic_adjacent(text, i):
            continue
        if ch == "\u00a0":
            out.append(" ")
        elif ch == "\u2014":  # em dash
            out.append(", ")
        elif ch == "\u2013":  # en dash
            out.append("-")
        elif ch in ("\u201c", "\u201d"):
            out.append('"')
        elif ch in ("\u2018", "\u2019"):
            out.append("'")
        else:
            out.append(ch)
    cleaned = "".join(out)
    cleaned = re.sub(r"\s+,", ",", cleaned)
    cleaned = re.sub(r", ,+", ",", cleaned)
    return cleaned


def parse_script_txt(raw):
    lines = []
    scenes = []
    for lineno, raw_line in enumerate(raw.splitlines(), 1):
        s = raw_line.strip()
        if not s or s.startswith("#"):
            continue
        if s.startswith("[SCENE "):
            scenes.append((lineno, s))
            continue
        if s.startswith("["):
            continue
        parts = [p.strip() for p in s.split("|")]
        if len(parts) < 4:
            lines.append({"lineno": lineno, "malformed": True, "raw": s})
            continue
        line_id, voice, pause_s, text = parts[0], parts[1], parts[2], "|".join(parts[3:]).strip()
        try:
            pause = float(pause_s)
        except ValueError:
            pause = None
        lines.append({
            "lineno": lineno,
            "malformed": False,
            "id": line_id,
            "voice": voice,
            "pause": pause,
            "text": text,
        })
    return scenes, lines


def lint_script(raw, target_s=None, wpm=None, max_hook_s=3.5):
    errors = []
    warnings = []
    scenes, lines = parse_script_txt(raw)

    if not lines:
        errors.append("No spoken lines found (expected 'id | voice | pause | text').")
        return {"ok": False, "errors": errors, "warnings": warnings, "stats": {}}

    spoken_texts = [l["text"] for l in lines if not l["malformed"]]
    has_devanagari = any(DEVANAGARI_RE.search(t) for t in spoken_texts)
    eff_wpm = wpm if wpm is not None else (145.0 if has_devanagari else 165.0)
    wps = eff_wpm / 60.0

    total_words = 0
    total_pause = 0.0
    hook_est_s = 0.0
    hook_first_clause_s = 0.0
    first_line_checked = False

    for item in lines:
        ln = item["lineno"]
        if item["malformed"]:
            errors.append(f"L{ln}: malformed line (expected 4 '|'-separated columns): {item['raw']}")
            continue
        if item["pause"] is None or item["pause"] < 0:
            errors.append(f"L{ln} ({item['id']}): invalid pause value")
            continue

        text = item["text"]
        wc = count_words(text)
        total_words += wc
        total_pause += item["pause"]

        if not first_line_checked:
            first_line_checked = True
            hook_est_s = item["pause"] + (wc / wps)
            first_clause = next((c.strip() for c in CLAUSE_SPLIT_RE.split(text) if c.strip()), text)
            hook_first_clause_s = item["pause"] + (count_words(first_clause) / wps)
            if hook_first_clause_s > max_hook_s:
                warnings.append(
                    f"L{ln} ({item['id']}): first hook clause est {hook_first_clause_s:.1f}s > {max_hook_s:.1f}s"
                )
            if item["pause"] > 0.5:
                warnings.append(
                    f"L{ln} ({item['id']}): opening pause {item['pause']:.2f}s > 0.50s (risks scroll-away)"
                )

        # 1. Raw digits inside Devanagari TTS lines
        if DEVANAGARI_RE.search(text):
            digs = DIGIT_RE.findall(text)
            if digs:
                errors.append(
                    f"L{ln} ({item['id']}): raw digits {digs} in Hindi TTS line — spell as spoken Hindi words"
                )

        # 2. Invisible watermark chars (ZWJ/ZWNJ inside Indic preserved)
        invis = find_invisible(text)
        if invis:
            names = sorted(set(name for _, name in invis))
            errors.append(f"L{ln} ({item['id']}): invisible junk characters: {', '.join(names)}")

        if "\u2014" in text:
            warnings.append(f"L{ln} ({item['id']}): contains em-dash (—); prefer comma or pause")

        # 3. Caption sentence budget (2 lines x 42 chars = 84 chars)
        for sent in SENT_SPLIT_RE.split(text):
            s_clean = sent.strip()
            if len(s_clean) > 84:
                warnings.append(
                    f"L{ln} ({item['id']}): sentence is {len(s_clean)} chars (> 84 char 2-line caption budget)"
                )

        # 4. Mechanical slop phrases
        for pat, label in SLOP_PATTERNS:
            if pat.search(text):
                warnings.append(f"L{ln} ({item['id']}): {label}")

    est_dur_s = total_pause + (total_words / wps)
    if target_s is not None and target_s > 0:
        lo, hi = target_s * 0.80, target_s * 1.15
        if est_dur_s < lo or est_dur_s > hi:
            warnings.append(
                f"Estimated runtime {est_dur_s:.1f}s (@ {eff_wpm:.0f} wpm) outside target {target_s:.0f}s [{lo:.1f}..{hi:.1f}s]"
            )

    stats = {
        "scenes": len(scenes),
        "lines": len([l for l in lines if not l["malformed"]]),
        "words": total_words,
        "wpm": eff_wpm,
        "total_pause_s": round(total_pause, 2),
        "est_duration_s": round(est_dur_s, 1),
        "hook_line_est_s": round(hook_est_s, 1),
        "hook_clause_est_s": round(hook_first_clause_s, 1),
    }
    return {"ok": len(errors) == 0, "errors": errors, "warnings": warnings, "stats": stats}


def lint_caption(raw):
    errors = []
    warnings = []
    invis = find_invisible(raw)
    if invis:
        names = sorted(set(name for _, name in invis))
        errors.append(f"Invisible junk characters in caption/posting kit: {', '.join(names)}")
    if "\u2014" in raw:
        warnings.append("Contains em-dash (—); consider plain punctuation")
    for lineno, line in enumerate(raw.splitlines(), 1):
        for pat, label in SLOP_PATTERNS:
            if pat.search(line):
                warnings.append(f"L{lineno}: {label}")
    tags = re.findall(r"(?<!\w)#[A-Za-z0-9_\u0900-\u097F]+", raw)
    if len(tags) > 5:
        warnings.append(f"Hashtag wall: {len(tags)} hashtags found (prefer 3)")
    return {
        "ok": len(errors) == 0,
        "errors": errors,
        "warnings": warnings,
        "stats": {"words": count_words(raw), "hashtags": len(tags)},
    }


def lint_cards(raw, max_words=6):
    errors = []
    warnings = []
    cards = []
    for lineno, line in enumerate(raw.splitlines(), 1):
        s = line.strip()
        if not s or s.startswith("#"):
            continue
        wc = count_words(s)
        cards.append({"lineno": lineno, "words": wc, "text": s})
        if wc > max_words:
            warnings.append(f"L{lineno}: card has {wc} words (> {max_words}): {s}")
        invis = find_invisible(s)
        if invis:
            errors.append(f"L{lineno}: invisible junk in card")
    return {
        "ok": len(errors) == 0,
        "errors": errors,
        "warnings": warnings,
        "stats": {"cards": len(cards), "max_words_limit": max_words},
    }


def main():
    ap = argparse.ArgumentParser(description="Deterministic pre-TTS & caption linter for film-studio")
    ap.add_argument("file", help="Path to script.txt, POSTING.md (--caption), or cards file (--cards)")
    ap.add_argument("--caption", action="store_true", help="Lint a caption or POSTING.md file")
    ap.add_argument("--cards", action="store_true", help="Lint on-screen text cards (one per line)")
    ap.add_argument("--fix", action="store_true", help="Safely strip junk invisible chars/em-dashes in place (preserves Indic ZWJ/ZWNJ)")
    ap.add_argument("--target", type=float, default=None, help="Target runtime in seconds")
    ap.add_argument("--wpm", type=float, default=None, help="Words per minute (default 145 Hindi / 165 English)")
    ap.add_argument("--max-hook", type=float, default=3.5, help="Max first hook clause duration in seconds")
    ap.add_argument("--max-words", type=int, default=6, help="Max words per on-screen card")
    ap.add_argument("--json", action="store_true", help="Output JSON")
    args = ap.parse_args()

    with open(args.file, "r", encoding="utf-8") as f:
        raw = f.read()

    if args.fix:
        cleaned = clean_text(raw)
        changed = cleaned != raw
        if changed:
            with open(args.file, "w", encoding="utf-8") as f:
                f.write(cleaned)
        raw = cleaned

    if args.caption:
        res = lint_caption(raw)
    elif args.cards:
        res = lint_cards(raw, max_words=args.max_words)
    else:
        res = lint_script(raw, target_s=args.target, wpm=args.wpm, max_hook_s=args.max_hook)

    if args.json:
        print(json.dumps(res, ensure_ascii=False, indent=2))
    else:
        status = "PASS" if res["ok"] else "FAIL"
        print(f"lint_script: {status} | stats={res['stats']}")
        for e in res["errors"]:
            print(f"  ERROR: {e}")
        for w in res["warnings"]:
            print(f"  WARN:  {w}")

    sys.exit(0 if res["ok"] else 1)


if __name__ == "__main__":
    main()
