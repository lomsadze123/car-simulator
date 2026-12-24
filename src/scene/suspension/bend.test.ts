import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createSim } from '../../sim/state';
import { createBender } from './bend';

describe('createBender', () => {
  it('moves only what is next to a wheel, each side by its own spring', () => {
    const sim = createSim();
    sim.ride.travel = [0.03, 0, 0, -0.02];
    const bender = createBender();
    expect(bender.update(sim, 0)).toBe(true);
    const y = (x: number, z: number) => bender.apply(new Vector3(x, 0.4, z)).y;
    expect(y(1.25, -0.62)).toBeCloseTo(0.43, 6);
    expect(y(1.25, 0.62)).toBeCloseTo(0.4, 6);
    expect(y(1.25, -0.3)).toBe(0.4);
    expect(y(-1.25, 0.62)).toBeCloseTo(0.38, 6);
    expect(y(0, -0.6)).toBe(0.4);
  });

  it('steers left and right hoses to the same side of the car', () => {
    const sim = createSim();
    sim.steering.hand = 1;
    const bender = createBender();
    bender.update(sim, 0);
    // The caliper sits behind the axle, so it goes left when the wheels turn right.
    for (const z of [-0.62, 0.62])
      expect(bender.apply(new Vector3(1.24, 0.42, z)).z).toBeLessThan(z);
  });

  it('says when nothing moved', () => {
    const sim = createSim();
    const bender = createBender();
    bender.update(sim, 0);
    expect(bender.update(sim, 0)).toBe(false);
  });
});
