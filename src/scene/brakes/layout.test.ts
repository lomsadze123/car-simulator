import { describe, expect, it } from 'vitest';
import { flowRole } from '../../data/flows';
import type { Vec3 } from '../../data/views';
import { EXHAUST_LINE } from '../chassis/layout';
import { LANES } from '../flows/lanes';
import { PART_SPACE, type Box } from '../space';
import {
  ABS,
  AXLES,
  BOOSTER,
  CABLES,
  caliperAt,
  LINES,
  LINING,
  MASTER_LINES,
  padPlaces,
  VACUUM_HOSE,
} from './layout';

const gap = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const inside = (p: Vec3, { min, max }: Box, room = 0) =>
  ([0, 1, 2] as const).every((i) => p[i] > min[i] - room && p[i] < max[i] + room);
/** Ten points on every straight piece. */
const along = (points: readonly Vec3[]) =>
  points.flatMap((a, i) => {
    const b = points[i + 1];
    if (!b) return [a];
    return Array.from({ length: 10 }, (_, k): Vec3 => {
      const t = k / 10;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    });
  });

describe('brake lines', () => {
  it('go from the ABS unit to a caliper at every wheel', () => {
    expect(LINES).toHaveLength(4);
    for (const { points, id } of LINES) {
      expect(gap(points[0]!, ABS.at), id).toBeLessThan(0.08);
      const ends = AXLES.flatMap((axle) => [caliperAt(axle, 1), caliperAt(axle, -1)]);
      expect(Math.min(...ends.map((end) => gap(points.at(-1)!, end))), id).toBeLessThan(0.05);
    }
    const corners = LINES.map(({ points }) => points.at(-1)!.map(Math.sign));
    expect(new Set(corners.map(([x, , z]) => `${x} ${z}`)).size).toBe(4);
  });

  it('stay out of the tank, the CVT, the engine and the exhaust', () => {
    const runs = [
      ...LINES,
      ...MASTER_LINES.map((points, i) => ({ id: `master ${i}`, points })),
      ...CABLES.map((points, i) => ({ id: `cable ${i}`, points })),
      { id: 'vacuum hose', points: VACUUM_HOSE.slice(0, -1) },
    ];
    for (const { id, points } of runs) {
      for (const p of along(points)) {
        for (const part of ['fuel-tank', 'cvt-case', 'engine-block', 'catalyst'] as const) {
          for (const box of PART_SPACE[part] ?? [])
            expect(inside(p, box, 0.004), `${id} in ${part} at ${p}`).toBe(false);
        }
        for (const pipe of along(EXHAUST_LINE)) expect(gap(p, pipe), id).toBeGreaterThan(0.035);
      }
    }
  });

  it('has two separate halves, each with one front and one rear wheel', () => {
    const lane = (id: string) => LANES.find((l) => l.id === `brake-${id}`)!;
    for (const [master, front, rear] of [
      ['master-1', 'front-left', 'rear-right'],
      ['master-2', 'front-right', 'rear-left'],
    ] as const) {
      expect(lane(front).after).toEqual([`brake-${master}`]);
      expect(lane(rear).after).toEqual([`brake-${master}`]);
    }
    const emptied = LANES.filter((l) => l.filled === 'leakingHalf').map((l) => l.id);
    expect(emptied.sort()).toEqual(['brake-front-left', 'brake-master-1', 'brake-rear-right']);
  });

  it('show the pressure on its way to all four wheels', () => {
    const lanes = LANES.filter((lane) => lane.flow === 'brake');
    expect(lanes.filter((lane) => lane.after)).toHaveLength(4);
    expect(new Set(lanes.map((lane) => lane.rate))).toEqual(new Set(['brake']));
    expect(flowRole('brake-lines', ['brake'])).toBe('actor');
  });
});

describe('booster', () => {
  it('sits in front of the brake pedal, behind battery and air box', () => {
    const [pedals] = PART_SPACE.pedals!;
    expect(BOOSTER.at[2]).toBeGreaterThan(pedals!.min[2]);
    expect(BOOSTER.at[2]).toBeLessThan(pedals!.max[2]);
    const [box] = PART_SPACE['brake-booster']!;
    expect(box!.max[0]).toBeLessThan(PART_SPACE.battery![0]!.min[0]);
  });

  it('gets its vacuum from the intake manifold', () => {
    expect(inside(VACUUM_HOSE.at(-1)!, PART_SPACE['intake-manifold']![0]!, 0.02)).toBe(true);
  });
});

describe('pads', () => {
  const [front] = AXLES;
  it('touch the disc on both sides when pressed, and leave it free otherwise', () => {
    for (const lining of [LINING.fresh, LINING.worn]) {
      const pressed = padPlaces(front, 1, lining);
      expect(pressed.inner).toBeCloseTo(-front.half, 6);
      expect(pressed.outer).toBeCloseTo(front.half, 6);
      const free = padPlaces(front, 0, lining);
      expect(free.inner).toBeLessThan(-front.half - 0.001);
      expect(free.outer).toBeGreaterThan(front.half + 0.001);
    }
  });

  it('pull the caliper to the inside, more so when they are worn', () => {
    expect(padPlaces(front, 0, LINING.fresh).caliper).toBe(0);
    const pressed = padPlaces(front, 1, LINING.fresh).caliper;
    expect(pressed).toBeLessThan(0);
    expect(padPlaces(front, 1, LINING.worn).caliper).toBeLessThan(pressed - 0.005);
  });

  it('are held by calipers that do not touch the wheel', () => {
    for (const axle of AXLES) expect(axle.disc + 0.018).toBeLessThan(0.19);
  });
});
