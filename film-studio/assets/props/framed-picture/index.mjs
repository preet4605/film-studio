// prop: framed-picture - framed picture. From originals. Source: assets/kit/sets.mjs#framedPicture
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kit/sets.mjs';

export const META = {"name": "framed-picture", "type": "prop", "from_reel": "originals", "role": "framed picture", "light": "day", "tags": ["frame", "picture", "wall", "originals look"], "source": "kit/sets.mjs#framedPicture"};
export const draw = M.framedPicture;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.framedPicture(ctx, 540, 900, 440, 560); }
