// fx: bokeh-motes-remake - bokeh, motes, vignette, grain (remake look). From toon. Source: assets/kits/remake-toon/toon.mjs#bokeh
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/remake-toon/toon.mjs';

export const META = {"name": "bokeh-motes-remake", "type": "fx", "from_reel": "toon", "role": "bokeh, motes, vignette, grain (remake look)", "light": "night", "tags": ["bokeh", "motes", "vignette", "grain", "remake look"], "source": "kits/remake-toon/toon.mjs#bokeh"};
export const draw = M.bokeh;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { ctx.fillStyle = '#0c1424'; ctx.fillRect(0, 0, W, H); M.bokeh(ctx, W, H, t, { count: 22 }); M.motes(ctx, W, H, t, { count: 90 }); M.vignette(ctx, W, H, 0.8); M.grain(ctx, W, H, t, 0.1); }
