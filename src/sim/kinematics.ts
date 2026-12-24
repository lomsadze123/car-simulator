import { SPECS } from '../data/specs';

/** Pure geometry of moving parts: given an angle or a ratio, where is everything? */

export const STROKE = SPECS.stroke.value / 1000;
export const CRANK_RADIUS = STROKE / 2;
/** Estimate. It changes the shape of the movement slightly, never its length. */
export const ROD_LENGTH = 0.144;

const rad = (degrees: number) => (degrees * Math.PI) / 180;
const wrap = (degrees: number, turn: number) => ((degrees % turn) + turn) % turn;

/** Distance of the piston below its highest point, m. */
export function pistonDrop(crankDegrees: number): number {
  const a = rad(crankDegrees);
  const pin =
    CRANK_RADIUS * Math.cos(a) + Math.sqrt(ROD_LENGTH ** 2 - (CRANK_RADIUS * Math.sin(a)) ** 2);
  return CRANK_RADIUS + ROD_LENGTH - pin;
}

export const camAngle = (crankDegrees: number) => crankDegrees / 2;

/** Common order for an engine of this layout. Not confirmed from a Mitsubishi document. */
export const FIRING_ORDER: readonly number[] = [1, 3, 4, 2];

/** Which cylinder is on its power stroke. Angle 0 is cylinder 1 at the top, firing. */
export function firingCylinder(crankDegrees: number): number {
  return FIRING_ORDER[Math.floor(wrap(crankDegrees, 720) / 180)] ?? 1;
}

/** Position of one cylinder in its own cycle: 0 to 720 degrees, starting at its power stroke. */
export function cylinderPhase(cylinder: number, crankDegrees: number): number {
  return wrap(crankDegrees - FIRING_ORDER.indexOf(cylinder) * 180, 720);
}

export type Stroke = 'power' | 'exhaust' | 'intake' | 'compression';
const STROKES: readonly Stroke[] = ['power', 'exhaust', 'intake', 'compression'];

export function strokeName(phase: number): Stroke {
  return STROKES[Math.floor(wrap(phase, 720) / 180)] ?? 'power';
}

/** Distance between the two pulley shafts, m. Estimate. */
export const PULLEY_DISTANCE = 0.17;

export function beltLength(primary: number, secondary: number): number {
  const lean = Math.asin((secondary - primary) / PULLEY_DISTANCE);
  return (
    2 * PULLEY_DISTANCE * Math.cos(lean) +
    Math.PI * (primary + secondary) +
    2 * lean * (secondary - primary)
  );
}

export const BELT_LENGTH = beltLength(0.055, 0.055);

/** Radii at which the belt runs. The belt cannot stretch, so one radius decides the other. */
export function pulleyRadii(ratio: number): { primary: number; secondary: number } {
  let low = 0.005;
  let high = Math.min(0.1, (PULLEY_DISTANCE * 0.99) / Math.max(1, ratio));
  for (let i = 0; i < 50; i++) {
    const primary = (low + high) / 2;
    if (Math.abs(primary * ratio - primary) >= PULLEY_DISTANCE) high = primary;
    else if (beltLength(primary, primary * ratio) > BELT_LENGTH) high = primary;
    else low = primary;
  }
  const primary = (low + high) / 2;
  return { primary, secondary: primary * ratio };
}

/** Largest valve opening, m. Estimate, like all valve timing below. */
export const VALVE_LIFT = 0.009;
const VALVE_OPEN_DEGREES = 240;
/** Middle of each opening, in a cylinder's own cycle (0 is the start of its power stroke). */
export const VALVE_MIDDLE = { intake: 470, exhaust: 250 } as const;
export type ValveKind = keyof typeof VALVE_MIDDLE;

/** How far MIVEC moves each camshaft, in crankshaft degrees: intake earlier, exhaust later. */
export function mivecShift(rpm: number, charge: number): Record<ValveKind, number> {
  const load = Math.min(1, Math.max(0, (charge - 0.25) / 0.35));
  const speed = Math.min(1, Math.max(0, (rpm - 1000) / 1000));
  const fadeAtHighRpm = 1 - 0.6 * Math.min(1, Math.max(0, (rpm - 3500) / 2500));
  const work = load * speed * fadeAtHighRpm;
  return { intake: 25 * work, exhaust: 12 * work };
}

/** How far a valve is open, m. */
export function valveLift(kind: ValveKind, phase: number, shift = 0): number {
  const middle = VALVE_MIDDLE[kind] + (kind === 'intake' ? -shift : shift);
  const away = Math.abs(wrap(phase - middle + 360, 720) - 360);
  if (away >= VALVE_OPEN_DEGREES / 2) return 0;
  return VALVE_LIFT * Math.cos((Math.PI * away) / VALVE_OPEN_DEGREES) ** 2;
}

/** Centre of a crank pin, measured from the crankshaft axis, m. Seen from the chain end. */
export function crankPin(cylinder: number, crankDegrees: number): { x: number; y: number } {
  const flipped = cylinder === 2 || cylinder === 3;
  const a = rad(crankDegrees + (flipped ? 180 : 0));
  return { x: CRANK_RADIUS * Math.sin(a), y: CRANK_RADIUS * Math.cos(a) };
}

/**
 * Teeth of the forward and reverse gear set. Pairs of small gears sit between sun and ring. The
 * counts are chosen to give the published reverse ratio. The real ones are not confirmed.
 */
export const PLANET_TEETH = { sun: 59, ring: 103, small: 16 } as const;

/**
 * Speeds, or angles, of the ring and of the two small gears in each pair, from those of the sun
 * (converter side) and the carrier (pulley side).
 */
export function planetary(sun: number, carrier: number) {
  const inner = -((sun - carrier) * PLANET_TEETH.sun) / PLANET_TEETH.small;
  return {
    ring: carrier + ((sun - carrier) * PLANET_TEETH.sun) / PLANET_TEETH.ring,
    inner: carrier + inner,
    outer: carrier - inner,
  };
}

/** Gears between the wheel-side pulley and the front wheels, from a parts listing. */
export const FINAL_TEETH = { output: 25, idlerIn: 54, idlerOut: 23, ring: 68 } as const;

/**
 * The stator turns the fluid around and so adds torque. A one-way clutch holds it still until
 * the two sides run at nearly the same speed. Then it turns along with them.
 */
export function statorRpm(engineRpm: number, turbineRpm: number): number {
  if (engineRpm < 1) return 0;
  const free = (turbineRpm / engineRpm - 0.88) / 0.12;
  return turbineRpm * Math.min(1, Math.max(0, free));
}
