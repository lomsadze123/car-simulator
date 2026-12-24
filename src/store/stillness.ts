import type { Live } from '../sim/readings';

/** True when nothing on the car turns, so the picture stays the same. */
export const isStill = ({ running, cranking, rpm, speed, fan }: Live): boolean =>
  !running && !cranking && !fan && rpm < 1 && Math.abs(speed) < 0.01;
