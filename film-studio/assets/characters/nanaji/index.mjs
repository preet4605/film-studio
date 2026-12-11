// Character: nanaji (grandfather (dead, sends voice notes)) - from reel "nanaji-ka-voice-note". Originals look (kit/chars.mjs drawCharacter).
// Import: import { draw, spec, LOOKS } from '<assets>/characters/nanaji/index.mjs'; draw(ctx, x, y, scale, { ...LOOKS.scared })
// x,y = body anchor (head ~250 px above, feet ~720 px below at scale 1). opts: { headOnly, rot }.
import { drawCharacter, SKIN } from '../../kit/chars.mjs';
import { nanaji as nanajiPreset, maa as maaPreset, bunty as buntyPreset, sonu as sonuPreset, mama as mamaPreset } from '../../kits/originals-kit2/cast.mjs';
const nanaji = (o = {}) => ({ hair: 'bald_white', skin: SKIN.old, clothes: '#efe8d8', mustache: 'bushy', mustacheColor: '#ece8e0', glasses: '#3a2614', bags: true, blush: false, browColor: '#e4e0d8', browThick: 9, brows: 'neutral', eyes: { lids: 0.2 }, mouth: 'smile', ...o });
const nani = (o = {}) => ({ hair: 'bun_white', skin: SKIN.old, clothes: '#ecebe6', type: 'saree', pallu: '#dcdad2', border: '#a8a8a8', glasses: '#4a3a2a', bags: true, blush: false, browColor: '#d8d4cc', brows: 'neutral', eyes: { lids: 0.3 }, mouth: 'neutral', ...o });
const mama = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#5a6a7e', mustache: 'bushy', mustacheColor: '#1c120a', bags: true, blush: false, browThick: 10, brows: 'neutral', eyes: { lids: 0.15 }, mouth: 'neutral', ...o });
const pinky = (o = {}) => ({ hair: 'open_long', skin: SKIN.light, clothes: '#3a6aa8', bindi: '#b01a2a', blush: true, brows: 'neutral', eyes: { lookX: 0 }, mouth: 'neutral', ...o });
export const spec = typeof nanaji === 'function' ? nanaji : (o = {}) => ({ ...nanaji, ...o });
export const META = { name: 'nanaji', type: 'character', from: 'nanaji-ka-voice-note', role: "grandfather (dead, sends voice notes)", light: 'night', tags: ["old man", "grandfather", "nanaji", "glasses", "mustache", "dead"] };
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
