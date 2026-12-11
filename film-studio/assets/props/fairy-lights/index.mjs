// prop: fairy-lights - string of fairy lights, some dead. From bore-reel. Source: assets/scene/bore-reel-night-bedroom/shots.mjs#fairyLights
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/bore-reel-night-bedroom/shots.mjs';

export const META = {"name": "fairy-lights", "type": "prop", "from_reel": "bore-reel", "role": "string of fairy lights, some dead", "light": "night", "tags": ["fairy lights", "string lights", "bedroom", "bore"], "source": "scene/bore-reel-night-bedroom/shots.mjs#fairyLights"};
export const draw = M.fairyLights;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.wall(ctx); M.fairyLights(ctx, [[60, 400], [540, 560], [1020, 400]], t); }
