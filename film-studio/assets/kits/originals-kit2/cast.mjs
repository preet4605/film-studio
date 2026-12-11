import * as CORE from './kit/core.mjs';
const { W, clamp, lerp, smooth, easeOut, easeInOut, off, ellipse, rrect, fillStroke, poly, radial, linear, dust, fog, lightShaft, glow, vignette, grain, wash, chroma, rimLight, FONT, mulberry32 } = CORE;
const OUT = '#24150c'; // house outline colour
import { SKIN, drawHead, drawBody, drawCharacter, drawHand, drawSilhouette } from './kit/chars.mjs';
import * as SETS from './kit/sets.mjs';
const { nightSky, rooftops, road, pole, amberWall, tileFloor, hangingBulb, lantern, wallClock, framedPicture, devText, marigoldGarland, diya } = SETS;
const H = 1920;
export { SKIN, drawCharacter, drawHand, drawSilhouette };
// Character presets from the originals (Nanaji, Naai, Kunde, Saas ki choti). Each returns drawCharacter opts; pass overrides for expression.
// from nanaji
export const nanaji = (o = {}) => ({ hair: 'bald_white', skin: SKIN.old, clothes: '#efe8d8', mustache: 'bushy', mustacheColor: '#ece8e0', glasses: '#3a2614', bags: true, blush: false, browColor: '#e4e0d8', browThick: 9, brows: 'neutral', eyes: { lids: 0.2 }, mouth: 'smile', ...o });
// from nanaji
export const nani = (o = {}) => ({ hair: 'bun_white', skin: SKIN.old, clothes: '#ecebe6', type: 'saree', pallu: '#dcdad2', border: '#a8a8a8', glasses: '#4a3a2a', bags: true, blush: false, browColor: '#d8d4cc', brows: 'neutral', eyes: { lids: 0.3 }, mouth: 'neutral', ...o });
// from nanaji
export const mama = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#5a6a7e', mustache: 'bushy', mustacheColor: '#1c120a', bags: true, blush: false, browThick: 10, brows: 'neutral', eyes: { lids: 0.15 }, mouth: 'neutral', ...o });
// from nanaji
export const pinky = (o = {}) => ({ hair: 'open_long', skin: SKIN.light, clothes: '#3a6aa8', bindi: '#b01a2a', blush: true, brows: 'neutral', eyes: { lookX: 0 }, mouth: 'neutral', ...o });
// from naai
export const sonu = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#3d6ea3', mustache: 'thin', mustacheColor: '#24160c', eyes: { lookX: 0, lookY: 0 }, brows: 'neutral', mouth: 'neutral', ...o });
// from naai
export const dada = (o = {}) => ({ hair: 'bald_white', skin: SKIN.old, clothes: '#ece4d0', type: 'shawl', shawl: '#7a5236', eyes: { lids: 0.28 }, brows: 'neutral', browColor: '#ece8e0', mustache: 'bushy', beard: '#e4e0d8', mole: [54, 16], bags: true, ...o });
// from kuan
export const bunty = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#e0a030', eyes: { size: 1.08 }, brows: 'neutral', mouth: 'smile', blush: true, ...o });
// from kuan
export const dadi = (o = {}) => ({ hair: 'bun_white', skin: SKIN.old, clothes: '#e8e0cc', type: 'shawl', shawl: '#6a4a6a', bags: true, blush: false, bindi: true, browColor: '#d8d4cc', eyes: { lids: 0.3 }, mouth: 'neutral', ...o });
// from kuan
export const maa = (o = {}) => ({ hair: 'braid', skin: SKIN.light, clothes: '#2f7a4a', type: 'saree', pallu: '#3a9a5a', border: '#e0b040', sindoor: true, bindi: true, mouth: 'talk', mouthOpen: 0.5, ...o });
// from choti
export const saas = (o = {}) => ({ hair: 'bun_white', skin: SKIN.old, clothes: '#7a2a2a', type: 'saree', pallu: '#5a1a1a', border: '#c89a3a', glasses: '#3a2614', bindi: true, bags: true, blush: false, brows: 'neutral', browColor: '#d8d4cc', eyes: { lids: 0.25 }, mouth: 'neutral', ...o });
// from choti
export const meera = (o = {}) => ({ hair: 'braid', skin: SKIN.light, clothes: '#b8202a', type: 'saree', pallu: '#d43a2a', border: '#e8b840', sindoor: true, bindi: true, blush: true, eyes: { lookX: 0, lookY: 0 }, brows: 'neutral', mouth: 'smile', ...o });
// from choti
export const rahul = (o = {}) => ({ hair: 'short', skin: SKIN.brown, clothes: '#e8dcc0', mustache: 'thin', mustacheColor: '#24160c', eyes: { mode: 'closed' }, mouth: 'open', mouthOpen: 0.3, ...o });
