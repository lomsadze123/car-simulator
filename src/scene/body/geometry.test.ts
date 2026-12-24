import { describe, expect, it } from 'vitest';
import { mirrored, sheet, spread } from './geometry';
import { lower } from './surface';

/** Average direction of the normals. */
function facing(geometry: ReturnType<typeof sheet>) {
  const normal = geometry.getAttribute('normal');
  return (
    Array.from({ length: normal.count }, (_, i) => normal.getZ(i)).reduce((a, b) => a + b) /
    normal.count
  );
}

describe('sheet', () => {
  const [along, up] = [spread(-0.5, 0.5, 6), spread(0.4, 0.9, 6)];

  it('faces away from the car, whichever way the grid runs', () => {
    // Shadows are pushed along the normals. A panel that faces inwards would shade itself.
    expect(facing(sheet(lower, along, up))).toBeGreaterThan(0.9);
    expect(facing(sheet(lower, along.toReversed(), up))).toBeGreaterThan(0.9);
  });

  it('faces away on the left side too', () => {
    expect(facing(mirrored(sheet(lower, along, up)))).toBeLessThan(-0.9);
  });
});

describe('spread', () => {
  it('ends exactly on its last value', () => {
    for (const [from, to] of [
      [-0.0628, 0.9778],
      [-1.0728, -0.0672],
      [0.1, 0.7],
    ] as const) {
      expect(spread(from, to, 35).at(-1)).toBe(to);
    }
  });
});
