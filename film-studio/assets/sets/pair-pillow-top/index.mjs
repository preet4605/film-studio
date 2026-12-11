// set: pair-pillow-top - top-down charpai pillow plane (remake multiplane set; draw returns items for renderStage). From pair-neeche. Source: assets/scenes/pair-neeche.v4.scene.mjs#pillowPlane
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scenes/pair-neeche.v4.scene.mjs';
import * as MP from '../../kits/remake-toon/mp.mjs';
export const META = {"name": "pair-pillow-top", "type": "set", "from_reel": "pair-neeche", "role": "top-down charpai pillow plane (remake multiplane set; draw returns items for renderStage)", "light": "night", "tags": ["pillow", "top down", "charpai", "night", "remake look", "multiplane"], "source": "scenes/pair-neeche.v4.scene.mjs#pillowPlane"};
export const draw = M.pillowPlane;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { const r = M.__shotFn('pillow_place')(W, H, 14.0, 0.5); MP.renderStage(ctx, W, H, r.c, r.items, r.env || {}); }
