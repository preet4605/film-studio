// fx: chroma-split - chromatic aberration on hits. From mp. Source: assets/kits/remake-toon/mp.mjs#chroma
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/remake-toon/mp.mjs';
import * as S from '../../kit/sets.mjs';

export const META = {"name": "chroma-split", "type": "fx", "from_reel": "mp", "role": "chromatic aberration on hits", "light": "night", "tags": ["chroma", "chromatic", "glitch", "hit"], "source": "kits/remake-toon/mp.mjs#chroma"};
export const draw = M.chroma;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { S.nightSky(ctx); S.rooftops(ctx); M.chroma(ctx, W, H, 10); }
