// prop: lantern-originals - lit lantern. From originals. Source: assets/kit/sets.mjs#lantern
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kit/sets.mjs';

export const META = {"name": "lantern-originals", "type": "prop", "from_reel": "originals", "role": "lit lantern", "light": "night", "tags": ["lantern", "lamp", "warm", "originals look"], "source": "kit/sets.mjs#lantern"};
export const draw = M.lantern;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.lantern(ctx, 540, 960, 2.4, 1); }
