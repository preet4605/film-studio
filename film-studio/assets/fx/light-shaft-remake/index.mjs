// fx: light-shaft-remake - volumetric shaft in multiplane space. From mp. Source: assets/kits/remake-toon/mp.mjs#shaft
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/remake-toon/mp.mjs';

export const META = {"name": "light-shaft-remake", "type": "fx", "from_reel": "mp", "role": "volumetric shaft in multiplane space", "light": "night", "tags": ["light shaft", "volumetric", "moonlight", "remake look"], "source": "kits/remake-toon/mp.mjs#shaft"};
export const draw = M.shaft;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { ctx.fillStyle = '#0a1020'; ctx.fillRect(0, 0, W, H); M.shaft(ctx, W, H, M.cam(0, -400, -500), { x: 200, y: -900, z: 600, alpha: 0.45, t }); }
