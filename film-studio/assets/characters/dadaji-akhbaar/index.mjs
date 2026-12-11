// Character: dadaji-akhbaar (grandfather who reads tomorrow's paper) - from reel "kal-ka-akhbaar". Originals look (kit/chars.mjs drawCharacter).
// Import: import { draw, spec, LOOKS } from '<assets>/characters/dadaji-akhbaar/index.mjs'; draw(ctx, x, y, scale, { ...LOOKS.scared })
// x,y = body anchor (head ~250 px above, feet ~720 px below at scale 1). opts: { headOnly, rot }.
import { drawCharacter, SKIN } from '../../kit/chars.mjs';
import { nanaji as nanajiPreset, maa as maaPreset, bunty as buntyPreset, sonu as sonuPreset, mama as mamaPreset } from '../../kits/originals-kit2/cast.mjs';
const dadaji = (o = {}) => nanajiPreset({ clothes: '#efe6d2', ...o });
const mummy = (o = {}) => maaPreset({ clothes: '#c0502a', pallu: '#d86a3a', border: '#e8c050', ...o });
const boy = (o = {}) => buntyPreset({ clothes: '#3f7fb0', mouth: 'neutral', blush: false, ...o });
export const spec = typeof dadaji === 'function' ? dadaji : (o = {}) => ({ ...dadaji, ...o });
export const META = { name: 'dadaji-akhbaar', type: 'character', from: 'kal-ka-akhbaar', role: "grandfather who reads tomorrow's paper", light: 'day', tags: ["old man", "grandfather", "dadaji", "glasses", "newspaper"] };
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
