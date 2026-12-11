// prop: clock-face-313 - digital clock face reading 3:13. From kamra-13. Source: assets/scenes/kamra-13.v4.scene.mjs#clockFace
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scenes/kamra-13.v4.scene.mjs';

export const META = {"name": "clock-face-313", "type": "prop", "from_reel": "kamra-13", "role": "digital clock face reading 3:13", "light": "night", "tags": ["clock", "time", "3:13", "kamra", "remake look"], "source": "scenes/kamra-13.v4.scene.mjs#clockFace"};
export const draw = M.clockFace;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.clockFace(ctx, 540, 900, 2.4, '3:13'); }
