// prop: well-ring - well seen from above. From originals. Source: assets/kits/originals-kit2/props.mjs#wellRing
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/originals-kit2/props.mjs';

export const META = {"name": "well-ring", "type": "prop", "from_reel": "originals", "role": "well seen from above", "light": "night", "tags": ["well", "kuan", "top down", "originals look"], "source": "kits/originals-kit2/props.mjs#wellRing"};
export const draw = M.wellRing;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.wellRing(ctx, 540, 960, 360); }
