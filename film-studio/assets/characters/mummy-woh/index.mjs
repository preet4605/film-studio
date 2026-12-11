// Character: mummy-woh (mother (and the thing using her voice)) - from reel "woh-kaun-tha". Originals look (kit/chars.mjs drawCharacter).
// Import: import { draw, spec, LOOKS } from '<assets>/characters/mummy-woh/index.mjs'; draw(ctx, x, y, scale, { ...LOOKS.scared })
// x,y = body anchor (head ~250 px above, feet ~720 px below at scale 1). opts: { headOnly, rot }.
import { drawCharacter, SKIN } from '../../kit/chars.mjs';
import { nanaji as nanajiPreset, maa as maaPreset, bunty as buntyPreset, sonu as sonuPreset, mama as mamaPreset } from '../../kits/originals-kit2/cast.mjs';
const girl = (o = {}) => ({ hair: 'open_long', skin: SKIN.light, clothes: '#6a4a8a', blush: true, brows: 'neutral', eyes: {}, mouth: 'neutral', ...o });
const mummy = (o = {}) => ({ hair: 'bun_white', hairColor: '#1d120c', skin: SKIN.brown, clothes: '#a84050', type: 'saree', pallu: '#c85a6a', border: '#e0b040', sindoor: true, bindi: '#b01a2a', blush: false, bags: true, brows: 'neutral', eyes: { mode: 'closed' }, mouth: 'neutral', ...o });
export const spec = typeof mummy === 'function' ? mummy : (o = {}) => ({ ...mummy, ...o });
export const META = { name: 'mummy-woh', type: 'character', from: 'woh-kaun-tha', role: "mother (and the thing using her voice)", light: 'night', tags: ["woman", "mother", "saree", "imposter"] };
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
