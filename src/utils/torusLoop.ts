/**
 * Timing for the prices backdrop's shape loop. Every moving part of the shape
 * repeats every LOOP_SECONDS, so the last frame of one loop is the first of the
 * next: 4D torus, woven tornado, smoke ring, and back to the torus.
 */

export const LOOP_SECONDS = 30;
/** Angular speed that turns exactly once per loop. */
export const LOOP_OMEGA = (2 * Math.PI) / LOOP_SECONDS;

/** Morph windows, in seconds into the loop. */
export const TO_TORNADO: readonly [number, number] = [3, 6];
export const TO_RING: readonly [number, number] = [13, 16];
export const TO_TORUS: readonly [number, number] = [21, 25];

/** Rotation swing either way, in radians (about 32 degrees). */
export const SWING = 0.55;

const smoothWindow = (x: number, [a, b]: readonly [number, number]) => {
  const m = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return m * m * (3 - 2 * m);
};

/** Seconds into the current loop, 0 <= tau < LOOP_SECONDS. */
export function loopTime(t: number): number {
  return ((t % LOOP_SECONDS) + LOOP_SECONDS) % LOOP_SECONDS;
}

/**
 * How far the shape has turned into the tornado and into the smoke ring.
 * Both are 0 while it is the torus; they never add to more than 1.
 */
export function morphWeights(t: number): { tornado: number; ring: number } {
  const tau = loopTime(t);
  const toTornado = smoothWindow(tau, TO_TORNADO);
  const toRing = smoothWindow(tau, TO_RING);
  const toTorus = smoothWindow(tau, TO_TORUS);
  return { tornado: toTornado * (1 - toRing), ring: toRing * (1 - toTorus) };
}

/**
 * XW and YZ rotation angles. Both swing to and fro rather than spin (a full
 * turn passes the face-on view, where the fur closes into a ball). They share
 * the loop's period, out of phase, so the pose traces an ellipse and repeats
 * each loop.
 */
export function swing(s: number): [number, number] {
  return [SWING * Math.sin(LOOP_OMEGA * s), Math.PI / 2 + SWING * Math.sin(LOOP_OMEGA * s + 1.9)];
}
