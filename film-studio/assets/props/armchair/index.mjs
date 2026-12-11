// prop: armchair - armchair. From originals. Source: assets/kits/originals-kit2/props.mjs#armchair
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/originals-kit2/props.mjs';

export const META = {"name": "armchair", "type": "prop", "from_reel": "originals", "role": "armchair", "light": "day", "tags": ["chair", "armchair", "furniture", "originals look"], "source": "kits/originals-kit2/props.mjs#armchair"};
export const draw = M.armchair;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.armchair(ctx, 540, 1200, 1.6); }
