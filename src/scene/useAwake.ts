import { useEffect, useState } from 'react';
import type { Live } from '../sim/readings';
import { useDrive } from '../store/drive';
import { isStill } from '../store/stillness';
import { useCar } from '../store/useCar';
import { useCases } from '../store/useCases';

/** Time for doors, needles and the camera to come to rest after a change. */
const SETTLE_MS = 3000;

/** Things you can change while the car stands still, and see on it. */
const visible = (live: Live) => {
  const { ignition, selector, brake, throttle, parkingBrake, steer, bumpy, faults } = live;
  const { lights, warmth, ac, blower } = live;
  const shown = [ignition, selector, brake, throttle, parkingBrake, steer, bumpy, faults];
  return JSON.stringify([...shown, lights, warmth, ac, blower]);
};

/** False when nothing in the picture moves. Then drawing can pause, which saves the battery. */
export function useAwake(): boolean {
  const [awake, setAwake] = useState(true);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const wake = () => {
      clearTimeout(timer);
      setAwake(true);
      timer = setTimeout(() => setAwake(false), SETTLE_MS);
    };
    wake();
    const stops = [
      useCar.subscribe(wake),
      useCases.subscribe(wake),
      useDrive.subscribe(({ live }, before) => {
        if (!isStill(live) || visible(live) !== visible(before.live)) wake();
      }),
    ];
    return () => {
      clearTimeout(timer);
      stops.forEach((stop) => stop());
    };
  }, []);
  return awake;
}
