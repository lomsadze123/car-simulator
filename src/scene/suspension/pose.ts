import { clamp } from '../../sim/math';
import type { Sim } from '../../sim/state';
import { wheelAngles } from '../../sim/steering';
import { RACK_ARM, type CornerPose } from './layout';

export type Side = 1 | -1;

/** Real movement here is a few millimetres. It is drawn larger so that you can see it. */
const LOOSE = 2.5;
const SHAKE = 0.012;
const MOST_SHAKE = 0.03;
/** How far the rusty side lets the lower arm move back: always, and more in a hard stop, m. */
const SLACK = { always: 0.006, braking: 0.034 };
const TOE_OF_SLACK = 2.2;

/** Everything on the car that is broken on one side only is broken on the left. */
const LEFT: Side = -1;

/** How the front wheels shake at this moment, rad. `turns` is how far the wheels have turned. */
export const shakeNow = ({ steering }: Sim, turns: number) =>
  Math.min(MOST_SHAKE, SHAKE * (steering.shake < 0.05 ? 0 : steering.shake)) *
  Math.sin(2 * Math.PI * turns);

export function cornerPose(sim: Sim, front: boolean, side: Side, turns: number): CornerPose {
  const { ride, steering, faults, vehicle } = sim;
  const travel = ride.travel[(front ? 0 : 2) + (side === LEFT ? 0 : 1)] ?? 0;
  if (!front) return { front, travel, turn: 0, back: 0 };

  const hands = wheelAngles(steering.hand);
  let angle = side === LEFT ? hands.left : hands.right;
  // Only the left joint is worn, so the right wheel does what the hands say.
  if (side === LEFT && faults['tie-rod-worn'] > 0) angle += LOOSE * (steering.left - hands.left);
  let back = 0;
  if (side === LEFT && faults['cross-member-rust'] > 0) {
    const braking = clamp(-vehicle.smoothAcceleration / 4, 0, 1);
    back = faults['cross-member-rust'] * (SLACK.always + SLACK.braking * braking);
    angle -= TOE_OF_SLACK * SLACK.braking * braking;
  }
  angle += shakeNow(sim, turns);
  return { front, travel, turn: angle === 0 ? 0 : angle * side, back };
}

/** How far the toothed bar has moved to the right, m. */
export function rackPlace({ steering }: Sim): number {
  const { left, right } = wheelAngles(steering.hand);
  return (RACK_ARM.reach(right) - RACK_ARM.reach(-left)) / 2;
}
