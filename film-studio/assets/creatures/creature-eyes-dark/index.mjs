// creature: creature-eyes-dark - two eyes opening in the dark. From bore-reel. Source: assets/scene/bore-reel-night-bedroom/shots.mjs#creatureEyes
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/bore-reel-night-bedroom/shots.mjs';

export const META = {"name": "creature-eyes-dark", "type": "creature", "from_reel": "bore-reel", "role": "two eyes opening in the dark", "light": "night", "tags": ["eyes", "dark", "creature", "glow"], "source": "scene/bore-reel-night-bedroom/shots.mjs#creatureEyes"};
export const draw = M.creatureEyes;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, W, H); M.creatureEyes(ctx, 540, 960, 9); }
