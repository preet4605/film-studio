#!/usr/bin/env python3
"""Asset library index: search / add / list / sheet.  Index: <skill>/assets/INDEX.json"""
import argparse, json, os, sys, shutil, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IDX = os.path.join(ROOT, 'assets', 'INDEX.json')

def load():
    if not os.path.exists(IDX): return {"version": 1, "assets": []}
    with open(IDX) as f: return json.load(f)

def save(d):
    os.makedirs(os.path.dirname(IDX), exist_ok=True)
    d["assets"].sort(key=lambda a: (a["type"], a["name"]))
    with open(IDX, 'w') as f: json.dump(d, f, ensure_ascii=False, indent=1)

def score(a, words):
    hay = ' '.join([a.get('name', ''), a.get('type', ''), a.get('from', ''), a.get('notes', ''), ' '.join(a.get('tags', [])), ' '.join(a.get('variants', []))]).lower()
    return sum(1 for w in words if w in hay)

def main():
    ap = argparse.ArgumentParser(); sub = ap.add_subparsers(dest='cmd', required=True)
    s = sub.add_parser('search'); s.add_argument('query'); s.add_argument('--type'); s.add_argument('-n', type=int, default=15)
    l = sub.add_parser('list'); l.add_argument('--type')
    a = sub.add_parser('add')
    for k in ('type', 'name', 'from', 'path'): a.add_argument('--' + k, required=True)
    a.add_argument('--tags', default=''); a.add_argument('--thumb'); a.add_argument('--variants', default=''); a.add_argument('--notes', default='')
    a.add_argument('--copy', action='store_true', help='copy path (and thumb) into assets/<type>/<name>/')
    sub.add_parser('sheet')
    o = ap.parse_args(); d = load()
    if o.cmd in ('search', 'list'):
        rows = d['assets']
        if o.type: rows = [r for r in rows if r['type'] == o.type]
        if o.cmd == 'search':
            words = [w for w in o.query.lower().replace(',', ' ').split() if w]
            rows = sorted([r for r in rows if score(r, words)], key=lambda r: -score(r, words))[:o.n]
        for r in rows:
            print(f"{r['type']:10} {r['name']:28} from={r.get('from','')}  tags={','.join(r.get('tags', []))}  {r.get('path','')}")
        if not rows: print('no match: build it, then add it back')
    elif o.cmd == 'add':
        e = {"name": o.name, "type": o.type, "tags": [t.strip() for t in o.tags.split(',') if t.strip()], "from": getattr(o, 'from'),
             "path": o.path, "thumb": o.thumb or "", "variants": [v.strip() for v in o.variants.split(',') if v.strip()], "notes": o.notes}
        if o.copy:
            dst = os.path.join(ROOT, 'assets', o.type, o.name); os.makedirs(dst, exist_ok=True)
            for key in ('path', 'thumb'):
                if e[key] and os.path.exists(e[key]):
                    tgt = os.path.join(dst, os.path.basename(e[key]))
                    (shutil.copytree if os.path.isdir(e[key]) else shutil.copy2)(e[key], tgt)
                    e[key] = os.path.relpath(tgt, ROOT)
        d['assets'] = [x for x in d['assets'] if not (x['name'] == o.name and x['type'] == o.type)] + [e]
        save(d); print('added', o.type, o.name, '->', len(d['assets']), 'assets')
    elif o.cmd == 'sheet':
        thumbs = [os.path.join(ROOT, r['thumb']) if not os.path.isabs(r['thumb']) else r['thumb'] for r in d['assets'] if r.get('thumb')]
        thumbs = [t for t in thumbs if os.path.exists(t)]
        if not thumbs: print('no thumbs'); return
        out = os.path.join(ROOT, 'assets', 'CONTACT.png'); cols = 6
        inputs = sum([['-i', t] for t in thumbs], [])
        n = len(thumbs); rows = (n + cols - 1) // cols
        fil = ''.join(f'[{i}:v]scale=180:320:force_original_aspect_ratio=decrease,pad=180:320:(ow-iw)/2:(oh-ih)/2[v{i}];' for i in range(n))
        lay = '|'.join(f'{(i % cols) * 180}_{(i // cols) * 320}' for i in range(n))
        fil += ''.join(f'[v{i}]' for i in range(n)) + f'xstack=inputs={n}:layout={lay}:fill=black' if n > 1 else '[v0]copy'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *inputs, '-filter_complex', fil, '-frames:v', '1', out], check=True)
        print(out)

if __name__ == '__main__': main()
