import { CatmullRomCurve3, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import type { PartId } from '../../data/parts';
import type { Vec3 } from '../../data/views';
import { UPPER_HOSE, LOWER_HOSE } from '../engine/pipes';
import { STRUT } from '../suspension/layout';
import { PART_SPACE, type Box } from '../space';
import { BLOWER, BOX, DUCTS, HEATER_HOSES, PIPES, VALVE, type Pipe } from './layout';

const sampled = (points: readonly Vec3[]) =>
  new CatmullRomCurve3(points.map((p) => new Vector3(...p))).getPoints(120);
const inside = (p: Vector3, { min, max }: Box, room: number) =>
  p.x > min[0] - room &&
  p.x < max[0] + room &&
  p.y > min[1] - room &&
  p.y < max[1] + room &&
  p.z > min[2] - room &&
  p.z < max[2] + room;
/** Smallest distance between two pipes, without the ends where they are bolted on. */
const apart = (a: readonly Vector3[], b: readonly Vector3[]) =>
  Math.min(...a.flatMap((p) => b.map((q) => p.distanceTo(q))));

describe('A/C pipes', () => {
  const names = Object.keys(PIPES) as Pipe[];

  it('make one closed loop: compressor, condenser, valve, compressor', () => {
    const near = (a: Vec3 | undefined, b: Vec3 | undefined) =>
      Math.hypot(...a!.map((v, i) => v - b![i]!));
    const [box] = PART_SPACE['ac-compressor']!;
    expect(inside(new Vector3(...PIPES.hot.points[0]!), box!, 0.03)).toBe(true);
    expect(inside(new Vector3(...PIPES.cold.points.at(-1)!), box!, 0.03)).toBe(true);
    const [condenser] = PART_SPACE.condenser!;
    expect(inside(new Vector3(...PIPES.hot.points.at(-1)!), condenser!, 0.02)).toBe(true);
    expect(inside(new Vector3(...PIPES.liquid.points[0]!), condenser!, 0.02)).toBe(true);
    expect(near(PIPES.liquid.points.at(-1), VALVE)).toBeLessThan(0.04);
    expect(near(PIPES.cold.points[0], VALVE)).toBeLessThan(0.04);
  });

  it('are thinner for the liquid than for the gas on its way back', () => {
    expect(PIPES.liquid.radius).toBeLessThan(0.7 * PIPES.cold.radius);
  });

  it('do not touch each other or the coolant hoses', () => {
    for (const [i, name] of names.entries()) {
      const own = sampled(PIPES[name].points);
      for (const other of names.slice(i + 1)) {
        const gap = apart(own, sampled(PIPES[other].points));
        expect(gap, `${name} and ${other}`).toBeGreaterThan(
          PIPES[name].radius + PIPES[other].radius,
        );
      }
      for (const hose of [UPPER_HOSE, LOWER_HOSE]) {
        expect(apart(own, sampled(hose)), name).toBeGreaterThan(PIPES[name].radius + 0.017);
      }
    }
  });

  it('go around the engine and everything else in the bay', () => {
    const others = [
      'engine-block',
      'cylinder-head',
      'timing-cover',
      'drive-belt',
      'engine-mounts',
      'intake-manifold',
      'exhaust-manifold',
      'alternator',
      'starter',
      'radiator',
      'cooling-fan',
      'brake-booster',
    ] as const satisfies readonly PartId[];
    for (const name of names) {
      for (const p of sampled(PIPES[name].points)) {
        for (const other of others) {
          for (const box of PART_SPACE[other] ?? []) {
            expect(inside(p, box, PIPES[name].radius), `${name} in ${other}`).toBe(false);
          }
        }
        const strut = new Vector3(...STRUT.top);
        expect(Math.hypot(p.x - strut.x, p.z - strut.z), `${name} at the strut`).toBeGreaterThan(
          0.09,
        );
      }
    }
  });

  it('keep the heater hoses out of the exhaust', () => {
    for (const hose of HEATER_HOSES) {
      for (const p of sampled(hose)) {
        expect(inside(p, PART_SPACE['exhaust-manifold']![0]!, 0.012)).toBe(false);
      }
    }
  });
});

describe('box behind the dashboard', () => {
  it('has the coil on the side of the fan, and the heater behind it', () => {
    expect(BLOWER.at[2]).toBeGreaterThan(BOX.coil[2]);
    expect(BOX.coil[2]).toBeGreaterThan(BOX.heater[2] + 0.1);
  });

  it('leaves room for the steering column', () => {
    const [column] = PART_SPACE['steering-column']!;
    expect(PART_SPACE['climate-box']![0]!.min[2]).toBeGreaterThan(column!.max[2]);
  });

  it('blows to four vents', () => {
    expect(DUCTS).toHaveLength(4);
    for (const points of DUCTS) expect(points.at(-1)![1]).toBeCloseTo(0.93, 1);
  });
});
