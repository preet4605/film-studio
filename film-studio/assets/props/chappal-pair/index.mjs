// prop: chappal-pair - pair of chappals. From pair-neeche. Source: assets/scenes/pair-neeche.v4.scene.mjs#chappal
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scenes/pair-neeche.v4.scene.mjs';

export const META = {"name": "chappal-pair", "type": "prop", "from_reel": "pair-neeche", "role": "pair of chappals", "light": "night", "tags": ["chappal", "slipper", "footwear", "pair-neeche", "remake look"], "source": "scenes/pair-neeche.v4.scene.mjs#chappal"};
export const draw = M.chappal;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.chappal(ctx, 430, 1000, 2.2); M.chappal(ctx, 650, 1020, 2.2, 0.2); }
