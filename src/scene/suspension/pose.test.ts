import { describe, expect, it } from 'vitest';
import { createSim } from '../../sim/state';
import { advance } from '../../sim/step';
import { cornerPose, rackPlace } from './pose';

const turnedTo = (steer: number) => {
  const sim = createSim();
  sim.controls.steer = steer;
  advance(sim, 3);
  return sim;
};

describe('cornerPose', () => {
  it('steers the front wheels only, the inner one more', () => {
    const sim = turnedTo(1);
    const [left, right] = [cornerPose(sim, true, -1, 0), cornerPose(sim, true, 1, 0)];
    expect(right.turn).toBeGreaterThan(0.6);
    // Outwards is plus, and the left wheel turns inwards here.
    expect(left.turn).toBeLessThan(-0.5);
    expect(right.turn).toBeGreaterThan(-left.turn);
    expect(cornerPose(sim, false, 1, 0).turn).toBe(0);
  });

  it('gives each wheel its own spring', () => {
    const sim = createSim();
    sim.ride.travel = [0.01, 0.02, 0.03, 0.04];
    expect(cornerPose(sim, true, -1, 0).travel).toBe(0.01);
    expect(cornerPose(sim, true, 1, 0).travel).toBe(0.02);
    expect(cornerPose(sim, false, -1, 0).travel).toBe(0.03);
    expect(cornerPose(sim, false, 1, 0).travel).toBe(0.04);
  });

  it('shows a loose tie rod on the left wheel only', () => {
    const sim = turnedTo(0);
    sim.faults['tie-rod-worn'] = 1;
    sim.steering.left = sim.steering.right = 0.02;
    expect(cornerPose(sim, true, -1, 0).turn).toBeLessThan(-0.02);
    expect(cornerPose(sim, true, 1, 0).turn).toBe(0);
  });

  it('lets the rusty side move back while braking, not otherwise', () => {
    const sim = createSim();
    sim.faults['cross-member-rust'] = 1;
    const calm = cornerPose(sim, true, -1, 0).back;
    sim.vehicle.smoothAcceleration = -4;
    expect(cornerPose(sim, true, -1, 0).back).toBeGreaterThan(calm + 0.02);
    expect(cornerPose(sim, true, 1, 0).back).toBe(0);
  });

  it('shakes the front wheels in step with the heavy spot', () => {
    const sim = createSim();
    sim.steering.shake = 1.5;
    const [a, b] = [cornerPose(sim, true, 1, 0.25).turn, cornerPose(sim, true, 1, 0.75).turn];
    expect(a).toBeGreaterThan(0.005);
    expect(b).toBeCloseTo(-a, 6);
    sim.steering.shake = 0;
    expect(cornerPose(sim, true, 1, 0.25).turn).toBe(0);
  });
});

describe('rackPlace', () => {
  it('follows the hands, to the left for a turn to the right', () => {
    expect(rackPlace(turnedTo(0))).toBeCloseTo(0, 6);
    expect(rackPlace(turnedTo(1))).toBeLessThan(-0.05);
    expect(rackPlace(turnedTo(-1))).toBeCloseTo(-rackPlace(turnedTo(1)), 6);
  });
});
