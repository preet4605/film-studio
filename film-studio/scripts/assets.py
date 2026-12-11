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
    sub.add_parser('sheet').add_argument('--type')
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
    elif o.cmd == 'sheet':  # one labelled contact sheet per type in assets/sheets/<type>.jpg, plus assets/CONTACT.png (first tile of each type)
        from PIL import Image, ImageDraw, ImageFont
        try: f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
        except Exception: f = ImageFont.load_default()
        os.makedirs(os.path.join(ROOT, 'assets', 'sheets'), exist_ok=True); by = {}
        for r in d['assets']: by.setdefault(r['type'], []).append(r)
        cols, tw, th = 8, 180, 320
        for typ, rows in by.items():
            if o.type and typ != o.type: continue
            im = Image.new('RGB', (cols * tw, ((len(rows) + cols - 1) // cols) * (th + 22) + 40), '#0b0e16'); g = ImageDraw.Draw(im)
            g.text((10, 10), f'{typ}: {len(rows)}', font=f, fill='#ffc93c')
            for i, r in enumerate(rows):
                x, y = (i % cols) * tw, 40 + (i // cols) * (th + 22); t = os.path.join(ROOT, r.get('thumb') or '')
                if r.get('thumb') and os.path.exists(t):
                    tim = Image.open(t).convert('RGB'); tim.thumbnail((tw, th)); im.paste(tim, (x + (tw - tim.width) // 2, y))
                else: g.rectangle([x + 4, y + 4, x + tw - 4, y + th - 4], outline='#ff4040'); g.text((x + 10, y + 150), 'NO THUMB', font=f, fill='#ff4040')
                g.text((x + 4, y + th + 3), r['name'][:26], font=f, fill='white')
            out = os.path.join(ROOT, 'assets', 'sheets', f'{typ}.jpg'); im.save(out, quality=82); print(out, len(rows))
        firsts = [r for typ, rows in by.items() for r in rows[:6]]
        im = Image.new('RGB', (cols * tw, ((len(firsts) + cols - 1) // cols) * (th + 22)), '#0b0e16'); g = ImageDraw.Draw(im)
        for i, r in enumerate(firsts):
            x, y = (i % cols) * tw, (i // cols) * (th + 22); t = os.path.join(ROOT, r.get('thumb') or '')
            if os.path.exists(t): tim = Image.open(t).convert('RGB'); tim.thumbnail((tw, th)); im.paste(tim, (x, y))
            g.text((x + 4, y + th + 3), f"{r['type']}: {r['name']}"[:28], font=f, fill='white')
        im.save(os.path.join(ROOT, 'assets', 'CONTACT.png')); print('CONTACT.png overview', len(firsts))

if __name__ == '__main__': main()
