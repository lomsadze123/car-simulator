import type { Vec3 } from '../../data/views';

/** Places are estimates, except that the large fuse box sits next to the battery. */

export const ENGINE_BOX = { at: [1.48, 0.845, -0.172] as Vec3, size: [0.155, 0.1, 0.155] as Vec3 };
export const CABIN_BOX = { at: [0.84, 0.645, -0.665] as Vec3, size: [0.04, 0.15, 0.13] as Vec3 };
export const COMPUTER = { at: [1.5, 0.87, -0.568] as Vec3, size: [0.16, 0.125, 0.026] as Vec3 };

export interface Fuse {
  /** x and z. */
  at: readonly [x: number, z: number];
  color: string;
  /** The one that feeds the fuel pump. */
  pump?: boolean;
}

/** Colours by amps, the same on every car: 7.5 brown, 10 red, 15 blue, 20 yellow, 30 green. */
const AMPS = ['#8a5a34', '#c8443c', '#3f7fc4', '#d9b13a', '#4d9a5b'] as const;
const COLUMNS = 7;
const PUMP_FUSE = 9;
export const FUSES: readonly Fuse[] = Array.from({ length: COLUMNS * 2 }, (_, i) => ({
  at: [
    ENGINE_BOX.at[0] - 0.054 + (i % COLUMNS) * 0.018,
    ENGINE_BOX.at[2] + (i < COLUMNS ? -0.05 : -0.022),
  ],
  color: i === PUMP_FUSE ? AMPS[2] : (AMPS[(i * 3 + 1) % AMPS.length] ?? AMPS[0]),
  ...(i === PUMP_FUSE && { pump: true }),
}));
/** x and z of the relays. */
export const RELAYS: readonly (readonly [number, number])[] = [-0.05, -0.017, 0.017, 0.05].map(
  (dx) => [ENGINE_BOX.at[0] + dx, ENGINE_BOX.at[2] + 0.035],
);

const PLUS: Vec3 = [1.44, 0.99, -0.32];
const MINUS: Vec3 = [1.44, 0.99, -0.5];
const STARTER: Vec3 = [1.672, 0.553, 0.075];

export type Cable = 'battery' | 'starter' | 'alternator' | 'groundEngine' | 'groundBody';
/** Each listed away from the battery. */
export const CABLES: Record<Cable, { side: 'plus' | 'ground'; points: readonly Vec3[] }> = {
  battery: {
    side: 'plus',
    points: [PLUS, [1.445, 1.0, -0.295], [1.45, 0.975, -0.255], [1.46, 0.9, -0.23]],
  },
  starter: {
    side: 'plus',
    points: [
      [1.55, 0.83, -0.12],
      [1.61, 0.835, -0.055],
      [1.685, 0.8, -0.018],
      [1.71, 0.76, -0.012],
      [1.708, 0.65, -0.012],
      [1.695, 0.585, 0.015],
      STARTER,
    ],
  },
  alternator: {
    side: 'plus',
    points: [STARTER, [1.695, 0.565, 0.14], [1.715, 0.58, 0.25], [1.735, 0.59, 0.35]],
  },
  groundEngine: {
    side: 'ground',
    points: [
      MINUS,
      [1.41, 1.0, -0.515],
      [1.36, 0.95, -0.47],
      [1.34, 0.8, -0.36],
      [1.36, 0.68, -0.28],
      [1.4, 0.63, -0.25],
    ],
  },
  groundBody: {
    side: 'ground',
    points: [
      MINUS,
      [1.42, 1.0, -0.525],
      [1.365, 0.95, -0.54],
      [1.35, 0.8, -0.52],
      [1.35, 0.655, -0.508],
    ],
  },
};
/** Where the body cable is bolted on. That is the place that rusts. */
export const GROUND_BOLT: Vec3 = [1.35, 0.655, -0.508];

export const PUMP = { x: -0.45, z: 0.2, top: 0.47, bottom: 0.315, radius: 0.026 };

/** Middle of the right low beam. The left one is its mirror image. */
export const LOW_BEAM: Vec3 = [1.888, 0.813, 0.778];
