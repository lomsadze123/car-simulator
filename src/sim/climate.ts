import { approach, clamp, lerp } from './math';
import { CLIMATE, DT, RPM_TO_RAD } from './params';
import type { Sim } from './state';

/** Boiling curve of the refrigerant R-134a: ln(bar) = A - B / kelvin. Within 2% of the tables. */
const A = 10.77;
const B = 2648;
const KELVIN = 273.15;
/** Pressure at which it boils at this temperature, bar above the outside air. */
export const pressureAt = (celsius: number) => Math.exp(A - B / (celsius + KELVIN)) - 1;
export const boilsAt = (bar: number) => B / (A - Math.log(bar + 1)) - KELVIN;

/** Share of the usual refrigerant that is still inside. */
export const refrigerantLeft = (faults: Sim['faults']) => 1 - CLIMATE.leaked * faults['ac-low'];

/** The A/C button does nothing without the cabin fan, or the cold coil would freeze. */
const wanted = ({ controls, engine, climate }: Sim) =>
  controls.ac && engine.running && climate.air > 0 && controls.ambient > CLIMATE.coldest;

/** May the clutch be closed now? Each limit has a second value, so that it does not flutter. */
function clutchCloses(sim: Sim): boolean {
  const { climate, faults } = sim;
  const on = climate.clutch;
  return (
    wanted(sim) &&
    faults['ac-clutch'] === 0 &&
    climate.evaporator > (on ? CLIMATE.pauses : CLIMATE.resumes) &&
    climate.high < (on ? CLIMATE.highest : CLIMATE.highAgain) &&
    climate.low > (on ? CLIMATE.lowest : CLIMATE.lowAgain)
  );
}

/**
 * The refrigerant takes heat from the cabin air where it boils, and gives it to the outside air
 * where it turns liquid again. The compressor keeps the two pressures apart.
 */
export function stepClimate(sim: Sim, speedKmh: number): void {
  const { climate, controls, engine, heat, faults } = sim;
  const outside = controls.ambient;
  const speed = Math.abs(speedKmh) / 3.6;

  const blowing = controls.ignition && !engine.cranking ? controls.blower : 0;
  const passes = 1 - CLIMATE.filterBlocks * faults['cabin-filter'];
  const air = blowing * passes * (1 - faults['blower-dead']);
  climate.air = air < 0.01 && blowing === 0 ? 0 : approach(climate.air, air, 0.4, DT);
  if (faults['blower-dead'] === 1) climate.air = 0;
  /** Heat that this much air carries per degree, W/K. */
  const carries = CLIMATE.airflow * climate.air;

  climate.clutch = clutchCloses(sim);
  climate.fan = wanted(sim);
  if (climate.clutch) climate.starts += climate.wasOpen ? 1 : 0;
  climate.wasOpen = !climate.clutch;

  // With the A/C on, part of the air comes from the cabin again: that is already cooler.
  const taken = controls.ac ? lerp(outside, climate.cabin, CLIMATE.recirculated) : outside;
  const fromAir = carries * CLIMATE.damp * CLIMATE.coilReach * (taken - climate.evaporator);

  const left = refrigerantLeft(faults);
  let cooling = 0;
  let load = 0;
  if (climate.clutch) {
    const airflow = 90 + (380 * speed) / (speed + 8) + 130 * (heat.fan ? 1 : 0) + 130;
    const outward = airflow * (1 - CLIMATE.dirtBlocks * faults['condenser-blocked']);
    const pace = clamp(engine.rpm / 1800, 0.35, 1.2);
    const suction = (pressureAt(climate.evaporator) + 1) / 3.5;
    const condensing = outside + 8 + (1.3 * climate.cooling) / outward;
    const strain = 1 - 0.5 * clamp((condensing - 55) / 35, 0, 1);
    cooling = CLIMATE.capacity * pace * suction * left ** 1.5 * strain;
    climate.high = approach(
      climate.high,
      Math.min(CLIMATE.bursting, pressureAt(condensing)) * lerp(0.5, 1, left),
      2,
      DT,
    );
    // Too little refrigerant boils away early, and the compressor sucks the low side empty.
    const enough = Math.min(1, left / 0.6) ** 2;
    const low = (pressureAt(climate.evaporator - 3) + 1) * enough - 1;
    climate.low = approach(climate.low, low, 1.5, DT);
    const effort = clamp(5 - 0.05 * (condensing - climate.evaporator), 1.5, 4);
    load = Math.min(CLIMATE.mostLoad, cooling / effort / Math.max(engine.rpm * RPM_TO_RAD, 40));
  } else {
    // Without the compressor, both sides meet at the pressure of warm refrigerant.
    const rest = pressureAt(outside);
    climate.high = approach(climate.high, rest, 4, DT);
    climate.low = approach(climate.low, rest, 3, DT);
  }
  climate.cooling = approach(climate.cooling, cooling, 1.5, DT);
  climate.load = approach(climate.load, load, 0.15, DT);

  const warming = 6 * (climate.cabin - climate.evaporator);
  climate.evaporator += ((fromAir + warming - climate.cooling) * DT) / CLIMATE.coilHeat;

  // The mixing door sends part of the air through the heater, which is a small radiator.
  climate.door = approach(climate.door, lerp(controls.warmth, 1, faults['mix-door']), 0.7, DT);
  const cooled = taken - CLIMATE.coilReach * (taken - climate.evaporator);
  const flowing = engine.rpm > 100 ? 1 - CLIMATE.airInHeater * faults['coolant-low'] : 0.1;
  const gained = climate.door * CLIMATE.heaterReach * flowing * (heat.coolant - cooled);
  climate.heat = Math.max(0, carries * gained);
  const vent = climate.air > 0 ? cooled + gained : climate.cabin;
  climate.vent = approach(climate.vent, vent, 1, DT);

  const throughBody = CLIMATE.body * (outside - climate.cabin);
  const fromVents = carries * (climate.vent - climate.cabin);
  climate.cabin += ((throughBody + fromVents) * DT) / CLIMATE.cabinHeat;
}

/** After hours of standing, everything has the outside temperature. */
export function soakClimate({ climate, controls }: Sim): void {
  climate.cabin = climate.vent = climate.evaporator = controls.ambient;
  climate.high = climate.low = pressureAt(controls.ambient);
  climate.cooling = climate.load = climate.heat = 0;
}
