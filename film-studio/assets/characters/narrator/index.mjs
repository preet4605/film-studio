// Character: narrator - narrator boy (curly hair, white kurta). Remake toon look (kits/remake-toon/toon.mjs drawToon). Scale ~2.4 = full body on a 1080x1920 frame.
// st options: { t, eyes: 'open'|'wide'|'half'|'sleep'|'closed'|'glow', pose: 'walk'|'sit', body: 'head', tint: { color, k }, flat: { fill, line } }
import { drawToon, CAST } from '../../kits/remake-toon/toon.mjs';
export const spec = CAST.narrator;
export const META = { name: 'narrator', type: 'character', from: 'shamshan-raakh', role: "narrator boy (curly hair, white kurta)", light: 'night', tags: ["boy", "teen", "narrator", "curly hair", "kurta", "remake look"] };
export const LOOKS = { neutral: {}, scared: { eyes: 'wide' }, sleep: { eyes: 'sleep' }, possessed: { eyes: 'glow' }, walk: { pose: 'walk' }, sit: { pose: 'sit' } };
export function draw(ctx, x, y, s = 1, st = {}, o = {}) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); drawToon(ctx, { ...spec, ...o }, { t: 1, ...st }); ctx.restore(); }
export function preview(ctx) { draw(ctx, 420, 760, 2.1); draw(ctx, 880, 420, 1.2, { body: 'head', eyes: 'wide' }); draw(ctx, 880, 980, 1.2, { body: 'head', eyes: 'sleep' }); }
