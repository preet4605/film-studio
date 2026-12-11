// prop: trunk-box - old tin trunk, lid opens. From originals. Source: assets/kits/originals-kit2/props.mjs#trunk
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/originals-kit2/props.mjs';

export const META = {"name": "trunk-box", "type": "prop", "from_reel": "originals", "role": "old tin trunk, lid opens", "light": "day", "tags": ["trunk", "box", "storage", "originals look"], "source": "kits/originals-kit2/props.mjs#trunk"};
export const draw = M.trunk;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.trunk(ctx, 540, 1100, 1.6, 0.7); }
