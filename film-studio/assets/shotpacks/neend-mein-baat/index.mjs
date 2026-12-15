// Shot pack: नींद में बात (Dec 15 2026). Two brothers' beds in moonlight, warm flashbacks (Nani, Mummy),
// Mummy's phone recordings with a third voice, the floor-plan map of where it came from each night, the thing behind the pillow.
// Shots S1..S21 in story order; the plan picks, times and lights them. Each shot's light = autoNight options over the defaults.
import spec from './shots.mjs';
import { autoNight } from '../../kit/night.mjs';

export const META = {
  name: 'neend-mein-baat', light: 'night',
  needs: 'timeline lines l01..l45 with l28a/l28b (Mummy laughs) from writing/drafts/2026-12-15-neend-mein-baat-v2.md',
  ids: Array.from({ length: 21 }, (_, i) => `S${i + 1}`),
};

export function shotpack(tl, T, P = {}) {
  const S = spec(tl);
  const shots = {};
  S.shots.forEach((s, i) => {
    const d0 = s.draw, def = S.nightDefaults[i];
    shots[`S${i + 1}`] = { ...s, flash: '#40507a', draw(ctx, env) { d0.call(this, ctx, env); autoNight(ctx, env, { ...def, ...(this.light || {}), scares: P.scares || def.scares }); } };
  });
  return { shots, light: (s, l) => ({ ...l }), post: null, keywords: S.keywords, capY: S.capY };
}
