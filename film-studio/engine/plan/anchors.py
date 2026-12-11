"""Time anchors for plan files. An anchor is an expression of terms joined by + and -:
  a number (1.5), a named time from plan.anchors (SNAP), or a line point: <line>.start, <line>.end, <line>.wN (start of word N, from 0).
Examples: "n6.w0+0.45", "n12.end+0.8", "RISE+1.0", "n8.end-n8.start" (a length). Line and word times come from the heard voice."""
import re

TERM = re.compile(r'\s*([+-]?)\s*([^+\-\s]+)')


class Anchors:
    def __init__(self, timeline, named=None):
        self.L = {l['id']: l for l in timeline['lines']}
        self.W = {}
        for w in timeline['words']: self.W.setdefault(w['line_id'], []).append(w['start_s'])
        self.T = dict(named or {})

    def term(self, s):
        try: return float(s)
        except ValueError: pass
        if s in self.T: return self.T[s]
        m = re.fullmatch(r'([A-Za-z0-9_]+)\.(start|end|w(\d+))', s)
        if not m or m.group(1) not in self.L: raise KeyError(f'unknown anchor term "{s}"')
        if m.group(2) == 'start': return self.L[m.group(1)]['start_s']
        if m.group(2) == 'end': return self.L[m.group(1)]['end_s']
        ws = self.W[m.group(1)]; return ws[max(0, min(int(m.group(3)), len(ws) - 1))]

    def __call__(self, e):
        if isinstance(e, (int, float)): return float(e)
        e = str(e).strip(); pos = 0; total = 0.0
        for m in TERM.finditer(e):
            if m.start() != pos: raise ValueError(f'bad anchor "{e}"')
            pos = m.end(); v = self.term(m.group(2)); total += -v if m.group(1) == '-' else v
        if pos != len(e) or not e: raise ValueError(f'bad anchor "{e}"')
        return round(total, 4)

    def resolve_named(self, spec):
        """spec: {name: expr} in dependency order; returns the full name->seconds map"""
        for k, v in spec.items(): self.T[k] = self(v)
        return dict(self.T)
