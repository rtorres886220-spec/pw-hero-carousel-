/// <reference types="node" />
import test from 'node:test';
import assert from 'node:assert/strict';
import { easeScrollTween, scrollTweenDuration } from './smoothScroll';

test('easeScrollTween starts and ends where asked, and never runs backwards or past the end', () => {
  const cases: Array<[from: number, to: number, startVelocity: number]> = [
    [0, 800, 0],
    [800, 0, 0],
    [1000, 1800, 2.5], // already moving toward the card
    [1000, 1800, 40], // moving far faster than the tween needs
    [1000, 1800, -3], // moving away from it
    [2400, 2300, 1.2], // settling back against the motion
  ];
  for (const [from, to, v] of cases) {
    const duration = scrollTweenDuration(to - from);
    assert.equal(easeScrollTween(from, to, v, duration, 0), from);
    assert.equal(easeScrollTween(from, to, v, duration, duration), to);
    const dir = Math.sign(to - from);
    let last = from;
    for (let t = 0; t <= duration; t += 4) {
      const y = easeScrollTween(from, to, v, duration, t);
      assert.ok((y - last) * dir >= -1e-9, `runs backwards at ${t}ms (${from}→${to}, v=${v})`);
      assert.ok((to - y) * dir >= -1e-9, `passes the end at ${t}ms (${from}→${to}, v=${v})`);
      last = y;
    }
  }
});

test('easeScrollTween picks up the speed the page already has', () => {
  const from = 1000;
  const to = 1800;
  const v = 2; // px/ms
  const duration = scrollTweenDuration(to - from);
  const firstMs = 1;
  const speed = (easeScrollTween(from, to, v, duration, firstMs) - from) / firstMs;
  assert.ok(Math.abs(speed - v) < 0.05, `starts at ${speed} px/ms, not ${v}`);
  // From rest it starts gently instead of jumping a fifth of the way on frame 1
  const restFirstFrame = easeScrollTween(from, to, 0, duration, 16.7) - from;
  assert.ok(restFirstFrame < 0.02 * (to - from));
});

test('scrollTweenDuration keeps short hops quick and long trips under a second', () => {
  assert.ok(scrollTweenDuration(100) <= 300);
  assert.ok(scrollTweenDuration(855) <= 480);
  assert.ok(scrollTweenDuration(-855) === scrollTweenDuration(855));
  assert.ok(scrollTweenDuration(6000) <= 950);
  assert.ok(scrollTweenDuration(6000) > scrollTweenDuration(855));
});
