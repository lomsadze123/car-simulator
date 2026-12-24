import type { Faults } from './faults';
import { approach, clamp } from './math';
import { BRAKES, DT, VEHICLE } from './params';
import type { Sim } from './state';

/** Pads worn down to the metal grip about this much worse. */
const METAL_GRIP = 0.5;
/** How much the force of an uneven disc rises and falls in one turn. */
const UNEVEN = 0.35;
/** Without the automatic adjuster, the cable pulls the pads only this hard. */
const LOOSE_CABLE = 0.15;
/** Vacuum that one full press uses. */
const PRESS_COST = 0.25;
/** The fluid next to the pads gets about half as hot as the disc. */
const TO_FLUID = 0.5;

/** Hot pads lose grip. Drivers call it fading. */
export const padGrip = (celsius: number) =>
  1 - 0.45 * clamp((celsius - BRAKES.fadeStart) / (BRAKES.fadeFull - BRAKES.fadeStart), 0, 1);

/** Of the fluid in this car, °C. */
export const boilingPoint = (faults: Faults) =>
  faults['brake-fluid-old'] > 0 ? BRAKES.boilsOld : BRAKES.boilsNew;

/** Sets the brakes to what they are like after a long way downhill. */
export function heatBrakes({ brakes, controls }: Sim, celsius: number): void {
  const { ambient } = controls;
  brakes.front = celsius;
  brakes.rearLeft = brakes.rearRight = ambient + 0.6 * (celsius - ambient);
  brakes.fluidTemp = ambient + TO_FLUID * (celsius - ambient);
}

/**
 * From the foot to the wheels: the booster helps the foot, the fluid carries the pressure, the
 * pads turn it into torque, and the tires say how much of that the road takes.
 */
export function stepBrakes(sim: Sim): void {
  const { brakes, controls, faults, vehicle } = sim;
  const speed = Math.abs(vehicle.wheel) * VEHICLE.wheelRadius;
  stepPressure(sim);

  brakes.angle = (brakes.angle + vehicle.wheel * DT) % (2 * Math.PI);
  const pressing = brakes.pressure / BRAKES.fullPressure;
  const pads = 1 - (1 - METAL_GRIP) * faults['pads-worn'];
  const uneven = 1 + UNEVEN * faults['disc-warped'] * Math.sin(brakes.angle);
  let front =
    BRAKES.fullTorque * BRAKES.frontShare * pressing * padGrip(brakes.front) * pads * uneven;
  const cable = controls.parkingBrake ? cableTorque(faults) : 0;
  const rear = (celsius: number) =>
    (BRAKES.fullTorque * (1 - BRAKES.frontShare) * pressing * padGrip(celsius) + cable) / 2;
  let left = rear(brakes.rearLeft) + BRAKES.dragTorque * faults['caliper-stuck'];
  let right = rear(brakes.rearRight);

  const demand = front + left + right;
  const limit = BRAKES.tireGrip * VEHICLE.mass * 9.81 * VEHICLE.wheelRadius;
  const share = Math.min(1, limit / Math.max(demand, 1));
  front *= share;
  left *= share;
  right *= share;
  brakes.torque = front + left + right;
  brakes.abs = share < 1 && speed > 1.5;
  brakes.grinding = speed > 0.3 && pressing > 0.02 ? faults['pads-worn'] : 0;

  const turning = Math.abs(vehicle.wheel);
  const outside = controls.ambient;
  const warm = (celsius: number, torque: number, capacity: number, cooling: number) =>
    celsius + ((torque * turning - cooling * (celsius - outside)) * DT) / capacity;
  brakes.front = warm(brakes.front, front / 2, BRAKES.frontHeat, 5 + 0.6 * speed);
  brakes.rearLeft = warm(brakes.rearLeft, left, BRAKES.rearHeat, 4 + 0.5 * speed);
  brakes.rearRight = warm(brakes.rearRight, right, BRAKES.rearHeat, 4 + 0.5 * speed);
  const besidePads = outside + TO_FLUID * (brakes.front - outside);
  brakes.fluidTemp = approach(brakes.fluidTemp, besidePads, 40, DT);
}

/** Torque of the parking brake, which pulls the rear pads with a cable, Nm. */
const cableTorque = (faults: Faults) =>
  BRAKES.parkingTorque * (1 - (1 - LOOSE_CABLE) * faults['park-adjuster']);

/** Steepest road on which the parking brake alone holds the car, %. */
export function holds(faults: Faults): number {
  const share = cableTorque(faults) / (VEHICLE.mass * 9.81 * VEHICLE.wheelRadius);
  return 100 * Math.tan(Math.asin(share + VEHICLE.rollingResistance));
}

function stepPressure(sim: Sim): void {
  const { brakes, controls, engine, faults } = sim;
  const pedal = controls.brake;

  // The engine sucks air out of the booster, best with an almost closed throttle.
  if (engine.running) {
    brakes.vacuum = approach(brakes.vacuum, 1, 0.8 + 2 * engine.charge, DT);
  }
  brakes.vacuum -= PRESS_COST * Math.max(0, pedal - brakes.pressed);
  brakes.vacuum = clamp(brakes.vacuum, 0, 1 - faults['booster-leak']);
  brakes.pressed = pedal;
  const help = BRAKES.withoutHelp + (1 - BRAKES.withoutHelp) * clamp(brakes.vacuum / 0.45, 0, 1);

  brakes.vapour = clamp((brakes.fluidTemp - boilingPoint(faults)) / 30, 0, 1);
  if (faults['brake-leak'] > 0) {
    const share = brakes.pressure / BRAKES.fullPressure;
    brakes.fluid = Math.max(0, brakes.fluid - (share * DT) / BRAKES.leakSeconds);
  }
  // There are two halves with their own fluid, so a leak can never take all of the brakes.
  const halves = 0.5 + 0.5 * clamp(brakes.fluid / 0.25, 0, 1);

  const target = BRAKES.fullPressure * pedal * help * (1 - 0.8 * brakes.vapour) * halves;
  brakes.pressure = approach(brakes.pressure, target, 0.06, DT);
  if (brakes.pressure < 0.01) brakes.pressure = 0;
  // Bubbles and missing fluid give way under the foot. Without help, the pedal is hard.
  const gives = 0.45 + 0.4 * brakes.vapour + 0.7 * (1 - halves);
  brakes.travel = Math.min(1, pedal * gives * (0.5 + 0.5 * help));
}
