// Character: woman-caller - scared woman driver on the phone. From dhund-fm (originals look).
import { drawCharacter, SKIN } from '../../kit/chars.mjs';
export const spec = (o = {}) => ({ ...{ hair: 'open_long', skin: SKIN.light, clothes: '#5a2d4a', eyes: { mode: 'scared', lookY: -0.3, size: 1.12 }, brows: 'worried', mouth: 'frown', blush: false, lightDir: 1, sweat: [[70, -60, 1]] }, ...o });
export const META = { name: 'woman-caller', type: 'character', from: 'dhund-fm', role: "scared woman driver on the phone", light: 'night', tags: ["woman", "driver", "scared", "sweat", "night"] };
export const LOOKS = { neutral: {}, smile: { mouth: 'smile' }, talk: { mouth: 'talk', mouthOpen: 0.5 }, scared: { eyes: { mode: 'scared' }, brows: 'worried', mouth: 'open', mouthOpen: 0.45 }, angry: { brows: 'angry', mouth: 'frown' }, sleep: { eyes: { mode: 'closed' }, mouth: 'neutral' } };
export function draw(ctx, x, y, s = 1, o = {}, opts = {}) { drawCharacter(ctx, spec(o), x, y, s, opts); }
export function preview(ctx) { draw(ctx, 400, 640, 1.65); for (const [i, k] of ['talk', 'scared', 'sleep'].entries()) draw(ctx, 880, 420 + i * 520, 1.05, LOOKS[k], { headOnly: true }); }
