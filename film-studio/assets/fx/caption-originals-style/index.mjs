// fx: caption-originals-style - Devanagari caption, white with yellow keyword. From core. Source: assets/kit/core.mjs#drawCaption
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../kit/core.mjs';
import * as S from '../../kit/sets.mjs';

export const META = {"name": "caption-originals-style", "type": "fx", "from_reel": "core", "role": "Devanagari caption, white with yellow keyword", "light": "night", "tags": ["caption", "subtitle", "hindi", "yellow keyword"], "source": "kit/core.mjs#drawCaption"};
export const draw = M.drawCaption;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { S.nightSky(ctx); M.drawCaption(ctx, 'रात को दरवाज़ा मत खोलना', ['दरवाज़ा']); }
