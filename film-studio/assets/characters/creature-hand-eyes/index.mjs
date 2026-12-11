// Character: creature-hand-eyes - grey hand over the bed edge and eyes in the dark (Boring reel).
import { creatureHand, creatureEyes } from '../../scene/bore-reel-v2-2-kit/b22kit/sets.mjs';
export { creatureHand, creatureEyes };
export const META = { name: 'creature-hand-eyes', type: 'character', from: 'bore-reel', role: 'hand and eyes of the thing', light: 'night', tags: ['creature','hand','eyes','dark','under bed','night'] };
export function draw(ctx, x, y, s = 1, part = 'hand', o = {}) { part === 'hand' ? creatureHand(ctx, x, y, s, o.rot || 0, o) : creatureEyes(ctx, x, y, s, o.open ?? 1, o.turn ?? 1); }
export function preview(ctx) { draw(ctx, 540, 800, 2.2, 'hand'); draw(ctx, 540, 1500, 5, 'eyes'); }
