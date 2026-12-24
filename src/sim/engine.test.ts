import { describe, expect, it } from 'vitest';
import { burns } from './engine';
import { noFaults } from './faults';
import { setIgnition, setSelector, startEngine } from './controls';
import { createSim } from './state';
import { advance } from './step';
import { inDrive, peak, running } from './testing';

describe('starting', () => {
  it('cranks slowly first, then runs by itself', () => {
    const sim = createSim({ warm: true });
    startEngine(sim);
    advance(sim, 0.3);
    expect(sim.engine.cranking).toBe(true);
    expect(sim.engine.rpm).toBeGreaterThan(100);
    expect(sim.engine.rpm).toBeLessThan(350);
    advance(sim, 3);
    expect(sim.engine).toMatchObject({ running: true, cranking: false });
  });

  it('cranks slower when it is very cold, but still starts', () => {
    const crankSpeed = (ambient: number) => {
      const sim = createSim({ ambient });
      startEngine(sim);
      advance(sim, 0.5);
      return sim.engine.rpm;
    };
    expect(crankSpeed(-20)).toBeLessThan(crankSpeed(20) * 0.75);
    expect(running({ ambient: -20, warm: false }).engine.running).toBe(true);
  });

  it('does not start with a weak battery in the cold, and gives up', () => {
    const sim = createSim({ ambient: -20 });
    sim.faults['battery-weak'] = 1;
    startEngine(sim);
    advance(sim, 10);
    expect(sim.engine).toMatchObject({ running: false, cranking: false });
  });

  it('pulls battery voltage down while cranking and charges it when running', () => {
    const sim = createSim({ warm: true });
    startEngine(sim);
    advance(sim, 0.3);
    expect(sim.engine.volts).toBeLessThan(11.5);
    advance(sim, 4);
    expect(sim.engine.volts).toBeGreaterThan(13.5);
  });

  it('refuses to start in drive', () => {
    const sim = createSim();
    sim.controls.selector = 'D';
    expect(startEngine(sim)).toMatch(/P or N/);
    expect(sim.engine.cranking).toBe(false);
  });
});

describe('idle', () => {
  it('settles near 700 rpm when warm', () => {
    const sim = running();
    advance(sim, 15);
    expect(sim.engine.rpm).toBeGreaterThan(640);
    expect(sim.engine.rpm).toBeLessThan(760);
  });

  it('runs faster when cold', () => {
    const sim = running({ ambient: -10, warm: false });
    advance(sim, 8);
    expect(sim.engine.rpm).toBeGreaterThan(1100);
  });

  it('stays alive when drive is selected and the brake holds the car', () => {
    const sim = inDrive();
    advance(sim, 10);
    expect(sim.engine.running).toBe(true);
    expect(sim.engine.rpm).toBeGreaterThan(600);
  });

  it('dips again and again with a misfire', () => {
    const swing = (faults: 'misfire'[]) => {
      const sim = running({ faults });
      advance(sim, 10);
      return peak(sim, 3, (s) => s.engine.rpm) + peak(sim, 3, (s) => -s.engine.rpm);
    };
    expect(swing(['misfire'])).toBeGreaterThan(swing([]) + 40);
  });
});

describe('revving and stopping', () => {
  it('never passes the rev limiter by much', () => {
    const sim = running();
    sim.controls.throttle = 1;
    expect(peak(sim, 6, (s) => s.engine.rpm)).toBeLessThan(6800);
    expect(sim.engine.rpm).toBeGreaterThan(5500);
  });

  it('spins down to a stop when switched off', () => {
    const sim = running();
    setIgnition(sim, false);
    advance(sim, 4);
    expect(sim.engine).toMatchObject({ running: false, stalled: false, rpm: 0 });
  });
});

describe('gear selector', () => {
  it('needs the brake to leave park', () => {
    const sim = running();
    expect(setSelector(sim, 'D')).toMatch(/brake/i);
    expect(sim.controls.selector).toBe('P');
    sim.controls.brake = 0.5;
    expect(setSelector(sim, 'D')).toBeNull();
    expect(sim.controls.selector).toBe('D');
  });

  it('refuses reverse and park while driving forward', () => {
    const sim = inDrive();
    sim.controls.brake = 0;
    sim.controls.throttle = 0.4;
    advance(sim, 6);
    expect(setSelector(sim, 'R')).toMatch(/stop/i);
    expect(setSelector(sim, 'P')).toMatch(/stop/i);
    expect(setSelector(sim, 'N')).toBeNull();
  });
});

describe('burns', () => {
  const engine = { running: true, fuelCut: false };

  it('is true for every cylinder of a healthy running engine', () => {
    for (const n of [1, 2, 3, 4]) expect(burns(n, engine, noFaults())).toBe(true);
  });

  it('is false without fuel, and in the dead cylinder of a misfire', () => {
    expect(burns(1, { running: true, fuelCut: true }, noFaults())).toBe(false);
    expect(burns(1, { running: false, fuelCut: false }, noFaults())).toBe(false);
    const misfire = { ...noFaults(), misfire: 1 };
    expect([1, 2, 3, 4].map((n) => burns(n, engine, misfire))).toEqual([true, false, true, true]);
  });
});
