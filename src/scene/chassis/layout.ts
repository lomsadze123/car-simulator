import { SPECS } from '../../data/specs';
import type { Vec3 } from '../../data/views';

/** Wheels in car coordinates (metres). Wheelbase and track are published. */
const HALF_BASE = SPECS.wheelbase.value / 2000;
export const FRONT_AXLE = HALF_BASE;
export const REAR_AXLE = -HALF_BASE;
export const WHEEL_RADIUS = 0.345;
export const HALF_TRACK = SPECS.track.value / 2000;
export const TIRE_WIDTH = 0.215;

export const WHEELS: readonly Vec3[] = [FRONT_AXLE, REAR_AXLE].flatMap((x): Vec3[] => [
  [x, WHEEL_RADIUS, -HALF_TRACK],
  [x, WHEEL_RADIUS, HALF_TRACK],
]);

/** Exhaust pipe from the catalyst to the muffler. */
export const EXHAUST_LINE: readonly Vec3[] = [
  [1.2, 0.37, 0.2],
  [1.195, 0.3, 0.2],
  [1.13, 0.228, 0.19],
  [0.95, 0.222, 0.16],
  [0.7, 0.262, 0.08],
  [0.3, 0.3, 0.0],
  [-0.1, 0.3, 0.0],
  [-0.24, 0.25, 0.02],
  [-0.6, 0.245, 0.06],
  [-0.95, 0.25, 0.1],
  [-1.2, 0.29, 0.14],
  [-1.5, 0.305, 0.18],
  [-1.68, 0.34, 0.22],
];
