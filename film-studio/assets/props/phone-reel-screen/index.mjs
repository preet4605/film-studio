// prop: phone-reel-screen - phone showing a reel with UI. From bore-reel. Source: assets/scene/bore-reel-night-bedroom/shots.mjs#phoneFront
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/bore-reel-night-bedroom/shots.mjs';

export const META = {"name": "phone-reel-screen", "type": "prop", "from_reel": "bore-reel", "role": "phone showing a reel with UI", "light": "night", "tags": ["phone", "reel", "screen", "ui", "bore"], "source": "scene/bore-reel-night-bedroom/shots.mjs#phoneFront"};
export const draw = M.phoneFront;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.phoneFront(ctx, 540, 960, 1.8, {}); }
