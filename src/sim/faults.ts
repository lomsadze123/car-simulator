/**
 * Faults change what goes into the simulation (friction, pressure response, storage...). The
 * symptoms then come out of the physics. They are never scripted. 0 is healthy, 1 is worst.
 */
export const FAULT_IDS = [
  'catalyst-worn',
  'exhaust-leak',
  'rear-o2-bad',
  'misfire',
  'cvt-pressure-slow',
  'belt-worn',
  'range-switch',
  'cvt-fluid-low',
  'converter-shudder',
  'mount-worn',
  'thermostat-open',
  'thermostat-closed',
  'coolant-low',
  'fan-dead',
  'intake-leak',
  'oil-low',
  'battery-weak',
  'alternator-weak',
  'starter-worn',
  'pads-worn',
  'disc-warped',
  'caliper-stuck',
  'park-adjuster',
  'brake-fluid-old',
  'brake-leak',
  'booster-leak',
  'eps-dead',
  'tie-rod-worn',
  'shocks-worn',
  'stabilizer-link',
  'cross-member-rust',
  'wheel-bearing',
  'wheel-unbalanced',
  'tire-low',
  'cv-joint-worn',
  'ac-low',
  'ac-clutch',
  'condenser-blocked',
  'blower-dead',
  'cabin-filter',
  'mix-door',
  'fuel-pump-weak',
  'pump-fuse',
  'ground-bad',
  'battery-drain',
  'headlight-out',
] as const;

export type FaultId = (typeof FAULT_IDS)[number];
export type Faults = Record<FaultId, number>;

export function noFaults(): Faults {
  return Object.fromEntries(FAULT_IDS.map((id) => [id, 0])) as Faults;
}
