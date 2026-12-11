// Character: chhavi - Chhavi, 12, the girl who is a lie (no shadow). From parchhai-ka-jhooth (originals look, day). fig() adds legs for a full standing figure.
import { drawCharacter } from '../../kit/chars.mjs';
import { chhavi as base, plaits, coat, legs, castShadow } from '../../scene/parchhai-day-town/shots.mjs';
export const spec = base;
export const META = { name: 'chhavi', type: 'character', from: 'parchhai-ka-jhooth', role: "Chhavi, 12, the girl who is a lie (no shadow)", light: 'day', tags: ["girl", "child", "12", "plaits", "school", "day"] };
export const LOOKS = { neutral: {}, smile: { mouth: 'smile' }, talk: { mouth: 'talk', mouthOpen: 0.5 }, scared: { eyes: { mode: 'scared' }, brows: 'worried', mouth: 'open', mouthOpen: 0.45 }, angry: { brows: 'angry', mouth: 'frown' }, sleep: { eyes: { mode: 'closed' }, mouth: 'neutral' } };
export function draw(ctx, x, y, s = 1, o = {}, opts = {}) { plaits(ctx, x, y, s); drawCharacter(ctx, spec(o), x, y, s, opts); }
export function drawStanding(ctx, x, groundY, s = 1, o = {}, legOpts = {}) { legs(ctx, x, groundY, s, legOpts); draw(ctx, x, groundY - 1000 * s, s, o); }
export { castShadow };
export function preview(ctx) { drawStanding(ctx, 400, 1750, 1.25); for (const [i, k] of ['smile', 'scared', 'sleep'].entries()) draw(ctx, 880, 420 + i * 520, 1.0, LOOKS[k], { headOnly: true }); }
