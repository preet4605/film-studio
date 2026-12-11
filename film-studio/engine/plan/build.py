#!/usr/bin/env python3
"""One command from plan.json to a finished reel: timeline from the heard voice -> spec (every "@anchor" resolved) -> picture
(library shot pack) -> sound (library sfx) -> master -> mux -> cover -> contact sheet + beat frames -> ship.json for the gate.
Anchors: any string that starts with "@" is a time expression (see anchors.py): "@n6.w0+0.45", "@SNAP-0.9", "@END".
usage: build.py <plan.json> [--skip picture,sound,cover,review] [--workers 4]"""
import json, os, re, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from anchors import Anchors

STAGES = {}


def run(name, cmd, **kw):
    t0 = time.time(); print(f'== {name}: {" ".join(map(str, cmd))[:160]}', flush=True)
    subprocess.run(cmd, check=True, **kw); STAGES[name] = round(time.time() - t0, 1)


def resolve(x, A):
    if isinstance(x, str) and x.startswith('@'): return A(x[1:])
    if isinstance(x, list): return [resolve(v, A) for v in x]
    if isinstance(x, dict): return {k: resolve(v, A) for k, v in x.items()}
    return x


def main():
    plan_path = os.path.abspath(sys.argv[1]); skip = set(); workers = '4'
    if '--skip' in sys.argv: skip = set(sys.argv[sys.argv.index('--skip') + 1].split(','))
    if '--workers' in sys.argv: workers = sys.argv[sys.argv.index('--workers') + 1]
    plan = json.load(open(plan_path, encoding='utf-8')); base = os.path.dirname(plan_path)
    P = lambda p: p if os.path.isabs(p) else os.path.normpath(os.path.join(base, p))
    build = P(plan.get('build_dir', 'build')); os.makedirs(build, exist_ok=True)
    out_dir = P(plan.get('out_dir', build)); os.makedirs(out_dir, exist_ok=True)
    T0 = time.time()

    run('timeline', [sys.executable, os.path.join(HERE, 'timeline.py'), plan_path])
    tl = json.load(open(os.path.join(build, 'timeline.json'))); T = json.load(open(os.path.join(build, 'times.json')))
    A = Anchors(tl, T)

    # ---------- spec: the picture and sound sections with every time resolved ----------
    pic = resolve(plan['picture'], A); snd = resolve(plan.get('sound', {}), A)
    for m in snd.get('music', []): m['file'] = P(m['file'])
    shots = []
    for s in pic['shots']:
        st = s['start']; t0 = 0.0 if st == 0 else st - s.get('lead', 0.12)
        shots.append({'id': s['id'], 't0': round(t0, 4), 'light': s['light'], 'override': s.get('override', {})})
    spec = {'shotpack': pic['shotpack'], 'params': pic.get('params', {}), 'times': T, 'duration': tl['duration_s'], 'fps': plan.get('fps', 30),
            'shots': shots, 'hits': pic.get('hits', []), 'no_captions': pic.get('no_captions', []), 'keywords': pic.get('keywords', {}),
            'cap_y': pic.get('cap_y', 1260), 'fade_in': pic.get('fade_in', 0.25), 'fade_out': pic.get('fade_out', False),
            'voice_file': P(plan['voice']['file']), 'sound': snd}
    json.dump(spec, open(os.path.join(build, 'spec.json'), 'w'), ensure_ascii=False, indent=1)
    # script.txt for the gate: id | speaker | delivery marks | text (marks are the script's own direction, e.g. "(low, slow)")
    with open(os.path.join(build, 'script.txt'), 'w', encoding='utf-8') as f:
        f.write(f"# {plan['slug']}: written by engine/plan/build.py from {os.path.basename(plan_path)}\n")
        for l in plan['lines']: f.write(f"{l['id']} | {l.get('speaker', 'N')} | {('(' + l['delivery'] + ')') if l.get('delivery') else '-'} | {l['text']}\n")

    slug = plan['slug']; video = os.path.join(out_dir, f'{slug}.mp4'); pic_mp4 = os.path.join(build, 'picture.mp4')
    node = os.environ.get('NODE', 'node'); env = dict(os.environ, NODE_PATH=os.environ.get('NODE_PATH', '/root/work/node_modules'))
    if 'picture' not in skip: run('picture', [node, os.path.join(HERE, 'render.mjs'), build, '--workers', workers], env=env)
    if 'sound' not in skip:
        run('sound', [sys.executable, os.path.join(HERE, 'sound.py'), build])
        M = plan.get('master', {})
        run('master', [sys.executable, os.path.join(HERE, 'master.py'), os.path.join(build, 'mix_raw.wav'), os.path.join(build, 'mix_m.wav'), str(M.get('lufs', -17)), str(M.get('tp', -1.5))])
    fresh = os.path.exists(video) and all(os.path.getmtime(video) > os.path.getmtime(f) for f in (pic_mp4, os.path.join(build, 'mix_m.wav')) if os.path.exists(f))
    if os.path.exists(pic_mp4) and os.path.exists(os.path.join(build, 'mix_m.wav')) and not fresh:  # x264 output differs run to run: don't re-mux an unchanged film (the hosted copy must match)
        # delivery: the per-shot files are crf 17 for re-cutting; film grain can push them past 8 Mbps (Boring 135 MB, Naai 97 MB),
        # too big for GitHub hosting (100 MB cap) and slow for Instagram's fetch, so cap the final video at 8 Mbps when needed
        mbps = os.path.getsize(pic_mp4) * 8 / 1e6 / max(1.0, tl['duration_s'])
        vc = ['-c:v', 'copy'] if mbps <= 8.5 else ['-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '8M', '-bufsize', '16M', '-pix_fmt', 'yuv420p']
        run('mux', ['ffmpeg', '-v', 'error', '-y', '-i', pic_mp4, '-i', os.path.join(build, 'mix_m.wav'), '-map', '0:v', '-map', '1:a', *vc, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', video])

    if 'cover' not in skip and plan.get('cover'):
        C = resolve(plan['cover'], A); frame = os.path.join(build, 'cover_frame.png'); cover = os.path.join(out_dir, f'{slug}-cover.jpg')
        run('cover', [node, os.path.join(HERE, 'render.mjs'), build, '--stills', f"{C['at']:.3f}", '--sheet', os.path.join(build, 'cover_sheet.png'), '--full', frame], env=dict(env, NOCAP='1'))
        run('cover-text', [node, os.path.join(HERE, 'cover.mjs'), frame, cover.replace('.jpg', '.png'), str(C['y'])] + C['lines'], env=env)
        run('cover-jpg', ['ffmpeg', '-v', 'error', '-y', '-i', cover.replace('.jpg', '.png'), '-q:v', '3', cover])
    if 'review' not in skip:  # contact sheet: the middle of every shot; beat frames: every line start and every hit
        ts = sorted(set(round((a['t0'] + b['t0']) / 2, 2) for a, b in zip(sorted(shots, key=lambda s: s['t0']), sorted(shots, key=lambda s: s['t0'])[1:] + [{'t0': tl['duration_s']}])))
        run('sheet', [node, os.path.join(HERE, 'render.mjs'), build, '--stills', ','.join(map(str, ts)), '--sheet', os.path.join(build, 'sheet.png'), '--cols', '7'], env=env)
        beats = sorted(set([round(l['start_s'] + 0.3, 2) for l in tl['lines']] + [round(h['at'] + 0.05, 2) for h in spec['hits']]))
        run('beats', [node, os.path.join(HERE, 'render.mjs'), build, '--stills', ','.join(map(str, beats)), '--sheet', os.path.join(build, 'beats.png'), '--cols', '8'], env=env)

    # ---------- ship.json for tools/ship_gate.sh ----------
    if plan.get('ship'):
        sh = resolve(plan['ship'], A); rg = []
        for k, v in sh.pop('reel_gate').items():
            if v is True: rg.append(f'--{k}')
            elif isinstance(v, list) and v and isinstance(v[0], list): rg += [f'--{k}', ','.join(f'{a:.2f}-{b:.2f}' for a, b in v)]
            elif isinstance(v, list): rg += sum([[f'--{k}', x] for x in v], [])
            else: rg += [f'--{k}', str(v)]
        cover = os.path.join(out_dir, f'{slug}-cover.jpg')
        ship = {'slug': sh.get('variety_slug', slug), 'kind': plan.get('kind', 'original'), 'light': plan['light'], 'video': video,
                'script': os.path.join(build, 'script.txt'), 'timeline': os.path.join(build, 'timeline.json'), 'src_dir': base,
                'reel_gate': rg + ['--hit-windows', ','.join(f"{h['at']:.2f}-{h['at'] + h['len']:.2f}" for h in spec['hits'])] * bool(spec['hits']) + ['--voice', spec['voice_file'], '--sfx', os.path.join(build, 'sfx.wav'), '--cover', cover, '--cover-t', f"{resolve(plan['cover'], A)['at']:.2f}"],
                'cover': cover, 'cover_t': resolve(plan['cover'], A)['at'], 'voice_stem': spec['voice_file'], 'review': [os.path.join(build, 'sheet.png'), os.path.join(build, 'beats.png')], **sh}
        json.dump(ship, open(os.path.join(build, 'ship.json'), 'w'), ensure_ascii=False, indent=1)
    STAGES['total'] = round(time.time() - T0, 1)
    json.dump(STAGES, open(os.path.join(build, 'build_times.json'), 'w'), indent=1)
    print('built', video, STAGES)


if __name__ == '__main__': main()
