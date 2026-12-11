// prop: chalk-shadow-print - faint chalk-like shadow prints. From parchhai-ka-jhooth. Source: assets/scene/parchhai-day-town/shots.mjs#chalkPrint
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/parchhai-day-town/shots.mjs';

export const META = {"name": "chalk-shadow-print", "type": "prop", "from_reel": "parchhai-ka-jhooth", "role": "faint chalk-like shadow prints", "light": "day", "tags": ["chalk", "print", "shadow", "footprint", "parchhai"], "source": "scene/parchhai-day-town/shots.mjs#chalkPrint"};
export const draw = M.chalkPrint;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.ground(ctx, 600); M.chalkPrint(ctx, 400, 1000, 2.2); M.chalkPrint(ctx, 640, 1400, 2.2, 0.6); }
