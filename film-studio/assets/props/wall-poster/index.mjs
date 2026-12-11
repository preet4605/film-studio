// prop: wall-poster - wall poster. From bore-reel. Source: assets/scene/bore-reel-night-bedroom/shots.mjs#poster
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/bore-reel-night-bedroom/shots.mjs';

export const META = {"name": "wall-poster", "type": "prop", "from_reel": "bore-reel", "role": "wall poster", "light": "night", "tags": ["poster", "wall", "bedroom", "bore"], "source": "scene/bore-reel-night-bedroom/shots.mjs#poster"};
export const draw = M.poster;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.wall(ctx); M.poster(ctx, 300, 500, 480, 640, '#c94f8a', '#4a2a6a'); }
