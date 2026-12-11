// prop: phone-call-screen - phone call screen (makaan maalik). From kamra-13. Source: assets/scenes/kamra-13.v4.scene.mjs#phone
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scenes/kamra-13.v4.scene.mjs';

export const META = {"name": "phone-call-screen", "type": "prop", "from_reel": "kamra-13", "role": "phone call screen (makaan maalik)", "light": "night", "tags": ["phone", "call", "screen", "kamra", "remake look"], "source": "scenes/kamra-13.v4.scene.mjs#phone"};
export const draw = M.phone;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.phone(ctx, 540, 960, 2.0, t); }
