// fx: ash-fall - falling ash. From shamshan-raakh.v4.scene. Source: assets/scenes/shamshan-raakh.v4.scene.mjs#ashFX
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scenes/shamshan-raakh.v4.scene.mjs';

export const META = {"name": "ash-fall", "type": "fx", "from_reel": "shamshan-raakh.v4.scene", "role": "falling ash", "light": "night", "tags": ["ash", "raakh", "particles", "shamshan"], "source": "scenes/shamshan-raakh.v4.scene.mjs#ashFX"};
export const draw = M.ashFX;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { ctx.fillStyle = '#0b0d14'; ctx.fillRect(0, 0, W, H); M.ashFX(ctx, W, H, t, 1); }
