// set: dhund-fog-highway - foggy highway through the windshield, headlight beams, figures at the beam edge, km milestone. From dhund-fm. Source: assets/scene/dhund-fm-v3-kit/shots.mjs#windshieldView
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/dhund-fm-v3-kit/shots.mjs';

export const META = {"name": "dhund-fog-highway", "type": "set", "from_reel": "dhund-fm", "role": "foggy highway through the windshield, headlight beams, figures at the beam edge, km milestone", "light": "night", "tags": ["highway", "fog", "road", "headlights", "windshield", "car", "night"], "source": "scene/dhund-fm-v3-kit/shots.mjs#windshieldView"};
export const draw = M.windshieldView;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.windshieldView(ctx, t, { people: 4, milestone: 1 }); }
