// creature: fog-walker-dhund - figure walking in fog at the beam edge. From dhund-fm. Source: assets/scene/dhund-fm-v3-kit/shots.mjs#walker
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/dhund-fm-v3-kit/shots.mjs';

export const META = {"name": "fog-walker-dhund", "type": "creature", "from_reel": "dhund-fm", "role": "figure walking in fog at the beam edge", "light": "night", "tags": ["figure", "fog", "walker", "silhouette", "dhund"], "source": "scene/dhund-fm-v3-kit/shots.mjs#walker"};
export const draw = M.walker;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.nightAir(ctx); M.walker(ctx, 540, 1500, 1.6, t, 0, 0.5); }
