import { useFrame } from '@react-three/fiber';
import { RPM_TO_RAD } from '../../sim/params';
import { car } from '../../store/drive';
import { motion } from '../../store/motion';
import { useCar } from '../../store/useCar';
import { BayParts, BoltedParts } from './FixedParts';
import { MovingParts } from './MovingParts';
import { Rocking } from './Rocking';

/** Turns the visible parts. Mounted first, so every part reads this frame's angle. */
function MotionClock() {
  useFrame((_, delta) => {
    motion.advance({
      seconds: Math.min(delta, 0.1),
      slow: useCar.getState().slow,
      rpm: car.engine.rpm,
      fan: car.heat.fan,
      condenserFan: car.climate.fan,
      blower: car.climate.air > 0 ? 0.25 + 0.75 * car.controls.blower : 0,
      clutch: car.climate.clutch,
      turbineRpm: car.cvt.turbineRpm,
      primaryRpm: car.cvt.primaryRpm,
      wheelRpm: car.vehicle.wheel / RPM_TO_RAD,
      ratio: car.cvt.ratio,
    });
  });
  return null;
}

export function Engine() {
  return (
    <>
      <MotionClock />
      <Rocking>
        <MovingParts />
        <BoltedParts />
      </Rocking>
      <BayParts />
    </>
  );
}
