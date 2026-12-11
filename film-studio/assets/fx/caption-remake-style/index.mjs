// fx: caption-remake-style - remake caption style. From toon. Source: assets/kits/remake-toon/toon.mjs#drawCaption
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kits/remake-toon/toon.mjs';

export const META = {"name": "caption-remake-style", "type": "fx", "from_reel": "toon", "role": "remake caption style", "light": "night", "tags": ["caption", "subtitle", "remake look"], "source": "kits/remake-toon/toon.mjs#drawCaption"};
export const draw = M.drawCaption;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { ctx.fillStyle = '#0c1424'; ctx.fillRect(0, 0, W, H); M.drawCaption(ctx, W, H, 'पीछे मत देखना'); }
