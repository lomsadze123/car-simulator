import { CatmullRomCurve3, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import type { PartId } from '../../data/parts';
import type { Vec3 } from '../../data/views';
import { PART_SPACE, type Box } from '../space';
import { CABLES, ENGINE_BOX, FUSES, PUMP } from './layout';

const sampled = (points: readonly Vec3[]) =>
  new CatmullRomCurve3(points.map((p) => new Vector3(...p))).getPoints(100);
const inside = ({ x, y, z }: Vector3, { min, max }: Box, room = 0) =>
  x > min[0] - room &&
  x < max[0] + room &&
  y > min[1] - room &&
  y < max[1] + room &&
  z > min[2] - room &&
  z < max[2] + room;
const at = (id: PartId, p: Vec3, room = 0.02) =>
  (PART_SPACE[id] ?? []).some((box) => inside(new Vector3(...p), box, room));

describe('main cables', () => {
  it('join battery, fuse box, starter and alternator', () => {
    expect(at('battery', CABLES.battery.points[0]!)).toBe(true);
    expect(at('engine-fuses', CABLES.battery.points.at(-1)!)).toBe(true);
    expect(at('engine-fuses', CABLES.starter.points[0]!)).toBe(true);
    expect(at('starter', CABLES.starter.points.at(-1)!)).toBe(true);
    expect(at('starter', CABLES.alternator.points[0]!)).toBe(true);
    expect(at('alternator', CABLES.alternator.points.at(-1)!)).toBe(true);
  });

  it('have a way back from the engine and from the body', () => {
    for (const id of ['groundEngine', 'groundBody'] as const) {
      expect(CABLES[id].side).toBe('ground');
      expect(at('battery', CABLES[id].points[0]!), id).toBe(true);
    }
    expect(at('cvt-case', CABLES.groundEngine.points.at(-1)!)).toBe(true);
  });

  it('do not run through other parts', () => {
    const others = ['engine-block', 'cylinder-head', 'intake-manifold', 'thermostat'] as const;
    for (const [name, { points }] of Object.entries(CABLES)) {
      for (const p of sampled(points)) {
        for (const other of [...others, 'throttle-body', 'air-cleaner'] as const) {
          expect(at(other, [p.x, p.y, p.z], 0.004), `${name} in ${other}`).toBe(false);
        }
      }
    }
  });
});

describe('fuse box', () => {
  it('has its fuses inside, and one of them belongs to the fuel pump', () => {
    for (const {
      at: [x, z],
    } of FUSES) {
      expect(Math.abs(x - ENGINE_BOX.at[0])).toBeLessThan(ENGINE_BOX.size[0] / 2);
      expect(Math.abs(z - ENGINE_BOX.at[2])).toBeLessThan(ENGINE_BOX.size[2] / 2);
    }
    expect(FUSES.filter((fuse) => fuse.pump)).toHaveLength(1);
  });
});

describe('fuel pump', () => {
  it('hangs in the tank', () => {
    expect(at('fuel-tank', [PUMP.x, PUMP.top, PUMP.z])).toBe(true);
    expect(at('fuel-tank', [PUMP.x, PUMP.bottom, PUMP.z], 0)).toBe(true);
  });
});
