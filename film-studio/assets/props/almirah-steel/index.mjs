// prop: almirah-steel - steel almirah, door can open. From originals. Source: assets/kits/originals-kit2/props.mjs#almirah
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/originals-kit2/props.mjs';

export const META = {"name": "almirah-steel", "type": "prop", "from_reel": "originals", "role": "steel almirah, door can open", "light": "day", "tags": ["almirah", "cupboard", "steel", "furniture", "originals look"], "source": "kits/originals-kit2/props.mjs#almirah"};
export const draw = M.almirah;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.almirah(ctx, 540, 1100, 1.5, { open: 0.4 }); }
