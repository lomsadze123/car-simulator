import { describe, expect, it } from 'vitest';
import { SPECS } from '../../data/specs';
import { boundsOf } from '../bounds';
import { PART_SPACE } from '../space';
import {
  ARCH_RADIUS,
  archY,
  baseS,
  cap,
  lower,
  LOWER_S,
  qAtS,
  roof,
  topEdge,
  upper,
} from './surface';
import { WHEEL_RADIUS, WHEELS } from '../chassis/layout';

const steps = (from: number, to: number, count = 60) =>
  Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);
const heights = steps(0.2, 1, 40);

describe('body size', () => {
  const points = steps(LOWER_S.tail, LOWER_S.nose, 200).flatMap((s) =>
    heights.map((y) => lower(s, y)),
  );

  it('has the published length', () => {
    const xs = points.map(([x]) => x);
    const length = Math.max(...xs) - Math.min(...xs);
    expect(length).toBeCloseTo(SPECS.length.value / 1000, 2);
  });

  it('has the published width', () => {
    const half = Math.max(...points.map(([, , z]) => z));
    expect(half * 2).toBeCloseTo(SPECS.width.value / 1000, 2);
  });

  it('has the published height', () => {
    const top = Math.max(...steps(-1.7, 0.4).map((x) => roof(x, 0)));
    expect(top).toBeCloseTo(SPECS.height.value / 1000, 2);
  });
});

describe('body surfaces', () => {
  it('meet at the centre line, front and back', () => {
    for (const y of heights) {
      expect(lower(LOWER_S.nose, y)[2]).toBeCloseTo(0, 6);
      expect(lower(LOWER_S.tail, y)[2]).toBeCloseTo(0, 6);
    }
    for (const v of [0, 0.5, 1]) {
      expect(upper(-1, v)[2]).toBeCloseTo(0, 6);
      expect(upper(2, v)[2]).toBeCloseTo(0, 6);
    }
  });

  it('have no steps along the car', () => {
    const line = steps(LOWER_S.tail, LOWER_S.nose, 400).map((s) => lower(s, 0.6));
    line.slice(1).forEach((p, i) => {
      const q = line[i] ?? p;
      expect(Math.hypot(p[0] - q[0], p[2] - q[2])).toBeLessThan(0.03);
    });
  });

  it('let the hood end exactly on the fenders', () => {
    for (const s of steps(1.1, 2.4, 20)) {
      const edge = topEdge(s);
      expect(cap(edge[0], edge[2])).toBeCloseTo(edge[1], 2);
    }
  });

  it('never let the windows stand out over the panels below them', () => {
    for (const q of steps(0.92, 2, 30)) {
      const [x, , z] = upper(q, 0);
      const below = topEdge(baseS(q));
      expect(Math.hypot(below[0] - x, below[2] - z)).toBeLessThan(0.02);
      expect(Math.abs(z)).toBeLessThanOrEqual(Math.abs(below[2]) + 1e-6);
    }
    expect(baseS(qAtS(-1.9))).toBeCloseTo(-1.9, 6);
  });

  it('lean the windows inwards towards the roof', () => {
    for (const q of [0.1, 0.5, 0.9]) expect(upper(q, 1)[2]).toBeLessThan(upper(q, 0)[2] - 0.15);
  });
});

describe('room inside the body', () => {
  it('leaves a gap around every wheel', () => {
    expect(ARCH_RADIUS).toBeGreaterThan(WHEEL_RADIUS + 0.03);
    for (const [x] of WHEELS) expect(archY(x)).toBeCloseTo(WHEEL_RADIUS + ARCH_RADIUS, 2);
  });

  it.each(['battery', 'air-cleaner', 'ignition-coils', 'radiator', 'intake-manifold'] as const)(
    'closes the hood over %s',
    (id) => {
      const { min, max } = boundsOf(PART_SPACE[id] ?? []);
      for (const x of [min[0], max[0]]) {
        for (const z of [min[2], max[2]]) expect(cap(x, z)).toBeGreaterThan(max[1]);
      }
    },
  );
});
