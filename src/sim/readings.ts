import { oilSupply } from './cvt';
import { BRAKES, ENGINE, HEAT, RPM_TO_RAD } from './params';
import type { Sim } from './state';
import { speedKmh } from './step';

export type Phase =
  | 'off'
  | 'ignition'
  | 'cranking'
  | 'stalled'
  | 'cold-idle'
  | 'warm-idle'
  | 'accelerating'
  | 'cruising'
  | 'pulling'
  | 'revving'
  | 'coasting'
  | 'braking'
  | 'rolling'
  | 'no-drive';

/** What the car is doing now, as one word for the screen to explain. */
/** On a level road, the CVT keeps the engine below this once the speed is steady. */
const HARD_WORK_RPM = 3000;

export function phaseOf(sim: Sim): Phase {
  const { controls, engine, vehicle, heat } = sim;
  if (engine.cranking) return 'cranking';
  const standing = Math.abs(speedKmh(sim)) < 2;
  if (!engine.running) {
    if (engine.stalled) return 'stalled';
    if (!standing) return controls.brake > 0 ? 'braking' : 'rolling';
    return controls.ignition ? 'ignition' : 'off';
  }
  if (standing && controls.throttle === 0) {
    return heat.coolant < 60 ? 'cold-idle' : 'warm-idle';
  }
  if (controls.brake > 0) return 'braking';
  if (!standing && (controls.selector === 'N' || controls.selector === 'P')) return 'rolling';
  if (controls.throttle === 0) return 'coasting';
  if (controls.selector === 'N' || controls.selector === 'P') return 'revving';
  // Judged by the level, because the supply comes back for moments while the fluid moves.
  if (sim.cvt.fluid < 0.35) return 'no-drive';
  if (vehicle.smoothAcceleration * Math.sign(vehicle.wheel || 1) > 0.25) return 'accelerating';
  return standing || engine.rpm > HARD_WORK_RPM ? 'pulling' : 'cruising';
}

export type Warning =
  'check-engine' | 'overheating' | 'oil' | 'battery' | 'brake' | 'steering' | 'tire';

export function warningsOf(sim: Sim): Warning[] {
  const { controls, engine, heat, brakes, codes, faults } = sim;
  if (!controls.ignition) return [];
  const stopped = !engine.running && !engine.cranking;
  const warnings: Warning[] = [];
  if (codes.length > 0) warnings.push('check-engine');
  if (heat.coolant > HEAT.overheat) warnings.push('overheating');
  if (stopped || (engine.running && engine.oilPressure < ENGINE.oilLight)) warnings.push('oil');
  if (stopped || (engine.running && engine.volts < 13)) warnings.push('battery');
  if (controls.parkingBrake || brakes.fluid < BRAKES.lampLevel) warnings.push('brake');
  if (faults['eps-dead'] > 0) warnings.push('steering');
  if (faults['tire-low'] > 0) warnings.push('tire');
  return warnings;
}

const SLIP_PAUSE = 1;

/** Everything the screen shows, copied out of the simulation a few times per second. */
export function snapshot(sim: Sim) {
  const { engine, heat, cvt, exhaust, vehicle, controls, monitor } = sim;
  return {
    ...controls,
    phase: phaseOf(sim),
    warnings: warningsOf(sim),
    codes: [...sim.codes],
    faults: { ...sim.faults },
    running: engine.running,
    cranking: engine.cranking,
    rpm: engine.rpm,
    torque: engine.torque,
    charge: engine.charge,
    airFlow: engine.airFlow,
    fuelCut: engine.fuelCut,
    volts: engine.volts,
    battery: engine.battery,
    oilPressure: engine.oilPressure,
    unmetered: engine.unmetered,
    heldBack: engine.torqueCut > 0,
    misfires: engine.misfires,
    speed: speedKmh(sim),
    wheelRpm: Math.abs(vehicle.wheel) / RPM_TO_RAD,
    vibration: vehicle.vibration,
    jointShake: vehicle.jointShake,
    clicking: vehicle.clicking,
    fuel: { ...sim.fuel },
    electric: { ...sim.electric },
    climate: { ...sim.climate },
    brakes: { ...sim.brakes },
    steering: { ...sim.steering },
    ride: { ...sim.ride, travel: [...sim.ride.travel], wheels: [...sim.ride.wheels] },
    coolant: heat.coolant,
    oil: heat.oil,
    catalyst: heat.catalyst,
    thermostat: heat.thermostat,
    fan: heat.fan,
    ratio: cvt.ratio,
    turbineRpm: cvt.turbineRpm,
    primaryRpm: Math.abs(cvt.primaryRpm),
    lockup: cvt.lockup,
    lockSlipping: sim.time - cvt.lastLockSlip < SLIP_PAUSE,
    fluid: cvt.fluid,
    /** How well the CVT oil pump is fed, 0 to 1. */
    supply: oilSupply(sim),
    signal: cvt.signal,
    clutch: cvt.clutch,
    pressure: cvt.pressure,
    targetPressure: cvt.targetPressure,
    slip: Math.abs(cvt.slip),
    /** Slip comes in short bursts. This stays true between them. */
    slipping: sim.time - cvt.lastSlip < SLIP_PAUSE,
    frontVolts: exhaust.frontVolts,
    rearVolts: exhaust.rearVolts,
    closedLoop: exhaust.closedLoop,
    oxygen: exhaust.oxygen,
    catalystIndex: monitor.catalystIndex,
  };
}

export type Live = ReturnType<typeof snapshot>;
