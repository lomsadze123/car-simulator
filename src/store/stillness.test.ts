import { describe, expect, it } from 'vitest';
import { setIgnition, startEngine } from '../sim/controls';
import { snapshot } from '../sim/readings';
import { createSim } from '../sim/state';
import { advance } from '../sim/step';
import { isStill } from './stillness';

describe('isStill', () => {
  it('is true for a parked car with the engine off', () => {
    expect(isStill(snapshot(createSim()))).toBe(true);
  });

  it('is false while the engine is turned or runs', () => {
    const sim = createSim();
    startEngine(sim);
    advance(sim, 0.1);
    expect(isStill(snapshot(sim))).toBe(false);
    advance(sim, 10);
    expect(isStill(snapshot(sim))).toBe(false);
  });

  it('waits until the engine has come to rest', () => {
    const sim = createSim();
    startEngine(sim);
    advance(sim, 10);
    setIgnition(sim, false);
    advance(sim, 0.02);
    expect(isStill(snapshot(sim))).toBe(false);
    advance(sim, 20);
    expect(isStill(snapshot(sim))).toBe(true);
  });

  it('is false while the car rolls with the engine off', () => {
    expect(isStill({ ...snapshot(createSim()), speed: 3 })).toBe(false);
    expect(isStill({ ...snapshot(createSim()), speed: -3 })).toBe(false);
  });

  it('is false while the cabin fan or the second radiator fan turns', () => {
    const live = snapshot(createSim());
    expect(isStill({ ...live, climate: { ...live.climate, air: 0.5 } })).toBe(false);
    expect(isStill({ ...live, climate: { ...live.climate, fan: true } })).toBe(false);
  });
});
