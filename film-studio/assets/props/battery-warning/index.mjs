// prop: battery-warning - battery icon low and flashing. From dhund-fm. Source: assets/scene/dhund-fm-v3-kit/shots.mjs#battery
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/dhund-fm-v3-kit/shots.mjs';

export const META = {"name": "battery-warning", "type": "prop", "from_reel": "dhund-fm", "role": "battery icon low and flashing", "light": "night", "tags": ["battery", "warning", "dashboard", "dhund"], "source": "scene/dhund-fm-v3-kit/shots.mjs#battery"};
export const draw = M.battery;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.battery(ctx, 540, 960, 2.2, 2, 1, t); }
