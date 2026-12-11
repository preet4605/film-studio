// prop: braid-choti - long braid with red tie, cut variant. From originals. Source: assets/kits/originals-kit2/props.mjs#braid
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/originals-kit2/props.mjs';

export const META = {"name": "braid-choti", "type": "prop", "from_reel": "originals", "role": "long braid with red tie, cut variant", "light": "day", "tags": ["braid", "choti", "hair", "red thread", "originals look"], "source": "kits/originals-kit2/props.mjs#braid"};
export const draw = M.braid;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.braid(ctx, 540, 400, 1000, 0, 60); M.braid(ctx, 760, 400, 800, 0.1, 50, { cut: true }); }
