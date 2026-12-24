import type { Vec3 } from '../../data/views';
import { CYLINDERS, cylinderZ } from './layout';

/** Middle lines of pipes and hoses. The pipes are drawn along them, and flows follow them. */

/** Intake runners, from each cylinder to the plenum. */
export const RUNNERS = CYLINDERS.map((n): Vec3[] => {
  const z = cylinderZ(n);
  return [
    [1.603, 0.685, z],
    [1.65, 0.697, z],
    [1.7, 0.735, z],
    [1.75, 0.742, z],
    [1.79, 0.71, z],
  ];
});
/** From the throttle back to the air box. */
export const AIR_HOSE: Vec3[] = [
  [1.8, 0.7, -0.07],
  [1.8, 0.702, -0.12],
  [1.79, 0.73, -0.18],
  [1.75, 0.8, -0.23],
  [1.74, 0.82, -0.29],
];
/** Exhaust manifold pipes, from each cylinder to where they join. */
export const HEADERS = CYLINDERS.map((n): Vec3[] => {
  const z = cylinderZ(n);
  const gathered = 0.2 + (2.5 - n) * 0.022;
  return [
    [1.437, 0.685, z],
    [1.39, 0.685, z],
    [1.32, 0.672, z * 0.75 + gathered * 0.25],
    [1.25, 0.635, z * 0.25 + gathered * 0.75],
    [1.212, 0.58, gathered],
  ];
});
/** Hot coolant, from the thermostat to the radiator. */
export const UPPER_HOSE: Vec3[] = [
  [1.625, 0.655, -0.06],
  [1.68, 0.625, -0.11],
  [1.82, 0.62, -0.17],
  [1.93, 0.68, -0.24],
  [2.0, 0.72, -0.28],
];
/** Cooled coolant. Listed from the pump to the radiator. */
export const LOWER_HOSE: Vec3[] = [
  [1.65, 0.6, 0.462],
  [1.72, 0.48, 0.44],
  [1.86, 0.4, 0.36],
  [2.0, 0.4, 0.3],
];
