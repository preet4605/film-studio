// Film runner: shots anchored to script lines, post stack, captions.
import { W, H, clamp, smooth, noise1, vignette, grain, drawCaption, chroma, wash } from './core.mjs';

export function makeFilm(timeline, spec) {
  const lineStart = Object.fromEntries(timeline.lines.map((l) => [l.id, l.start_s]));
  const lineEnd = Object.fromEntries(timeline.lines.map((l) => [l.id, l.end_s]));
  const cues = timeline.cues || [];
  const at = (a) => {
    if (typeof a === 'number') return a;
    const m = /^([a-z0-9]+)(?:([+-])([\d.]+))?(?:@end)?$/.exec(a.replace('@end', ''));
    let base = a.includes('@end') ? lineEnd[m[1]] : lineStart[m[1]];
    if (base === undefined) { const c = cues.find((c) => `${c.name}${c.kind}${c.index}` === m[1]); base = c ? c.t_s : 0; }
    if (m[2]) base += (m[2] === '+' ? 1 : -1) * parseFloat(m[3]);
    return base;
  };
  const duration = spec.duration ? at(spec.duration) : timeline.duration_s;
  const shots = spec.shots.map((s) => ({ ...s, t0: s.start === 0 ? 0 : at(s.start) - (s.lead ?? 0.12) }));
  shots.sort((a, b) => a.t0 - b.t0);
  shots.forEach((s, i) => { s.t1 = i < shots.length - 1 ? shots[i + 1].t0 : duration; });
  const hits = (spec.hits || []).map((h) => ({ ...h, t: at(h.at) }));

  function hitEnv(t, kind) {
    let v = 0;
    for (const h of hits) {
      if (kind && h.kind !== kind) continue;
      const d = t - h.t;
      if (d >= 0 && d < (h.len || 0.6)) v = Math.max(v, (h.amt || 1) * Math.pow(1 - d / (h.len || 0.6), 2));
    }
    return v;
  }

  function draw(ctx, t, canvas) {
    const shot = shots.find((s) => t >= s.t0 && t < s.t1) || shots[shots.length - 1];
    const lt = t - shot.t0, p = clamp(lt / (shot.t1 - shot.t0));
    const hit = hitEnv(t);
    globalThis.__life = { t, hit: spec.noLifeHit ? 0 : hit };
    const env = { t, lt, p, dur: shot.t1 - shot.t0, hit, at, cue: (n) => at(n), lineStart, lineEnd };
    // camera shake on hits + breathing drift
    env.shakeX = (noise1(t * 22, 5) * 16) * hit + noise1(t * 0.6, 9) * 3;
    env.shakeY = (noise1(t * 22, 6) * 16) * hit + noise1(t * 0.5, 10) * 3;
    globalThis.__lamps = []; globalThis.__keeps = [];
    ctx.save();
    shot.draw(ctx, env);
    ctx.restore();
    // post
    if (shot.grade) wash(ctx, shot.grade[0], shot.grade[1], shot.grade[2] || 'soft-light');
    if (spec.post) spec.post(ctx, env, shot, canvas); // opt-in per film (e.g. motivated night lighting)
    if (hit > 0.05 && canvas) chroma(ctx, canvas, 10 * hit);
    if (hit > 0.05) { ctx.save(); ctx.globalAlpha = 0.22 * hit; ctx.fillStyle = shot.flash || '#e8f0ff'; ctx.globalCompositeOperation = 'screen'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    vignette(ctx, shot.vig ?? 0.78);
    grain(ctx, t, spec.grain ?? 0.045, spec.grainFine ?? true);
    // captions
    const cap = timeline.captions.find((c) => t >= c.start_s - 0.05 && t < c.end_s + 0.12);
    if (cap && !process.env.NOCAP && !(spec.noCaptions || []).some(([a, b]) => t >= at(a) && t < at(b))) {
      const fadeIn = smooth((t - cap.start_s + 0.05) / 0.08);
      drawCaption(ctx, cap.text, (spec.keywords || {})[cap.line_id] || [], { y: shot.capY || spec.capY || 1260, alpha: fadeIn });
    }
    // global fades
    const fin = spec.fadeIn ?? 0.25;
    if (t < fin) { ctx.fillStyle = `rgba(0,0,0,${1 - t / fin})`; ctx.fillRect(0, 0, W, H); }
    if (spec.fadeOut && t > duration - 0.6) { ctx.fillStyle = `rgba(0,0,0,${smooth((t - (duration - 0.6)) / 0.6)})`; ctx.fillRect(0, 0, W, H); }
  }
  return { draw, duration, shots, at, hits };
}
