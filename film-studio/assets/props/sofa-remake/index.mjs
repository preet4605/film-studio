// prop: sofa-remake - remake-look sofa. From shamshan-raakh. Source: assets/kits/remake-toon/env2d.mjs#sofa
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/remake-toon/env2d.mjs';
import * as MP from '../../kits/remake-toon/mp.mjs';
export const META = {"name": "sofa-remake", "type": "prop", "from_reel": "shamshan-raakh", "role": "remake-look sofa", "light": "night", "tags": ["sofa", "furniture", "remake look"], "source": "kits/remake-toon/env2d.mjs#sofa"};
export const draw = M.sofa;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.sofa(ctx, 540, 1250, 1.6); }
