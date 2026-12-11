// creature: dangling-foot - foot hanging off the cot edge (the bait). From pair-neeche. Source: assets/scenes/pair-neeche.v4.scene.mjs#footDangle
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scenes/pair-neeche.v4.scene.mjs';

export const META = {"name": "dangling-foot", "type": "creature", "from_reel": "pair-neeche", "role": "foot hanging off the cot edge (the bait)", "light": "night", "tags": ["foot", "leg", "cot", "remake look"], "source": "scenes/pair-neeche.v4.scene.mjs#footDangle"};
export const draw = M.footDangle;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.footDangle(ctx, 540, 500, 700, 2.0); }
