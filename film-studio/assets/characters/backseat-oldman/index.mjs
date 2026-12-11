// Character: backseat-oldman - old man asleep upright in a back seat. From dhund-fm (originals look).
import { drawCharacter, SKIN } from '../../kit/chars.mjs';
export const spec = (o = {}) => ({ ...{ hair: 'bald_white', skin: SKIN.old, clothes: '#d8d2c0', eyes: { mode: 'closed' }, mustache: 'thin', mouth: 'neutral', blush: false, life: 0.2, lightDir: 1, glasses: '#3a2a1a' }, ...o });
export const META = { name: 'backseat-oldman', type: 'character', from: 'dhund-fm', role: "old man asleep upright in a back seat", light: 'night', tags: ["old man", "sleeping", "passenger", "glasses", "night"] };
export const LOOKS = { neutral: {}, smile: { mouth: 'smile' }, talk: { mouth: 'talk', mouthOpen: 0.5 }, scared: { eyes: { mode: 'scared' }, brows: 'worried', mouth: 'open', mouthOpen: 0.45 }, angry: { brows: 'angry', mouth: 'frown' }, sleep: { eyes: { mode: 'closed' }, mouth: 'neutral' } };
export function draw(ctx, x, y, s = 1, o = {}, opts = {}) { drawCharacter(ctx, spec(o), x, y, s, opts); }
export function preview(ctx) { draw(ctx, 400, 640, 1.65); for (const [i, k] of ['talk', 'scared', 'sleep'].entries()) draw(ctx, 880, 420 + i * 520, 1.05, LOOKS[k], { headOnly: true }); }
