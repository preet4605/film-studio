// prop: dead-tree - bare dead tree. From originals. Source: assets/kits/originals-kit2/props.mjs#deadTree
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/originals-kit2/props.mjs';

export const META = {"name": "dead-tree", "type": "prop", "from_reel": "originals", "role": "bare dead tree", "light": "night", "tags": ["tree", "dead", "bare", "village", "originals look"], "source": "kits/originals-kit2/props.mjs#deadTree"};
export const draw = M.deadTree;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.deadTree(ctx, 540, 1600, 1.6); }
