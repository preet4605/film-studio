// fx: fog-drift - drifting fog bands. From core. Source: assets/kit/core.mjs#fog
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kit/core.mjs';
import * as S from '../../kit/sets.mjs';

export const META = {"name": "fog-drift", "type": "fx", "from_reel": "core", "role": "drifting fog bands", "light": "night", "tags": ["fog", "haze", "mist", "night"], "source": "kit/core.mjs#fog"};
export const draw = M.fog;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { S.nightSky(ctx); S.rooftops(ctx); M.fog(ctx, t, { alpha: 0.4 }); }
