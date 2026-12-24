import type { Vec3 } from '../../data/views';
import { FRONT_AXLE, REAR_AXLE, WHEEL_RADIUS } from '../chassis/layout';

/**
 * Where the brakes sit, in car coordinates (metres). Disc sizes come from parts listings. How the
 * rear caliper holds the parking brake is from recall SR-18-002. All places are estimates.
 */
export interface Axle {
  id: 'front-brakes' | 'rear-brakes';
  x: number;
  /** Middle of the disc, from the middle of the car. */
  z: number;
  disc: number;
  /** Half of the disc thickness. */
  half: number;
  /** Where the caliper sits around the wheel, radians. 0 is ahead of the axle, a quarter is up. */
  turn: number;
}

export const AXLES: readonly [Axle, Axle] = [
  { id: 'front-brakes', x: FRONT_AXLE, z: 0.69, disc: 0.147, half: 0.013, turn: 2.44 },
  { id: 'rear-brakes', x: REAR_AXLE, z: 0.69, disc: 0.151, half: 0.005, turn: 0.78 },
];

/** Distance from the axle to the middle of the piston. */
export const PISTON_AT = 0.115;
/** Inner end of the caliper, from the middle of the disc. */
export const CALIPER_DEPTH = 0.08;

/** Middle of the piston on the inner side of a caliper. `side` 1 is the right of the car. */
export const caliperAt = ({ x, z, turn }: Axle, side: 1 | -1): Vec3 => [
  x + PISTON_AT * Math.cos(turn),
  WHEEL_RADIUS + PISTON_AT * Math.sin(turn),
  side * (z - CALIPER_DEPTH),
];

/** Thickness of the pad lining. */
export const LINING = { fresh: 0.01, worn: 0.0015 } as const;
export const PLATE = 0.005;
/** Space between pad and disc when nobody brakes. Really about a tenth of this. */
const FREE = 0.003;

/**
 * Distance of both linings from the middle of the disc, and how far the caliper has moved. The
 * piston pushes only the inner pad. The caliper slides the other way and brings the outer one.
 */
export function padPlaces({ half }: Pick<Axle, 'half'>, pressed: number, lining: number) {
  const space = FREE * (1 - pressed);
  return {
    inner: -(half + space),
    outer: half + space,
    caliper: space - FREE + lining - LINING.fresh,
  };
}

/** Outer face of the outer pad when it is new and free. The caliper reaches around it. */
export const fingersAt = ({ half }: Pick<Axle, 'half'>) => half + FREE + LINING.fresh + PLATE;

export const BOOSTER = { at: [1.065, 0.8, -0.38] as Vec3, radius: 0.112, depth: 0.095 };
/** The master cylinder continues the booster to the front. */
export const MASTER = { from: 1.11, to: 1.27, radius: 0.019 };
export const TANK = { at: [1.19, 0.86, -0.38] as Vec3, size: [0.13, 0.05, 0.06] as Vec3 };

/** From the booster to the intake manifold. */
export const VACUUM_HOSE: readonly Vec3[] = [
  [1.105, 0.87, -0.335],
  [1.17, 0.91, -0.27],
  [1.36, 0.89, -0.13],
  [1.54, 0.83, -0.035],
  [1.63, 0.745, 0.02],
];

export const ABS = { at: [1.1, 0.6, -0.3] as Vec3, size: [0.09, 0.075, 0.1] as Vec3 };

/** One for each half of the system. */
export const MASTER_LINES: readonly (readonly Vec3[])[] = [1.16, 1.22].map((x, i) => [
  [x, 0.8, -0.362],
  [x, 0.79, -0.325],
  [x - 0.02, 0.72, -0.3 - 0.015 * i],
  [1.085 + 0.03 * i, 0.637, -0.29 - 0.02 * i],
]);

export interface BrakeLine {
  id: 'front-left' | 'front-right' | 'rear-left' | 'rear-right';
  points: readonly Vec3[];
  /** From this point on it is a rubber hose, so that the wheel can move. */
  hoseFrom: number;
}

const [FRONT, REAR] = AXLES;
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

const frontEnd = (side: 1 | -1): Vec3[] => [
  [1.12, 0.535, side * 0.52],
  [1.18, 0.52, side * 0.56],
  add(caliperAt(FRONT, side), [-0.02, 0.05, -side * 0.012]),
  add(caliperAt(FRONT, side), [0, 0.018, 0]),
];
const rearEnd = (side: 1 | -1): Vec3[] => [
  [-1.06, 0.46, side * 0.565],
  [-1.14, 0.45, side * 0.575],
  add(caliperAt(REAR, side), [0.045, 0, -side * 0.012]),
  add(caliperAt(REAR, side), [0.024, -0.012, 0]),
];
/** Down the wall and back under the floor, beside the fuel tank. */
const under = (beside: number): Vec3[] => [
  [1.07, 0.562, -0.33 - beside / 2],
  [1.02, 0.5, -0.4 - beside / 2],
  [0.86, 0.4, -0.44 - beside],
  [0.72, 0.335, -0.45 - beside],
  [-0.1, 0.335, -0.46 - beside],
  [-0.22, 0.4, -0.575 - beside],
  [-0.88, 0.44, -0.575 - beside],
];

export const LINES: readonly BrakeLine[] = [
  {
    id: 'front-left',
    hoseFrom: 3,
    points: [[1.09, 0.562, -0.325], [1.05, 0.52, -0.4], [1.07, 0.53, -0.47], ...frontEnd(-1)],
  },
  {
    id: 'front-right',
    hoseFrom: 4,
    points: [
      [1.09, 0.562, -0.265],
      [1.02, 0.55, -0.12],
      [1.02, 0.55, 0.3],
      [1.06, 0.54, 0.45],
      ...frontEnd(1),
    ],
  },
  { id: 'rear-left', hoseFrom: 8, points: [...under(0.02), ...rearEnd(-1)] },
  {
    id: 'rear-right',
    hoseFrom: 10,
    points: [...under(0), [-1.0, 0.47, -0.48], [-1.02, 0.475, 0.48], ...rearEnd(1)],
  },
];
/** The hose that the fault cuts. */
export const LEAKING_LINE = 'front-left';

/** Small arm on the rear caliper that the parking brake cable pulls forward. */
export const ARM = {
  length: 0.045,
  /** Its angles, radians from straight up. Forward is negative. */
  free: 0.35,
  pulled: -0.25,
  /** Without the adjuster it goes on until it stops. */
  tooFar: -0.75,
};
const armEnd = (side: 1 | -1): Vec3 => add(caliperAt(REAR, side), [0, ARM.length, side * -0.008]);

/** Hand lever between the seats. */
export const HAND_LEVER = { at: [0.005, 0.645, -0.055] as Vec3, down: 0.07, up: 0.5, tooFar: 0.95 };

export const CABLES: readonly (readonly Vec3[])[] = ([-1, 1] as const).map((side) => [
  [0.02, 0.42, side * 0.03],
  [-0.08, 0.4, side * 0.12],
  [-0.14, 0.345, side * 0.42],
  [-0.21, 0.335, side * 0.565],
  [-0.9, 0.34, side * 0.58],
  [-1.04, 0.42, side * 0.605],
  add(armEnd(side), [0.05, -0.006, 0]),
  armEnd(side),
]);
