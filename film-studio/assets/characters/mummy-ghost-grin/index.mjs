// Character: mummy-ghost-grin - the thing in mummy's bed, eyes open, grinning (woh-kaun-tha). = mummy-woh with the grin look.
import { draw as drawMummy, spec as mummySpec, LOOKS as L } from '../mummy-woh/index.mjs';
export const META = { name: 'mummy-ghost-grin', type: 'character', from: 'woh-kaun-tha', role: 'imposter mother, grinning', light: 'night', tags: ['ghost','imposter','mother','grin','open eyes','night'] };
export const GRIN = { life: 0, mouth: 'grin', brows: 'neutral', eyes: { lids: 0.05, iris: 11, size: 1.12, lookX: 0, lookY: 0, fixed: true, open: 1, sclera: '#eef0f2' } };
export const spec = (o = {}) => mummySpec({ ...GRIN, ...o });
export const LOOKS = { ...L, grin: GRIN };
export function draw(ctx, x, y, s = 1, o = {}, opts = {}) { drawMummy(ctx, x, y, s, { ...GRIN, ...o }, opts); }
export function preview(ctx) { draw(ctx, 540, 760, 2.2, {}, { headOnly: true }); draw(ctx, 540, 1350, 0.9); }
