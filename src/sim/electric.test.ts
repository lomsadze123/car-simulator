import { describe, expect, it } from 'vitest';
import { coolDown, setIgnition, startEngine } from './controls';
import { alternatorPower } from './electric';
import { warningsOf } from './readings';
import { createSim } from './state';
import { advance } from './step';
import { peak, running } from './testing';

const everythingOn = { ac: true, blower: 1, warmth: 0, lights: true };

describe('what uses electricity', () => {
  it('grows with everything that is switched on', () => {
    const sim = running();
    advance(sim, 5);
    const before = sim.electric.used;
    sim.controls.lights = true;
    advance(sim, 1);
    const lit = sim.electric.used;
    expect(lit).toBeGreaterThan(before + 100);
    sim.controls.blower = 1;
    advance(sim, 1);
    expect(sim.electric.used).toBeGreaterThan(lit + 150);
  });

  it('is nothing worth mentioning in a parked car', () => {
    const sim = createSim();
    sim.controls.lights = true;
    advance(sim, 20);
    expect(sim.electric.used).toBe(0);
    expect(sim.engine.battery).toBe(1);
  });

  it('empties the battery while the ignition is on without the engine', () => {
    const sim = createSim();
    setIgnition(sim, true);
    sim.controls.lights = true;
    advance(sim, 60);
    expect(sim.engine.battery).toBeLessThan(0.85);
  });
});

describe('alternator', () => {
  it('gives more when it turns faster, up to a limit', () => {
    expect(alternatorPower(0)).toBe(0);
    expect(alternatorPower(2500)).toBeGreaterThan(alternatorPower(700));
    expect(alternatorPower(6000)).toBe(alternatorPower(5000));
  });

  it('can feed a healthy car at idle with everything on', () => {
    const sim = running({ ambient: 35 });
    Object.assign(sim.controls, everythingOn);
    advance(sim, 60);
    expect(sim.engine.volts).toBeGreaterThan(13.5);
    expect(sim.engine.battery).toBeGreaterThan(0.99);
    expect(warningsOf(sim)).toEqual([]);
  });

  it('that is dead lets the battery die sooner when more is on', () => {
    const lasts = (on: object) => {
      const sim = running({ faults: ['alternator-weak'] });
      Object.assign(sim.controls, on);
      let seconds = 0;
      while (sim.engine.running && seconds < 400) {
        advance(sim, 1);
        seconds += 1;
      }
      return seconds;
    };
    const alone = lasts({});
    expect(alone).toBeGreaterThan(100);
    expect(alone).toBeLessThan(200);
    expect(lasts({ lights: true, blower: 1 })).toBeLessThan(0.7 * alone);
  });
});

describe('a corroded ground cable', () => {
  it('starves the starter although the battery is good', () => {
    const cranking = (faults: 'ground-bad'[]) => {
      const sim = createSim();
      for (const id of faults) sim.faults[id] = 1;
      startEngine(sim);
      const rpm = peak(sim, 0.6, (s) => s.engine.rpm);
      return { rpm, volts: sim.engine.volts, lost: sim.electric.lost };
    };
    const [good, bad] = [cranking([]), cranking(['ground-bad'])];
    expect(bad.rpm).toBeLessThan(0.5 * good.rpm);
    expect(bad.volts).toBeGreaterThan(good.volts + 0.5);
    expect(good.lost).toBeLessThan(0.3);
    expect(bad.lost).toBeGreaterThan(3);
  });

  it('makes the lights dimmer when much is on', () => {
    const sim = running({ faults: ['ground-bad'] });
    Object.assign(sim.controls, everythingOn);
    advance(sim, 5);
    expect(sim.electric.lost).toBeGreaterThan(0.8);
  });
});

describe('something that stays on overnight', () => {
  const nextMorning = (faults: 'battery-drain'[]) => {
    const sim = createSim();
    for (const id of faults) sim.faults[id] = 1;
    coolDown(sim);
    startEngine(sim);
    advance(sim, 7);
    return sim;
  };

  it('leaves too little for the starter', () => {
    expect(nextMorning([]).engine.running).toBe(true);
    const sim = nextMorning(['battery-drain']);
    expect(sim.engine.battery).toBeLessThan(0.3);
    expect(sim.engine.running).toBe(false);
  });
});
