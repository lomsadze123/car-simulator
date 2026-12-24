import { noFaults, type Faults } from './faults';

export type Selector = 'P' | 'R' | 'N' | 'D';
export type Code = 'P0302' | 'P0421' | 'P0776';

export interface Controls {
  ignition: boolean;
  selector: Selector;
  /** Pedals, 0 to 1. */
  throttle: number;
  brake: number;
  /** Outside temperature, °C. */
  ambient: number;
}

export interface Sim {
  time: number;
  controls: Controls;
  faults: Faults;
  engine: {
    running: boolean;
    cranking: boolean;
    /** Seconds the starter has been turning the engine. */
    crankTime: number;
    /** Set when the engine died by itself. Cleared by the next start. */
    stalled: boolean;
    rpm: number;
    /** Crankshaft angle over one full four-stroke cycle, 0 to 720 degrees. */
    angle: number;
    /** How full the cylinders are with air, 0 to 1. */
    charge: number;
    idleArea: number;
    /** Torque at the crankshaft, Nm. */
    torque: number;
    /** Power released in the cylinders, W. Feeds the heat model. */
    burnPower: number;
    /** Air flow, g/s. */
    airFlow: number;
    fuelCut: boolean;
    volts: number;
    misfires: number;
  };
  heat: { coolant: number; oil: number; catalyst: number; thermostat: number; fan: boolean };
  cvt: {
    /** Primary pulley speed divided by secondary pulley speed. */
    ratio: number;
    turbineRpm: number;
    primaryRpm: number;
    /** 0 is open, 1 is fully locked. */
    lockup: number;
    /** Forward or reverse clutch, 0 to 1. */
    clutch: number;
    /** Belt clamping pressure, MPa. */
    pressure: number;
    targetPressure: number;
    /** Recent pressures, newest last. A slow valve reacts to old ones. */
    pressureHistory: number[];
    /** Belt slip at the primary pulley, rpm. */
    slip: number;
    slipTime: number;
    /** When it last slipped noticeably, s. */
    lastSlip: number;
  };
  vehicle: {
    /** Wheel speed, rad/s. Negative is backwards. */
    wheel: number;
    /** m/s². */
    acceleration: number;
    smoothAcceleration: number;
    smoothTorque: number;
    shakePower: number;
    ripplePower: number;
    /** What you feel in the seat, m/s² (rms). */
    vibration: number;
  };
  exhaust: {
    /** Air-fuel ratio relative to ideal. Above 1 is lean. */
    lambda: number;
    trim: number;
    /** 1 while the computer is taking fuel away, -1 while it is adding fuel. */
    trimDirection: 1 | -1;
    sensedLambda: number;
    /** Oxygen held by the catalyst, 0 empty to 1 full. */
    oxygen: number;
    frontVolts: number;
    rearVolts: number;
    closedLoop: boolean;
  };
  monitor: {
    time: number;
    frontTravel: number;
    rearTravel: number;
    lastFront: number;
    lastRear: number;
    failures: number;
    /** Result of the last finished catalyst test: rear movement divided by front movement. */
    catalystIndex: number | null;
    misfireWindow: number;
    misfiresAtStart: number;
  };
  codes: Code[];
}

export function createSim({ ambient = 20, warm = false } = {}): Sim {
  return {
    time: 0,
    controls: { ignition: false, selector: 'P', throttle: 0, brake: 0, ambient },
    faults: noFaults(),
    engine: {
      running: false,
      cranking: false,
      crankTime: 0,
      stalled: false,
      rpm: 0,
      angle: 0,
      charge: 0,
      idleArea: 0,
      torque: 0,
      burnPower: 0,
      airFlow: 0,
      fuelCut: false,
      volts: 12.6,
      misfires: 0,
    },
    heat: {
      coolant: warm ? 88 : ambient,
      oil: warm ? 90 : ambient,
      catalyst: warm ? 420 : ambient,
      thermostat: 0,
      fan: false,
    },
    cvt: {
      ratio: 2.631,
      turbineRpm: 0,
      primaryRpm: 0,
      lockup: 0,
      clutch: 0,
      pressure: 0,
      targetPressure: 0,
      pressureHistory: [],
      slip: 0,
      slipTime: 0,
      lastSlip: -Infinity,
    },
    vehicle: {
      wheel: 0,
      acceleration: 0,
      smoothAcceleration: 0,
      smoothTorque: 0,
      shakePower: 0,
      ripplePower: 0,
      vibration: 0,
    },
    exhaust: {
      lambda: 1,
      trim: 0,
      trimDirection: 1,
      sensedLambda: 1,
      oxygen: 0.6,
      frontVolts: 0.45,
      rearVolts: 0.45,
      closedLoop: false,
    },
    monitor: {
      time: 0,
      frontTravel: 0,
      rearTravel: 0,
      lastFront: 0.45,
      lastRear: 0.45,
      failures: 0,
      catalystIndex: null,
      misfireWindow: 0,
      misfiresAtStart: 0,
    },
    codes: [],
  };
}
