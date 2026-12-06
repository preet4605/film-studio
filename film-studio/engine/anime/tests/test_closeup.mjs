import assert from 'node:assert';
import { heldCloseUp, blinkSchedule, HELD_MIN_FRAMES } from '../closeup.mjs';
for (const frames of [24, 30, 42, 90, 168]) {
  const a = heldCloseUp(0, frames, { seed: 3 });
  const b = heldCloseUp(frames - 1, frames, { seed: 3 });
  assert.ok(a.held);
  const push = b.zoom - a.zoom;
  assert.ok(push >= 0.049 && push <= 0.081, `push ${push} in 5-8 %`);
  assert.ok(blinkSchedule(frames, 3).length >= 1, 'at least one blink');
  let blinked = false;
  let prev = null;
  let identical = 0;
  let worst = 0;
  for (let f = 0; f < frames; f++) {
    const s = heldCloseUp(f, frames, { seed: 3 });
    if (s.blink > 0.9) blinked = true;
    const sig = [s.zoom, s.dx, s.dy, s.hairSway, s.glint.x].map((v) => v.toFixed(5)).join();
    identical = prev === sig ? identical + 1 : 0;
    worst = Math.max(worst, identical);
    prev = sig;
  }
  assert.ok(blinked, 'blink reaches closed');
  assert.ok(worst < 30, 'no identical state > 1 s');
}
assert.equal(heldCloseUp(5, 10).held, false);
assert.deepEqual(heldCloseUp(7, 60, { seed: 9 }), heldCloseUp(7, 60, { seed: 9 }), 'deterministic');
assert.equal(HELD_MIN_FRAMES, 24);
console.log('closeup ok');
