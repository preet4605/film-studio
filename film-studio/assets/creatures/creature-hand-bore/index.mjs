// creature: creature-hand-bore - the grey crawler's long hand. From bore-reel. Source: assets/scene/bore-reel-night-bedroom/shots.mjs#creatureHand
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/bore-reel-night-bedroom/shots.mjs';

export const META = {"name": "creature-hand-bore", "type": "creature", "from_reel": "bore-reel", "role": "the grey crawler's long hand", "light": "night", "tags": ["hand", "creature", "grey", "claw"], "source": "scene/bore-reel-night-bedroom/shots.mjs#creatureHand"};
export const draw = M.creatureHand;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.creatureHand(ctx, 540, 960, 2.2, -0.4); }
