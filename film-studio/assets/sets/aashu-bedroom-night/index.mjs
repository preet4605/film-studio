// set: aashu-bedroom-night - Aashu's moonlit bedroom: wall, curtain window, bed side, almirah. From bore-reel. Source: assets/scene/bore-reel-v2-2-kit/b22kit/shots.mjs#roomWall
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scene/bore-reel-v2-2-kit/b22kit/shots.mjs';

export const META = {"name": "aashu-bedroom-night", "type": "set", "from_reel": "bore-reel", "role": "Aashu's moonlit bedroom: wall, curtain window, bed side, almirah", "light": "night", "tags": ["bedroom", "night", "bed", "almirah", "moonlight", "girl room"], "source": "scene/bore-reel-v2-2-kit/b22kit/shots.mjs#roomWall"};
export const draw = M.roomWall;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.roomWall(ctx, t); M.floor(ctx); M.bedSide(ctx, t); M.almirah(ctx); }
