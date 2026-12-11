// prop: steering-wheel - dashboard and steering wheel. From dhund-fm. Source: assets/scene/dhund-fm-v3-kit/shots.mjs#wheel
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/dhund-fm-v3-kit/shots.mjs';

export const META = {"name": "steering-wheel", "type": "prop", "from_reel": "dhund-fm", "role": "dashboard and steering wheel", "light": "night", "tags": ["steering", "wheel", "dashboard", "car", "dhund"], "source": "scene/dhund-fm-v3-kit/shots.mjs#wheel"};
export const draw = M.wheel;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.dashboard(ctx); M.wheel(ctx, 540, 1350, 1.4); }
