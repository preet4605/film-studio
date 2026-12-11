// prop: lantern-remake - remake-look lantern. From shamshan-raakh. Source: assets/kits/remake-toon/env2d.mjs#lantern
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/remake-toon/env2d.mjs';
import * as MP from '../../kits/remake-toon/mp.mjs';
export const META = {"name": "lantern-remake", "type": "prop", "from_reel": "shamshan-raakh", "role": "remake-look lantern", "light": "night", "tags": ["lantern", "lamp", "remake look"], "source": "kits/remake-toon/env2d.mjs#lantern"};
export const draw = M.lantern;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.lantern(ctx, 540, 960, 2.2, t); }
