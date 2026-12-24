import { SPECS } from '../data/specs';

/**
 * Numbers behind the simulation. Values from SPECS have a source. Everything else is tuned so
 * the car behaves believably: it explains how things work and is not a measurement of this car.
 */

/** Fixed time step, s. */
export const DT = 1 / 200;

export const RPM_TO_RAD = (2 * Math.PI) / 60;

export const ENGINE = {
  inertia: 0.18,
  displacementLitres: SPECS.displacement.value / 1000,
  /** Full-throttle torque in Nm by rpm. Peak torque and peak power match the published figures. */
  torqueCurve: [
    [400, 95],
    [1000, 140],
    [2000, 170],
    [3000, 186],
    [4200, 196.6],
    [5000, 191],
    [6000, 175.6],
    [6800, 150],
  ] as readonly (readonly [number, number])[],
  limiterRpm: 6500,
  stallRpm: 300,
  /** Higher fills the cylinders more easily at the same throttle opening. */
  breathing: 18000,
  starterTorque: 130,
  starterFreeRpm: 350,
  /** Below this the engine cannot catch. */
  catchRpm: 60,
  crankLimitSeconds: 6,
} as const;

export const VEHICLE = {
  mass: 1500,
  wheelRadius: 0.345,
  dragArea: 0.85,
  rollingResistance: 0.011,
  brakeTorque: 5000,
} as const;

/** Ratios of a JF016E in another car of the same size. Not confirmed for this one. */
export const CVT = {
  lowRatio: 2.631,
  highRatio: 0.378,
  reverseRatio: 1.96,
  finalDrive: 6.386,
  turbineInertia: 0.04,
  pulleyInertia: 0.03,
  /** Torque the converter takes at standstill, Nm per rpm². */
  converterCapacity: 2.6e-5,
  converterBoost: 2,
  lockupTorque: 350,
  clutchTorque: 450,
  /** Belt torque per MPa when it sits on the smallest primary radius, Nm. */
  gripPerMpa: 80,
  smallestRadius: 0.03,
  minPressure: 0.8,
  maxPressure: 6.5,
  pressureMargin: 1.35,
} as const;

export const HEAT = {
  /** Heat needed per degree, J/K. */
  coolant: 58_000,
  oil: 14_000,
  catalyst: 700,
  thermostatOpens: 82,
  thermostatFull: 94,
  fanOn: 98,
  fanOff: 93,
  overheat: 115,
  catalystLit: 300,
} as const;
