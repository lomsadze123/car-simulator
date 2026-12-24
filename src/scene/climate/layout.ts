import type { Vec3 } from '../../data/views';
import { BELT_WHEELS } from '../engine/layout';

/**
 * Places are estimates. What is joined with what is the same in every car with this kind of A/C.
 * That the fan sits below the glove box comes from the drawing in recall SR-15-003.
 */

const { x, y } = BELT_WHEELS.compressor;
export const COMPRESSOR = {
  at: [x, y] as const,
  radius: 0.052,
  /** Case, from its back end to the pulley. */
  from: 0.325,
  to: 0.488,
  /** The plate in front of the pulley that the magnet pulls in. */
  plateZ: 0.524,
  scrollZ: 0.35,
};

export const CONDENSER = { at: [2.069, 0.56, 0] as Vec3, size: [0.018, 0.38, 0.62] as Vec3 };
/** Bottle at the side of the condenser. */
export const DRIER = { at: [2.072, 0.55, -0.338] as Vec3, radius: 0.018, height: 0.24 };
export const SENSOR: Vec3 = [2.069, 0.44, 0.352];

export const VALVE: Vec3 = [1.032, 0.77, 0.2];

export type Pipe = 'hot' | 'liquid' | 'cold';
/** Listed in the direction in which the refrigerant flows. */
export const PIPES: Record<Pipe, { radius: number; points: readonly Vec3[] }> = {
  hot: {
    radius: 0.0085,
    points: [
      [1.755, 0.435, 0.34],
      [1.81, 0.475, 0.325],
      [1.89, 0.57, 0.36],
      [1.965, 0.68, 0.395],
      [2.045, 0.71, 0.395],
      [2.069, 0.705, 0.335],
    ],
  },
  liquid: {
    radius: 0.0055,
    points: [
      [2.069, 0.44, 0.33],
      [2.05, 0.445, 0.39],
      [1.98, 0.5, 0.425],
      [1.93, 0.66, 0.44],
      [1.86, 0.83, 0.445],
      [1.7, 0.878, 0.445],
      [1.5, 0.888, 0.44],
      [1.26, 0.88, 0.4],
      [1.09, 0.83, 0.28],
      [1.045, 0.785, 0.205],
    ],
  },
  cold: {
    radius: 0.0115,
    points: [
      [1.045, 0.755, 0.205],
      [1.09, 0.79, 0.29],
      [1.25, 0.842, 0.41],
      [1.5, 0.85, 0.455],
      [1.7, 0.845, 0.465],
      [1.83, 0.79, 0.47],
      [1.875, 0.66, 0.47],
      [1.87, 0.52, 0.45],
      [1.81, 0.455, 0.385],
      [1.735, 0.452, 0.345],
    ],
  },
};

/** From the engine to the heater behind the dashboard, and back. */
export const HEATER_HOSES: readonly (readonly Vec3[])[] = [
  [
    [1.55, 0.72, 0.005],
    [1.53, 0.735, -0.045],
    [1.4, 0.765, -0.065],
    [1.2, 0.77, -0.04],
    [1.06, 0.73, 0.0],
    [0.98, 0.7, 0.0],
  ],
  [
    [1.47, 0.69, 0.005],
    [1.45, 0.7, -0.035],
    [1.32, 0.725, -0.035],
    [1.18, 0.725, 0.0],
    [1.06, 0.67, 0.03],
    [0.98, 0.64, 0.02],
  ],
];

/** Box behind the middle of the dashboard. The air comes from the right and leaves on top. */
export const BOX = {
  min: [0.71, 0.53, -0.135] as Vec3,
  max: [0.94, 0.86, 0.165] as Vec3,
  coil: [0.825, 0.68, 0.125] as Vec3,
  coilSize: [0.2, 0.24, 0.045] as Vec3,
  heater: [0.825, 0.62, -0.055] as Vec3,
  heaterSize: [0.19, 0.14, 0.035] as Vec3,
  /** Hinge of the mixing door, above the heater. */
  hinge: [0.825, 0.7, -0.03] as Vec3,
  doorLength: 0.115,
};

export const FILTER = { at: [0.835, 0.68, 0.225] as Vec3, size: [0.17, 0.22, 0.028] as Vec3 };
export const BLOWER = { at: [0.86, 0.68, 0.42] as Vec3, wheel: 0.066, height: 0.09 };

/** From the top of the box to the four vents in the dashboard. */
export const DUCTS: readonly (readonly Vec3[])[] = [
  [
    [0.83, 0.85, -0.06],
    [0.84, 0.865, -0.18],
    [0.83, 0.862, -0.4],
    [0.75, 0.885, -0.6],
    [0.655, 0.93, -0.67],
  ],
  [
    [0.82, 0.85, -0.06],
    [0.77, 0.9, -0.1],
    [0.655, 0.93, -0.135],
  ],
  [
    [0.82, 0.85, 0.06],
    [0.77, 0.9, 0.1],
    [0.655, 0.93, 0.135],
  ],
  [
    [0.83, 0.85, 0.06],
    [0.84, 0.88, 0.18],
    [0.83, 0.89, 0.4],
    [0.75, 0.9, 0.6],
    [0.655, 0.93, 0.67],
  ],
];
