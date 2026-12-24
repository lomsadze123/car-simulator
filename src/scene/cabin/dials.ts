import { HEAT } from '../../sim/params';

/** Angles are in radians, counterclockwise, with 0 pointing right. */
export interface Dial {
  max: number;
  start: number;
  end: number;
}

const LOWER_LEFT = (215 * Math.PI) / 180;
const LOWER_RIGHT = (-35 * Math.PI) / 180;

/** Engine speed in thousands of rpm. */
export const TACHO_DIAL: Dial = { max: 8, start: LOWER_LEFT, end: LOWER_RIGHT };
/** Speed in mph. */
export const SPEED_DIAL: Dial = { max: 140, start: LOWER_LEFT, end: LOWER_RIGHT };

export function needleAngle({ max, start, end }: Dial, value: number): number {
  return start + (end - start) * Math.min(1, Math.max(0, value / max));
}

export const BAR_COUNT = 8;

/** Bars on the coolant display. Like most cars it stays in the middle over the normal range. */
export function bars(coolant: number): number {
  if (coolant >= HEAT.overheat) return BAR_COUNT;
  if (coolant > 105) return 6;
  return Math.max(1, Math.min(4, 1 + Math.floor((coolant - 30) / 17)));
}
