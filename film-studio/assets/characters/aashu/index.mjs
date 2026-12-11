// Character: aashu - Aashu (pink checked dress, pink bow), Boring reel. Unit drawing: head at origin, ~300 px tall at scale 1.
// Parts: aashuHead, aashuUpper, aashuLying, aashuBack, terrorEyes, bow, gingham. o = { t, eyes, mouth, ... } per function.
import { aashuHead, aashuUpper, aashuLying, aashuBack, terrorEyes, bow, gingham, AASHU_SKIN, PINK } from './chars_aashu.mjs';
export { aashuHead, aashuUpper, aashuLying, aashuBack, terrorEyes, bow, gingham, AASHU_SKIN, PINK };
export const META = { name: 'aashu', type: 'character', from: 'bore-reel', role: 'Aashu, girl who calls every reel boring', light: 'night', tags: ['girl','child','pink dress','bow','phone','night','bedroom'] };
export function draw(ctx, x, y, s = 1, o = {}, part = 'upper') { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); if (part === 'upper') { aashuUpper(ctx, o); aashuHead(ctx, o); } else if (part === 'lying') aashuLying(ctx, o); else if (part === 'back') aashuBack(ctx, o); else aashuHead(ctx, o); ctx.restore(); }
export function preview(ctx) { draw(ctx, 540, 420, 1.9, { t: 1 }, 'upper'); draw(ctx, 540, 1500, 1.2, { t: 1 }, 'lying'); }
