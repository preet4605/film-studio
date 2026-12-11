// set: temple-silhouette - temple shikhara silhouette on the skyline. From shamshan-raakh. Source: assets/kits/remake-toon/env2d.mjs#temple
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/remake-toon/env2d.mjs';

export const META = {"name": "temple-silhouette", "type": "set", "from_reel": "shamshan-raakh", "role": "temple shikhara silhouette on the skyline", "light": "night", "tags": ["temple", "mandir", "silhouette", "night"], "source": "kits/remake-toon/env2d.mjs#temple"};
export const draw = M.temple;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.sky(ctx, W, H, { t }); M.moon(ctx, 820, 300, 70, t); M.temple(ctx, 540, 1250, 1.8, '#0d1428'); M.treeLine(ctx, 0, W, 1260, '#0b1226', 5, 1); }
