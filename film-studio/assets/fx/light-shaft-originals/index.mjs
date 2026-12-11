// fx: light-shaft-originals - light shaft through a window. From core. Source: assets/kit/core.mjs#lightShaft
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kit/core.mjs';
import * as S from '../../kit/sets.mjs';

export const META = {"name": "light-shaft-originals", "type": "fx", "from_reel": "core", "role": "light shaft through a window", "light": "night", "tags": ["light shaft", "god rays", "window", "haze"], "source": "kit/core.mjs#lightShaft"};
export const draw = M.lightShaft;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { S.amberWall(ctx, { dark: 0.7 }); M.lightShaft(ctx, { x0: 700, y0: 200, x1a: 200, x1b: 700, y1: 1600, alpha: 0.35, t }); }
