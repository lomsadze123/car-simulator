import { describe, expect, it } from 'vitest';
import { inDrive, running } from '../../sim/testing';
import { createSim } from '../../sim/state';
import { rockAngle } from './rock';

const swing = (sim: ReturnType<typeof createSim>) => {
  const angles = Array.from({ length: 72 }, (_, i) => rockAngle(sim, i * 10));
  return Math.max(...angles) - Math.min(...angles);
};

describe('rockAngle', () => {
  it('is zero while the engine is off', () => {
    expect(rockAngle(createSim(), 100)).toBe(0);
  });

  it('is much larger with a worn mount', () => {
    expect(swing(inDrive({ faults: ['mount-worn'] }))).toBeGreaterThan(2.5 * swing(inDrive()));
  });

  it('gets one extra slow swing per cycle from a dead cylinder', () => {
    const [good, bad] = [running(), running({ faults: ['misfire'] })];
    const uneven = (sim: typeof good) => Math.abs(rockAngle(sim, 90) - rockAngle(sim, 450));
    expect(uneven(good)).toBeCloseTo(0, 6);
    expect(uneven(bad)).toBeGreaterThan(0.001);
  });

  it('never moves the engine out of its place', () => {
    const sim = inDrive({ faults: ['mount-worn', 'misfire'] });
    sim.vehicle.smoothTorque = 400;
    sim.vehicle.vibration = 5;
    for (let a = 0; a < 720; a += 5) expect(Math.abs(rockAngle(sim, a))).toBeLessThan(0.035);
  });
});
