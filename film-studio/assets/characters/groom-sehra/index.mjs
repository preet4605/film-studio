// Character: groom-sehra - groom's head with sehra (remaster DgKldzYM1UA). Metres around (hx,hy); scale ctx by ppm first, or use draw().
import { groomHead, faceCU } from '../../scene/remaster-railway-dulhan/chars.mjs';
export { groomHead, faceCU };
export const META = { name: 'groom-sehra', type: 'character', from: 'remaster-railway-dulhan', role: 'groom', light: 'night', tags: ['man','groom','wedding','sehra','night'] };
export function draw(ctx, x, y, ppm = 1600, k = 1, t = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(ppm, -ppm); groomHead(ctx, 0, 0, t, k); ctx.restore(); }
export function preview(ctx) { draw(ctx, 540, 900, 2600); }
