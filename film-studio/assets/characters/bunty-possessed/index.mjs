// Character: bunty-possessed (possessed boy) - from reel "kunde-ka-kuan". Originals look (kit/chars.mjs drawCharacter).
// Import: import { draw, spec, LOOKS } from '<assets>/characters/bunty-possessed/index.mjs'; draw(ctx, x, y, scale, { ...LOOKS.scared })
// x,y = body anchor (head ~250 px above, feet ~720 px below at scale 1). opts: { headOnly, rot }.
import { drawCharacter, SKIN } from '../../kit/chars.mjs';
import { nanaji as nanajiPreset, maa as maaPreset, bunty as buntyPreset, sonu as sonuPreset, mama as mamaPreset } from '../../kits/originals-kit2/cast.mjs';
const bunty = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#e0a030', eyes: { size: 1.08 }, brows: 'neutral', mouth: 'smile', blush: true, ...o });
const possessed = (o = {}) => bunty({ life: 0.3, eyes: { size: 1.08, sclera: '#15151c', irisColor: '#050505', pupilColor: '#050505', glowPupil: 'rgba(225,240,255,0.95)', iris: 12 }, blush: false, ...o });
const dadi = (o = {}) => ({ hair: 'bun_white', skin: SKIN.old, clothes: '#e8e0cc', type: 'shawl', shawl: '#6a4a6a', bags: true, blush: false, bindi: true, browColor: '#d8d4cc', eyes: { lids: 0.3 }, mouth: 'neutral', ...o });
const maa = (o = {}) => ({ hair: 'braid', skin: SKIN.light, clothes: '#2f7a4a', type: 'saree', pallu: '#3a9a5a', border: '#e0b040', sindoor: true, bindi: true, mouth: 'talk', mouthOpen: 0.5, ...o });
export const spec = typeof possessed === 'function' ? possessed : (o = {}) => ({ ...possessed, ...o });
export const META = { name: 'bunty-possessed', type: 'character', from: 'kunde-ka-kuan', role: "possessed boy", light: 'night', tags: ["possessed", "boy", "child", "black eyes", "glowing pupils", "creature"] };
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
