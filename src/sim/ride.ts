import { approach, clamp } from './math';
import { DT, RIDE, VEHICLE } from './params';
import type { Sim } from './state';

/**
 * The body on its springs. All heights are measured from where they rest when the car is parked:
 * heave is up, pitch is nose up, roll leans to the right.
 */
export interface Pose {
  heave: number;
  pitch: number;
  roll: number;
}

const HALF = VEHICLE.wheelbase / 2;
const SIDE = VEHICLE.track / 2;
/** Front left, front right, rear left, rear right. */
export const WHEELS = [
  { x: HALF, z: -SIDE, side: -1, front: true },
  { x: HALF, z: SIDE, side: 1, front: true },
  { x: -HALF, z: -SIDE, side: -1, front: false },
  { x: -HALF, z: SIDE, side: 1, front: false },
] as const;

/** How much higher than at rest the body is at one point of the car. */
export const bodyHeight = ({ heave, pitch, roll }: Pose, x: number, z: number) =>
  heave + pitch * (x - RIDE.balanceX) - roll * z;

/** Bumps come in threes: across the whole road, then under the left, then under the right. */
export function roadHeight(distance: number, side: 1 | -1): number {
  const { every, long, high } = RIDE.bump;
  const which = ((Math.floor(distance / every) % 3) + 3) % 3;
  if ((which === 1 && side === 1) || (which === 2 && side === -1)) return 0;
  const along = distance - Math.floor(distance / every) * every - every / 3;
  if (along < 0 || along > long) return 0;
  return (high / 2) * (1 - Math.cos((2 * Math.PI * along) / long));
}

/** Bumps not further away than `reach`: how far ahead their tops are, and which wheels meet them. */
export function bumpsAround(distance: number, reach: number) {
  const { every, long } = RIDE.bump;
  const middle = every / 3 + long / 2;
  const first = Math.ceil((distance - reach - middle) / every);
  const last = Math.floor((distance + reach - middle) / every);
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => {
    const n = first + i;
    const which = ((n % 3) + 3) % 3;
    return { n, ahead: n * every + middle - distance, left: which !== 2, right: which !== 1 };
  });
}

export function stepRide(sim: Sim): void {
  const { ride, vehicle, steering, controls, faults } = sim;
  ride.distance += vehicle.wheel * VEHICLE.wheelRadius * DT;

  const pressed: number[] = [];
  const pressing: number[] = [];
  WHEELS.forEach(({ x, z }, i) => {
    pressed.push((ride.wheels[i] ?? 0) - bodyHeight(ride, x, z));
    pressing.push(
      (ride.wheelRates[i] ?? 0) -
        (ride.heaveRate + ride.pitchRate * (x - RIDE.balanceX) - ride.rollRate * z),
    );
  });

  let up = 0;
  let noseUp = 0;
  let toRight = 0;
  WHEELS.forEach(({ x, z, side, front }, i) => {
    const compressed = pressed[i] ?? 0;
    const rate = pressing[i] ?? 0;
    const other = pressed[i % 2 === 0 ? i + 1 : i - 1] ?? 0;
    const worn = front ? faults['shocks-worn'] : 0;
    // The bar joins left and right: it pushes against the difference, never against both.
    const bar = front ? RIDE.frontBar * (1 - faults['stabilizer-link']) : RIDE.rearBar;
    // At the end of its travel, a rubber block helps the spring.
    const past = Math.max(0, Math.abs(compressed) - RIDE.stop) * Math.sign(compressed);
    const force =
      (front ? RIDE.frontSpring : RIDE.rearSpring) * compressed +
      bar * (compressed - other) +
      RIDE.stopSpring * past +
      RIDE.damper * (1 - RIDE.dampingLost * worn) * rate;
    up += force;
    noseUp += force * (x - RIDE.balanceX);
    toRight -= force * z;

    const rear = ride.distance - (front ? 0 : VEHICLE.wheelbase);
    const flat = !front || side === 1 ? 0 : RIDE.flatTire * faults['tire-low'];
    const road = (controls.bumpy ? roadHeight(rear, side) : 0) - flat;
    const height = ride.wheels[i] ?? 0;
    const tire = RIDE.tireSpring * (road - height) - RIDE.tireDamping * (ride.wheelRates[i] ?? 0);
    ride.wheelRates[i] = (ride.wheelRates[i] ?? 0) + ((tire - force) * DT) / RIDE.wheelMass;
    ride.wheels[i] = height + (ride.wheelRates[i] ?? 0) * DT;
    ride.travel[i] = compressed;
  });

  // The push of the road acts at the ground, but the weight sits higher. So the body tips.
  noseUp += RIDE.bodyMass * vehicle.smoothAcceleration * RIDE.pitchHeight;
  toRight -= RIDE.bodyMass * steering.lateral * RIDE.rollHeight;
  const lift = up / RIDE.bodyMass;
  ride.heaveRate += lift * DT;
  ride.pitchRate += (noseUp / RIDE.pitchInertia) * DT;
  ride.rollRate += (toRight / RIDE.rollInertia) * DT;
  ride.heave += ride.heaveRate * DT;
  ride.pitch += ride.pitchRate * DT;
  ride.roll += ride.rollRate * DT;

  ride.shakePower = approach(ride.shakePower, lift ** 2, 0.4, DT);
  ride.shake = Math.sqrt(ride.shakePower);
  // A worn link knocks when left and right move in different ways.
  const twist = Math.abs((pressing[0] ?? 0) - (pressing[1] ?? 0));
  const knock = faults['stabilizer-link'] * clamp((twist - 0.05) * 2, 0, 1);
  ride.rattle = Math.max(knock, approach(ride.rattle, 0, 0.3, DT));
  if (ride.rattle < 0.001) ride.rattle = 0;
}
