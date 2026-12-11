// Character: rahul-kamra - guest in room 13. From kamra-13 (remake toon look).
import { drawToon, CAST } from '../../kits/remake-toon/toon.mjs';
export const spec = { ...CAST.raghav, topColor: '#2d4a7a', bottomColor: '#3a3a48' };
export const META = { name: 'rahul-kamra', type: 'character', from: 'kamra-13', role: "guest in room 13", light: 'night', tags: ["young man", "hotel guest", "sleeper", "remake look"] };
export const LOOKS = { neutral: {}, scared: { eyes: 'wide' }, sleep: { eyes: 'sleep' }, possessed: { eyes: 'glow' }, walk: { pose: 'walk' }, sit: { pose: 'sit' } };
export function draw(ctx, x, y, s = 1, st = {}, o = {}) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); drawToon(ctx, { ...spec, ...o }, { t: 1, ...st }); ctx.restore(); }
export function preview(ctx) { draw(ctx, 420, 760, 2.1); draw(ctx, 880, 420, 1.2, { body: 'head', eyes: 'wide' }); draw(ctx, 880, 980, 1.2, { body: 'head', eyes: 'glow' }); }
