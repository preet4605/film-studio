// prop: hanging-bulb - bare hanging bulb, sways and flickers. From originals. Source: assets/kit/sets.mjs#hangingBulb
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kit/sets.mjs';

export const META = {"name": "hanging-bulb", "type": "prop", "from_reel": "originals", "role": "bare hanging bulb, sways and flickers", "light": "night", "tags": ["bulb", "light", "lamp", "warm", "originals look"], "source": "kit/sets.mjs#hangingBulb"};
export const draw = M.hangingBulb;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.amberWall(ctx, { dark: 0.6 }); M.hangingBulb(ctx, 540, 300, t); }
