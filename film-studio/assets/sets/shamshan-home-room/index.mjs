// set: shamshan-home-room - home room with sofa (remake multiplane set; draw returns items for renderStage). From shamshan-raakh. Source: assets/scenes/shamshan-raakh.v4.scene.mjs#room
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scenes/shamshan-raakh.v4.scene.mjs';
import * as MP from '../../kits/remake-toon/mp.mjs';
export const META = {"name": "shamshan-home-room", "type": "set", "from_reel": "shamshan-raakh", "role": "home room with sofa (remake multiplane set; draw returns items for renderStage)", "light": "night", "tags": ["room", "sofa", "home", "night", "remake look", "multiplane"], "source": "scenes/shamshan-raakh.v4.scene.mjs#room"};
export const draw = M.room;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { const r = M.__shotFn('sofa_reveal')(W, H, 66.0, 0.5); MP.renderStage(ctx, W, H, r.c, r.items, r.env || {}); }
