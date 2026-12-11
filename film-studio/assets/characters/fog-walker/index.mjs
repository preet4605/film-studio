// Character: fog-walker - silhouette that walks at the edge of the headlights (dhund-fm). drawSilhouette with a cold rim.
import { walker } from '../../scene/dhund-fm-v3-kit/shots.mjs';
export const META = { name: 'fog-walker', type: 'character', from: 'dhund-fm', role: 'the ones who walk in the fog', light: 'night', tags: ['silhouette','ghost','fog','walker','faceless','crowd','night'] };
export function draw(ctx, x, y, s = 1, t = 0, phase = 0, rim = 0.35) { walker(ctx, x, y, s, t, phase, rim); }
export function preview(ctx) { for (let i = 0; i < 5; i++) draw(ctx, 160 + i * 190, 1100 + (i % 2) * 60, 1.0 - (i % 3) * 0.12, 1, i, 0.6); }
