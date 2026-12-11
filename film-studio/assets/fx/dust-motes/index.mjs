// fx: dust-motes - dust motes / bokeh in light. From core. Source: assets/kit/core.mjs#dust
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kit/core.mjs';
import * as S from '../../kit/sets.mjs';

export const META = {"name": "dust-motes", "type": "fx", "from_reel": "core", "role": "dust motes / bokeh in light", "light": "night", "tags": ["dust", "motes", "bokeh", "particles"], "source": "kit/core.mjs#dust"};
export const draw = M.dust;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { S.amberWall(ctx, { dark: 0.5 }); M.dust(ctx, t, { n: 140, bokeh: true }); }
