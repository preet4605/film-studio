// prop: diya - clay diya with flame. From originals. Source: assets/kit/sets.mjs#diya
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kit/sets.mjs';

export const META = {"name": "diya", "type": "prop", "from_reel": "originals", "role": "clay diya with flame", "light": "night", "tags": ["diya", "lamp", "flame", "puja", "originals look"], "source": "kit/sets.mjs#diya"};
export const draw = M.diya;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.diya(ctx, 540, 1000, 3, t); }
