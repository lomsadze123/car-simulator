import { describe, expect, it } from 'vitest';
import { setSelector } from './controls';
import type { FaultId } from './faults';
import { advance, speedKmh, step } from './step';
import { drive, inDrive, peak, running } from './testing';

const MPH = 1.609;

describe('moving off', () => {
  it('stays still in neutral', () => {
    const sim = running();
    setSelector(sim, 'N');
    drive(sim, 0.2, 5);
    expect(Math.abs(speedKmh(sim))).toBeLessThan(0.5);
  });

  it('creeps forward in drive when the brake is released', () => {
    const sim = inDrive();
    expect(Math.abs(speedKmh(sim))).toBeLessThan(0.1);
    drive(sim, 0, 6);
    expect(speedKmh(sim)).toBeGreaterThan(3);
    expect(speedKmh(sim)).toBeLessThan(14);
  });

  it('goes backwards in reverse', () => {
    const sim = running();
    sim.controls.brake = 0.5;
    setSelector(sim, 'R');
    drive(sim, 0.15, 4);
    expect(speedKmh(sim)).toBeLessThan(-3);
  });

  it('reaches 60 mph in a believable time at full throttle', () => {
    const sim = inDrive();
    sim.controls.brake = 0;
    sim.controls.throttle = 1;
    let seconds = 0;
    while (speedKmh(sim) < 60 * MPH && seconds < 30) {
      step(sim);
      seconds += 1 / 200;
    }
    expect(seconds).toBeGreaterThan(8);
    expect(seconds).toBeLessThan(13);
  });
});

describe('ratio', () => {
  it('starts low, then drops engine speed as the car settles into a cruise', () => {
    const sim = inDrive();
    expect(sim.cvt.ratio).toBeCloseTo(2.631, 2);
    drive(sim, 0.25, 40);
    expect(sim.cvt.ratio).toBeLessThan(0.9);
    expect(sim.engine.rpm).toBeLessThan(2600);
  });

  it('raises engine speed when you press the pedal hard', () => {
    const sim = inDrive();
    drive(sim, 0.2, 30);
    const before = sim.engine.rpm;
    drive(sim, 0.9, 2.5);
    expect(sim.engine.rpm).toBeGreaterThan(before + 1200);
  });

  it('returns to low by the time the car has stopped', () => {
    const sim = inDrive();
    drive(sim, 0.3, 20);
    sim.controls.throttle = 0;
    sim.controls.brake = 0.35;
    advance(sim, 12);
    expect(Math.abs(speedKmh(sim))).toBeLessThan(0.1);
    expect(sim.cvt.ratio).toBeGreaterThan(2);
    expect(sim.engine.running).toBe(true);
  });

  it('locks the torque converter once moving', () => {
    const sim = inDrive();
    expect(sim.cvt.lockup).toBe(0);
    drive(sim, 0.25, 15);
    expect(sim.cvt.lockup).toBe(1);
    expect(Math.abs(sim.engine.rpm - sim.cvt.turbineRpm)).toBeLessThan(15);
  });
});

describe('belt', () => {
  const takeOff = (faults: FaultId[], throttle = 0.35) => {
    const sim = inDrive({ faults });
    sim.controls.brake = 0;
    sim.controls.throttle = throttle;
    let slip = 0;
    let shake = 0;
    for (let i = 0; i < 200 * 12; i++) {
      step(sim);
      slip = Math.max(slip, Math.abs(sim.cvt.slip));
      const mph = speedKmh(sim) / MPH;
      // From 15 mph on. Below that, the normal push of moving off would count as shaking.
      if (mph > 15 && mph < 40) shake = Math.max(shake, sim.vehicle.vibration);
    }
    return { sim, slip, shake };
  };

  it('does not slip on a healthy car, even at full throttle', () => {
    expect(takeOff([], 1).slip).toBeLessThan(10);
  });

  it('slips and shudders below 40 mph when pressure reacts slowly', () => {
    const healthy = takeOff([]);
    const faulty = takeOff(['cvt-pressure-slow']);
    expect(faulty.slip).toBeGreaterThan(80);
    expect(faulty.shake).toBeGreaterThan(healthy.shake * 3);
  });

  it('stores a pressure code after repeated slipping', () => {
    expect(takeOff([]).sim.codes).toEqual([]);
    expect(takeOff(['cvt-pressure-slow']).sim.codes).toContain('P0776');
  });

  it('slips under full load when worn', () => {
    expect(takeOff(['belt-worn'], 1).slip).toBeGreaterThan(80);
  });
});

describe('cabin vibration', () => {
  it('is stronger at idle with a worn mount', () => {
    const idleShake = (faults: FaultId[]) => {
      const sim = inDrive({ faults });
      advance(sim, 5);
      return peak(sim, 1, (s) => s.vehicle.vibration);
    };
    expect(idleShake(['mount-worn'])).toBeGreaterThan(idleShake([]) * 2);
  });
});

describe('rolling in N', () => {
  it('keeps a ratio that fits the speed, so D can be selected again without a howl', () => {
    const sim = inDrive();
    drive(sim, 0.7, 20);
    expect(speedKmh(sim)).toBeGreaterThan(80);
    sim.controls.throttle = 0;
    setSelector(sim, 'N');
    expect(peak(sim, 6, (s) => Math.abs(s.cvt.primaryRpm))).toBeLessThan(6000);
    expect(Math.abs(sim.cvt.primaryRpm)).toBeLessThan(2500);
    setSelector(sim, 'D');
    expect(peak(sim, 3, (s) => s.engine.rpm)).toBeLessThan(3000);
  });
});
