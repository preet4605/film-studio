// Shot pack: नींबू-मिर्ची (Dec 16 2026, horrorbypreet, DAY slot).
// The society bans the charm; fridge lemons dry; Dadi feeds खट्टी her own tongue. Shots S1..S15 in story order. Day shots carry
// light {skip:true}; the fridge-light memory (S6) and the phone night vision (S10, S11) take autoNight from the plan.
import spec from './shots.mjs';
import { autoNight } from '../../kit/night.mjs';

export const META = {
  name: 'nimbu-mirchi', light: 'day',
  needs: 'timeline lines l01..l61 from /channel_private/scripts/2026-12-16-nimbu-mirchi.md',
  ids: Array.from({ length: 15 }, (_, i) => `S${i + 1}`),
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
