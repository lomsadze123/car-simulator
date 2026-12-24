import { approach, clamp, lerp } from './math';
import { DT, HEAT } from './params';
import type { Sim } from './state';

/** Classic sensor curve: high voltage when rich, low when lean, very steep in between. */
const sensorVolts = (lambda: number) => 0.45 - 0.4 * Math.tanh((lambda - 1) / 0.005);

/** Oxygen a healthy, hot catalyst can store. Sets how well it hides the front sensor's swings. */
const STORAGE = 0.2;

export function stepExhaust(sim: Sim): void {
  const { exhaust, engine, heat, faults } = sim;
  if (!engine.running) {
    exhaust.closedLoop = false;
    exhaust.oxygen = approach(exhaust.oxygen, 1, 20, DT);
    exhaust.frontVolts = approach(exhaust.frontVolts, 0.45, 1, DT);
    exhaust.rearVolts = approach(exhaust.rearVolts, 0.45, 1, DT);
    return;
  }

  // Sensors must be hot before the computer trusts them.
  exhaust.closedLoop = heat.catalyst > 200 && heat.coolant > 25 && !engine.fuelCut;
  // Air sucked in through a leak comes in pulses.
  const leak = faults['exhaust-leak'] * (Math.sin(sim.time * 2 * Math.PI * 1.7) > -0.2 ? 1 : 0);

  if (engine.fuelCut) {
    exhaust.lambda = 1.5;
    exhaust.trim = 0;
  } else if (exhaust.closedLoop) {
    // Add fuel while the sensor says lean, take it away while it says rich, forever.
    const goal = 1 - 0.004 * (exhaust.oxygen - 0.6);
    if (exhaust.sensedLambda > goal + 0.004) exhaust.trimDirection = -1;
    if (exhaust.sensedLambda < goal - 0.004) exhaust.trimDirection = 1;
    exhaust.trim = clamp(exhaust.trim + exhaust.trimDirection * 0.05 * DT, -0.05, 0.05);
    exhaust.lambda = 1 + exhaust.trim;
  } else {
    exhaust.trim = 0;
    exhaust.lambda = heat.coolant < 25 ? 0.95 : 1;
  }

  // Air from a leak is not measured, so no fuel is added for it. The computer corrects a little.
  // The same happens when the pump cannot deliver enough fuel.
  if (!engine.fuelCut) exhaust.lambda += Math.min(0.25, 0.4 * engine.unmetered + sim.fuel.missing);

  const misfireAir = 0.02 * faults.misfire;
  exhaust.sensedLambda = approach(exhaust.sensedLambda, exhaust.lambda + misfireAir, 0.15, DT);
  exhaust.frontVolts = sensorVolts(exhaust.sensedLambda);

  // The catalyst soaks up extra oxygen and gives it back, until it is full or empty.
  const lit = clamp((heat.catalyst - 200) / (HEAT.catalystLit - 200), 0, 1);
  const storage = STORAGE * Math.max(0.01, lit * (1 - 0.99 * faults['catalyst-worn']));
  const excess = exhaust.lambda + misfireAir - 1;
  exhaust.oxygen += (excess * engine.airFlow * DT) / storage;
  const through = exhaust.oxygen > 1 || exhaust.oxygen < 0;
  exhaust.oxygen = clamp(exhaust.oxygen, 0, 1);
  const after = (through ? 1 + excess : 0.9985) + 0.03 * leak;

  const honest = approach(exhaust.rearVolts, sensorVolts(after), 0.12, DT);
  exhaust.rearVolts = lerp(honest, exhaust.frontVolts, 0.9 * faults['rear-o2-bad']);
}
