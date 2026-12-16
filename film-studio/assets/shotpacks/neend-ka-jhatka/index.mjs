// Shot pack: नींद का झटका (Dec 16 2026, doomsday_penguin, NIGHT 9-10 PM). The jolt as you drop off is your body pulling you
// back before the grey thing inside your mattress slides into your place; Chhotu has never jolted. Shots S1..S13 in story order;
// lights off, moonlight key; each shot's light = the plan's autoNight grade (same lifted grade as neend-mein-baat, Dec 15).
import spec from './shots.mjs';
import { autoNight } from '../../kit/night.mjs';

export const META = {
  name: 'neend-ka-jhatka', light: 'night',
  needs: 'timeline lines l01..l42 from /channel_private/scripts/2026-12-16-neend-ka-jhatka.md',
  ids: Array.from({ length: 13 }, (_, i) => `S${i + 1}`),
};

const DEF = { amb: 0.35, gain: 2.9, pow: 1.05, lutGam: 0.6, lutFloor: 3 };
export function shotpack(tl, T, P = {}) {
  const S = spec(tl);
  const shots = {};
  S.shots.forEach((s, i) => {
    const d0 = s.draw;
    shots[`S${i + 1}`] = { ...s, flash: s.flash || '#40507a', draw(ctx, env) { d0.call(this, ctx, env); autoNight(ctx, env, { ...DEF, ...(this.light || {}), scares: P.scares || [] }); } };
  });
  return { shots, light: (s, l) => ({ ...l }), post: null, keywords: S.keywords, capY: S.capY };
}
