import { FINAL_TEETH, PULLEY_DISTANCE, pulleyRadii } from '../../sim/kinematics';

/**
 * Where everything in the CVT sits, in car coordinates (metres). Pulley distance and gear teeth
 * come from the simulation. The other sizes are estimates that make the parts fit together.
 */
interface Point {
  x: number;
  y: number;
}

/** Engine-side pulley, in line with the crankshaft. */
export const PRIMARY: Point = { x: 1.52, y: 0.42 };
const LEAN_BACK = (142 * Math.PI) / 180;
/** Wheel-side pulley. */
export const SECONDARY: Point = {
  x: PRIMARY.x + PULLEY_DISTANCE * Math.cos(LEAN_BACK),
  y: PRIMARY.y + PULLEY_DISTANCE * Math.sin(LEAN_BACK),
};
/** Differential, in line with the front wheels. */
export const DIFF: Point = { x: 1.335, y: 0.355 };

/** Radii of the final drive gears. The ratio of each pair follows from its teeth. */
const OUTPUT = 0.028;
const RING = 0.09;
export const STAGE = {
  output: OUTPUT,
  idlerIn: (OUTPUT * FINAL_TEETH.idlerIn) / FINAL_TEETH.output,
  idlerOut: (RING * FINAL_TEETH.idlerOut) / FINAL_TEETH.ring,
  ring: RING,
} as const;

/** The shaft between them has only one place where both pairs of gears touch. */
export const IDLER: Point = (() => {
  const toSecondary = STAGE.output + STAGE.idlerIn;
  const toDiff = STAGE.idlerOut + STAGE.ring;
  const dx = DIFF.x - SECONDARY.x;
  const dy = DIFF.y - SECONDARY.y;
  const d = Math.hypot(dx, dy);
  const along = (toSecondary ** 2 - toDiff ** 2 + d ** 2) / (2 * d);
  // Of the two crossing points, take the one towards the back of the car.
  const aside = Math.sqrt(toSecondary ** 2 - along ** 2);
  return {
    x: SECONDARY.x + (dx * along + dy * aside) / d,
    y: SECONDARY.y + (dy * along - dx * aside) / d,
  };
})();

/** Positions along the car's width. Zero is where the CVT bolts to the engine. */
export const Z = {
  converter: -0.05,
  planetary: -0.118,
  clutch: -0.155,
  pulleys: -0.285,
  firstGears: -0.195,
  secondGears: -0.15,
  differential: -0.2,
  caseEnd: -0.42,
} as const;

export const SHEAVE_RADIUS = 0.083;
export const SHAFT_RADIUS = 0.019;
export const BELT_WIDTH = 0.028;
/** How far the belt stands out above the line where it runs. */
export const BELT_TOP = 0.0045;
/** Pulley faces lean 11 degrees. */
export const SLOPE = Math.tan((11 * Math.PI) / 180);
const MIDDLE_RADIUS = 0.055;

export interface PulleyPose {
  /** Radius at which the belt runs. */
  radius: number;
  /** Middle of the belt. */
  beltZ: number;
  /** Where each cone would meet the shaft axis. The faces lean away from the belt from there. */
  fixedZ: number;
  movingZ: number;
}

/**
 * Half of each pulley slides. The sliding halves sit on opposite sides, so the belt moves
 * sideways by the same amount on both and stays straight.
 */
export function pulleyPose(ratio: number): { primary: PulleyPose; secondary: PulleyPose } {
  const radii = pulleyRadii(ratio);
  const pose = (radius: number, side: 1 | -1): PulleyPose => {
    const fixedZ = Z.pulleys + side * (BELT_WIDTH / 2 - MIDDLE_RADIUS * SLOPE);
    const beltZ = fixedZ + side * (radius * SLOPE - BELT_WIDTH / 2);
    return { radius, beltZ, fixedZ, movingZ: beltZ - side * (BELT_WIDTH / 2 - radius * SLOPE) };
  };
  return { primary: pose(radii.primary, 1), secondary: pose(radii.secondary, -1) };
}

/** Free space between both faces at some distance from the shaft. */
export const grooveWidth = (pose: PulleyPose, radius: number) =>
  Math.abs(pose.fixedZ - pose.movingZ) * Math.sign(gapSign(pose)) + 2 * radius * SLOPE;

/** The cones cross at the axis when the belt runs far out, so the distance can be negative. */
const gapSign = ({ radius }: PulleyPose) => BELT_WIDTH - 2 * radius * SLOPE;

/**
 * Resting angle of a gear so that its teeth fall into the gaps of its partner. `direction`
 * points from the first gear to the second. Both have a tooth at their own angle 0.
 */
export function meshAngle(
  first: { teeth: number; angle: number },
  teeth: number,
  direction: number,
): number {
  const turn = 2 * Math.PI;
  const offset = ((direction - first.angle) * first.teeth) / turn;
  return direction + Math.PI - ((0.5 - offset) * turn) / teeth;
}
