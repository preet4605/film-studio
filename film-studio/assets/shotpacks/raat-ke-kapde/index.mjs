// Shot pack: रात के कपड़े (Dec 16 2026, doomsday_penguin, DAY slot). A shirt dried on the balcony overnight; something boneless
// sleeps in its folds and you wear it all day: the collar fingers, the lift mirror, the second elbow, the metro, the scissors.
// Shots S1..S16 in story order. Day shots carry light {skip:true}; the two moonlit inserts (S4, S15) take autoNight from the plan.
import spec from './shots.mjs';
import { autoNight } from '../../kit/night.mjs';

export const META = {
  name: 'raat-ke-kapde', light: 'day',
  needs: 'timeline lines l01..l46 from /channel_private/scripts/2026-12-16-raat-ke-kapde.md',
  ids: Array.from({ length: 16 }, (_, i) => `S${i + 1}`),
};

export function shotpack(tl, T, P = {}) {
  const S = spec(tl);
  const shots = {};
  S.shots.forEach((s, i) => {
    const d0 = s.draw;
    shots[`S${i + 1}`] = { ...s, flash: s.flash || '#fff4e0', draw(ctx, env) { d0.call(this, ctx, env); autoNight(ctx, env, { skip: true, ...(this.light || {}), scares: P.scares || [] }); } };
  });
  return { shots, light: (s, l) => ({ ...l }), post: null, keywords: S.keywords, capY: S.capY };
}
