// set: pair-under-cot - under the cot, eyes (remake multiplane set; draw returns items for renderStage). From pair-neeche. Source: assets/scenes/pair-neeche.v4.scene.mjs#underCot
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scenes/pair-neeche.v4.scene.mjs';
import * as MP from '../../kits/remake-toon/mp.mjs';
export const META = {"name": "pair-under-cot", "type": "set", "from_reel": "pair-neeche", "role": "under the cot, eyes (remake multiplane set; draw returns items for renderStage)", "light": "night", "tags": ["under cot", "eyes", "night", "remake look", "multiplane"], "source": "scenes/pair-neeche.v4.scene.mjs#underCot"};
export const draw = M.underCot;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { const r = M.__shotFn('eyes_under')(W, H, 49.0, 0.5); MP.renderStage(ctx, W, H, r.c, r.items, r.env || {}); }
