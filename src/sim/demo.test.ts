import { describe, expect, it } from 'vitest';
import { FAULTS } from '../data/faults';
import { repair, runDemo } from './demo';
import { FAULT_IDS, type FaultId } from './faults';
import { createSim, type Sim } from './state';
import { advance, speedKmh, step } from './step';

/** The situation of a demo, with and without its fault. */
function shown(id: FaultId, broken: boolean): Sim {
  const sim = createSim();
  runDemo(sim, FAULTS[id].demo, broken ? id : null);
  return sim;
}

function most(sim: Sim, seconds: number, read: (sim: Sim) => number): number {
  let max = 0;
  for (let i = 0; i < seconds * 200; i++) {
    step(sim);
    max = Math.max(max, read(sim));
  }
  return max;
}

describe('every demo shows its fault, and only when it is broken', () => {
  it.each(['catalyst-worn', 'exhaust-leak', 'rear-o2-bad'] as const)(
    '%s sets P0421 within a minute',
    (id) => {
      const [good, bad] = [shown(id, false), shown(id, true)];
      expect(bad.codes).toEqual([]);
      advance(good, 60);
      advance(bad, 60);
      expect(good.codes).toEqual([]);
      expect(bad.codes).toEqual(['P0421']);
    },
  );

  it('misfire: counts misses and sets a code', () => {
    const [good, bad] = [shown('misfire', false), shown('misfire', true)];
    advance(good, 30);
    advance(bad, 30);
    expect(good.engine.misfires).toBe(0);
    expect(bad.codes).toEqual(['P0302']);
  });

  it.each(['cvt-pressure-slow', 'belt-worn'] as const)('%s: the belt slips', (id) => {
    const slip = (sim: Sim) => most(sim, 12, (s) => Math.abs(s.cvt.slip));
    expect(slip(shown(id, false))).toBeLessThan(15);
    expect(slip(shown(id, true))).toBeGreaterThan(80);
  });

  it('worn mount: more shaking while standing in D', () => {
    const shake = (sim: Sim) => most(sim, 3, (s) => s.vehicle.vibration);
    expect(shake(shown('mount-worn', true))).toBeGreaterThan(2 * shake(shown('mount-worn', false)));
  });

  it('thermostat open: still too cool. Closed: too hot soon', () => {
    expect(shown('thermostat-open', false).heat.coolant).toBeGreaterThan(75);
    const cool = shown('thermostat-open', true).heat.coolant;
    expect(cool).toBeLessThan(65);
    // Too cool, but not absurd: these valves usually stick partly open.
    expect(cool).toBeGreaterThan(40);
    const [good, bad] = [shown('thermostat-closed', false), shown('thermostat-closed', true)];
    advance(good, 120);
    advance(bad, 120);
    expect(good.heat.coolant).toBeLessThan(100);
    expect(bad.heat.coolant).toBeGreaterThan(115);
  });

  it('weak battery: the engine does not start', () => {
    const [good, bad] = [shown('battery-weak', false), shown('battery-weak', true)];
    expect(bad.engine.cranking).toBe(true);
    advance(good, 10);
    advance(bad, 10);
    expect(good.engine.running).toBe(true);
    expect(bad.engine.running).toBe(false);
  });
});

describe('runDemo', () => {
  it('starts a new drive, whatever the car was doing', () => {
    const sim = createSim({ ambient: 40 });
    runDemo(sim, FAULTS['belt-worn'].demo, 'belt-worn');
    advance(sim, 8);
    expect(speedKmh(sim)).toBeGreaterThan(20);
    runDemo(sim, FAULTS['mount-worn'].demo, 'mount-worn');
    expect(Math.abs(speedKmh(sim))).toBeLessThan(0.5);
    expect(sim.controls.selector).toBe('D');
  });

  it('keeps other broken parts broken', () => {
    const sim = createSim();
    sim.faults['catalyst-worn'] = 1;
    runDemo(sim, FAULTS.misfire.demo, 'misfire');
    expect(sim.faults).toMatchObject({ 'catalyst-worn': 1, misfire: 1 });
  });
});

describe('repair', () => {
  it('fixes one part and clears the codes, and the code does not come back', () => {
    const sim = shown('misfire', true);
    advance(sim, 30);
    repair(sim, 'misfire');
    expect(sim.codes).toEqual([]);
    expect(sim.faults.misfire).toBe(0);
    advance(sim, 60);
    expect(sim.codes).toEqual([]);
  });

  it('lets the code of another fault return', () => {
    const sim = shown('catalyst-worn', true);
    sim.faults['mount-worn'] = 1;
    advance(sim, 60);
    repair(sim, 'mount-worn');
    expect(sim.codes).toEqual([]);
    advance(sim, 60);
    expect(sim.codes).toEqual(['P0421']);
  });

  it('knows every fault', () => {
    expect(Object.keys(FAULTS).sort()).toEqual([...FAULT_IDS].sort());
  });
});
