import type { Faults } from './faults';
import { firingCylinder } from './kinematics';
import { approach, clamp, curve } from './math';
import { DT, ENGINE, RPM_TO_RAD } from './params';
import type { Sim } from './state';

/** The cylinder that the misfire fault affects. */
export const MISSING_CYLINDER = 2;

/** Does the mixture in this cylinder burn, or is it only air and fuel passing through? */
export const burns = (
  cylinder: number,
  engine: { running: boolean; fuelCut: boolean },
  faults: Faults,
): boolean =>
  engine.running && !engine.fuelCut && !(cylinder === MISSING_CYLINDER && faults.misfire > 0);

/** Cold oil is thick: about 2.5 times the friction at -20 °C compared with 90 °C. */
const thickness = (oil: number) => 1 + 1.5 * clamp((90 - oil) / 110, 0, 1.2) ** 1.5;

const friction = (rpm: number, oil: number) => (16 + 0.0035 * rpm) * thickness(oil);

/** Idle speed the engine computer aims for. Faster when cold. */
export const idleTarget = (coolant: number) =>
  curve(
    [
      [-20, 1500],
      [20, 1200],
      [70, 700],
    ],
    coolant,
  );

/** The first half of the pedal opens the flap only a little, which makes gentle driving easy. */
export const throttleOpening = (pedal: number) => pedal ** 2.2;

const batteryStrength = (sim: Sim) =>
  (1 - 0.55 * sim.faults['battery-weak']) * clamp(0.85 + sim.heat.oil * 0.0075, 0.7, 1);

/**
 * Works out the torque at the crankshaft for this step. The driveline turns torque into speed,
 * because everything connected to the engine has a say in that.
 */
export function stepEngine(sim: Sim): void {
  const { engine, controls, heat } = sim;
  const { rpm } = engine;
  engine.angle = (engine.angle + rpm * 6 * DT) % 720;
  const drag = friction(rpm, heat.oil);

  if (engine.cranking) crank(sim, drag);
  else if (engine.running) run(sim, drag);
  else {
    engine.torque = rpm > 0 ? -drag - 12 : 0;
    engine.charge = approach(engine.charge, 0, 0.1, DT);
    engine.burnPower = 0;
  }

  engine.airFlow = (ENGINE.displacementLitres * 1.18 * rpm * engine.charge) / 120 || 0;
  stepVolts(sim, controls.ignition);
}

function crank(sim: Sim, drag: number): void {
  const { engine, heat } = sim;
  engine.crankTime += DT;
  engine.charge = 0.35;
  engine.burnPower = 0;
  const pull =
    ENGINE.starterTorque * batteryStrength(sim) * (1 - engine.rpm / ENGINE.starterFreeRpm);
  // 25 Nm: average effort of squeezing air in the cylinders.
  const load = drag + 25;
  engine.torque = engine.rpm > 1 || pull > load ? pull - load : 0;

  const needed = heat.coolant > 60 ? 0.6 : clamp(1.1 - heat.coolant * 0.02, 0.8, 1.6);
  if (engine.crankTime > needed && engine.rpm > ENGINE.catchRpm) {
    engine.cranking = false;
    engine.running = true;
    engine.idleArea = 0.03;
  } else if (engine.crankTime > ENGINE.crankLimitSeconds) {
    engine.cranking = false;
  }
}

function run(sim: Sim, drag: number): void {
  const { engine, controls, heat } = sim;
  const { rpm } = engine;
  if (rpm < ENGINE.stallRpm) {
    // The first moments after catching are allowed to be slow.
    engine.crankTime += DT;
    if (engine.crankTime > ENGINE.crankLimitSeconds + 1 || rpm < 40) {
      engine.running = false;
      engine.stalled = true;
      return;
    }
  }

  const pedal = controls.throttle;
  const error = idleTarget(heat.coolant) - rpm;
  if (pedal === 0) engine.idleArea = clamp(engine.idleArea + error * 1.5e-5 * DT, 0.004, 0.09);
  const idle = clamp(engine.idleArea + error * 3e-5, 0.002, 0.12);
  const opening = idle + throttleOpening(pedal);
  const filling = Math.tanh((opening * ENGINE.breathing) / Math.max(rpm, 200));
  engine.charge = approach(engine.charge, filling, 0.08, DT);

  // On overrun no fuel is needed. At the limiter it is cut to protect the engine.
  const overrun =
    pedal === 0 && rpm > (engine.fuelCut ? 1150 : 1500) + (heat.coolant < 60 ? 600 : 0);
  engine.fuelCut = overrun || rpm > ENGINE.limiterRpm;

  let burn = engine.fuelCut
    ? 0
    : engine.charge * (curve(ENGINE.torqueCurve, rpm) + friction(rpm, 90));
  const cylinder = firingCylinder(engine.angle);
  const wasCylinder = firingCylinder(engine.angle - rpm * 6 * DT);
  if (cylinder === MISSING_CYLINDER && sim.faults.misfire > 0 && !engine.fuelCut) {
    burn *= 1 - sim.faults.misfire;
    if (wasCylinder !== cylinder) engine.misfires += 1;
  }
  engine.burnPower = burn * rpm * RPM_TO_RAD;
  // Pulling air past a closed throttle costs effort too.
  engine.torque = burn - drag - 12 * (1 - engine.charge);
}

function stepVolts(sim: Sim, ignition: boolean): void {
  const { engine, faults } = sim;
  const rest = 12.6 - 0.6 * faults['battery-weak'];
  const target = engine.cranking
    ? 7 + 3.6 * batteryStrength(sim)
    : engine.running
      ? 14.2
      : ignition
        ? rest - 0.3
        : rest;
  engine.volts = approach(engine.volts, target, engine.cranking ? 0.05 : 0.6, DT);
}
