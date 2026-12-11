// fx: cast-shadow-lag - long sun-cast shadow that can lag behind. From shots. Source: assets/scene/parchhai-day-town/shots.mjs#castShadow
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/parchhai-day-town/shots.mjs';

export const META = {"name": "cast-shadow-lag", "type": "fx", "from_reel": "shots", "role": "long sun-cast shadow that can lag behind", "light": "day", "tags": ["shadow", "cast shadow", "sun", "day", "parchhai"], "source": "scene/parchhai-day-town/shots.mjs#castShadow"};
export const draw = M.castShadow;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.daySky(ctx); M.ground(ctx, 700); M.castShadow(ctx, 540, 1500, 1.5, { lag: 0.6 }); }
