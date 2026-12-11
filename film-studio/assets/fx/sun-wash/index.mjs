// fx: sun-wash - warm sun wash grade. From shots. Source: assets/scene/parchhai-day-town/shots.mjs#sunWash
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/parchhai-day-town/shots.mjs';

export const META = {"name": "sun-wash", "type": "fx", "from_reel": "shots", "role": "warm sun wash grade", "light": "day", "tags": ["sun", "warm", "grade", "day"], "source": "scene/parchhai-day-town/shots.mjs#sunWash"};
export const draw = M.sunWash;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.daySky(ctx); M.haveliRow(ctx, 1100); M.ground(ctx, 1100); M.sunWash(ctx, 0.3); }
