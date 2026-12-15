// Shot pack: जिन्न बनाम चुड़ैल (Dec 15 2026). Dadi's courtyard house in Moradabad during a power cut: the stair to the roof,
// the churel at the roof door (back to you, toes to you), the smoke hand that throws you down, the agarbatti niche.
// Shots S1..S22 in story order; the plan picks, times and lights them. Each shot's light = autoNight options over the defaults.
import spec from './shots.mjs';
import { autoNight } from '../../kit/night.mjs';

export const META = {
  name: 'jinn-banaam-chudail', light: 'night',
  needs: 'timeline lines l01..l42 with l29a/l29b from writing/drafts/2026-12-15-jinn-banaam-chudail-v2.md',
  ids: Array.from({ length: 22 }, (_, i) => `S${i + 1}`),
};

export function shotpack(tl, T, P = {}) {
  const S = spec(tl);
  const shots = {};
  S.shots.forEach((s, i) => {
    const d0 = s.draw, def = S.nightDefaults[i];
    shots[`S${i + 1}`] = { ...s, flash: s.flash || '#40507a', draw(ctx, env) { d0.call(this, ctx, env); autoNight(ctx, env, { ...def, ...(this.light || {}), scares: P.scares || def.scares }); } };
  });
  return { shots, light: (s, l) => ({ ...l }), post: null, keywords: S.keywords, capY: S.capY };
}
