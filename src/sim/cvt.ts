import { throttleOpening } from './engine';
import { pulleyRadii } from './kinematics';
import { approach, clamp, lerp } from './math';
import { CVT, DT, ENGINE, RPM_TO_RAD } from './params';
import type { Sim } from './state';

/** Ratio between converter turbine and primary pulley. Reverse turns the pulley backwards. */
export const directionRatio = (sim: Sim) =>
  sim.controls.selector === 'R' ? -CVT.lowRatio / CVT.reverseRatio : 1;

/** Torque through the fluid: what it takes from the engine, and what it gives to the turbine. */
export function converterTorque(engineRpm: number, turbineRpm: number) {
  if (engineRpm < 50) return { taken: 0, given: 0 };
  const speedRatio = turbineRpm / engineRpm;
  const capacity = CVT.converterCapacity * engineRpm ** 2;
  if (speedRatio > 1) {
    // The wheels push the engine: engine braking through the fluid.
    const taken = -capacity * 0.8 * Math.min(1, (speedRatio - 1) / 0.15);
    return { taken, given: taken };
  }
  const s = Math.max(0, speedRatio);
  const grip = s < 0.85 ? 1 - 0.25 * s : lerp(0.7875, 0, (s - 0.85) / 0.15);
  const boost = s < 0.88 ? lerp(CVT.converterBoost, 1, s / 0.88) : 1;
  return { taken: capacity * grip, given: capacity * grip * boost };
}

/** Largest torque the belt can carry before it slips, Nm at the primary pulley. */
export function beltGrip(sim: Sim): number {
  const { cvt, faults } = sim;
  const { primary } = pulleyRadii(cvt.ratio);
  const worn = 1 - 0.62 * faults['belt-worn'];
  // A belt that already slips grips less, so it lets go suddenly and grabs suddenly.
  const sliding = Math.abs(cvt.slip) > 15 ? 0.8 : 1;
  const squeeze = Math.max(cvt.pressure, CVT.springPressure);
  return ((CVT.gripPerMpa * squeeze * primary) / CVT.smallestRadius) * worn * sliding;
}

/**
 * How well the oil pump is fed, 0 to 1. When the fluid is low, it runs away from the pump as the
 * car moves, so the pressure drops for moments first and then for good.
 */
export function oilSupply({ cvt, time }: Sim): number {
  if (cvt.fluid === 1) return 1;
  const slosh = 0.25 * Math.max(0, Math.sin(time * Math.PI));
  return clamp((cvt.fluid - slosh - 0.3) / 0.3, 0, 1);
}

/** Largest torque the lock-up clutch can carry, Nm. A burnt lining grips and lets go in turns. */
export function lockupGrip(sim: Sim): number {
  const { cvt, faults, time } = sim;
  const burnt = faults['converter-shudder'] * (0.8 + 0.2 * Math.sin(time * 2 * Math.PI * 7));
  return CVT.lockupTorque * cvt.lockup * (1 - burnt) * oilSupply(sim);
}

export function stepCvtControl(sim: Sim, speedKmh: number): void {
  stepSwitch(sim, speedKmh);
  stepFluid(sim);
  stepClutches(sim, speedKmh);
  stepRatio(sim);
  stepPressure(sim);
}

/**
 * When the switch loses its signal, the computer believes you moved to N. When the signal is
 * back, it sees N to D and holds the engine back to protect the clutch.
 */
function stepSwitch(sim: Sim, speedKmh: number): void {
  const { cvt, engine, controls, faults, time } = sim;
  const shaken = controls.selector === 'D' && engine.running && speedKmh > 3;
  const lost = shaken && time % CVT.dropoutEvery < CVT.dropoutSeconds * faults['range-switch'];
  if (!lost && !cvt.signal && engine.running) engine.torqueCut = CVT.torqueCutSeconds;
  cvt.signal = !lost;
}

/** The pump pushes fluid out of a loose hose while the engine runs. */
function stepFluid({ cvt, engine, faults }: Sim): void {
  if (!engine.running) return;
  cvt.fluid = Math.max(0, cvt.fluid - (faults['cvt-fluid-low'] * DT) / CVT.leakSeconds);
}

function stepClutches(sim: Sim, speedKmh: number): void {
  const { cvt, controls, engine } = sim;
  const engaged = (controls.selector === 'D' || controls.selector === 'R') && engine.running;
  cvt.clutch = clamp(cvt.clutch + (engaged ? DT / 0.6 : -DT / 0.15), 0, 1);

  const release = speedKmh < 12 || cvt.turbineRpm < 950 || controls.brake > 0.5;
  const allowed = controls.selector === 'D' && engine.running && !release;
  const lock = allowed && (cvt.lockup > 0 || (speedKmh > 18 && cvt.turbineRpm > 1050));
  cvt.lockup = clamp(cvt.lockup + (lock ? DT / 1.2 : -DT / 0.15), 0, 1);
}

function stepRatio(sim: Sim): void {
  const { cvt, controls, vehicle } = sim;
  const secondaryRpm = (Math.abs(vehicle.wheel) * CVT.finalDrive) / RPM_TO_RAD;
  // The ratio can only change while the pulleys turn.
  if (secondaryRpm < 20) return;
  // In N, the accelerator says nothing about the car. The ratio only follows the speed, so that the
  // pulleys do not race and D fits again. Reverse has one ratio.
  const pedal = controls.selector === 'D' ? controls.throttle : 0;
  const wantedRpm = 1150 + 5000 * pedal ** 1.3;
  const wanted =
    controls.selector === 'R'
      ? CVT.lowRatio
      : clamp(wantedRpm / secondaryRpm, CVT.highRatio, CVT.lowRatio);
  const change = clamp((wanted - cvt.ratio) * 4, -0.9, 1.4);
  cvt.ratio = clamp(cvt.ratio + change * DT, CVT.highRatio, CVT.lowRatio);
}

/**
 * The computer asks for enough pressure to hold the belt, plus a margin. A healthy valve
 * follows at once. A slow one reacts to old news, so pressure swings above and below the goal.
 */
function stepPressure(sim: Sim): void {
  const { cvt, engine, controls, faults } = sim;
  if (!engine.running) {
    cvt.targetPressure = 0;
    cvt.pressure = approach(cvt.pressure, 0, 0.5, DT);
    cvt.pressureHistory.length = 0;
    return;
  }
  const demand =
    Math.max(engine.charge, Math.tanh(throttleOpening(controls.throttle) * 8)) *
    200 *
    (1 - cvt.lockup / 2);
  const inertia = cvt.lockup * ENGINE.inertia * 250;
  const { primary } = pulleyRadii(cvt.ratio);
  const needed =
    ((demand * CVT.converterBoost * 0.95 + inertia) * CVT.smallestRadius) /
    (CVT.gripPerMpa * primary);
  cvt.targetPressure = clamp(needed * CVT.pressureMargin, CVT.minPressure, CVT.maxPressure);

  const slow = faults['cvt-pressure-slow'];
  cvt.pressureHistory.push(cvt.pressure);
  const delay = Math.round((0.2 * slow) / DT);
  while (cvt.pressureHistory.length > delay + 1) cvt.pressureHistory.shift();
  const seen = cvt.pressureHistory[0] ?? cvt.pressure;
  const gain = lerp(30, 14, slow);
  const fastest = lerp(60, 14, slow);
  const rate = clamp(gain * (cvt.targetPressure - seen), -fastest, fastest);
  const supply = oilSupply(sim);
  cvt.pressure = clamp(cvt.pressure + rate * DT, 0.25 * supply, CVT.maxPressure * supply);
}
