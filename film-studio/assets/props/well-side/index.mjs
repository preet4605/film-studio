// prop: well-side - well from the side. From originals. Source: assets/kits/originals-kit2/props.mjs#wellSide
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/originals-kit2/props.mjs';

export const META = {"name": "well-side", "type": "prop", "from_reel": "originals", "role": "well from the side", "light": "night", "tags": ["well", "kuan", "village", "originals look"], "source": "kits/originals-kit2/props.mjs#wellSide"};
export const draw = M.wellSide;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.wellSide(ctx, 540, 1150, 1.5); }
