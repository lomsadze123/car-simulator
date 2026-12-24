import { approach, clamp, curve, lerp } from './math';
import { DT, ELECTRIC } from './params';
import type { Sim } from './state';

/** What the alternator can give at this engine speed, W. */
export const alternatorPower = (rpm: number) => curve(ELECTRIC.alternator, rpm);

/** How strongly the battery can push, 0 to 1. Cold and age make it weak. */
export const batteryStrength = (sim: Sim) =>
  (1 - 0.55 * sim.faults['battery-weak']) *
  (0.3 + 0.7 * sim.engine.battery) *
  clamp(0.85 + sim.heat.oil * 0.0075, 0.7, 1);

/** Everything that is switched on, W. The starter is counted separately. */
function usedPower({ controls, engine, heat, climate, fuel, faults }: Sim): number {
  const { uses } = ELECTRIC;
  if (!controls.ignition) return 0;
  return (
    uses.ignition +
    (engine.running ? uses.engine : 0) +
    (fuel.pump ? uses.fuelPump : 0) +
    (heat.fan ? uses.fan : 0) +
    (climate.fan ? uses.condenserFan : 0) +
    (climate.clutch ? uses.clutch : 0) +
    (climate.air > 0 ? uses.blower * controls.blower : 0) +
    (controls.lights ? uses.lights - uses.lowBeam * faults['headlight-out'] : 0) +
    (controls.brake > 0 ? uses.brakeLights : 0)
  );
}

/** The alternator feeds the car and fills the battery. What it cannot give, the battery must. */
export function stepElectric(sim: Sim): void {
  const { engine, electric, controls, faults } = sim;
  electric.used = usedPower(sim);
  const able = engine.running ? alternatorPower(engine.rpm) * (1 - faults['alternator-weak']) : 0;
  electric.made = Math.min(able, electric.used + ELECTRIC.charging);
  const filled = engine.battery + ((electric.made - electric.used) * DT) / ELECTRIC.battery;
  engine.battery = clamp(filled, 0, 1);
  if (engine.running && engine.battery === 0) {
    // No spark and no fuel pump without electricity.
    engine.running = false;
    engine.stalled = true;
  }

  const rest = 12.6 - 0.6 * faults['battery-weak'] - 1.8 * (1 - engine.battery);
  // A worn starter or a bad cable lets little current through, so the voltage hardly drops.
  const blocked = Math.max(faults['starter-worn'], 0.8 * faults['ground-bad']);
  const cranking = lerp(7 + 3.6 * batteryStrength(sim), rest - 0.8, blocked);
  const covered = electric.used > 0 ? clamp(electric.made / electric.used, 0, 1) : 1;
  let target = controls.ignition ? rest - 0.3 : rest;
  if (engine.cranking) target = cranking;
  else if (engine.running) target = lerp(rest - 0.3, 14.2, covered ** 3);
  engine.volts = approach(engine.volts, target, engine.cranking ? 0.05 : 0.6, DT);

  // Current that squeezes through rust loses voltage there. A good cable loses almost none.
  const flows = engine.cranking ? 1 : electric.used / ELECTRIC.starter;
  const loses = lerp(ELECTRIC.cableLoss, ELECTRIC.rustLoss, faults['ground-bad']);
  const share = engine.cranking ? flows : Math.sqrt(flows);
  electric.lost = approach(electric.lost, loses * share, 0.05, DT);
}

/** Hours of standing. Something that never switches off empties the battery. */
export function soakBattery({ engine, faults }: Sim): void {
  engine.battery = clamp(engine.battery - ELECTRIC.overnight * faults['battery-drain'], 0, 1);
}
