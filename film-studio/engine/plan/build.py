#!/usr/bin/env python3
"""One command from plan.json to a finished reel: timeline from the heard voice -> spec (every "@anchor" resolved) -> picture
(library shot pack) -> sound (library sfx) -> master -> mux -> cover -> contact sheet + beat frames -> ship.json for the gate.
Anchors: any string that starts with "@" is a time expression (see anchors.py): "@n6.w0+0.45", "@SNAP-0.9", "@END".
usage: build.py <plan.json> [--skip timeline,picture,sound,cover,review] [--workers 4] [--draft]
--draft: timeline from the script's planned seconds (lines[].plan_t), for drawing a pack before the voice exists; never ship a draft build"""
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

    # Dec 16: --skip timeline reuses build/timeline.json (e.g. a draft one from timeline.py --draft, so a shot pack can be drawn and
    # checked before the voice exists); --draft writes that planned timeline from each line's plan_t (script seconds)
    if '--draft' in sys.argv: run('timeline', [sys.executable, os.path.join(HERE, 'timeline.py'), plan_path, '--draft'])
    elif not ('timeline' in skip and os.path.exists(os.path.join(build, 'timeline.json'))): run('timeline', [sys.executable, os.path.join(HERE, 'timeline.py'), plan_path])
    tl = json.load(open(os.path.join(build, 'timeline.json'))); T = json.load(open(os.path.join(build, 'times.json')))
    A = Anchors(tl, T)

    # ---------- spec: the picture and sound sections with every time resolved ----------
    pic = resolve(plan['picture'], A); snd = resolve(plan.get('sound', {}), A)
    for m in snd.get('music', []): m['file'] = P(m['file'])
    # Dec 16 (नींद का झटका): the night grade stutters the light in the 0.6 s before each scare (kit/night.mjs flick); earshot heard
    # those stutters as cuts with no sound (11 NO HIT). Each scare gets a quiet electric crackle on the stutter unless the plan
    # says sound.flicker_sfx: false.
    if plan.get('light') == 'night' and snd.get('flicker_sfx', True):
        for sc in pic.get('params', {}).get('scares', []):
            if isinstance(sc, (int, float)) and sc > 0.6:
                ev = snd.setdefault('events', [])
                ev.append({'at': round(sc - 0.6, 3), 'fn': 'tube_buzz', 'args': [0.6], 'rel': -26, 'note': 'light stutter before a scare (auto)'})
                for d in (0.6, 0.45, 0.33, 0.18):
                    ev.append({'at': round(sc - d, 3), 'fn': 'tick', 'rel': -20, 'hp': 1500, 'note': 'stutter tick (auto)'})
    shots = []
    for s in pic['shots']:
        st = s['start']; t0 = 0.0 if st == 0 else st - s.get('lead', 0.12)
        shots.append({'id': s['id'], 't0': round(t0, 4), 'light': s['light'], 'override': s.get('override', {})})
    # Love, Dec 16: "if video is horror then use dark not light" (after the DAY-slot reels came out lit like daytime, luma 130-218,
    # with night scenes drawn bright). Every reel of this skill is horror unless the plan says genre: 'not-horror'. A horror reel
    # is graded dark in every shot whatever its posting slot: the DAY slot changes the story type, never the light. An ungraded
    # shot ({'skip': True}, the old DAY preset) stops the build here, before a render is spent on it.
    horror = plan.get('genre', 'horror') == 'horror'
    if horror:
        if plan.get('light') != 'night': print(f"horror is dark: plan light {plan.get('light')!r} -> 'night' (genre horror)", flush=True); plan['light'] = 'night'
        ungraded = [s['id'] for s in pic['shots'] if isinstance(s.get('light'), dict) and s['light'].get('skip')]
        if ungraded: sys.exit(f"STOP horror is dark: {', '.join(ungraded)} have no grade (light preset skip: True, the old DAY look). Give each a night preset "
                              f"(moonlight/tube/phone/lamp source, lutGam ~0.66-0.8) so it lands at median luma 40-55, max 60 per shot.")
    spec = {'shotpack': pic['shotpack'], 'params': pic.get('params', {}), 'times': T, 'duration': tl['duration_s'], 'fps': plan.get('fps', 30),
            'shots': shots, 'hits': pic.get('hits', []), 'no_captions': pic.get('no_captions', []), 'keywords': pic.get('keywords', {}),
            'cap_y': pic.get('cap_y', 1260), 'fade_in': pic.get('fade_in', 0.25), 'fade_out': pic.get('fade_out', False),
            'voice_file': P(plan['voice']['file']), 'sound': snd,
            'crops': plan.get('crops', {})}  # {shot id: why a lone head/hand or a body cut by the frame is on purpose}; read by render.mjs --chars
    json.dump(spec, open(os.path.join(build, 'spec.json'), 'w'), ensure_ascii=False, indent=1)
    # script.txt for the gate: id | speaker | delivery marks | text (marks are the script's own direction, e.g. "(low, slow)")
    with open(os.path.join(build, 'script.txt'), 'w', encoding='utf-8') as f:
        f.write(f"# {plan['slug']}: written by engine/plan/build.py from {os.path.basename(plan_path)}\n")
        for l in plan['lines']: f.write(f"{l['id']} | {l.get('speaker', 'N')} | {('(' + l['delivery'] + ')') if l.get('delivery') else '-'} | {l['text']}\n")

    slug = plan['slug']; video = os.path.join(out_dir, f'{slug}.mp4'); pic_mp4 = os.path.join(build, 'picture.mp4')
    node = os.environ.get('NODE', 'node'); env = dict(os.environ, NODE_PATH=os.environ.get('NODE_PATH', '/root/work/node_modules'))
    # Dec 16 (Love: "many places characters body is Missing"): the whole-character audit runs before the picture is rendered
    # (it draws 3 frames a shot, ~1 min, so a floating head is fixed before a 10-minute render). It stops the build on any lone
    # head, lone hand, body ending mid-frame or person vanishing mid-shot that the plan's `crops` doesn't declare. Look at
    # chars_sheet.png either way and write characters.md (one line per shot with people); the ship gate wants both.
    if 'chars' not in skip and 'picture' not in skip:
        t0c = time.time(); r = subprocess.run([node, os.path.join(HERE, 'render.mjs'), build, '--chars'], env=env, capture_output=True, text=True); STAGES['chars'] = round(time.time() - t0c, 1)
        print(r.stdout.strip()[-3000:], flush=True)
        if r.returncode: sys.exit('STOP characters not whole: draw them whole (drawCharacter with legs, drawArm, drawSleeper in kit/chars.mjs) or declare '
                                  'the crop in plan crops {Sx: reason}; then look at build/chars_sheet.png. ' + (r.stderr.strip()[-500:] if r.returncode != 1 else ''))
    if 'picture' not in skip: run('picture', [node, os.path.join(HERE, 'render.mjs'), build, '--workers', workers], env=env)
    # Dec 16: night luma check right after the picture, before sound and the 7-minute gate (a grade that missed used to show up
    # only at the very end). Same measure as reel_gate: median pixel of the frame. Prints each night shot's median (mid frame)
    # and their overall median; the gate wants 40-55 overall and in each threat window. Day shots (light source naming
    # day/morning/sun/daylight) and black cards are skipped. Lower a shot's lutGam (0.6-0.7) to lift it, raise it toward 0.92 to darken.
    # Dec 16: frozen-picture check right after the picture, with reel_gate's measure (10 fps, 270x480 grey, mean frame
    # difference < 0.35 = still; max 1 s outside the plan's holds). Two reels lost a 15-minute gate run each to a still
    # shot found only at the end (a clock card, a face under a sheet, a VS card). Give such a shot a breath, a drift or a
    # ticking hand, then re-render only that shot (render.mjs --only Sx).
    if 'picture' not in skip and os.path.exists(pic_mp4):
        import numpy as np
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', pic_mp4, '-vf', 'fps=10,scale=270:480,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
        F = np.frombuffer(raw, np.uint8).reshape(-1, 480, 270).astype(np.int16); d = np.abs(np.diff(F, axis=0)).reshape(len(F) - 1, -1).mean(1)
        H = [(A(str(h[0]).lstrip('@')), A(str(h[1]).lstrip('@'))) for h in (plan.get('ship', {}).get('reel_gate', {}) or {}).get('holds', [])] if isinstance(plan.get('ship', {}).get('reel_gate', {}), dict) else []
        stills, run_ = [], 0
        for i, v in enumerate(d):
            t = (i + 1) / 10; run_ = run_ + 1 if v < 0.35 and not any(a <= t <= b for a, b in H) else 0
            if run_ == 11: stills.append(round(t - 1.1, 1))
        sh = json.load(open(os.path.join(build, 'spec.json')))['shots']
        name = lambda t: [x['id'] for x in sh if x['t0'] <= t][-1]
        print('still check: ' + ('no frozen picture over 1 s' if not stills else 'FROZEN over 1 s at ' + ', '.join(f'{t} s ({name(t)})' for t in stills) + ' -> give those shots motion, then render.mjs --only them'), flush=True)
    # Horror (Dec 16): every shot is checked, day/morning/sun sources included (they used to be skipped, so night scenes inside
    # DAY-slot reels went out at luma 150-197). Ceiling 60 per shot (mid frame), from Neend ka jhatka's shots that read right
    # (26-58); the overall median stays 40-55. Over the ceiling stops the build before sound. plan luma_exempt {Sx: reason} for
    # a deliberate flash (lightning, a phone screen filling the frame).
    if 'picture' not in skip and plan.get('light') == 'night' and os.path.exists(pic_mp4):
        import numpy as np
        sh_ = pic['shots']; starts = [float(x['start']) for x in sh_] + [tl['duration_s']]; meds = []; ex = plan.get('luma_exempt', {})
        for i, x in enumerate(sh_):
            if re.search(r'\b(black)\b' if horror else r'\b(day|daylight|morning|sun|black)\b', str((x.get('light') or {}).get('source', '')).lower()) or x['id'] in ex: continue
            r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{(starts[i] + starts[i + 1]) / 2:.2f}', '-i', pic_mp4, '-frames:v', '1', '-vf', 'scale=270:480,format=gray', '-f', 'rawvideo', '-'], capture_output=True)
            if r.stdout: meds.append((x['id'], float(np.median(np.frombuffer(r.stdout, np.uint8)))))
        if meds:
            m = float(np.median([v for _, v in meds])); off = [f'{i} {v:.0f}' for i, v in meds if not 25 <= v <= 70]
            print(f"night luma check: night shots median {m:.0f} (gate 40-55){' WARN' if not 40 <= m <= 55 else ''}; per shot: " + ', '.join(f'{i} {v:.0f}' for i, v in meds)
                  + (f'; far off (outside 25-70): {", ".join(off)}' if off else ''), flush=True)
            hot = [f'{i} {v:.0f}' for i, v in meds if v > 60]
            if horror and (hot or not 40 <= m <= 55):
                sys.exit(f"STOP horror is dark: {'too bright (over 60): ' + ', '.join(hot) + '; ' if hot else ''}shots median {m:.0f} (need 40-55). Darken those shots' presets, "
                         f"then re-render only them: node engine/plan/render.mjs {build} --only {','.join(h.split()[0] for h in hot) or '<shots>'}, and run build.py again.")
    if 'sound' not in skip:
        run('sound', [sys.executable, os.path.join(HERE, 'sound.py'), build])
        M = plan.get('master', {})
        run('master', [sys.executable, os.path.join(HERE, 'master.py'), os.path.join(build, 'mix_raw.wav'), os.path.join(build, 'mix_m.wav'), str(M.get('lufs', -17)), str(M.get('tp', -1.5))])
    fresh = os.path.exists(video) and all(os.path.getmtime(video) > os.path.getmtime(f) for f in (pic_mp4, os.path.join(build, 'mix_m.wav')) if os.path.exists(f))
    if os.path.exists(pic_mp4) and os.path.exists(os.path.join(build, 'mix_m.wav')) and not fresh:  # x264 output differs run to run: don't re-mux an unchanged film (the hosted copy must match)
        # delivery: per-shot files are already the delivery encode (render.mjs: crf 20, slow, aq-mode 3, capped at 3.5 Mbps, ~35 MB for
        # 90 s; Love, Dec 16: "Make it smaller without sacrificing quality"). Under the cap (+10% slack for VBV): copy, no second
        # generation loss. Over it (shots from an older render): one pass at the same settings. Love, Dec 16: "doesn't feel blurr, pixelated".
        mbps = os.path.getsize(pic_mp4) * 8 / 1e6 / max(1.0, tl['duration_s'])
        cap = min(float(os.environ.get('ENCODE_MBPS', '3.5')), 95 * 8 / max(1.0, tl['duration_s']) - 0.25)
        vc = ['-c:v', 'copy'] if mbps <= cap * 1.1 else ['-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', os.environ.get('ENCODE_CRF', '20'), '-x264-params', 'aq-mode=3',
                                                    '-maxrate', f'{cap:.2f}M', '-bufsize', f'{2 * cap:.2f}M', '-pix_fmt', 'yuv420p']
        run('mux', ['ffmpeg', '-v', 'error', '-y', '-i', pic_mp4, '-i', os.path.join(build, 'mix_m.wav'), '-map', '0:v', '-map', '1:a', *vc, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', video])
        # Dec 16: AAC adds 0.5-1.0 dB of true peak over the master (Jinn: master -1.9, mp4 -0.9 dBTP, earshot "major"). Measure the
        # delivered file; if it is over -1.0 dBTP, master again lower by the overshoot and re-mux the audio onto the same video
        def tp_of(f):
            r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
            m = re.findall(r'Peak:\s+(-?[0-9.]+|-inf) dBFS', r); return float(m[-1]) if m and m[-1] != '-inf' else -99.0
        M = plan.get('master', {}); want = float(M.get('tp', -1.5))
        for _ in range(2):
            got = tp_of(video)
            if got <= -1.05: break
            want -= got + 1.2
            run('master', [sys.executable, os.path.join(HERE, 'master.py'), os.path.join(build, 'mix_raw.wav'), os.path.join(build, 'mix_m.wav'), str(M.get('lufs', -17)), f'{want:.2f}'])
            tmp = video + '.tp.mp4'
            run('mux', ['ffmpeg', '-v', 'error', '-y', '-i', video, '-i', os.path.join(build, 'mix_m.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', tmp])
            os.replace(tmp, video)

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
        # Dec 16: the gate's loudness target follows this plan's own master (it used to default to -17 while the master
        # aimed at -15.8, so every original failed loudness until someone edited ship.json by hand)
        if 'lufs' not in sh['reel_gate'] and plan.get('master', {}).get('lufs') is not None:
            sh['reel_gate']['lufs'] = round(plan['master']['lufs']); sh['reel_gate'].setdefault('lufs-tol', 1)
        for k, v in sh.pop('reel_gate').items():
            if v is True: rg.append(f'--{k}')
            elif v is False or v is None: continue  # Dec 16: 'night': False used to pass '--night False' and reel_gate.py refused it
            elif isinstance(v, list) and v and isinstance(v[0], list): rg += [f'--{k}', ','.join(f'{a:.2f}-{b:.2f}' for a, b in v)]
            elif isinstance(v, list): rg += sum([[f'--{k}', x] for x in v], [])
            else: rg += [f'--{k}', str(v)]
        cover = os.path.join(out_dir, f'{slug}-cover.jpg')
        # Dec 16: listen.md and GATES.md live next to the mp4 in out_dir; relative names used to resolve against the build dir, so the
        # gate said 'no listen log' and reel_gate missed GATES.md even when both were written. Make them absolute here.
        rg = [os.path.join(out_dir, x) if i and rg[i - 1] == '--gates' and not os.path.isabs(x) else x for i, x in enumerate(rg)]
        if sh.get('listen_log') and not os.path.isabs(sh['listen_log']): sh['listen_log'] = os.path.join(out_dir, sh['listen_log'])
        if not horror: sh['reel_gate']['genre'] = plan.get('genre')
        if horror: sh['reel_gate']['night'] = True  # Dec 16: horror is gated as night whatever the slot (the day branch wanted luma >= 110)
        sh.setdefault('genre', 'horror' if horror else plan.get('genre')); sh.setdefault('luma_exempt', plan.get('luma_exempt', {}))
        ship = {'slug': sh.get('variety_slug', slug), 'kind': plan.get('kind', 'original'), 'light': plan['light'], 'video': video,
                'script': os.path.join(build, 'script.txt'), 'timeline': os.path.join(build, 'timeline.json'), 'src_dir': base,
                'reel_gate': rg + ['--hit-windows', ','.join(f"{h['at']:.2f}-{h['at'] + h['len']:.2f}" for h in spec['hits'])] * bool(spec['hits']) + ['--voice', spec['voice_file'], '--sfx', os.path.join(build, 'sfx.wav'), '--cover', cover, '--cover-t', f"{resolve(plan['cover'], A)['at']:.2f}"],
                'cover': cover, 'cover_t': resolve(plan['cover'], A)['at'], 'voice_stem': spec['voice_file'], 'review': [os.path.join(build, 'sheet.png'), os.path.join(build, 'beats.png')], **sh}
        json.dump(ship, open(os.path.join(build, 'ship.json'), 'w'), ensure_ascii=False, indent=1)
    STAGES['total'] = round(time.time() - T0, 1)
    json.dump(STAGES, open(os.path.join(build, 'build_times.json'), 'w'), indent=1)
    print('built', video, STAGES)


if __name__ == '__main__': main()
