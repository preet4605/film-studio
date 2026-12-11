// prop: pillow - pillow. From bore-reel. Source: assets/scene/bore-reel-night-bedroom/shots.mjs#pillow
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/bore-reel-night-bedroom/shots.mjs';

export const META = {"name": "pillow", "type": "prop", "from_reel": "bore-reel", "role": "pillow", "light": "night", "tags": ["pillow", "bed", "bore"], "source": "scene/bore-reel-night-bedroom/shots.mjs#pillow"};
export const draw = M.pillow;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.pillow(ctx, 540, 960, 2.2); }
