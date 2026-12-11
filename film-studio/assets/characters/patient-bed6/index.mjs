// Character: patient-bed6 (patient in bed 6 (you)) - from reel "bed-number-6". Originals look (kit/chars.mjs drawCharacter).
// Import: import { draw, spec, LOOKS } from '<assets>/characters/patient-bed6/index.mjs'; draw(ctx, x, y, scale, { ...LOOKS.scared })
// x,y = body anchor (head ~250 px above, feet ~720 px below at scale 1). opts: { headOnly, rot }.
import { drawCharacter, SKIN } from '../../kit/chars.mjs';
import { nanaji as nanajiPreset, maa as maaPreset, bunty as buntyPreset, sonu as sonuPreset, mama as mamaPreset } from '../../kits/originals-kit2/cast.mjs';
const nurse = (o = {}) => sonuPreset({ clothes: '#e6eef0', mustache: false, eyes: { lookX: 0 }, ...o });
const patient = (o = {}) => sonuPreset({ clothes: '#9fb0b8', mustache: false, skin: '#c9b377', bags: true, blush: false, eyes: { mode: 'closed', lids: 1 }, mouth: 'open', mouthOpen: 0.25, life: 0, ...o });
const mercy = (o = {}) => ({ hair: 'open_long', skin: SKIN.light, bindi: '#902030', clothes: '#eef2f2', blush: false, bags: true, brows: 'neutral', eyes: { lids: 0.3 }, mouth: 'smile', ...o });
const verma = (o = {}) => mamaPreset({ clothes: '#f2f2f2', glasses: '#202020', mouth: 'neutral', brows: 'angry', eyes: { lids: 0.35, lookY: 0.5 }, ...o });
export const spec = typeof patient === 'function' ? patient : (o = {}) => ({ ...patient, ...o });
export const META = { name: 'patient-bed6', type: 'character', from: 'bed-number-6', role: "patient in bed 6 (you)", light: 'night', tags: ["patient", "man", "hospital", "icu", "closed eyes", "sick"] };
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
