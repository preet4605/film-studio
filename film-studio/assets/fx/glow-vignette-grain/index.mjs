// fx: glow-vignette-grain - glow, heavy vignette and film grain. From core. Source: assets/kit/core.mjs#vignette
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kit/core.mjs';
import * as S from '../../kit/sets.mjs';

export const META = {"name": "glow-vignette-grain", "type": "fx", "from_reel": "core", "role": "glow, heavy vignette and film grain", "light": "night", "tags": ["vignette", "grain", "glow", "film look"], "source": "kit/core.mjs#vignette"};
export const draw = M.vignette;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { S.nightSky(ctx); S.rooftops(ctx); M.glow(ctx, 540, 900, 400); M.vignette(ctx, 0.9); M.grain(ctx, t, 0.12); }
