import type { Vec3 } from '../../data/views';

/** From the steering wheel down to the rack. Places are estimates. The motor sits on the column. */
const WHEEL: Vec3 = [0.46, 0.915, -0.36];
/** Along the column, forwards and down. The steering wheel leans by the same angle. */
export const LEAN = 0.42;
export const COLUMN_WAY: Vec3 = [Math.cos(LEAN), -Math.sin(LEAN), 0];
export const onColumn = (distance: number): Vec3 => [
  WHEEL[0] + COLUMN_WAY[0] * distance,
  WHEEL[1] + COLUMN_WAY[1] * distance,
  WHEEL[2],
];
export const STEERING_WHEEL = WHEEL;

/** Shaft pieces, joined by two bending joints. The last one ends in the small gear. */
export const SHAFT: readonly [Vec3, Vec3, Vec3, Vec3] = [
  onColumn(0.06),
  onColumn(0.42),
  [0.985, 0.52, -0.3],
  [1.036, 0.35, -0.272],
];
/** Where the motor sits along the column, and the box of its computer. */
export const MOTOR = { at: 0.27, radius: 0.034, length: 0.105 };
export const COMPUTER: Vec3 = [0.79, 0.86, -0.25];

export const RACK = {
  x: 1.06,
  y: 0.37,
  radius: 0.013,
  /** Ends of the housing. The pinion shows in a gap of it. */
  housing: { left: -0.3, right: 0.3, gap: [-0.303, -0.24] as const },
};
