// Character: pump-attendant - petrol pump attendant in a shawl. From dhund-fm (originals look).
import { drawCharacter, SKIN } from '../../kit/chars.mjs';
export const spec = (o = {}) => ({ ...{ hair: 'short', skin: SKIN.brown, type: 'shawl', clothes: '#3a3a44', shawl: '#5a4a3a', eyes: { lids: 0.45 }, mouth: 'neutral', blush: false, lightDir: 1 }, ...o });
export const META = { name: 'pump-attendant', type: 'character', from: 'dhund-fm', role: "petrol pump attendant in a shawl", light: 'night', tags: ["man", "shawl", "winter", "petrol pump", "night"] };
export const LOOKS = { neutral: {}, smile: { mouth: 'smile' }, talk: { mouth: 'talk', mouthOpen: 0.5 }, scared: { eyes: { mode: 'scared' }, brows: 'worried', mouth: 'open', mouthOpen: 0.45 }, angry: { brows: 'angry', mouth: 'frown' }, sleep: { eyes: { mode: 'closed' }, mouth: 'neutral' } };
export function draw(ctx, x, y, s = 1, o = {}, opts = {}) { drawCharacter(ctx, spec(o), x, y, s, opts); }
export function preview(ctx) { draw(ctx, 400, 640, 1.65); for (const [i, k] of ['talk', 'scared', 'sleep'].entries()) draw(ctx, 880, 420 + i * 520, 1.05, LOOKS[k], { headOnly: true }); }
