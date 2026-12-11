// Character: dada-ghost (dadaji as a ghost) - from reel "naai-ki-dukaan". Originals look (kit/chars.mjs drawCharacter).
// Import: import { draw, spec, LOOKS } from '<assets>/characters/dada-ghost/index.mjs'; draw(ctx, x, y, scale, { ...LOOKS.scared })
// x,y = body anchor (head ~250 px above, feet ~720 px below at scale 1). opts: { headOnly, rot }.
import { drawCharacter, SKIN } from '../../kit/chars.mjs';
import { nanaji as nanajiPreset, maa as maaPreset, bunty as buntyPreset, sonu as sonuPreset, mama as mamaPreset } from '../../kits/originals-kit2/cast.mjs';
const sonu = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#3d6ea3', mustache: 'thin', mustacheColor: '#24160c', eyes: { lookX: 0, lookY: 0 }, brows: 'neutral', mouth: 'neutral', ...o });
const dada = (o = {}) => ({ hair: 'bald_white', skin: SKIN.old, clothes: '#ece4d0', type: 'shawl', shawl: '#7a5236', eyes: { lids: 0.28 }, brows: 'neutral', browColor: '#ece8e0', mustache: 'bushy', beard: '#e4e0d8', mole: [54, 16], bags: true, ...o });
const ghost = (o = {}) => dada({ life: 0.25, skin: SKIN.dead, eyes: { mode: 'closed' }, blush: false, lightDir: 1, ...o });
export const spec = typeof ghost === 'function' ? ghost : (o = {}) => ({ ...ghost, ...o });
export const META = { name: 'dada-ghost', type: 'character', from: 'naai-ki-dukaan', role: "dadaji as a ghost", light: 'night', tags: ["ghost", "old man", "dead", "pale", "closed eyes"] };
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
