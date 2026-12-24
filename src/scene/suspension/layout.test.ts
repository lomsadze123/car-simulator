import { describe, expect, it } from 'vitest';
import { Euler, Matrix4, Vector3 } from 'three';
import type { Vec3 } from '../../data/views';
import { bodyHeight } from '../../sim/ride';
import { wheelAngles } from '../../sim/steering';
import { FRONT_AXLE, HALF_TRACK, TIRE_WIDTH, WHEEL_RADIUS } from '../chassis/layout';
import { CABLES, LINES } from '../brakes/layout';
import {
  ARM,
  barAngle,
  bodyPlace,
  carried,
  cornerMatrix,
  FRONT_BAR,
  KINGPIN,
  RACK_ARM,
  STRUT,
  wheelShare,
} from './layout';

const RIGHT = wheelAngles(1);
/** Outwards is plus, for either wheel. Full lock to the right, and to the left. */
const LOCKS = [RIGHT.right, -RIGHT.left];
const point = (p: Vec3) => new Vector3(...p);

/** Distance from a point to the front tire, m. Below zero it is inside. */
function toTire(p: Vec3, turn: number, travel = 0): number {
  const back = cornerMatrix({ front: true, travel, turn, back: 0 }, new Matrix4()).invert();
  const at = point(p).applyMatrix4(back);
  const across = Math.hypot(at.x - FRONT_AXLE, at.y - WHEEL_RADIUS) - WHEEL_RADIUS;
  // The rim is open inside, where knuckle and brakes sit.
  const within = 0.2 - Math.hypot(at.x - FRONT_AXLE, at.y - WHEEL_RADIUS);
  return Math.max(across, within, Math.abs(at.z - HALF_TRACK) - TIRE_WIDTH / 2);
}

describe('a front corner', () => {
  it('rests where it was drawn', () => {
    const rest = { front: true, travel: 0, turn: 0, back: 0 };
    const p: Vec3 = [1.2, 0.4, 0.7];
    carried(p, rest).forEach((v, i) => expect(v).toBeCloseTo(p[i]!, 9));
  });

  it('turns its front edge outwards, and leaves the ball joint in place', () => {
    const pose = { front: true, travel: 0, turn: 0.5, back: 0 };
    expect(carried([FRONT_AXLE + 0.3, WHEEL_RADIUS, HALF_TRACK], pose)[2]).toBeGreaterThan(
      HALF_TRACK + 0.1,
    );
    carried(KINGPIN.bottom, pose).forEach((v, i) => expect(v).toBeCloseTo(KINGPIN.bottom[i]!, 9));
  });

  it('moves up with the spring', () => {
    const pose = { front: false, travel: 0.04, turn: 0, back: 0 };
    expect(carried([-1.3, 0.3, 0.6], pose)[1]).toBeCloseTo(0.34, 9);
  });

  it('has its spring above the tire', () => {
    expect(STRUT.seat[1]).toBeGreaterThan(2 * WHEEL_RADIUS + 0.01);
    expect(STRUT.top[1]).toBeGreaterThan(STRUT.seat[1] + 0.15);
  });

  it('never touches what is bolted to the body, turned fully either way', () => {
    const fixed: Vec3[] = [
      ...FRONT_BAR.arm,
      ...ARM.outline.slice(2, -1).map(([x, z]) => [x, ARM.height, z] as const),
    ];
    for (const turn of [0, ...LOCKS, ...LOCKS.map((t) => t / 2)])
      for (const travel of [-0.05, 0, 0.05])
        for (const p of fixed)
          expect(toTire(p, turn, travel), `${p} at ${turn}`).toBeGreaterThan(0.012);
  });
});

describe('rack and tie rods', () => {
  it('move the same way for both wheels, although these turn by different angles', () => {
    // To the right: the right wheel turns outwards, the left one inwards.
    const right = RACK_ARM.reach(RIGHT.right);
    const left = -RACK_ARM.reach(-RIGHT.left);
    expect(right).toBeLessThan(-0.05);
    expect(right).toBeGreaterThan(-0.12);
    expect(Math.abs(right - left)).toBeLessThan(0.012);
    expect(RACK_ARM.reach(0)).toBeCloseTo(0, 9);
  });
});

describe('stabilizer bar', () => {
  it('follows the wheel at its end', () => {
    expect(barAngle(FRONT_BAR, 0)).toBe(0);
    const end = FRONT_BAR.arm.at(-1)!;
    const a = barAngle(FRONT_BAR, 0.03);
    const [dx, dy] = [end[0] - FRONT_BAR.axis[0], end[1] - FRONT_BAR.axis[1]];
    expect(dx * Math.sin(a) + dy * Math.cos(a) - dy).toBeCloseTo(0.03, 2);
  });
});

describe('lines to the wheels', () => {
  it('move with the wheel at one end only', () => {
    for (const { points } of LINES) {
      expect(wheelShare(points[0]!)).toBe(0);
      expect(wheelShare(points.at(-1)!)).toBe(1);
    }
    for (const points of CABLES) {
      expect(wheelShare(points[0]!)).toBe(0);
      expect(wheelShare(points.at(-1)!)).toBe(1);
    }
  });
});

describe('the body on its springs', () => {
  it('is drawn where the simulation says', () => {
    const pose = { heave: 0.02, pitch: 0.01, roll: -0.015 };
    const { height, pitch, roll } = bodyPlace(pose);
    const matrix = new Matrix4()
      .makeRotationFromEuler(new Euler(roll, 0, pitch))
      .setPosition(0, height, 0);
    for (const [x, z] of [
      [1.3, 0.7],
      [-1.3, -0.7],
    ] as const) {
      const moved = new Vector3(x, 0, z).applyMatrix4(matrix);
      expect(moved.y).toBeCloseTo(bodyHeight(pose, x, z), 3);
    }
  });
});
