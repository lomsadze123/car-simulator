import type { Live } from '../sim/readings';

/** True when nothing on the car turns, so the picture stays the same. */
export const isStill = ({ running, cranking, rpm, speed, fan, climate }: Live): boolean =>
  !running &&
  !cranking &&
  !fan &&
  !climate.fan &&
  climate.air < 0.005 &&
  rpm < 1 &&
  Math.abs(speed) < 0.01;
