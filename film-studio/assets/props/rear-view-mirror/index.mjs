// prop: rear-view-mirror - rear-view mirror, eyes in the back seat. From dhund-fm. Source: assets/scene/dhund-fm-v3-kit/shots.mjs#mirror
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/dhund-fm-v3-kit/shots.mjs';

export const META = {"name": "rear-view-mirror", "type": "prop", "from_reel": "dhund-fm", "role": "rear-view mirror, eyes in the back seat", "light": "night", "tags": ["mirror", "rear view", "eyes", "car", "dhund"], "source": "scene/dhund-fm-v3-kit/shots.mjs#mirror"};
export const draw = M.mirror;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.mirror(ctx, 540, 760, 1.8, { eyes: 1, t }); }
