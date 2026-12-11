// prop: thali - steel thali with food. From originals. Source: assets/kits/originals-kit2/props.mjs#thali
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/originals-kit2/props.mjs';

export const META = {"name": "thali", "type": "prop", "from_reel": "originals", "role": "steel thali with food", "light": "day", "tags": ["thali", "food", "plate", "originals look"], "source": "kits/originals-kit2/props.mjs#thali"};
export const draw = M.thali;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.thali(ctx, 540, 960, 2.4); }
