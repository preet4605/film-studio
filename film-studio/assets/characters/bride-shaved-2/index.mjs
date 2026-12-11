// Character: bride-shaved-2 (earlier bride after the curse) - from reel "saas-ki-choti". Originals look (kit/chars.mjs drawCharacter).
// Import: import { draw, spec, LOOKS } from '<assets>/characters/bride-shaved-2/index.mjs'; draw(ctx, x, y, scale, { ...LOOKS.scared })
// x,y = body anchor (head ~250 px above, feet ~720 px below at scale 1). opts: { headOnly, rot }.
import { drawCharacter, SKIN } from '../../kit/chars.mjs';
import { nanaji as nanajiPreset, maa as maaPreset, bunty as buntyPreset, sonu as sonuPreset, mama as mamaPreset } from '../../kits/originals-kit2/cast.mjs';
const saas = (o = {}) => ({ hair: 'bun_white', skin: SKIN.old, clothes: '#7a2a2a', type: 'saree', pallu: '#5a1a1a', border: '#c89a3a', glasses: '#3a2614', bindi: true, bags: true, blush: false, brows: 'neutral', browColor: '#d8d4cc', eyes: { lids: 0.25 }, mouth: 'neutral', ...o });
const meera = (o = {}) => ({ hair: 'braid', skin: SKIN.light, clothes: '#b8202a', type: 'saree', pallu: '#d43a2a', border: '#e8b840', sindoor: true, bindi: true, blush: true, eyes: { lookX: 0, lookY: 0 }, brows: 'neutral', mouth: 'smile', ...o });
const rahul = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#e8dcc0', mustache: 'thin', mustacheColor: '#24160c', eyes: { mode: 'closed' }, mouth: 'open', mouthOpen: 0.3, ...o });
const bride1 = meera({ hair: 'open_long', skin: '#c99a72', mouth: 'neutral', blush: false, sindoor: true, eyes: { lookX: 0.2 } });
const bride2 = meera({ hair: 'open_long', skin: '#b98a62', mouth: 'neutral', blush: false, sindoor: true, mole: [40, 20] });
const shaved1 = (o = {}) => ({ ...bride1, hair: 'shaved', sindoor: false, skin: '#b39478', bags: true, clothes: '#cfc6b4', pallu: '#b2a894', border: '#8a7e68', brows: 'neutral', eyes: { lids: 0.3, lookX: 0.2 }, mouth: 'neutral', ...o });
const shaved2 = (o = {}) => ({ ...bride2, hair: 'shaved', sindoor: false, skin: '#a68a70', bags: true, clothes: '#c4bca8', pallu: '#a89e88', border: '#80745e', brows: 'neutral', eyes: { lids: 0.2 }, mouth: 'neutral', ...o });
export const spec = typeof shaved2 === 'function' ? shaved2 : (o = {}) => ({ ...shaved2, ...o });
export const META = { name: 'bride-shaved-2', type: 'character', from: 'saas-ki-choti', role: "earlier bride after the curse", light: 'night', tags: ["woman", "shaved head", "victim", "pale", "bride"] };
export const LOOKS = {
  neutral: {},
  smile: { mouth: 'smile' },
  talk: { mouth: 'talk', mouthOpen: 0.5 },
  scared: { eyes: { mode: 'scared' }, brows: 'worried', mouth: 'open', mouthOpen: 0.45 },
  angry: { brows: 'angry', mouth: 'frown' },
  sleep: { eyes: { mode: 'closed' }, mouth: 'neutral' },
};
export function draw(ctx, x, y, s = 1, o = {}, opts = {}) { drawCharacter(ctx, spec(o), x, y, s, opts); }
export function preview(ctx) {
  draw(ctx, 400, 640, 1.65);
  for (const [i, k] of ['smile', 'scared', 'angry'].entries()) draw(ctx, 880, 420 + i * 520, 1.05, LOOKS[k], { headOnly: true });
}
