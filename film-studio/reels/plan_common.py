"""Shared helpers for plans built from an assemble_multi script.txt (Dec 15 2026 builds)."""
import re

def read_script(path):
    rows = []
    for ln in open(path, encoding='utf-8'):
        p = [x.strip() for x in ln.split(' | ')]
        if len(p) == 4: rows.append((p[0], p[1], p[3]))
    return rows

def chunks(text, maxw=6):
    """caption chunks: split at , ... । then halve any piece over maxw words"""
    parts = [p for p in re.split(r'(?:(?<=[,।?])|(?<=\.\.\.))\s+', text) if p.strip()]
    out = []
    for p in parts:
        w = p.split()
        while len(w) > maxw:
            k = (len(w) + 1) // 2 if len(w) <= 2 * maxw else maxw
            out.append(' '.join(w[:k])); w = w[k:]
        if w: out.append(' '.join(w))
    assert ' '.join(out).split() == text.split()
    return out

def lines_from(path, scene_of, delivery):
    return [dict(id=i, speaker=s, scene=scene_of(i), text=t, captions=[{'dev': c, 'roman': c} for c in chunks(t)], **({'delivery': delivery[i]} if i in delivery else {}))
            for i, s, t in read_script(path)]
