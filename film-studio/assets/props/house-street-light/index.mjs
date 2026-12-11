// prop: house-street-light - street light post. From shamshan-raakh. Source: assets/kits/remake-toon/env2d.mjs#streetLight
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/remake-toon/env2d.mjs';
import * as MP from '../../kits/remake-toon/mp.mjs';
export const META = {"name": "house-street-light", "type": "prop", "from_reel": "shamshan-raakh", "role": "street light post", "light": "night", "tags": ["street light", "lamp", "pole", "remake look"], "source": "kits/remake-toon/env2d.mjs#streetLight"};
export const draw = M.streetLight;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { const c = MP.cam(0, -300, -400); M.streetLight(ctx, W, H, c, 120, 900, 1); }
