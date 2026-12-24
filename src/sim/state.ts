import { pressureAt } from './climate';
import { noFaults, type Faults } from './faults';

export type Selector = 'P' | 'R' | 'N' | 'D';
export type Code = 'P0171' | 'P0302' | 'P0421' | 'P0741' | 'P0776';

export interface Controls {
  ignition: boolean;
  selector: Selector;
  /** Pedals, 0 to 1. */
  throttle: number;
  brake: number;
  parkingBrake: boolean;
  /** Road ahead, %. Above 0 it goes up. */
  slope: number;
  /** Where the driver wants the steering wheel, -1 full left to 1 full right. */
  steer: number;
  /** The road ahead has bumps. */
  bumpy: boolean;
  lights: boolean;
  ac: boolean;
  /** Cabin fan, 0 to 1. */
  blower: number;
  /** Temperature knob, 0 cold to 1 hot. */
  warmth: number;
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
    /** What is left in the battery, 0 to 1. */
    battery: number;
    /** bar */
    oilPressure: number;
    /** Share of the air that came in through a leak, uncounted. */
    unmetered: number;
    /** Seconds for which the CVT computer still holds the engine back. */
    torqueCut: number;
    misfires: number;
  };
  fuel: {
    /** The pump in the tank is running. */
    pump: boolean;
    /** In the rail at the injectors, bar. */
    pressure: number;
    /** What the engine burns, g/s. */
    flow: number;
    /** Share of the fuel that is missing after the computer did what it can. */
    missing: number;
    /** Seconds since the ignition came on. */
    waited: number;
  };
  electric: {
    /** What the car uses and what the alternator makes, W. */
    used: number;
    made: number;
    /** Voltage lost between battery and body, V. */
    lost: number;
  };
  climate: {
    /** The compressor is coupled to its pulley. */
    clutch: boolean;
    wasOpen: boolean;
    /** How often it has been switched on. */
    starts: number;
    /** The A/C asks for both fans at the radiator. */
    fan: boolean;
    /** Pressure after and before the compressor, bar. */
    high: number;
    low: number;
    /** Heat taken from the cabin air and given by the heater, W. */
    cooling: number;
    heat: number;
    /** Drag on the engine, Nm. */
    load: number;
    /** Air through the vents, 0 to 1. */
    air: number;
    /** Mixing door, 0 past the heater to 1 through it. */
    door: number;
    /** °C */
    evaporator: number;
    vent: number;
    cabin: number;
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
    /** Slip of the closed lock-up clutch, added up, s. */
    lockSlipTime: number;
    /** When it last slipped although closed, s. */
    lastLockSlip: number;
    /** Fluid left in the transmission, 0 to 1. */
    fluid: number;
    /** The computer hears from the gear selector switch. */
    signal: boolean;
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
    /** Part of that which comes from a worn axle joint. */
    jointShake: number;
    /** An axle joint clicks once per turn of the wheel. */
    clicking: boolean;
  };
  steering: {
    /** Steering wheel and steering rack, -1 full left to 1 full right. */
    hand: number;
    rack: number;
    /** Front wheels, rad. Plus is to the right. */
    left: number;
    right: number;
    /** What pulls the car aside with the steering wheel straight, rad at the wheels. */
    pull: number;
    /** How fast the car turns, rad/s, and the push to the side, m/s². */
    yaw: number;
    lateral: number;
    /** The front tires have reached their grip. */
    sliding: boolean;
    /** Share of the work that the electric motor does, 0 to 1. */
    assist: number;
    /** Force of your hands at the rim, N. */
    effort: number;
    swing: number;
    swingRate: number;
    shakePower: number;
    /** Shaking of the steering wheel, m/s² (rms). */
    shake: number;
    /** Hum of a wheel bearing, 0 to about 1. */
    hum: number;
  };
  ride: {
    /** Distance driven, m. */
    distance: number;
    /** Body height, m, and lean, rad, compared with the parked car. See `ride.ts`. */
    heave: number;
    pitch: number;
    roll: number;
    heaveRate: number;
    pitchRate: number;
    rollRate: number;
    /** Front left, front right, rear left, rear right: height, speed, and how far the spring is
     * pressed together, m. */
    wheels: number[];
    wheelRates: number[];
    travel: number[];
    shakePower: number;
    shake: number;
    /** Knocking of a worn link, 0 to 1. */
    rattle: number;
  };
  brakes: {
    /** Pressure in the lines, bar. */
    pressure: number;
    /** What the booster has in store to help the foot, 0 to 1. */
    vacuum: number;
    /** Pedal in the step before. Each press uses up vacuum. */
    pressed: number;
    /** How far the pedal goes down, 0 to 1. */
    travel: number;
    /** Disc temperatures, °C. Both front ones are the same here. */
    front: number;
    rearLeft: number;
    rearRight: number;
    /** Brake fluid next to the hot pads, °C. */
    fluidTemp: number;
    /** Share of the line pressure lost to gas bubbles, 0 to 1. */
    vapour: number;
    /** Fluid left in the half of the system that can leak, 0 to 1. */
    fluid: number;
    /** All brakes together, at the wheels, Nm. */
    torque: number;
    /** ABS is holding pressure back so that the wheels keep turning. */
    abs: boolean;
    /** How far the front discs have turned, rad. */
    angle: number;
    /** Metal rubs on metal, 0 to 1. */
    grinding: number;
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
    /** How long the mixture was too lean to correct, s. */
    leanTime: number;
  };
  codes: Code[];
}

export function createSim({ ambient = 20, warm = false } = {}): Sim {
  return {
    time: 0,
    controls: {
      ignition: false,
      selector: 'P',
      throttle: 0,
      brake: 0,
      parkingBrake: false,
      slope: 0,
      steer: 0,
      bumpy: false,
      lights: false,
      ac: false,
      blower: 0,
      warmth: 0.5,
      ambient,
    },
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
      battery: 1,
      oilPressure: 0,
      unmetered: 0,
      torqueCut: 0,
      misfires: 0,
    },
    fuel: { pump: false, pressure: 0, flow: 0, missing: 0, waited: 0 },
    electric: { used: 0, made: 0, lost: 0 },
    climate: {
      clutch: false,
      wasOpen: true,
      starts: 0,
      fan: false,
      high: pressureAt(ambient),
      low: pressureAt(ambient),
      cooling: 0,
      heat: 0,
      load: 0,
      air: 0,
      door: 0.5,
      evaporator: ambient,
      vent: ambient,
      cabin: ambient,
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
      lockSlipTime: 0,
      lastLockSlip: -Infinity,
      fluid: 1,
      signal: true,
    },
    vehicle: {
      wheel: 0,
      acceleration: 0,
      smoothAcceleration: 0,
      smoothTorque: 0,
      shakePower: 0,
      ripplePower: 0,
      vibration: 0,
      jointShake: 0,
      clicking: false,
    },
    steering: {
      hand: 0,
      rack: 0,
      left: 0,
      right: 0,
      pull: 0,
      yaw: 0,
      lateral: 0,
      sliding: false,
      assist: 0,
      effort: 0,
      swing: 0,
      swingRate: 0,
      shakePower: 0,
      shake: 0,
      hum: 0,
    },
    ride: {
      distance: 0,
      heave: 0,
      pitch: 0,
      roll: 0,
      heaveRate: 0,
      pitchRate: 0,
      rollRate: 0,
      wheels: [0, 0, 0, 0],
      wheelRates: [0, 0, 0, 0],
      travel: [0, 0, 0, 0],
      shakePower: 0,
      shake: 0,
      rattle: 0,
    },
    brakes: {
      pressure: 0,
      vacuum: 1,
      pressed: 0,
      travel: 0,
      front: ambient,
      rearLeft: ambient,
      rearRight: ambient,
      fluidTemp: ambient,
      vapour: 0,
      fluid: 1,
      torque: 0,
      abs: false,
      angle: 0,
      grinding: 0,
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
      leanTime: 0,
    },
    codes: [],
  };
}
