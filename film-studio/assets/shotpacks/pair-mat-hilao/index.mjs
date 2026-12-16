// Shot pack: पैर मत हिलाओ (Dec 16 2026, horrorbypreet, DAY slot ~4 PM). Your shaking leg rocks a cradle under the table;
// stop it suddenly and the thing in the jholi wakes. Shots S1..S13 in story order, all daylight (bright room, black only under the table).
// Day shots carry light {skip:true}.
import spec from './shots.mjs';
import { autoNight } from '../../kit/night.mjs';

export const META = {
  name: 'pair-mat-hilao', light: 'day',
  needs: 'timeline lines l01..l44 from /channel_private/scripts/2026-12-16-pair-mat-hilao.md',
  ids: Array.from({ length: 13 }, (_, i) => `S${i + 1}`),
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
