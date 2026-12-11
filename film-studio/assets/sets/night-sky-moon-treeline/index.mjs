// set: night-sky-moon-treeline - night sky with moon, cloud band and tree line. From shamshan-raakh. Source: assets/kits/remake-toon/env2d.mjs#sky
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/remake-toon/env2d.mjs';

export const META = {"name": "night-sky-moon-treeline", "type": "set", "from_reel": "shamshan-raakh", "role": "night sky with moon, cloud band and tree line", "light": "night", "tags": ["sky", "moon", "night", "treeline", "remake look"], "source": "kits/remake-toon/env2d.mjs#sky"};
export const draw = M.sky;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.sky(ctx, W, H, { t }); M.moon(ctx, 780, 330, 90, t); M.cloudBand(ctx, 200, 420, 700, 90, '#3a4f7a', 0.5); M.treeLine(ctx, 0, W, 1250, '#0b1226', 3, 1.3); }
