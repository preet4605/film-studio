// Character: dulhan - railway-crossing bride with backward feet (remaster DgKldzYM1UA). Units in metres: ppm = pixels per metre, y = ground.
// o: { view: 'front'|'side'|'back', t, wind, eyes, rim, rimA, lit, backGlow, float, turn, veilLift, dupatta }
import { dulhan as dulhanDraw, backwardFeet } from '../../scene/remaster-railway-dulhan/chars.mjs';
export { backwardFeet };
export const META = { name: 'dulhan', type: 'character', from: 'remaster-railway-dulhan', role: 'ghost bride (chudail, backward feet)', light: 'night', tags: ['ghost','bride','dulhan','chudail','backward feet','red','veil','night'] };
export function draw(ctx, x, y, ppm = 900, o = {}) { dulhanDraw(ctx, x, y, ppm, { t: 1, ...o }); }
export function preview(ctx) { draw(ctx, 540, 1500, 800, { lit: 0.6 }); backwardFeet(ctx, 540, 1820, 900, 1, { lit: 0.7 }); }
