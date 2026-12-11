// set: kamra-corridor - hotel corridor with doors (remake multiplane set; draw returns items for renderStage). From kamra-13. Source: assets/scenes/kamra-13.v4.scene.mjs#corridor
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scenes/kamra-13.v4.scene.mjs';
import * as MP from '../../kits/remake-toon/mp.mjs';
export const META = {"name": "kamra-corridor", "type": "set", "from_reel": "kamra-13", "role": "hotel corridor with doors (remake multiplane set; draw returns items for renderStage)", "light": "night", "tags": ["corridor", "hotel", "doors", "night", "remake look", "multiplane"], "source": "scenes/kamra-13.v4.scene.mjs#corridor"};
export const draw = M.corridor;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { const r = M.__shotFn('corridor_girl')(W, H, 47.0, 0.5); MP.renderStage(ctx, W, H, r.c, r.items, r.env || {}); }
