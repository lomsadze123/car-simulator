import { clamp } from '../../sim/math';
import type { Sim } from '../../sim/state';

const RAD = Math.PI / 180;
/** Movement is drawn a few times larger than in a real car, where it is hard to see. */
const LEAN = 0.35 * RAD;
const SHAKE = 1.6 * RAD;
const MOST = 0.9 * RAD;

/**
 * How far the engine leans in its mounts, radians. Torque pushes it one way. Every firing gives
 * it a small kick, twice per crank turn. A dead cylinder leaves out one kick per cycle.
 */
export function rockAngle(sim: Sim, crankDegrees: number): number {
  const { engine, vehicle, faults } = sim;
  if (engine.rpm === 0) return 0;
  const soft = 1 + 3 * faults['mount-worn'];
  const lean = clamp((vehicle.smoothTorque / 200) * LEAN * soft, -MOST, MOST);
  const size = Math.min(MOST / 2, vehicle.vibration * SHAKE);
  const kicks = Math.sin(2 * crankDegrees * RAD);
  const missing = faults.misfire * Math.sin((crankDegrees * RAD) / 2);
  return lean + size * (kicks + missing);
}
