import { DT, HEAT } from './params';
import type { Code, Sim } from './state';

/**
 * Simplified self-checks of the car's computers. The real ones need several trips before they
 * turn on a light. These judge within about a minute so you can watch it happen.
 */
const WINDOW = 20;
const COPYING = 0.6;

function store(codes: Code[], code: Code): void {
  if (!codes.includes(code)) codes.push(code);
}

export function stepMonitor(sim: Sim, speedKmh: number): void {
  watchCatalyst(sim, speedKmh);
  watchMisfires(sim);
  watchMixture(sim);
  watchBelt(sim);
  watchLockup(sim);
}

/** P0421: does the rear sensor move as much as the front one? Then nothing is being stored. */
function watchCatalyst(sim: Sim, speedKmh: number): void {
  const { monitor, exhaust, engine, heat } = sim;
  const steady =
    exhaust.closedLoop &&
    heat.coolant > 70 &&
    heat.catalyst > HEAT.catalystLit + 20 &&
    speedKmh > 25 &&
    engine.rpm < 3500;
  if (steady) {
    monitor.time += DT;
    monitor.frontTravel += Math.abs(exhaust.frontVolts - monitor.lastFront);
    monitor.rearTravel += Math.abs(exhaust.rearVolts - monitor.lastRear);
  }
  monitor.lastFront = exhaust.frontVolts;
  monitor.lastRear = exhaust.rearVolts;
  if (monitor.time < WINDOW) return;

  monitor.catalystIndex = monitor.rearTravel / Math.max(monitor.frontTravel, 0.01);
  monitor.failures = monitor.catalystIndex > COPYING ? monitor.failures + 1 : 0;
  if (monitor.failures >= 2) store(sim.codes, 'P0421');
  monitor.time = 0;
  monitor.frontTravel = 0;
  monitor.rearTravel = 0;
}

function watchMisfires(sim: Sim): void {
  const { monitor, engine } = sim;
  monitor.misfireWindow += DT;
  if (monitor.misfireWindow < 10) return;
  if (engine.misfires - monitor.misfiresAtStart > 30) store(sim.codes, 'P0302');
  monitor.misfireWindow = 0;
  monitor.misfiresAtStart = engine.misfires;
}

/** P0171: is there still too much air, although the computer adds all the fuel it may? */
function watchMixture({ monitor, exhaust, codes }: Sim): void {
  if (!exhaust.closedLoop) return;
  const change = exhaust.sensedLambda > 1.03 ? DT : -DT / 2;
  monitor.leanTime = Math.max(0, monitor.leanTime + change);
  if (monitor.leanTime > 8) store(codes, 'P0171');
}

/** P0741: do both sides of the closed lock-up clutch turn at different speeds? */
function watchLockup({ cvt, engine, codes, time }: Sim): void {
  if (cvt.lockup === 1 && Math.abs(engine.rpm - cvt.turbineRpm) > 30) {
    cvt.lockSlipTime += DT;
    cvt.lastLockSlip = time;
  }
  if (cvt.lockSlipTime > 2) store(codes, 'P0741');
}

function watchBelt(sim: Sim): void {
  const { cvt } = sim;
  if (Math.abs(cvt.slip) > 50) {
    cvt.slipTime += DT;
    cvt.lastSlip = sim.time;
  }
  if (cvt.slipTime > 0.4) store(sim.codes, 'P0776');
}
