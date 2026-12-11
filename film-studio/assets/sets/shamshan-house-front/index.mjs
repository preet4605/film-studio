// set: shamshan-house-front - house front door at night (remake multiplane set; draw returns items for renderStage). From shamshan-raakh. Source: assets/scenes/shamshan-raakh.v4.scene.mjs#houseFront
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scenes/shamshan-raakh.v4.scene.mjs';
import * as MP from '../../kits/remake-toon/mp.mjs';
export const META = {"name": "shamshan-house-front", "type": "set", "from_reel": "shamshan-raakh", "role": "house front door at night (remake multiplane set; draw returns items for renderStage)", "light": "night", "tags": ["house", "door", "night", "remake look", "multiplane"], "source": "scenes/shamshan-raakh.v4.scene.mjs#houseFront"};
export const draw = M.houseFront;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { const r = M.__shotFn('door')(W, H, 44.5, 0.5); MP.renderStage(ctx, W, H, r.c, r.items, r.env || {}); }
