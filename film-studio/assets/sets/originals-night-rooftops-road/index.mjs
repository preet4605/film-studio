// set: originals-night-rooftops-road - originals-look night skyline, rooftops, wet road, pole. From naai/kuan/nanaji. Source: assets/kit/sets.mjs#rooftops
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kit/sets.mjs';

export const META = {"name": "originals-night-rooftops-road", "type": "set", "from_reel": "naai/kuan/nanaji", "role": "originals-look night skyline, rooftops, wet road, pole", "light": "night", "tags": ["night", "rooftops", "road", "village", "town", "originals look"], "source": "kit/sets.mjs#rooftops"};
export const draw = M.rooftops;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.nightSky(ctx); M.rooftops(ctx); M.road(ctx); M.pole(ctx, 860); }
