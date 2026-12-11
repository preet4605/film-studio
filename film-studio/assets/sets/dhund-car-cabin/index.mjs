// set: dhund-car-cabin - car cabin interior, dashboard glow. From dhund-fm. Source: assets/scene/dhund-fm-v3-kit/shots.mjs#cabin
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/dhund-fm-v3-kit/shots.mjs';

export const META = {"name": "dhund-car-cabin", "type": "set", "from_reel": "dhund-fm", "role": "car cabin interior, dashboard glow", "light": "night", "tags": ["car", "cabin", "interior", "dashboard", "night"], "source": "scene/dhund-fm-v3-kit/shots.mjs#cabin"};
export const draw = M.cabin;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.cabin(ctx, t); }
