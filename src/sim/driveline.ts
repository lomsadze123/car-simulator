import { beltGrip, converterTorque, directionRatio, lockupGrip, oilSupply } from './cvt';
import { approach, clamp } from './math';
import { CVT, DT, ENGINE, RPM_TO_RAD, VEHICLE } from './params';
import type { Sim } from './state';

/**
 * Four things turn: engine, converter turbine, primary pulley and wheels. Between them sit
 * parts that grip up to a limit: lock-up clutch, forward clutch, belt, brakes. Each step finds
 * the push that makes both sides of every grip turn together, but never more than it can hold.
 * When the limit is reached, it slips. That is all that slipping is.
 */
const ROUNDS = 12;
const GRAVITY = 9.81;
const WHEEL_INERTIA = VEHICLE.mass * VEHICLE.wheelRadius ** 2;

/** Share of the weight that pulls the car along a slope given in %. */
const steepness = (percent: number) => Math.sin(Math.atan(percent / 100));
/** Shaking from pads that are worn down to the metal, m/s². */
const GRINDING = 0.35;
/** Shaking from a worn axle joint under a strong pull, and from a loud wheel bearing, m/s². */
const JOINT = 0.8;
const HUM = 0.12;
/** Pull at the front wheels that counts as strong, Nm. */
const STRONG_PULL = 1200;

export function stepDriveline(sim: Sim): void {
  const { engine, cvt, vehicle, controls, brakes } = sim;
  let crank = engine.rpm * RPM_TO_RAD;
  let turbine = cvt.turbineRpm * RPM_TO_RAD;
  let primary = cvt.primaryRpm * RPM_TO_RAD;
  let wheel = vehicle.wheel;
  const wheelBefore = wheel;

  const fluid = converterTorque(engine.rpm, cvt.turbineRpm);
  const speed = wheel * VEHICLE.wheelRadius;
  const airDrag = 0.5 * 1.2 * VEHICLE.dragArea * speed * Math.abs(speed) * VEHICLE.wheelRadius;

  crank += ((engine.torque - fluid.taken) * DT) / ENGINE.inertia;
  turbine += ((fluid.given - turbine * 0.01) * DT) / CVT.turbineInertia;
  // The belt drive and its oil pump keep about an eighth of the power for themselves.
  const losses = (3 + 0.12 * Math.max(0, engine.torque)) * Math.tanh(primary / 20);
  primary -= (losses * DT) / CVT.pulleyInertia;
  const uphill = VEHICLE.mass * GRAVITY * steepness(controls.slope) * VEHICLE.wheelRadius;
  wheel -= ((airDrag + uphill) * DT) / WHEEL_INERTIA;

  const direction = directionRatio(sim);
  const overall = cvt.ratio * CVT.finalDrive;
  const beltSpring = 1 / CVT.pulleyInertia + overall ** 2 / WHEEL_INERTIA;
  const clutchSpring = direction ** 2 / CVT.turbineInertia + 1 / CVT.pulleyInertia;
  const lockSpring = 1 / ENGINE.inertia + 1 / CVT.turbineInertia;

  const lockLimit = lockupGrip(sim) * DT;
  const clutchLimit = CVT.clutchTorque * cvt.clutch * oilSupply(sim) * DT;
  const beltLimit = beltGrip(sim) * DT;
  const rolling = VEHICLE.rollingResistance * VEHICLE.mass * GRAVITY * VEHICLE.wheelRadius;
  const parked = controls.selector === 'P' ? 1e5 : 0;
  const brakeLimit = (rolling + brakes.torque + parked) * DT;

  let lock = 0;
  let clutch = 0;
  let belt = 0;
  let brake = 0;
  for (let round = 0; round < ROUNDS; round++) {
    let next = clamp(lock + (crank - turbine) / lockSpring, -lockLimit, lockLimit);
    crank -= (next - lock) / ENGINE.inertia;
    turbine += (next - lock) / CVT.turbineInertia;
    lock = next;

    next = clamp(
      clutch + (direction * turbine - primary) / clutchSpring,
      -clutchLimit,
      clutchLimit,
    );
    turbine -= (direction * (next - clutch)) / CVT.turbineInertia;
    primary += (next - clutch) / CVT.pulleyInertia;
    clutch = next;

    next = clamp(belt + (primary - overall * wheel) / beltSpring, -beltLimit, beltLimit);
    primary -= (next - belt) / CVT.pulleyInertia;
    wheel += (overall * (next - belt)) / WHEEL_INERTIA;
    belt = next;

    next = clamp(brake + wheel * WHEEL_INERTIA, -brakeLimit, brakeLimit);
    wheel -= (next - brake) / WHEEL_INERTIA;
    brake = next;
  }

  engine.rpm = Math.max(0, crank / RPM_TO_RAD);
  if (!engine.running && !engine.cranking && engine.rpm < 5) engine.rpm = 0;
  cvt.turbineRpm = Math.max(0, turbine / RPM_TO_RAD);
  cvt.primaryRpm = primary / RPM_TO_RAD;
  cvt.slip = (primary - overall * wheel) / RPM_TO_RAD;
  vehicle.wheel = Math.abs(wheel) < 1e-4 ? 0 : wheel;
  const pull = Math.max(0, (belt * overall) / DT);
  const joint = sim.faults['cv-joint-worn'] * Math.min(1, pull / STRONG_PULL);
  const moving = Math.abs(speed) > 0.5 ? 1 : 0;
  vehicle.jointShake = approach(vehicle.jointShake, JOINT * joint * moving, 0.2, DT);
  vehicle.clicking = joint * moving > 0.1 && Math.abs(sim.steering.rack) > 0.6;
  feel(sim, ((wheel - wheelBefore) * VEHICLE.wheelRadius) / DT);
}

/** What reaches the seat: jerks of the whole car, and engine shaking through the mounts. */
function feel(sim: Sim, acceleration: number): void {
  const { vehicle, engine, brakes, faults, steering, ride } = sim;
  vehicle.acceleration = acceleration;
  vehicle.smoothAcceleration = approach(vehicle.smoothAcceleration, acceleration, 0.08, DT);
  vehicle.smoothTorque = approach(vehicle.smoothTorque, engine.torque, 0.25, DT);
  const jerk = acceleration - vehicle.smoothAcceleration;
  const ripple = engine.torque - vehicle.smoothTorque;
  vehicle.shakePower = approach(vehicle.shakePower, jerk ** 2, 0.4, DT);
  vehicle.ripplePower = approach(vehicle.ripplePower, ripple ** 2, 0.4, DT);

  // Firing pulses are strongest to feel at low rpm. Mounts hide most of them.
  const firing = engine.rpm > 50 ? 0.05 * Math.min(1.5, 700 / engine.rpm) : 0;
  const mounts = 1 + 3.5 * faults['mount-worn'];
  vehicle.vibration =
    Math.sqrt(vehicle.shakePower) +
    GRINDING * brakes.grinding +
    vehicle.jointShake +
    HUM * steering.hum +
    0.3 * steering.shake +
    ride.shake +
    mounts * (firing + 0.008 * Math.min(40, Math.sqrt(vehicle.ripplePower)));
}
