// prop: car-rear-taillights - car seen from behind, tail lights. From dhund-fm. Source: assets/scene/dhund-fm-v3-kit/shots.mjs#carRear
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/dhund-fm-v3-kit/shots.mjs';

export const META = {"name": "car-rear-taillights", "type": "prop", "from_reel": "dhund-fm", "role": "car seen from behind, tail lights", "light": "night", "tags": ["car", "taillight", "road", "dhund"], "source": "scene/dhund-fm-v3-kit/shots.mjs#carRear"};
export const draw = M.carRear;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.nightAir(ctx); M.carRear(ctx, 540, 1150, 1.4); }
