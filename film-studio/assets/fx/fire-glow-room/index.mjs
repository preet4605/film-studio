// fx: fire-glow-room - flickering firelight spill. From shamshan-raakh.v4.scene. Source: assets/scenes/shamshan-raakh.v4.scene.mjs#fireGlow
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scenes/shamshan-raakh.v4.scene.mjs';
import * as MP from '../../kits/remake-toon/mp.mjs';
export const META = {"name": "fire-glow-room", "type": "fx", "from_reel": "shamshan-raakh.v4.scene", "role": "flickering firelight spill", "light": "night", "tags": ["fire", "glow", "flicker", "firelit"], "source": "scenes/shamshan-raakh.v4.scene.mjs#fireGlow"};
export const draw = M.fireGlow;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { ctx.fillStyle = '#0b0d14'; ctx.fillRect(0, 0, W, H); M.fireGlow(ctx, W, H, MP.cam(0, 0, 0), t, 1); }
