// prop: radio-panel-fm - car radio display (00.0). From dhund-fm. Source: assets/scene/dhund-fm-v3-kit/shots.mjs#radioPanel
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/dhund-fm-v3-kit/shots.mjs';

export const META = {"name": "radio-panel-fm", "type": "prop", "from_reel": "dhund-fm", "role": "car radio display (00.0)", "light": "night", "tags": ["radio", "fm", "display", "car", "dhund"], "source": "scene/dhund-fm-v3-kit/shots.mjs#radioPanel"};
export const draw = M.radioPanel;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.radioPanel(ctx, 540, 960, 1.8, { freq: '00.0', t }); }
