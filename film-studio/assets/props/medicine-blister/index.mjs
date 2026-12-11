// prop: medicine-blister - medicine blister strip, some popped. From originals. Source: assets/kits/originals-kit2/props.mjs#blister
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/originals-kit2/props.mjs';

export const META = {"name": "medicine-blister", "type": "prop", "from_reel": "originals", "role": "medicine blister strip, some popped", "light": "day", "tags": ["medicine", "tablets", "blister", "pills", "originals look"], "source": "kits/originals-kit2/props.mjs#blister"};
export const draw = M.blister;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.blister(ctx, 540, 960, 2.5); }
