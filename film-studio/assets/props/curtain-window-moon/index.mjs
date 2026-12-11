// prop: curtain-window-moon - curtained window with moon gap. From bore-reel. Source: assets/scene/bore-reel-night-bedroom/shots.mjs#curtainWindow
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/bore-reel-night-bedroom/shots.mjs';

export const META = {"name": "curtain-window-moon", "type": "prop", "from_reel": "bore-reel", "role": "curtained window with moon gap", "light": "night", "tags": ["window", "curtain", "moon", "bedroom", "bore"], "source": "scene/bore-reel-night-bedroom/shots.mjs#curtainWindow"};
export const draw = M.curtainWindow;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.wall(ctx); M.curtainWindow(ctx, 240, 300, 600, 900); }
