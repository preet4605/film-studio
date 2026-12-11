// set: parchhai-day-gali - sunny small-town gali: haveli row, ground, laundry line. From parchhai-ka-jhooth. Source: assets/scene/parchhai-day-town/shots.mjs#haveliRow
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/parchhai-day-town/shots.mjs';

export const META = {"name": "parchhai-day-gali", "type": "set", "from_reel": "parchhai-ka-jhooth", "role": "sunny small-town gali: haveli row, ground, laundry line", "light": "day", "tags": ["day", "gali", "street", "haveli", "town", "laundry", "sunny"], "source": "scene/parchhai-day-town/shots.mjs#haveliRow"};
export const draw = M.haveliRow;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.daySky(ctx); M.haveliRow(ctx, 1100); M.ground(ctx, 1100); M.laundry(ctx, t, 260); }
