// Shot pack: Bed number 6 (Kanpur ICU night shift; the monitor on bed 6 follows your heartbeat). Shots S1..S21 in story order
// ; the plan picks, times and lights them.
// Light per shot: the shot's own motivated sources (bed monitors cyan, corridor tube light, Sister Mercy's desk lamp) are drawn in;
// the plan's light {gam, lift} lifts the night grade with a tone curve so the reel lands at luma 40-55 without flattening it.
import spec from './shots.mjs';

export const META = {
  name: 'icu-bed-six', light: 'night',
  needs: 'timeline lines h1 n1..n16 (Bed number 6 wording, Dec 12 cue edits on n4 and n6)',
  ids: Array.from({ length: 21 }, (_, i) => `S${i + 1}`),
};

const luts = new Map();
function lut(g, lift) {
  const k = `${g}|${lift}`;
  if (!luts.has(k)) luts.set(k, new Uint8ClampedArray(256).map((_, x) => Math.round(lift + (255 - lift) * Math.pow(x / 255, 1 / g))));
  return luts.get(k);
}

export function shotpack(tl, T, P = {}) {
  const S = spec(tl);
  const shots = {};
  S.shots.forEach((s, i) => {
    const d0 = s.draw;
    shots[`S${i + 1}`] = { ...s, flash: '#40507a', draw(ctx, env) {
      d0.call(this, ctx, env);
      const L = this.light || {}; const g = L.gam ?? 1, lift = L.lift ?? 0;
      if (g === 1 && !lift) return;
      const W = ctx.canvas.width, H = ctx.canvas.height, im = ctx.getImageData(0, 0, W, H), d = im.data, M = lut(g, lift);
      for (let k = 0; k < d.length; k += 4) { d[k] = M[d[k]]; d[k + 1] = M[d[k + 1]]; d[k + 2] = M[d[k + 2]]; }
      ctx.putImageData(im, 0, 0);
    } };
  });
  return { shots, light: (s, l) => ({ ...l }), post: null, keywords: S.keywords, capY: S.capY };
}
