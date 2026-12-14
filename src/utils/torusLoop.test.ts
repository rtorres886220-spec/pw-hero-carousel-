/// <reference types="node" />
import test from 'node:test';
import assert from 'node:assert/strict';
import { LOOP_SECONDS, TO_RING, TO_TORNADO, TO_TORUS, loopTime, morphWeights, swing } from './torusLoop.ts';

const close = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) <= eps;

test('loopTime wraps into [0, LOOP_SECONDS)', () => {
  assert.equal(loopTime(0), 0);
  assert.ok(close(loopTime(LOOP_SECONDS + 4.5), 4.5));
  assert.ok(close(loopTime(-1), LOOP_SECONDS - 1));
});

test('the loop runs torus, tornado, smoke ring, torus', () => {
  assert.deepEqual(morphWeights(1), { tornado: 0, ring: 0 });
  assert.deepEqual(morphWeights(10), { tornado: 1, ring: 0 });
  assert.deepEqual(morphWeights(18), { tornado: 0, ring: 1 });
  assert.deepEqual(morphWeights(27), { tornado: 0, ring: 0 });
  // windows are in order and inside the loop
  assert.ok(TO_TORNADO[1] <= TO_RING[0] && TO_RING[1] <= TO_TORUS[0] && TO_TORUS[1] < LOOP_SECONDS);
});

test('weights never sum past 1 and move smoothly, across the loop seam too', () => {
  const dt = 1 / 120;
  let prev = morphWeights(-dt);
  for (let t = 0; t <= 2 * LOOP_SECONDS; t += dt) {
    const w = morphWeights(t);
    assert.ok(w.tornado >= 0 && w.ring >= 0 && w.tornado + w.ring <= 1 + 1e-12, `sum at ${t}`);
    assert.ok(Math.abs(w.tornado - prev.tornado) < 0.01 && Math.abs(w.ring - prev.ring) < 0.01, `jump at ${t}`);
    prev = w;
  }
});

test('the pose and the shape repeat every loop', () => {
  for (const t of [0, 2.3, 7, 14.5, 19, 23.2, 29.9]) {
    const a = morphWeights(t);
    const b = morphWeights(t + LOOP_SECONDS);
    assert.ok(close(a.tornado, b.tornado) && close(a.ring, b.ring), `weights at ${t}`);
    const [x1, y1] = swing(t);
    const [x2, y2] = swing(t + 3 * LOOP_SECONDS);
    assert.ok(close(x1, x2, 1e-9) && close(y1, y2, 1e-9), `swing at ${t}`);
  }
});

test('the swing stays within about 32 degrees, so the fur never closes into a ball', () => {
  for (let s = 0; s < LOOP_SECONDS; s += 0.1) {
    const [x, y] = swing(s);
    assert.ok(Math.abs(x) <= 0.55 + 1e-12 && Math.abs(y - Math.PI / 2) <= 0.55 + 1e-12);
  }
});
