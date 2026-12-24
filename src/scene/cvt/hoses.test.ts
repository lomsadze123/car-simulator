import { describe, expect, it } from 'vitest';
import { getPart, PARTS } from '../../data/parts';
import type { Vec3 } from '../../data/views';
import { flowRole } from '../../data/flows';
import { explodeOffset } from '../../data/modes';
import { boundsOf } from '../bounds';
import { LANES } from '../flows/lanes';
import { PART_SPACE, type Box } from '../space';
import { CLAMPS, HOSE_RADIUS, HOSES, LEAK, PORTS } from './hoses';

const gap = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const inside = (p: Vec3, { min, max }: Box, room = 0) =>
  ([0, 1, 2] as const).every((i) => p[i] > min[i] - room && p[i] < max[i] + room);
const middle = (a: Vec3, b: Vec3): Vec3 => [
  (a[0] + b[0]) / 2,
  (a[1] + b[1]) / 2,
  (a[2] + b[2]) / 2,
];
const along = (points: readonly Vec3[]) =>
  points.flatMap((p, i) => (points[i + 1] ? [p, middle(p, points[i + 1]!)] : [p]));

describe('CVT hoses', () => {
  it('are the two fluid hoses and two coolant hoses of the recall drawing', () => {
    expect(HOSES.map((hose) => hose.carries).sort()).toEqual([
      'coolant',
      'coolant',
      'fluid',
      'fluid',
    ]);
  });

  it('start at a port of the cooler', () => {
    for (const { points, id } of HOSES) {
      const nearest = Math.min(...PORTS.map((port) => gap(port, points[0]!)));
      expect(nearest, id).toBeLessThan(0.002);
    }
  });

  it('have the 6 clamps that the recall names', () => {
    expect(CLAMPS).toHaveLength(6);
    for (const { hose, at } of CLAMPS) {
      const { points } = HOSES.find(({ id }) => id === hose)!;
      expect(Math.min(...points.map((p) => gap(p, at)))).toBeLessThan(0.03);
    }
  });

  it('leak at the end of a fluid hose', () => {
    const fluid = HOSES.filter((hose) => hose.carries === 'fluid');
    expect(Math.min(...fluid.map(({ points }) => gap(points.at(-1)!, LEAK)))).toBeLessThan(0.002);
  });

  it('do not run through the starter, the fan or the air box', () => {
    for (const other of ['starter', 'cooling-fan', 'air-cleaner', 'valve-body'] as const) {
      for (const box of PART_SPACE[other] ?? []) {
        for (const { points, id } of HOSES) {
          for (const p of along(points)) {
            expect(inside(p, box, HOSE_RADIUS), `${id} in ${other}`).toBe(false);
          }
        }
      }
    }
  });

  it('stay in the space that the camera frames', () => {
    const [box] = PART_SPACE['cvt-hoses']!;
    for (const { points } of HOSES) for (const p of points) expect(inside(p, box!)).toBe(true);
    const { center } = boundsOf([box!]);
    expect(center[2], 'on the left').toBeLessThan(0);
    expect(center[0], 'in front of the case').toBeGreaterThan(1.62);
  });

  it('show the fluid on its way through the cooler', () => {
    expect(flowRole('cvt-hoses', ['oil'])).toBe('carrier');
    const lane = LANES.find((l) => l.id === 'oil-cvt-cooler')!;
    expect(lane.rate).toBe('cvtFluid');
    const ends = HOSES.filter((hose) => hose.carries === 'fluid').map((h) => h.points.at(-1)!);
    expect(gap(lane.points[0]!, ends[0]!)).toBeLessThan(0.03);
    expect(gap(lane.points.at(-1)!, ends[1]!)).toBeLessThan(0.03);
  });
});

describe('selector switch', () => {
  it('sits on top of the CVT case', () => {
    const [box] = PART_SPACE['range-switch']!;
    const [room] = PART_SPACE['cvt-case']!;
    const { center } = boundsOf([box!]);
    expect(box!.min[1]).toBeGreaterThan(room!.max[1] - 0.02);
    expect(inside([center[0], room!.max[1] - 0.01, center[2]], room!)).toBe(true);
  });
});

describe('machinery', () => {
  it('has a place for every part, in the car and in the exploded view', () => {
    for (const { id } of PARTS.filter((part) => getPart(part.id).system === 'cvt')) {
      expect(PART_SPACE[id], id).toBeDefined();
      // The shafts stay with the wheels.
      if (id !== 'drive-shafts') expect(explodeOffset(id), id).not.toEqual([0, 0, 0]);
    }
  });
});
