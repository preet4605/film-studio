// prop: phone-chat - phone with chat screen. From originals. Source: assets/kits/originals-kit2/props.mjs#phone
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/originals-kit2/props.mjs';

export const META = {"name": "phone-chat", "type": "prop", "from_reel": "originals", "role": "phone with chat screen", "light": "night", "tags": ["phone", "mobile", "chat", "screen", "originals look"], "source": "kits/originals-kit2/props.mjs#phone"};
export const draw = M.phone;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.phone(ctx, 540, 960, 1.0); }
