// prop: footprint - flat footprints (backward-feet use). From shamshan-raakh. Source: assets/kits/remake-toon/env2d.mjs#footprintFlat
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/remake-toon/env2d.mjs';
import * as MP from '../../kits/remake-toon/mp.mjs';
export const META = {"name": "footprint", "type": "prop", "from_reel": "shamshan-raakh", "role": "flat footprints (backward-feet use)", "light": "night", "tags": ["footprint", "feet", "ash", "chudail", "remake look"], "source": "kits/remake-toon/env2d.mjs#footprintFlat"};
export const draw = M.footprintFlat;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.footprintFlat(ctx, 420, 1000, 2.5, true, '#5a4636'); M.footprintFlat(ctx, 640, 1250, 2.5, false, '#5a4636', 0.1); }
