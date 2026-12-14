// Shot pack: Nanaji ka voice note. Shots S1..S27 in story order; the plan picks, times and lights them.
// Each shot's light is autoNight options ({pow, gain, amb, side, extra, tint, vig}) over the approved v2 defaults.
import spec from './shots.mjs';
import { autoNight } from '../../kit/night.mjs';

export const META = {
  name: 'nanaji-voice-note', light: 'night',
  needs: 'timeline lines h1 n1 o1 n2 n3 n4 n5 o2 n6 n7 n8 n9 m1 n10 n11 o3 with v3 wording (n3 has "हँसते हुए" after "ने")',
  ids: Array.from({ length: 27 }, (_, i) => `S${i + 1}`),
};

export function shotpack(tl, T, P = {}) {
  const S = spec(tl, P);
  const shots = {};
  S.shots.forEach((s, i) => {
    const d0 = s.draw, def = S.nightDefaults[i];
    shots[`S${i + 1}`] = { ...s, flash: '#40507a', draw(ctx, env) { d0.call(this, ctx, env); autoNight(ctx, env, { ...def, ...(this.light || {}), scares: P.scares || def.scares }); } };
  });
  return { shots, light: (s, l) => ({ ...l }), post: null, keywords: S.keywords, capY: S.capY };
}
