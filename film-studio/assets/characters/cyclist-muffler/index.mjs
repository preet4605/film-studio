// Character: cyclist-muffler - village man on a cycle, topi and muffler (remaster DgKldzYM1UA). Metres; ppm = pixels per metre.
import { cyclistSide, cyclistFront, cyclistPose } from '../../scene/remaster-railway-dulhan/chars.mjs';
export { cyclistSide, cyclistFront, cyclistPose };
export const META = { name: 'cyclist-muffler', type: 'character', from: 'remaster-railway-dulhan', role: 'cyclist at the railway crossing', light: 'night', tags: ['man','cyclist','bicycle','topi','muffler','winter','village','night'] };
export function draw(ctx, x, y, ppm = 700, o = {}, view = 'side') { (view === 'side' ? cyclistSide : cyclistFront)(ctx, x, y, ppm, { t: 1, ...o }); }
export function preview(ctx) { draw(ctx, 540, 1050, 520, {}, 'side'); draw(ctx, 540, 1800, 520, {}, 'front'); }
