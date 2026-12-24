import { approach, clamp } from './math';
import { BRAKES, DT, STEERING, VEHICLE } from './params';
import type { Sim } from './state';

/**
 * Direction signs: plus is to the right, for the steering wheel, the front wheels, the bend and the
 * force to the side.
 */
const RAD = Math.PI / 180;
const cot = (degrees: number) => 1 / Math.tan(degrees * RAD);
/** At full lock, the inner and outer angles of the service manual, and the one between them. */
const MIDDLE = (cot(STEERING.lockInner) + cot(STEERING.lockOuter)) / 2;
const APART = (cot(STEERING.lockOuter) - cot(STEERING.lockInner)) / 2;

/** How steeply both front wheels together turn the car: the tangent of their middle angle. */
const bend = (rack: number) => rack / MIDDLE;

/** Angles of the front wheels, radians. `rack` runs from -1 to 1. The inner wheel turns more. */
export function wheelAngles(rack: number): { left: number; right: number } {
  const tangent = bend(Math.abs(rack));
  if (tangent < 1e-9) return { left: 0, right: 0 };
  const inner = Math.atan(1 / (1 / tangent - APART));
  const outer = Math.atan(1 / (1 / tangent + APART));
  return rack > 0 ? { left: outer, right: inner } : { left: -inner, right: -outer };
}

/** Diameter of the circle that the outer front tire draws at walking speed, m. Null if straight. */
export function turningCircle(rack: number): number | null {
  if (Math.abs(rack) < 0.01) return null;
  const { left, right } = wheelAngles(rack);
  const outer = Math.min(Math.abs(left), Math.abs(right));
  return (2 * VEHICLE.wheelbase) / Math.sin(outer) + STEERING.tireWidth;
}

/** From the hands to the front wheels, and from there to the way the car takes. */
export function stepSteering(sim: Sim): void {
  const { controls, steering, vehicle, faults, brakes, ride } = sim;
  const speed = vehicle.wheel * VEHICLE.wheelRadius;

  const most = STEERING.handSpeed * DT;
  steering.hand += clamp(controls.steer - steering.hand, -most, most);

  // Inside a worn joint, the road pushes the wheels from one end of the gap to the other.
  const play = STEERING.looseJoint * faults['tie-rod-worn'];
  const push = play * Math.min(1, Math.abs(speed) / 5) * Math.sin(ride.distance / 3);
  const wanted = steering.rack + clamp(push - (steering.rack - steering.hand), -most, most);
  steering.rack = clamp(play > 0 && speed !== 0 ? wanted : steering.rack, ...gap(sim, play));

  const { left, right } = wheelAngles(steering.rack);
  steering.left = left;
  steering.right = right;

  // What pulls the car aside although the steering wheel is straight. All of it is on the left.
  const braking = Math.min(1, brakes.torque / (0.3 * BRAKES.fullTorque));
  steering.pull =
    -STEERING.pullOfTire * faults['tire-low'] -
    STEERING.pullOfArm * faults['cross-member-rust'] * braking -
    STEERING.pullOfBrake * faults['caliper-stuck'];

  // Tires need some angle to push the car aside, so at speed it turns less than the wheels say.
  const wish = speed * (bend(steering.rack) + steering.pull);
  const yaw = wish / (VEHICLE.wheelbase + STEERING.understeer * speed ** 2);
  const grip = (STEERING.sideGrip * 9.81) / Math.max(Math.abs(speed), 1);
  steering.sliding = Math.abs(yaw) > grip;
  steering.yaw = approach(steering.yaw, clamp(yaw, -grip, grip), 0.15, DT);
  steering.lateral = steering.yaw * speed;

  stepEffort(sim, speed);
  stepShake(sim, speed);

  // The bearing of the left front wheel carries more in a bend to the right.
  const load = Math.max(0.3, 1 + 0.25 * steering.lateral);
  steering.hum = faults['wheel-bearing'] * 0.6 * Math.min(1.5, Math.abs(speed) / 25) * load;
}

const gap = ({ steering: { hand } }: Sim, play: number) => [hand - play, hand + play] as const;

function stepEffort({ controls, engine, faults, steering }: Sim, speed: number): void {
  // A standing tire has to be rubbed over the road. A rolling one turns easily.
  const scrub =
    STEERING.scrub * Math.min(1, 4 * Math.abs(steering.hand)) * Math.exp(-Math.abs(speed) / 2.5);
  const straighten = STEERING.straighten * Math.abs(steering.lateral);
  const works = controls.ignition && engine.running && engine.volts > 9;
  const share = 0.88 - 0.4 * Math.min(1, Math.abs(speed) / 28);
  steering.assist = approach(
    steering.assist,
    works ? share * (1 - faults['eps-dead']) : 0,
    0.1,
    DT,
  );
  steering.effort = STEERING.friction + (scrub + straighten) * (1 - steering.assist);
}

/**
 * The front wheels can swing a little around their steering axis, like a stiff spring. A heavy
 * spot on a wheel pushes once per turn, and at one speed that fits the spring exactly.
 */
function stepShake({ steering, brakes, faults, vehicle }: Sim, speed: number): void {
  const turning = Math.abs(vehicle.wheel);
  const heavySpot = STEERING.heavySpot * faults['wheel-unbalanced'] * turning ** 2;
  const uneven =
    speed === 0
      ? 0
      : STEERING.unevenDisc * faults['disc-warped'] * Math.min(1, brakes.torque / 1500);
  const spring = 2 * Math.PI * STEERING.shimmyHertz;
  const force = (heavySpot + uneven) * Math.sin(brakes.angle);
  const swing =
    force - 2 * STEERING.shimmyDamping * spring * steering.swingRate - spring ** 2 * steering.swing;
  steering.swingRate += swing * DT;
  steering.swing += steering.swingRate * DT;
  // Hands feel how far the wheels swing, because that is what pushes on the tie rods.
  const felt = spring ** 2 * steering.swing;
  steering.shakePower = approach(steering.shakePower, felt ** 2, 0.4, DT);
  steering.shake = Math.sqrt(steering.shakePower);
}
