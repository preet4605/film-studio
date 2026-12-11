// Character: trucker-paaji - Punjabi trucker (turban). From dhund-fm (originals look).
import { drawCharacter, SKIN } from '../../kit/chars.mjs';
import { turban } from '../../scene/dhund-fm-v3-kit/shots.mjs';
export const spec = (o = {}) => ({ ...{ hair: 'short', skin: SKIN.brown, clothes: '#3f4a36', beard: '#1d140e', mustache: 'bushy', mustacheColor: '#1d140e', mouth: 'neutral', eyes: { mode: 'scared', lookX: -0.7, size: 1.08 }, brows: 'worried', blush: false, lightDir: -1, life: 0.5 }, ...o });
export const META = { name: 'trucker-paaji', type: 'character', from: 'dhund-fm', role: "Punjabi trucker (turban)", light: 'night', tags: ["man", "sikh", "turban", "trucker", "beard", "punjabi", "night"] };
export const LOOKS = { neutral: {}, smile: { mouth: 'smile' }, talk: { mouth: 'talk', mouthOpen: 0.5 }, scared: { eyes: { mode: 'scared' }, brows: 'worried', mouth: 'open', mouthOpen: 0.45 }, angry: { brows: 'angry', mouth: 'frown' }, sleep: { eyes: { mode: 'closed' }, mouth: 'neutral' } };
export function draw(ctx, x, y, s = 1, o = {}, opts = {}) { drawCharacter(ctx, spec(o), x, y, s, opts); turban(ctx, x, y - 40 * s, s, o.turban || '#c0571c'); }
export function preview(ctx) { draw(ctx, 400, 640, 1.65); for (const [i, k] of ['talk', 'scared', 'sleep'].entries()) draw(ctx, 880, 420 + i * 520, 1.05, LOOKS[k], { headOnly: true }); }
