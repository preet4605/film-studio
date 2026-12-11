// creature: claw-hand-under-cot - grey claw hand reaching up from under the cot. From pair-neeche. Source: assets/scenes/pair-neeche.v4.scene.mjs#clawHand
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scenes/pair-neeche.v4.scene.mjs';

export const META = {"name": "claw-hand-under-cot", "type": "creature", "from_reel": "pair-neeche", "role": "grey claw hand reaching up from under the cot", "light": "night", "tags": ["hand", "claw", "ghost", "reach", "remake look"], "source": "scenes/pair-neeche.v4.scene.mjs#clawHand"};
export const draw = M.clawHand;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.clawHand(ctx, 540, 1100, 2.4, -0.3); }
