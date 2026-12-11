// prop: comb - wooden comb. From originals. Source: assets/kits/originals-kit2/props.mjs#comb
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/originals-kit2/props.mjs';

export const META = {"name": "comb", "type": "prop", "from_reel": "originals", "role": "wooden comb", "light": "day", "tags": ["comb", "hair", "originals look"], "source": "kits/originals-kit2/props.mjs#comb"};
export const draw = M.comb;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.comb(ctx, 540, 960, 3); }
