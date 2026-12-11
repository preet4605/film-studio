// prop: photo-nanaji - framed photo of Nanaji. From originals. Source: assets/kits/originals-kit2/props.mjs#photoNanaji
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/originals-kit2/props.mjs';

export const META = {"name": "photo-nanaji", "type": "prop", "from_reel": "originals", "role": "framed photo of Nanaji", "light": "day", "tags": ["photo", "frame", "nanaji", "garland", "originals look"], "source": "kits/originals-kit2/props.mjs#photoNanaji"};
export const draw = M.photoNanaji;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.photoNanaji(ctx, 540, 900, 2.2); }
