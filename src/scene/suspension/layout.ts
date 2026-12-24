import { Matrix4, Vector3 } from 'three';
import type { Vec3 } from '../../data/views';
import { RIDE } from '../../sim/params';
import type { Pose } from '../../sim/ride';

/**
 * Places are estimates, drawn for the right side and mirrored for the left. What is joined with
 * what comes from the press kit (struts in front, several links at the back) and from the drawing
 * in bulletin TSB-17-32-001 (cross member with rack and stabilizer bar on top).
 */

/** The front wheel steers around the line from the ball joint to the top of the strut. */
export const KINGPIN = {
  bottom: [1.335, 0.235, 0.655] as Vec3,
  top: [1.29, 0.92, 0.565] as Vec3,
};

export interface CornerPose {
  front: boolean;
  /** How far the wheel is up, compared with the body, m. */
  travel: number;
  /** How far the wheel is steered outwards, rad. */
  turn: number;
  /** How far a loose arm lets the wheel move back, m. */
  back: number;
}

const BOTTOM = new Vector3(...KINGPIN.bottom);
const AXIS = new Vector3(...KINGPIN.top).sub(BOTTOM).normalize();
const toOrigin = new Matrix4().makeTranslation(-BOTTOM.x, -BOTTOM.y, -BOTTOM.z);

/** Moves everything that is bolted to one wheel carrier. */
export function cornerMatrix({ front, travel, turn, back }: CornerPose, out: Matrix4): Matrix4 {
  if (!front) return out.makeTranslation(-back, travel, 0);
  return out
    .makeRotationAxis(AXIS, -turn)
    .multiply(toOrigin)
    .premultiply(MOVE.makeTranslation(BOTTOM.x - back, BOTTOM.y + travel, BOTTOM.z));
}
const MOVE = new Matrix4();

const matrix = new Matrix4();
const moved = new Vector3();
/** Where a point on the wheel carrier is now. */
export function carried(p: Vec3, pose: CornerPose): Vec3 {
  moved.set(...p).applyMatrix4(cornerMatrix(pose, matrix));
  return [moved.x, moved.y, moved.z];
}

const onStrut = (t: number): Vec3 => [
  KINGPIN.bottom[0] + (KINGPIN.top[0] - KINGPIN.bottom[0]) * t,
  KINGPIN.bottom[1] + (KINGPIN.top[1] - KINGPIN.bottom[1]) * t,
  KINGPIN.bottom[2] + (KINGPIN.top[2] - KINGPIN.bottom[2]) * t,
];
export const STRUT = {
  /** Bolted to the wheel carrier. */
  low: onStrut(0.28),
  /** Plate under the spring, just above the tire. */
  seat: onStrut(0.7),
  top: onStrut(1),
};

/** Lower arm, seen from above. It is hinged to the cross member along its inner edge. */
export const ARM = {
  height: 0.245,
  /** Line of the hinge, from the middle of the car. */
  hinge: 0.35,
  outline: [
    [1.36, 0.655],
    [1.3, 0.655],
    [1.05, 0.41],
    [1.05, 0.35],
    [1.12, 0.35],
    [1.29, 0.38],
    [1.36, 0.38],
  ] as readonly (readonly [x: number, z: number])[],
};

/** Steering arm on the wheel carrier, and the rod that pushes it. */
const ROD_IN: Vec3 = [1.06, 0.37, 0.33];
const ROD_OUT: Vec3 = [1.2, 0.37, 0.638];
const ROD_LENGTH = Math.hypot(...ROD_OUT.map((v, i) => v - (ROD_IN[i] ?? 0)));
export const RACK_ARM = {
  inner: ROD_IN,
  outer: ROD_OUT,
  /** How far the inner end of the rod moves outwards when the wheel turns outwards, m. */
  reach(turn: number): number {
    const [x, y, z] = carried(ROD_OUT, { front: true, travel: 0, turn, back: 0 });
    const across = Math.sqrt(ROD_LENGTH ** 2 - (x - ROD_IN[0]) ** 2 - (y - ROD_IN[1]) ** 2);
    return z - across - ROD_IN[2];
  },
};

export interface Bar {
  /** Middle piece, a straight line across the car at this x and y. */
  axis: readonly [x: number, y: number];
  radius: number;
  /** From the middle piece to the link. */
  arm: readonly Vec3[];
  /** Where the link holds on to the wheel. */
  link: Vec3;
}
export const FRONT_BAR: Bar = {
  axis: [0.97, 0.33],
  radius: 0.011,
  arm: [
    [0.97, 0.33, 0.36],
    [0.985, 0.33, 0.395],
    [1.05, 0.33, 0.41],
    [1.15, 0.335, 0.415],
  ],
  link: [1.27, 0.6, 0.585],
};
export const REAR_BAR: Bar = {
  axis: [-1.12, 0.37],
  radius: 0.009,
  arm: [
    [-1.12, 0.37, 0.44],
    [-1.135, 0.37, 0.475],
    [-1.18, 0.368, 0.49],
    [-1.25, 0.365, 0.495],
  ],
  link: [-1.29, 0.27, 0.6],
};

/** How far the bar turns when the wheel at its end goes up, rad. */
export function barAngle({ axis, arm }: Bar, travel: number): number {
  const reach = (arm.at(-1)?.[0] ?? axis[0]) - axis[0];
  return Math.asin(Math.max(-0.9, Math.min(0.9, travel / reach)));
}

const share = (from: number, to: number, value: number) =>
  Math.max(0, Math.min(1, (value - from) / (to - from)));

/** How much a point of a hose, cable or shaft follows the wheel next to it, 0 to 1. */
export function wheelShare([x, , z]: Vec3): number {
  return x > 0
    ? share(0.52, 0.59, Math.abs(z))
    : share(-1.06, -1.17, x) * share(0.5, 0.56, Math.abs(z));
}

/** Place of the whole body: height at the middle of the car, and its two angles. */
export const bodyPlace = ({ heave, pitch, roll }: Pose) => ({
  height: heave - pitch * RIDE.balanceX,
  pitch,
  roll,
});
