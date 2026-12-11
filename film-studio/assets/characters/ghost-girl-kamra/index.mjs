// Character: ghost-girl-kamra - ghost girl of room 13. From kamra-13 (remake toon look).
import { drawToon, CAST } from '../../kits/remake-toon/toon.mjs';
export const spec = { skin: '#b9c0c4', hair: 'long', hairColor: '#0e0e12', saree: { body: '#d9d6cf', border: '#9a958c', pallu: '#d9d6cf' }, brow: '#2a2a30', cheeks: 0, sockets: 0.6, child: true };
export const META = { name: 'ghost-girl-kamra', type: 'character', from: 'kamra-13', role: "ghost girl of room 13", light: 'night', tags: ["ghost", "girl", "child", "pale", "white saree", "sockets", "remake look"] };
export const LOOKS = { neutral: {}, scared: { eyes: 'wide' }, sleep: { eyes: 'sleep' }, possessed: { eyes: 'glow' }, walk: { pose: 'walk' }, sit: { pose: 'sit' } };
export function draw(ctx, x, y, s = 1, st = {}, o = {}) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); drawToon(ctx, { ...spec, ...o }, { t: 1, ...st }); ctx.restore(); }
export function preview(ctx) { draw(ctx, 420, 760, 2.1); draw(ctx, 880, 420, 1.2, { body: 'head', eyes: 'wide' }); draw(ctx, 880, 980, 1.2, { body: 'head', eyes: 'glow' }); }
