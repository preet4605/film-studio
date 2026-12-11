// prop: almirah-tall - tall almirah (bore v2c). From bore-reel. Source: assets/scene/bore-reel-v2-2-kit/b22kit/shots.mjs#almirah
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/bore-reel-v2-2-kit/b22kit/shots.mjs';

export const META = {"name": "almirah-tall", "type": "prop", "from_reel": "bore-reel", "role": "tall almirah (bore v2c)", "light": "night", "tags": ["almirah", "cupboard", "bedroom", "bore"], "source": "scene/bore-reel-v2-2-kit/b22kit/shots.mjs#almirah"};
export const draw = M.almirah;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.almirah(ctx, 375, 400, 330, 880); }
