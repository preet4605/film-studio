// prop: wall-clock - wall clock, any time. From originals. Source: assets/kit/sets.mjs#wallClock
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kit/sets.mjs';

export const META = {"name": "wall-clock", "type": "prop", "from_reel": "originals", "role": "wall clock, any time", "light": "day", "tags": ["clock", "time", "wall", "originals look"], "source": "kit/sets.mjs#wallClock"};
export const draw = M.wallClock;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { M.wallClock(ctx, 540, 900, 260, 3, 13); }
