// set: originals-amber-room - warm amber wall with band and tiled floor (lamp-lit room). From choti/naai/nanaji. Source: assets/kit/sets.mjs#amberWall
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kit/sets.mjs';

export const META = {"name": "originals-amber-room", "type": "set", "from_reel": "choti/naai/nanaji", "role": "warm amber wall with band and tiled floor (lamp-lit room)", "light": "day", "tags": ["room", "interior", "amber", "wall", "floor", "originals look"], "source": "kit/sets.mjs#amberWall"};
export const draw = M.amberWall;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.amberWall(ctx); M.tileFloor(ctx); }
