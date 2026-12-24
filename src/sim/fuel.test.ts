import { describe, expect, it } from 'vitest';
import { setIgnition, startEngine } from './controls';
import type { FaultId } from './faults';
import { FUEL } from './params';
import { createSim } from './state';
import { advance, speedKmh } from './step';
import { drive, inDrive, peak, running } from './testing';

describe('fuel pump', () => {
  it('builds pressure for two seconds when the ignition comes on, then waits', () => {
    const sim = createSim();
    expect(sim.fuel.pressure).toBe(0);
    setIgnition(sim, true);
    advance(sim, 1);
    expect(sim.fuel.pump).toBe(true);
    expect(sim.fuel.pressure).toBeGreaterThan(0.9 * FUEL.pressure);
    advance(sim, 3);
    expect(sim.fuel.pump).toBe(false);
    expect(sim.fuel.pressure).toBeGreaterThan(0.8 * FUEL.pressure);
  });

  it('keeps the pressure steady, however much the engine asks for', () => {
    const sim = inDrive();
    drive(sim, 1, 5);
    expect(sim.fuel.pressure).toBeGreaterThan(0.95 * FUEL.pressure);
    expect(sim.fuel.missing).toBe(0);
  });
});

describe('a weak fuel pump', () => {
  const faults: FaultId[] = ['fuel-pump-weak'];

  it('is hard to notice at idle and at light throttle', () => {
    const sim = inDrive({ faults });
    drive(sim, 0.2, 40);
    expect(sim.fuel.missing).toBeLessThan(0.03);
    expect(sim.codes).toEqual([]);
  });

  it('makes the car weak and lean when you ask for power', () => {
    const [good, bad] = [inDrive(), inDrive({ faults })];
    drive(good, 0.8, 12);
    drive(bad, 0.8, 12);
    expect(bad.fuel.pressure).toBeLessThan(0.6 * FUEL.pressure);
    expect(speedKmh(bad)).toBeLessThan(0.85 * speedKmh(good));
    expect(bad.exhaust.lambda).toBeGreaterThan(1.05);
    expect(bad.engine.running).toBe(true);
  });
});

describe('a blown fuse of the fuel pump', () => {
  it('lets the starter turn the engine well, but it never catches', () => {
    const sim = createSim();
    sim.faults['pump-fuse'] = 1;
    startEngine(sim);
    expect(peak(sim, 2, (s) => s.engine.rpm)).toBeGreaterThan(150);
    advance(sim, 6);
    expect(sim.fuel.pressure).toBe(0);
    expect(sim.engine).toMatchObject({ running: false, cranking: false });
  });

  it('stops a running engine within seconds', () => {
    const sim = running();
    sim.faults['pump-fuse'] = 1;
    advance(sim, 12);
    expect(sim.engine).toMatchObject({ running: false, stalled: true });
  });
});
