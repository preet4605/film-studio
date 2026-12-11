// prop: stairs - staircase. From originals. Source: assets/kits/originals-kit2/props.mjs#stairs
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/originals-kit2/props.mjs';

export const META = {"name": "stairs", "type": "prop", "from_reel": "originals", "role": "staircase", "light": "night", "tags": ["stairs", "steps", "house", "originals look"], "source": "kits/originals-kit2/props.mjs#stairs"};
export const draw = M.stairs;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.stairs(ctx); }
