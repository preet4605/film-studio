// Character: ghoul-under-bed - grey ghoul head + crawling body (Boring reel v2.1). Head at origin.
import { ghoulHead, ghoulCrawl } from '../../scene/bore-reel-v2-2-kit/b22kit/ghoul.mjs';
export { ghoulHead, ghoulCrawl };
export const META = { name: 'ghoul-under-bed', type: 'character', from: 'bore-reel', role: 'ghoul under the bed', light: 'night', tags: ['creature','ghoul','under bed','grey','night'] };
export function draw(ctx, x, y, s = 1, o = {}, part = 'crawl') { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); (part === 'head' ? ghoulHead : ghoulCrawl)(ctx, { t: 1, ...o }); ctx.restore(); }
export function preview(ctx) { draw(ctx, 540, 700, 2.0, {}, 'head'); draw(ctx, 540, 1400, 1.4, {}, 'crawl'); }
