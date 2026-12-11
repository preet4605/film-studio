// prop: doctor-coat - doctor's white coat. From parchhai-ka-jhooth. Source: assets/scene/parchhai-day-town/shots.mjs#coat
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/parchhai-day-town/shots.mjs';

export const META = {"name": "doctor-coat", "type": "prop", "from_reel": "parchhai-ka-jhooth", "role": "doctor's white coat", "light": "day", "tags": ["coat", "doctor", "white", "parchhai"], "source": "scene/parchhai-day-town/shots.mjs#coat"};
export const draw = M.coat;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.coat(ctx, 540, 800, 1.6); }
