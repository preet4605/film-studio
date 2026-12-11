// prop: marigold-garland - marigold garland on a curve. From originals. Source: assets/kit/sets.mjs#marigoldGarland
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kit/sets.mjs';

export const META = {"name": "marigold-garland", "type": "prop", "from_reel": "originals", "role": "marigold garland on a curve", "light": "day", "tags": ["garland", "marigold", "genda", "puja", "wedding", "originals look"], "source": "kit/sets.mjs#marigoldGarland"};
export const draw = M.marigoldGarland;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.marigoldGarland(ctx, [[120, 500], [540, 760], [960, 500]], 30); }
