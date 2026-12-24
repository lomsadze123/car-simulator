import { describe, expect, it } from 'vitest';
import { BELT_WHEELS } from '../scene/engine/layout';
import { pulleyRadii } from '../sim/kinematics';
import { CVT } from '../sim/params';
import { createMotion, type MotionStep } from './motion';

const still: MotionStep = {
  seconds: 1,
  slow: 1,
  rpm: 0,
  fan: false,
  condenserFan: false,
  blower: 0,
  clutch: false,
  turbineRpm: 0,
  primaryRpm: 0,
  wheelRpm: 0,
  ratio: 1,
};

function after(step: Partial<MotionStep>) {
  const motion = createMotion();
  motion.advance({ ...still, ...step });
  return motion;
}

describe('motion', () => {
  it('turns the crankshaft once per second at 60 rpm', () => {
    expect(after({ rpm: 60 }).crank).toBeCloseTo(360, 6);
  });

  it('slows only what you see', () => {
    expect(after({ slow: 0.1, rpm: 600 }).crank).toBeCloseTo(360, 6);
  });

  it('starts over after a full four-stroke cycle of two turns', () => {
    expect(after({ rpm: 130 }).crank).toBeCloseTo(60, 6);
  });

  it('lets the chain and belt travel without a jump at that moment', () => {
    expect(after({ rpm: 130 }).turns).toBeCloseTo(130 / 60, 6);
  });

  it('spins the fan only when it is on', () => {
    expect(after({}).fan).toBe(0);
    expect(after({ seconds: 0.1, fan: true }).fan).toBeGreaterThan(0);
  });

  it('turns the A/C compressor only while its clutch is closed', () => {
    expect(after({ rpm: 600 }).compressor).toBe(0);
    const { turns, compressor } = after({ rpm: 600, clutch: true });
    expect(compressor).toBeCloseTo((turns * BELT_WHEELS.crank.r) / BELT_WHEELS.compressor.r, 6);
  });

  it('turns cabin fan and condenser fan by themselves', () => {
    const motion = after({ seconds: 0.01, blower: 0.5, condenserFan: true });
    expect(motion.blower).toBeCloseTo(motion.condenserFan / 2, 6);
    expect(motion.fan).toBe(0);
  });

  it('turns the wheel-side pulley faster than the wheels by the final drive', () => {
    const motion = after({ wheelRpm: 60 });
    expect(motion.wheel).toBeCloseTo(1, 6);
    expect(motion.secondary).toBeCloseTo(CVT.finalDrive, 6);
  });

  it('moves the belt exactly as far as both pulleys when nothing slips', () => {
    const ratio = 2;
    const wheelRpm = 100;
    const primaryRpm = wheelRpm * CVT.finalDrive * ratio;
    const motion = after({ wheelRpm, primaryRpm, ratio });
    const { primary, secondary } = pulleyRadii(ratio);
    expect(motion.belt).toBeCloseTo(motion.secondary * 2 * Math.PI * secondary, 6);
    expect(motion.belt).toBeCloseTo(motion.primary * 2 * Math.PI * primary, 6);
  });

  it('leaves the belt behind when the engine-side pulley slips', () => {
    const motion = after({ wheelRpm: 0, primaryRpm: 300 });
    expect(motion.primary).toBeCloseTo(5, 6);
    expect(motion.belt).toBe(0);
  });

  it('runs the belt backwards in reverse', () => {
    expect(after({ wheelRpm: -10, primaryRpm: -150 }).belt).toBeLessThan(0);
  });
});
