// set: railway-night-skyline - railway line at night under a city skyline. From remaster-railway-dulhan. Source: assets/scene/remaster-railway-dulhan/lib.mjs#skyline
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/remaster-railway-dulhan/lib.mjs';

export const META = {"name": "railway-night-skyline", "type": "set", "from_reel": "remaster-railway-dulhan", "role": "railway line at night under a city skyline", "light": "night", "tags": ["railway", "tracks", "skyline", "night", "city"], "source": "scene/remaster-railway-dulhan/lib.mjs#skyline"};
export const draw = M.skyline;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.sky(ctx, 1050, { t }); M.moon(ctx, 820, 300, 70); M.clouds(ctx, 1050, t); M.skyline(ctx, 1050, 0); M.treeline(ctx, 1050, 0); M.ground(ctx, 1050); const P = M.makeCam({ y: 1.6 }); M.tracks(ctx, P, { t }); }
