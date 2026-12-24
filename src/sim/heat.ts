import { approach, clamp } from './math';
import { DT, HEAT, RPM_TO_RAD } from './params';
import type { Sim } from './state';

/** A worn thermostat usually sticks partly open, not fully. */
const STUCK_OPENING = 0.33;
/** With too little coolant, the pump moves mostly air and steam. */
export const PUMPS_AIR = 0.88;

/** Heat flows from burning fuel into coolant, oil and exhaust, and from there to outside air. */
export function stepHeat(sim: Sim, speedKmh: number): void {
  const { heat, engine, controls, climate, faults } = sim;
  const outside = controls.ambient;
  const speed = Math.abs(speedKmh) / 3.6;

  const wax = clamp(
    (heat.coolant - HEAT.thermostatOpens) / (HEAT.thermostatFull - HEAT.thermostatOpens),
    0,
    1,
  );
  const opening = Math.max(
    wax * (1 - faults['thermostat-closed']),
    STUCK_OPENING * faults['thermostat-open'],
  );
  heat.thermostat = approach(heat.thermostat, opening, 3, DT);
  // The A/C needs it too: its condenser sits in front of the radiator.
  const hot = heat.coolant > (heat.fan ? HEAT.fanOff : HEAT.fanOn);
  heat.fan = controls.ignition && faults['fan-dead'] === 0 && (hot || climate.fan);

  const burning = engine.running && !engine.fuelCut;
  const fromEngine = burning ? engine.burnPower * 0.9 + 1500 : 0;
  const airThroughRadiator =
    15 + (1100 * speed) / (speed + 12) + (heat.fan ? 600 : 0) + (climate.fan ? 250 : 0);
  const circulating = engine.rpm > 100 ? 1 : 0.1;
  const carrying = circulating * (1 - PUMPS_AIR * faults['coolant-low']);
  const toRadiator = airThroughRadiator * heat.thermostat * carrying * (heat.coolant - outside);
  const toBay = (8 + 0.5 * speed) * (heat.coolant - outside);
  const toOil = 120 * circulating * (heat.coolant - heat.oil);
  heat.coolant += ((fromEngine - toRadiator - toBay - toOil - climate.heat) * DT) / HEAT.coolant;

  const oilFriction = 0.004 * engine.rpm * engine.rpm * RPM_TO_RAD * 0.5;
  const oilLoss = (3 + 0.4 * speed) * (heat.oil - outside);
  heat.oil += ((toOil + oilFriction - oilLoss) * DT) / HEAT.oil;

  // Fuel that did not burn in the engine burns in the catalyst instead and overheats it.
  // A cold engine runs its spark late on purpose: hotter exhaust warms the catalyst sooner.
  const gas = burning ? (heat.coolant < 50 ? 560 : 440) + 420 * engine.charge : 90;
  const carried = engine.airFlow * 1.1;
  const reaction =
    burning && heat.catalyst > HEAT.catalystLit - 40
      ? engine.airFlow * (55 + 90 * faults.misfire)
      : 0;
  const catalystLoss = (1 + 0.03 * speed) * (heat.catalyst - outside);
  heat.catalyst +=
    ((carried * (gas - heat.catalyst) + reaction - catalystLoss) * DT) / HEAT.catalyst;
}
