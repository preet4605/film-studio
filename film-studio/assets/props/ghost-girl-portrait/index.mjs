// prop: ghost-girl-portrait - framed portrait of room 13's girl. From kamra-13. Source: assets/scenes/kamra-13.v4.scene.mjs#girlPortrait
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scenes/kamra-13.v4.scene.mjs';

export const META = {"name": "ghost-girl-portrait", "type": "prop", "from_reel": "kamra-13", "role": "framed portrait of room 13's girl", "light": "night", "tags": ["portrait", "photo", "ghost girl", "kamra", "remake look"], "source": "scenes/kamra-13.v4.scene.mjs#girlPortrait"};
export const draw = M.girlPortrait;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.girlPortrait(ctx, 540, 900, 2.0, t); }
