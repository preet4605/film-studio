// prop: chair-wooden - wooden chair. From originals. Source: assets/kits/originals-kit2/props.mjs#chair
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/originals-kit2/props.mjs';

export const META = {"name": "chair-wooden", "type": "prop", "from_reel": "originals", "role": "wooden chair", "light": "day", "tags": ["chair", "furniture", "originals look"], "source": "kits/originals-kit2/props.mjs#chair"};
export const draw = M.chair;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.chair(ctx, 540, 1200, 1.6); }
