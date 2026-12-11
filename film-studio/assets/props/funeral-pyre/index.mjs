// prop: funeral-pyre - funeral pyre with shroud. From shamshan-raakh. Source: assets/kits/remake-toon/env2d.mjs#pyre
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/remake-toon/env2d.mjs';
import * as MP from '../../kits/remake-toon/mp.mjs';
export const META = {"name": "funeral-pyre", "type": "prop", "from_reel": "shamshan-raakh", "role": "funeral pyre with shroud", "light": "night", "tags": ["pyre", "chita", "cremation", "fire", "remake look"], "source": "kits/remake-toon/env2d.mjs#pyre"};
export const draw = M.pyre;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.pyre(ctx, 540, 1350, t); }
