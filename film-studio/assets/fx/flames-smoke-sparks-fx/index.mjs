// fx: flames-smoke-sparks-fx - flames, smoke and sparks. From env2d. Source: assets/kits/remake-toon/env2d.mjs#flames
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/remake-toon/env2d.mjs';

export const META = {"name": "flames-smoke-sparks-fx", "type": "fx", "from_reel": "env2d", "role": "flames, smoke and sparks", "light": "night", "tags": ["fire", "flames", "smoke", "sparks", "pyre"], "source": "kits/remake-toon/env2d.mjs#flames"};
export const draw = M.flames;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { ctx.fillStyle = '#07080c'; ctx.fillRect(0, 0, W, H); M.smoke(ctx, 540, 1300, t); M.flames(ctx, 540, 1400, 420, 520, t); M.sparks(ctx, 540, 1250, 0, t + 1.5); }
