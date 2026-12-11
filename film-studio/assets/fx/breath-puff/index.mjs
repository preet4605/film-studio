// fx: breath-puff - cold breath puff. From shots. Source: assets/scene/bore-reel-night-bedroom/shots.mjs#breathPuff
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/bore-reel-night-bedroom/shots.mjs';

export const META = {"name": "breath-puff", "type": "fx", "from_reel": "shots", "role": "cold breath puff", "light": "night", "tags": ["breath", "vapour", "cold", "winter"], "source": "scene/bore-reel-night-bedroom/shots.mjs#breathPuff"};
export const draw = M.breathPuff;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { ctx.fillStyle = '#0c1424'; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.translate(540, 900); ctx.scale(4, 4); M.breathPuff(ctx, 0, 0, 1.0, 2.6, 1); ctx.restore(); }
