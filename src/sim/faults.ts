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
  'mount-worn',
  'thermostat-open',
  'thermostat-closed',
  'battery-weak',
] as const;

export type FaultId = (typeof FAULT_IDS)[number];
export type Faults = Record<FaultId, number>;

export function noFaults(): Faults {
  return Object.fromEntries(FAULT_IDS.map((id) => [id, 0])) as Faults;
}
