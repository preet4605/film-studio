// fx: end-card - end card. From shamshan-raakh.v4.scene. Source: assets/scenes/shamshan-raakh.v4.scene.mjs#endCard
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scenes/shamshan-raakh.v4.scene.mjs';

export const META = {"name": "end-card", "type": "fx", "from_reel": "shamshan-raakh.v4.scene", "role": "end card", "light": "night", "tags": ["end card", "outro"], "source": "scenes/shamshan-raakh.v4.scene.mjs#endCard"};
export const draw = M.endCard;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.endCard(ctx, W, H, t + 2); }
