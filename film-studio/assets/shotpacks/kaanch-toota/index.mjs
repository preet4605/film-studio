// Shot pack: काँच टूटा, बला टली (Dec 16 2026, doomsday_penguin, DAY slot ~4 PM). Mummy breaks the glass the bala comes through;
// she comes through glass someone stares at, now your screen. Shots S1..S15, all daylight (dark only inside reflections).
// Day shots carry light {skip:true}.
import spec from './shots.mjs';
import { autoNight } from '../../kit/night.mjs';

export const META = {
  name: 'kaanch-toota', light: 'day',
  needs: 'timeline lines l01..l61 from /channel_private/scripts/2026-12-16-kaanch-toota-bala-tali.md',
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
