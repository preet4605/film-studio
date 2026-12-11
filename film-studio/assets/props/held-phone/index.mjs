// prop: held-phone - phone held in a hand. From originals. Source: assets/kits/originals-kit2/props.mjs#heldPhone
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/originals-kit2/props.mjs';

export const META = {"name": "held-phone", "type": "prop", "from_reel": "originals", "role": "phone held in a hand", "light": "night", "tags": ["phone", "hand", "mobile", "originals look"], "source": "kits/originals-kit2/props.mjs#heldPhone"};
export const draw = M.heldPhone;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.heldPhone(ctx, 540, 960, 1.0, {}); }
