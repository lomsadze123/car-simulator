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
  /** Extra opening that a leaking intake hose adds, compared with a fully open throttle. */
  leakArea: 0.03,
  /** Oil pressure of the warm engine at idle, bar, and where the relief valve opens. */
  idleOilPressure: 1.1,
  maxOilPressure: 4.5,
  oilLight: 0.3,
} as const;

/** Fuel rail. The pressure is typical for this kind of engine and not confirmed for this car. */
export const FUEL = {
  /** bar */
  pressure: 3.2,
  /** The pump runs this long when the ignition comes on, s. */
  primes: 2,
  /** What the engine drinks at full power, g/s. */
  fullFlow: 7.5,
  /** Share of the pressure a worn pump loses always, and at full flow on top of that. */
  weakAlways: 0.16,
  weakFlow: 0.62,
  /** The computer can make up for this much missing fuel. */
  corrects: 0.15,
} as const;

/** Electric power in W. All of it is typical, not measured on this car. */
export const ELECTRIC = {
  uses: {
    ignition: 60,
    engine: 210,
    fuelPump: 80,
    fan: 200,
    condenserFan: 150,
    clutch: 45,
    blower: 230,
    lights: 150,
    /** One of the two, part of the lights. */
    lowBeam: 55,
    brakeLights: 40,
  },
  alternator: [
    [0, 0],
    [500, 1000],
    [700, 1250],
    [2000, 1600],
    [4000, 1800],
  ] as readonly (readonly [number, number])[],
  /** What goes into the battery on top. */
  charging: 175,
  /**
   * Energy in the battery, J. A real one has about 45 times more: here the car runs for two and
   * a half minutes without charging, so that you can watch it.
   */
  battery: 350 * 150,
  starter: 1800,
  /** Voltage lost in the main cables at the current of the starter, good and corroded, V. */
  cableLoss: 0.2,
  rustLoss: 4.5,
  /** Share of the battery that a small steady use takes overnight. */
  overnight: 0.8,
} as const;

/** Tuned so that the A/C behaves believably. Pressures are typical for R-134a. */
export const CLIMATE = {
  /** Heat the air of the fan at full speed carries, W per degree. */
  airflow: 130,
  /** Drying the air takes extra work. */
  damp: 1.3,
  /** Share of the temperature difference that coil and heater close while the air passes. */
  coilReach: 0.85,
  heaterReach: 0.75,
  recirculated: 0.5,
  /** Heat the compressor can move at 1800 rpm, W. */
  capacity: 6500,
  /** It feels like this much extra drag at most, Nm. */
  mostLoad: 25,
  coilHeat: 4000,
  cabinHeat: 60_000,
  /** Heat through roof, glass and doors, W per degree. */
  body: 45,
  /** The compressor pauses when the coil is this cold, °C, and starts again there. */
  pauses: 2.5,
  resumes: 5,
  /** Below this outside temperature the A/C stays off, °C. */
  coldest: 3,
  /** Pressure limits that switch the compressor off, and on again, bar. */
  highest: 28,
  highAgain: 20,
  /** Above this, something keeps the heat in. */
  warns: 22,
  lowest: 1.7,
  lowAgain: 3.1,
  bursting: 32,
  leaked: 0.65,
  filterBlocks: 0.65,
  dirtBlocks: 0.8,
  airInHeater: 0.85,
} as const;

export const VEHICLE = {
  mass: 1500,
  wheelRadius: 0.345,
  /** m. Both are published. */
  wheelbase: SPECS.wheelbase.value / 1000,
  track: SPECS.track.value / 1000,
  dragArea: 0.85,
  rollingResistance: 0.011,
} as const;

export const BRAKES = {
  /** Pressure in the lines with a full pedal and full help from the booster, bar. */
  fullPressure: 100,
  /** Torque of all four brakes at that pressure, Nm. More than the tires can hold. */
  fullTorque: 6000,
  /** What is left of the pressure when the booster does not help. */
  withoutHelp: 0.25,
  frontShare: 0.7,
  /** Grip of dry road and tires, compared with the weight of the car. */
  tireGrip: 0.9,
  parkingTorque: 1600,
  /** Steepest road here, %. Real mountain roads rarely have more. */
  steepest: 20,
  /** Heat needed per degree for one disc, J/K. */
  frontHeat: 3000,
  rearHeat: 2000,
  /** Pads begin to lose grip here, and have lost almost half of it there, °C. */
  fadeStart: 400,
  fadeFull: 650,
  /** Boiling point of DOT 4 brake fluid, new and with water in it, °C. */
  boilsNew: 230,
  boilsOld: 155,
  /** The red lamp comes on at this fluid level. */
  lampLevel: 0.6,
  /** Time a cut hose needs to lose its fluid with the pedal pressed fully, s. */
  leakSeconds: 1.2,
  /** One stuck caliper, Nm. */
  dragTorque: 60,
} as const;

export const STEERING = {
  /** Angles of the front wheels at full lock, degrees. From the service manual. */
  lockInner: 38 + 50 / 60,
  lockOuter: 32 + 20 / 60,
  tireWidth: 0.215,
  /** Turns of the steering wheel from the middle to the stop. */
  turnsToLock: 1.6,
  /** Share of the way to full lock that hands can turn in one second. */
  handSpeed: 0.8,
  rimRadius: 0.182,
  /** Grip of the tires to the side, compared with the weight of the car. */
  sideGrip: 0.8,
  /** Higher makes the car turn less at speed. */
  understeer: 0.0053,
  /** Force at the rim without any help, N: standing on dry road, and per m/s² in a bend. */
  scrub: 165,
  straighten: 9,
  friction: 3,
  /** Gap in a worn joint, as a share of the way to full lock. */
  looseJoint: 0.035,
  /** How far each fault turns the car aside by itself, like that many radians at the wheels. */
  pullOfTire: 0.006,
  pullOfArm: 0.025,
  pullOfBrake: 0.0015,
  /** The front wheels swing by themselves at this pace. It fits about 100 km/h. */
  shimmyHertz: 12.8,
  shimmyDamping: 0.1,
  heavySpot: 0.00005,
  unevenDisc: 0.6,
} as const;

/** One corner carries spring, bar and shock absorber. Tuned to feel like a small SUV. */
export const RIDE = {
  bodyMass: 1350,
  wheelMass: 38,
  /** More weight sits at the front, so the balance point is ahead of the middle, m. */
  balanceX: 0.25,
  pitchInertia: 2200,
  rollInertia: 520,
  /** Height of the weight above the point around which the body tips, m. */
  pitchHeight: 0.3,
  rollHeight: 0.5,
  /** N per m, seen at the wheel. */
  frontSpring: 28_000,
  rearSpring: 26_000,
  frontBar: 12_000,
  rearBar: 5_000,
  /** N per m/s */
  damper: 2100,
  /** Share of the damping that a worn shock absorber has lost. */
  dampingLost: 0.9,
  tireSpring: 200_000,
  tireDamping: 200,
  /** Travel before the rubber stop is reached, m, and how hard that is, N per m. */
  stop: 0.07,
  stopSpring: 80_000,
  /** How much lower a soft tire stands, m. */
  flatTire: 0.02,
  bump: { every: 22, long: 0.9, high: 0.045 },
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
  /** A spring in the wheel-side pulley holds the belt as well as this pressure would, MPa. */
  springPressure: 0.12,
  minPressure: 0.8,
  maxPressure: 6.5,
  pressureMargin: 1.35,
  /** Time a loose hose needs to empty the transmission here. A real leak can take days. */
  leakSeconds: 70,
  /** How often the selector switch drops out here, and for how long, s. In a real car, rarely. */
  dropoutEvery: 4,
  dropoutSeconds: 0.15,
  torqueCutSeconds: 0.7,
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
