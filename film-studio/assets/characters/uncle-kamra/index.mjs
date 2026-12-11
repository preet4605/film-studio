// Character: uncle-kamra - hotel owner uncle. From kamra-13 (remake toon look).
import { drawToon, CAST } from '../../kits/remake-toon/toon.mjs';
export const spec = { skin: '#b07850', hair: 'bald', hairColor: '#cfc8bc', mustache: '#d8d2c6', wrinkles: true, topColor: '#d9d4c6', bottomColor: '#cfc9b8', brow: '#d8d2c6', cheeks: 0.2 };
export const META = { name: 'uncle-kamra', type: 'character', from: 'kamra-13', role: "hotel owner uncle", light: 'night', tags: ["old man", "uncle", "hotel owner", "mustache", "remake look"] };
export const LOOKS = { neutral: {}, scared: { eyes: 'wide' }, sleep: { eyes: 'sleep' }, possessed: { eyes: 'glow' }, walk: { pose: 'walk' }, sit: { pose: 'sit' } };
export function draw(ctx, x, y, s = 1, st = {}, o = {}) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); drawToon(ctx, { ...spec, ...o }, { t: 1, ...st }); ctx.restore(); }
export function preview(ctx) { draw(ctx, 420, 760, 2.1); draw(ctx, 880, 420, 1.2, { body: 'head', eyes: 'wide' }); draw(ctx, 880, 980, 1.2, { body: 'head', eyes: 'glow' }); }
