// prop: doorway-day - shop/clinic doorway. From parchhai-ka-jhooth. Source: assets/scene/parchhai-day-town/shots.mjs#doorway
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/parchhai-day-town/shots.mjs';

export const META = {"name": "doorway-day", "type": "prop", "from_reel": "parchhai-ka-jhooth", "role": "shop/clinic doorway", "light": "day", "tags": ["door", "doorway", "clinic", "shop", "parchhai"], "source": "scene/parchhai-day-town/shots.mjs#doorway"};
export const draw = M.doorway;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.daySky(ctx); M.ground(ctx, 1500); M.doorway(ctx, 540, 1500, 420, 760); }
