// set: kamra-uncle-room - owner uncle's room (remake multiplane set; draw returns items for renderStage). From kamra-13. Source: assets/scenes/kamra-13.v4.scene.mjs#uncleRoom
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scenes/kamra-13.v4.scene.mjs';
import * as MP from '../../kits/remake-toon/mp.mjs';
export const META = {"name": "kamra-uncle-room", "type": "set", "from_reel": "kamra-13", "role": "owner uncle's room (remake multiplane set; draw returns items for renderStage)", "light": "night", "tags": ["room", "uncle", "phone", "night", "remake look", "multiplane"], "source": "scenes/kamra-13.v4.scene.mjs#uncleRoom"};
export const draw = M.uncleRoom;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { const r = M.__shotFn('uncle_phone')(W, H, 64.0, 0.5); MP.renderStage(ctx, W, H, r.c, r.items, r.env || {}); }
