import { pulleyRadii, statorRpm } from '../sim/kinematics';
import { CVT } from '../sim/params';

/** The pulley of the compressor is smaller than the one of the crankshaft, 55 to 70 mm. */
export const COMPRESSOR_RATIO = 70 / 55;

/**
 * How far the visible parts have turned. Slow motion acts here and only here: the simulation
 * itself always runs in real time. Turns never wrap, so chain and belts can use them.
 */
export function createMotion() {
  return {
    /** Crankshaft angle in one four-stroke cycle, 0 to 720 degrees. */
    crank: 0,
    /** Visible time, s. Slower in slow motion. */
    seconds: 0,
    /** Crankshaft turns since the start. */
    turns: 0,
    /** Fan angle, radians. */
    fan: 0,
    condenserFan: 0,
    /** Cabin fan, radians. */
    blower: 0,
    /** Turns of the A/C compressor behind its clutch. */
    compressor: 0,
    /** Turns of the shafts in the CVT. Negative is backwards. */
    turbine: 0,
    stator: 0,
    primary: 0,
    secondary: 0,
    wheel: 0,
    /** Distance the CVT belt has travelled, m. */
    belt: 0,
    advance(step: MotionStep) {
      this.seconds += step.slow * step.seconds;
      const minutes = (step.slow * step.seconds) / 60;
      const turns = step.rpm * minutes;
      this.turns += turns;
      this.crank = (this.crank + turns * 360) % 720;
      const fanTurn = 2 * Math.PI * 24 * 60 * minutes;
      if (step.fan) this.fan = (this.fan + fanTurn) % (2 * Math.PI);
      if (step.condenserFan) this.condenserFan = (this.condenserFan + fanTurn) % (2 * Math.PI);
      this.blower = (this.blower + step.blower * fanTurn) % (2 * Math.PI);
      if (step.clutch) this.compressor += turns * COMPRESSOR_RATIO;

      this.turbine += step.turbineRpm * minutes;
      this.stator += statorRpm(step.rpm, step.turbineRpm) * minutes;
      this.primary += step.primaryRpm * minutes;
      this.wheel += step.wheelRpm * minutes;
      const secondary = step.wheelRpm * CVT.finalDrive * minutes;
      this.secondary += secondary;
      // Slip happens at the engine side, where the belt has less to hold on to.
      this.belt += secondary * 2 * Math.PI * pulleyRadii(step.ratio).secondary;
    },
  };
}

export interface MotionStep {
  seconds: number;
  /** 1 is real time, 0.1 is ten times slower. */
  slow: number;
  rpm: number;
  fan: boolean;
  condenserFan: boolean;
  /** Speed of the cabin fan, 0 to 1. */
  blower: number;
  /** The A/C compressor is coupled to its pulley. */
  clutch: boolean;
  turbineRpm: number;
  primaryRpm: number;
  wheelRpm: number;
  ratio: number;
}

export const motion = createMotion();
