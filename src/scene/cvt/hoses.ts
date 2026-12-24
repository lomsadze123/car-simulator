import type { Vec3 } from '../../data/views';
import { UPPER_HOSE } from '../engine/pipes';
import { PRIMARY } from './layout';

/**
 * Fluid cooler of the CVT and its hoses, after the drawing in recall SR-16-005 for cars without
 * the second, external cooler. What connects to what is from there. The sizes are estimates.
 */
const LEAN = (40 * Math.PI) / 180;
/** The case is round here. This is its outside. */
const CASE_RADIUS = 0.152;
const [OUT_X, OUT_Y] = [Math.cos(LEAN), Math.sin(LEAN)];

/** A point on the front of the case: this far from the axis, along the slope, and sideways. */
const onCase = (out: number, up: number, z: number): Vec3 => [
  PRIMARY.x + out * OUT_X - up * OUT_Y,
  PRIMARY.y + out * OUT_Y + up * OUT_X,
  z,
];

const DEPTH = 0.04;
export const COOLER = {
  at: onCase(CASE_RADIUS + DEPTH / 2, 0, -0.2),
  /** Turn around z, so that its back lies flat on the case. */
  lean: LEAN,
  size: [DEPTH, 0.095, 0.13] as Vec3,
  flange: onCase(CASE_RADIUS + 0.004, 0, -0.2),
};

const FACE = CASE_RADIUS + DEPTH;
const TIP = FACE + 0.02;
const port = (up: number, z: number, out = TIP) => onCase(out, up, z);
/** Two for the fluid at the bottom, two for the coolant on top. */
const SPOTS = [
  [-0.028, -0.17],
  [-0.028, -0.23],
  [0.028, -0.17],
  [0.028, -0.23],
] as const;
export const PORTS: readonly Vec3[] = SPOTS.map(([up, z]) => port(up, z));
/** Where the pipe stubs leave the cooler. */
export const PORT_ROOTS: readonly Vec3[] = SPOTS.map(([up, z]) => port(up, z, FACE - 0.005));

export const HOSE_RADIUS = 0.009;

/** Fittings low on the case where the fluid leaves and comes back. */
export const FITTINGS: readonly { root: Vec3; tip: Vec3 }[] = [-0.065, -0.115].map((z) => ({
  root: [1.65, 0.34, z],
  tip: [1.684, 0.352, z],
}));

export interface Hose {
  id: string;
  carries: 'fluid' | 'coolant';
  /** Listed from the cooler to the other end. */
  points: readonly Vec3[];
}

export const HOSES: readonly Hose[] = [
  {
    id: 'fluid-out',
    carries: 'fluid',
    points: [
      PORTS[0]!,
      [1.722, 0.515, -0.166],
      [1.728, 0.46, -0.135],
      [1.72, 0.4, -0.085],
      [1.704, 0.366, -0.067],
      FITTINGS[0]!.tip,
    ],
  },
  {
    id: 'fluid-back',
    carries: 'fluid',
    points: [
      PORTS[1]!,
      [1.722, 0.515, -0.226],
      [1.728, 0.46, -0.21],
      [1.722, 0.4, -0.15],
      [1.704, 0.366, -0.118],
      FITTINGS[1]!.tip,
    ],
  },
  {
    id: 'coolant-in',
    carries: 'coolant',
    points: [PORTS[2]!, [1.69, 0.608, -0.168], [1.7, 0.626, -0.145], UPPER_HOSE[1]!],
  },
  {
    id: 'coolant-out',
    carries: 'coolant',
    points: [
      PORTS[3]!,
      [1.68, 0.615, -0.228],
      [1.672, 0.65, -0.2],
      [1.655, 0.66, -0.13],
      [1.632, 0.658, -0.078],
    ],
  },
];

/** The end of the hose that comes off when its clamp was left open. */
export const LEAKING = 'fluid-back';
export const LEAK: Vec3 = FITTINGS[1]!.tip;

const between = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export interface Clamp {
  hose: string;
  at: Vec3;
  /** A point further along the hose, for the direction. */
  toward: Vec3;
}

export const CLAMPS: readonly Clamp[] = HOSES.flatMap(({ id, carries, points }) => {
  const last = points.length - 1;
  const [a, b, y, z] = [points[0]!, points[1]!, points[last - 1]!, points[last]!];
  const atCooler = { hose: id, at: between(a, b, 0.3), toward: b };
  if (carries === 'coolant') return [atCooler];
  return [atCooler, { hose: id, at: between(z, y, 0.4), toward: y }];
});

/** Small arm that the gear lever moves with a cable, and the switch under it. */
export const SWITCH = {
  at: [1.385, 0.645, -0.16] as Vec3,
  arm: 0.05,
  armY: 0.678,
};
/** From the arm to the wall behind the engine. */
export const SHIFT_CABLE: readonly Vec3[] = [
  [SWITCH.at[0], SWITCH.armY, SWITCH.at[2] - SWITCH.arm],
  [1.29, 0.682, -0.21],
  [1.16, 0.72, -0.19],
  [1.04, 0.78, -0.16],
];
