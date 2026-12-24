import { stepBrakes } from './brakes';
import { stepClimate } from './climate';
import { stepCvtControl } from './cvt';
import { stepDriveline } from './driveline';
import { stepElectric } from './electric';
import { stepEngine } from './engine';
import { stepExhaust } from './exhaust';
import { stepFuel } from './fuel';
import { stepHeat } from './heat';
import { stepMonitor } from './monitor';
import { DT, VEHICLE } from './params';
import { stepRide } from './ride';
import type { Sim } from './state';
import { stepSteering } from './steering';

export const speedKmh = (sim: Sim) => sim.vehicle.wheel * VEHICLE.wheelRadius * 3.6;

/** Moves the whole car forward by one fixed time step. Changes `sim` in place. */
export function step(sim: Sim): void {
  sim.time += DT;
  stepFuel(sim);
  stepEngine(sim);
  stepElectric(sim);
  stepCvtControl(sim, speedKmh(sim));
  stepBrakes(sim);
  stepDriveline(sim);
  stepSteering(sim);
  stepRide(sim);
  stepClimate(sim, speedKmh(sim));
  stepHeat(sim, speedKmh(sim));
  stepExhaust(sim);
  stepMonitor(sim, speedKmh(sim));
}

export function advance(sim: Sim, seconds: number): void {
  for (let i = Math.round(seconds / DT); i > 0; i--) step(sim);
}
