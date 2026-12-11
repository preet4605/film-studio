// Shot pack: the dry well that keeps names (Kunde ka kuan). Shots S1..S20 in story order; the plan picks, times and lights them.
// Each shot's light is autoNight options ({pow, gain, amb, side, extra, tint, vig}) over the approved v2 defaults.
import spec from './shots.mjs';
import { autoNight } from '../../kit/night.mjs';

export const META = {
  name: 'kunde-well', light: 'night',
  needs: 'timeline lines h1 h2 d1 n1 b1 n2 (e1: the three echoes) n3..n8 d2 n9..n11 c1 n12 with the v2 wording of n1, n3, n6, n7, n8, n11',
  ids: Array.from({ length: 20 }, (_, i) => `S${i + 1}`),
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
