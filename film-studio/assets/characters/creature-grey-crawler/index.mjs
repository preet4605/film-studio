// Character: creature-grey-crawler - the grey too-long creature from Boring v2c (face down crawl, wrong joints, one glowing eye).
// Unit drawing: feet/ground at origin, ~600 px tall standing at scale 1. creatureHurt = folding back from the chalisa.
import { creatureCrawl, creatureStand, creatureFace, creatureArm, creatureHurt } from '../../scene/bore-reel-v2-2-kit/b22kit/creature.mjs';
export { creatureCrawl, creatureStand, creatureFace, creatureArm, creatureHurt };
export const META = { name: 'creature-grey-crawler', type: 'character', from: 'bore-reel', role: 'creature under the bed', light: 'night', tags: ['creature','monster','crawler','grey','glowing eye','under bed','night'] };
export function draw(ctx, x, y, s = 1, o = {}, pose = 'stand') { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ({ stand: creatureStand, crawl: creatureCrawl, face: creatureFace, hurt: creatureHurt })[pose](ctx, { t: 1, ...o }); ctx.restore(); }
export function preview(ctx) { draw(ctx, 540, 1250, 1.05, {}, 'stand'); draw(ctx, 560, 1820, 0.75, {}, 'crawl'); }
