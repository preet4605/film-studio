// Shot pack: night barber shop (Naai ki dukaan). Shots S1..S19 in story order; the plan picks, times and lights them.
// Each shot's light is autoNight options ({pow, gain, amb, side, extra, tint, vig}) over the approved v2 defaults.
import spec from './shots.mjs';
import { autoNight } from '../../kit/night.mjs';

export const META = {
  name: 'naai-barber-shop', light: 'night',
  needs: 'timeline lines h1? d1 n1..n13 c1 with the v2 wording of n2 (khat x3 = words 6-8), n5, n6, c1, n12',
  ids: Array.from({ length: 19 }, (_, i) => `S${i + 1}`),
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
