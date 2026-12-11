// prop: photo-bride - framed bride photo, scratched variant. From originals. Source: assets/kits/originals-kit2/props.mjs#photoBride
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/originals-kit2/props.mjs';
import * as BR from '../../characters/bride-1/index.mjs';
export const META = {"name": "photo-bride", "type": "prop", "from_reel": "originals", "role": "framed bride photo, scratched variant", "light": "day", "tags": ["photo", "bride", "frame", "garland", "originals look"], "source": "kits/originals-kit2/props.mjs#photoBride"};
export const draw = M.photoBride;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.photoBride(ctx, 540, 900, 2.2, BR.spec()); }
