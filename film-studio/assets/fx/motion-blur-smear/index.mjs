// fx: motion-blur-smear - whip-pan motion smear. From shamshan-raakh.v4.scene. Source: assets/scenes/shamshan-raakh.v4.scene.mjs#motionBlurSmear
// draw = the original function (same arguments as in the source); preview(ctx, W, H, t) shows it on a 1080x1920 frame.
import * as M from '../../scenes/shamshan-raakh.v4.scene.mjs';
import * as S from '../../kit/sets.mjs';

export const META = {"name": "motion-blur-smear", "type": "fx", "from_reel": "shamshan-raakh.v4.scene", "role": "whip-pan motion smear", "light": "night", "tags": ["whip", "motion blur", "smear", "transition"], "source": "scenes/shamshan-raakh.v4.scene.mjs#motionBlurSmear"};
export const draw = M.motionBlurSmear;
export function preview(ctx, W = 1080, H = 1920, t = 1.2) { S.nightSky(ctx); S.rooftops(ctx); M.motionBlurSmear(ctx, W, H, 1); }
