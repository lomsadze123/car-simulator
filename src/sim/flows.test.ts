import { describe, expect, it } from 'vitest';
import { FAULTS } from '../data/faults';
import { startEngine } from './controls';
import { runDemo } from './demo';
import type { FaultId } from './faults';
import { flowNote, flowRates } from './flows';
import { snapshot } from './readings';
import { createSim } from './state';
import { advance } from './step';
import { drive, inDrive, peak, running } from './testing';

const rates = (sim: ReturnType<typeof createSim>) => flowRates(snapshot(sim));

describe('air, fuel and exhaust', () => {
  it('stand still with the engine off', () => {
    expect(rates(createSim())).toMatchObject({ air: 0, fuel: 0, exhaust: 0, oil: 0, engine: 0 });
  });

  it('grow with the accelerator', () => {
    const sim = inDrive();
    const idle = rates(sim);
    drive(sim, 0.7, 3);
    const pulling = rates(sim);
    for (const flow of ['air', 'fuel', 'exhaust'] as const) {
      expect(idle[flow]).toBeGreaterThan(0);
      expect(pulling[flow]).toBeGreaterThan(idle[flow] * 1.5);
      expect(pulling[flow]).toBeLessThanOrEqual(1);
    }
  });

  it('stop the fuel, but not the air, while coasting', () => {
    const sim = inDrive();
    drive(sim, 0.4, 12);
    drive(sim, 0, 1.5);
    expect(rates(sim).fuel).toBe(0);
    expect(rates(sim).air).toBeGreaterThan(0);
    expect(flowNote('fuel', snapshot(sim))).toMatch(/off/i);
  });

  it('leave the catalyst clean only when it is hot and healthy', () => {
    const cleaned = (warm: boolean, faults: FaultId[] = []) =>
      rates(running({ warm, faults })).cleaned;
    expect(cleaned(true)).toBeGreaterThan(0.9);
    expect(cleaned(false)).toBe(0);
    expect(cleaned(true, ['catalyst-worn'])).toBeLessThan(0.1);
  });
});

describe('coolant', () => {
  it('takes the short way while cold and passes the radiator when hot', () => {
    const cold = rates(running({ warm: false }));
    expect(cold.radiator).toBe(0);
    expect(cold.bypass).toBeGreaterThan(0);
    const hot = running();
    hot.heat.coolant = 96;
    advance(hot, 10);
    expect(rates(hot).radiator).toBeGreaterThan(rates(hot).bypass);
  });

  it('never reaches the radiator with a stuck thermostat, and says so', () => {
    const sim = running({ faults: ['thermostat-closed'] });
    sim.heat.coolant = 112;
    advance(sim, 5);
    expect(rates(sim).radiator).toBe(0);
    expect(flowNote('coolant', snapshot(sim))).toMatch(/stuck closed/i);
  });
});

describe('power', () => {
  it('reaches the wheels while driving', () => {
    const sim = inDrive();
    drive(sim, 0.5, 5);
    expect(rates(sim).engine).toBeGreaterThan(0.1);
    expect(rates(sim).wheels).toBeGreaterThan(0.1);
  });

  it('does not reach them in neutral or while the brake holds the car', () => {
    expect(rates(running()).wheels).toBe(0);
    expect(rates(inDrive()).wheels).toBe(0);
  });

  it('runs backwards when the car pushes the engine', () => {
    const sim = inDrive();
    drive(sim, 0.4, 12);
    drive(sim, 0, 2);
    expect(rates(sim).engine).toBeLessThan(0);
    expect(rates(sim).wheels).toBeLessThan(0);
    expect(flowNote('power', snapshot(sim))).toMatch(/engine braking/i);
  });

  it('is partly lost while the belt slips', () => {
    const sim = inDrive({ faults: ['belt-worn'] });
    drive(sim, 1, 0);
    peak(sim, 1, (s) => Math.abs(s.cvt.slip));
    expect(rates(sim).slipping).toBe(true);
    expect(rates(sim).wheels).toBeLessThan(rates(sim).engine);
    expect(flowNote('power', snapshot(sim))).toMatch(/slip/i);
  });

  it('keeps saying so between two short slips, so the text does not flicker', () => {
    const sim = inDrive({ faults: ['cvt-pressure-slow'] });
    drive(sim, 0.35, 4);
    const said = new Set<boolean>();
    for (let i = 0; i < 40; i++) {
      advance(sim, 0.1);
      said.add(rates(sim).slipping);
    }
    expect([...said]).toEqual([true]);
  });
});

describe('brake fluid', () => {
  it('pushes only while the pedal is pressed, harder with more pedal', () => {
    const sim = inDrive();
    const half = rates(sim).brake;
    expect(half).toBeGreaterThan(0.3);
    expect(flowNote('brake', snapshot(sim))).toMatch(/50 bar/);
    sim.controls.brake = 1;
    advance(sim, 1);
    expect(rates(sim).brake).toBeGreaterThan(half);
    drive(sim, 0, 1);
    expect(rates(sim).brake).toBe(0);
  });

  it.each([
    ['brake-fluid-old', /bubbles/i],
    ['brake-leak', /leak/i],
    ['booster-leak', /booster/i],
  ] as const)('explains %s', (id, words) => {
    const sim = createSim();
    runDemo(sim, FAULTS[id].demo, id);
    advance(sim, 2);
    expect(flowNote('brake', snapshot(sim))).toMatch(words);
  });

  it('is gone from the leaking half, while the other half still pushes', () => {
    const sim = createSim();
    expect(rates(sim).leakingHalf).toBe(1);
    runDemo(sim, FAULTS['brake-leak'].demo, 'brake-leak');
    advance(sim, 4);
    expect(rates(sim).brake).toBeGreaterThan(0.2);
    expect(rates(sim).leakingHalf).toBeLessThan(0.3);
  });

  it('says that ABS lets the wheels turn', () => {
    const sim = inDrive();
    drive(sim, 0.6, 10);
    sim.controls.throttle = 0;
    sim.controls.brake = 1;
    advance(sim, 0.5);
    expect(flowNote('brake', snapshot(sim))).toMatch(/ABS/);
  });
});

describe('flows of a broken car', () => {
  const demo = (id: FaultId, seconds = 0) => {
    const sim = createSim();
    runDemo(sim, FAULTS[id].demo, id);
    advance(sim, seconds);
    return sim;
  };

  it('carry hardly any coolant to the radiator when it leaked out, and say so', () => {
    const sim = demo('coolant-low');
    expect(rates(sim).radiator).toBeLessThan(0.3);
    expect(flowNote('coolant', snapshot(sim))).toMatch(/little coolant/i);
  });

  it('say that the fan should run', () => {
    expect(flowNote('coolant', snapshot(demo('fan-dead')))).toMatch(/fan/i);
  });

  it('say that air comes in uncounted, and that fuel is missing for it', () => {
    const sim = demo('intake-leak');
    expect(flowNote('air', snapshot(sim))).toMatch(/leak/i);
    for (let i = 0; i < 50 && !sim.engine.fuelCut; i++) advance(sim, 0.1);
    expect(flowNote('fuel', snapshot(sim)), 'the car stands').not.toMatch(/moving car/i);
    // The computer cuts the fuel in turns, so wait until it is on.
    for (let i = 0; i < 50 && sim.engine.fuelCut; i++) advance(sim, 0.1);
    expect(flowNote('fuel', snapshot(sim))).toMatch(/too little fuel/i);
  });

  it('say that a weak pump gives too little fuel', () => {
    const sim = demo('fuel-pump-weak', 8);
    expect(flowNote('fuel', snapshot(sim))).toMatch(/pressure/i);
    expect(rates(sim).fuel).toBeLessThan(rates(sim).air);
  });

  it('push little oil when the pan is almost empty', () => {
    const sim = demo('oil-low');
    expect(rates(sim).oil).toBeLessThan(rates(running()).oil * 0.6);
    expect(flowNote('oil', snapshot(sim))).toMatch(/air/i);
  });

  it('stop the CVT fluid and the power when the hose has emptied the case', () => {
    const sim = demo('cvt-fluid-low');
    expect(rates(sim).cvtFluid).toBeGreaterThan(0.3);
    expect(flowNote('oil', snapshot(sim))).toMatch(/hose/i);
    advance(sim, 60);
    expect(rates(sim).cvtFluid).toBe(0);
    expect(rates(sim).wheels).toBe(0);
    expect(flowNote('power', snapshot(sim))).toMatch(/no fluid|without fluid/i);
  });

  it('explain the soft moment of a lost switch signal', () => {
    const sim = demo('range-switch');
    for (let i = 0; i < 100 && sim.engine.torqueCut === 0; i++) advance(sim, 0.05);
    expect(flowNote('power', snapshot(sim))).toMatch(/holds the engine back/i);
  });

  it('say that the converter clutch slips', () => {
    expect(flowNote('power', snapshot(demo('converter-shudder', 15)))).toMatch(/lock-up clutch/i);
  });
});

describe('refrigerant and cabin air', () => {
  const cooling = (faults: FaultId[] = []) => {
    const sim = running({ ambient: 35, faults });
    Object.assign(sim.controls, { ac: true, blower: 1, warmth: 0 });
    advance(sim, 30);
    return sim;
  };

  it('move only while compressor and fan run', () => {
    expect(rates(running())).toMatchObject({ refrigerant: 0, cabinAir: 0 });
    const sim = cooling();
    expect(rates(sim).refrigerant).toBeGreaterThan(0.3);
    expect(rates(sim).cabinAir).toBeGreaterThan(0.5);
  });

  it('say what is wrong', () => {
    const note = (id: 'refrigerant' | 'cabin-air', fault: FaultId) =>
      flowNote(id, snapshot(cooling([fault])));
    expect(note('refrigerant', 'ac-clutch')).toMatch(/clutch/i);
    expect(note('refrigerant', 'ac-low')).toMatch(/too little/i);
    expect(note('refrigerant', 'blower-dead')).toMatch(/fan/i);
    expect(note('cabin-air', 'blower-dead')).toMatch(/dead/i);
    expect(note('cabin-air', 'cabin-filter')).toMatch(/filter/i);
    expect(note('cabin-air', 'mix-door')).toMatch(/door/i);
  });
});

describe('electricity', () => {
  it('comes from the battery until the alternator turns', () => {
    const sim = createSim();
    expect(rates(sim)).toMatchObject({ made: 0, battery: 0, used: 0 });
    sim.controls.ignition = true;
    advance(sim, 1);
    expect(rates(sim).battery).toBeGreaterThan(0);
    expect(rates(sim).made).toBe(0);
    const on = running();
    expect(rates(on).made).toBeGreaterThan(0);
    expect(rates(on).battery, 'it is being filled').toBeLessThan(0);
  });

  it('goes to the starter in a big rush', () => {
    const sim = createSim();
    startEngine(sim);
    advance(sim, 0.3);
    expect(rates(sim).starter).toBeGreaterThan(0.8);
    expect(rates(sim).battery).toBeGreaterThan(0.8);
    expect(flowNote('current', snapshot(sim))).toMatch(/starter/i);
  });

  it('is stopped by a blown fuse, and by rust', () => {
    const sim = createSim();
    sim.faults['pump-fuse'] = 1;
    startEngine(sim);
    advance(sim, 0.3);
    expect(rates(sim).fuelPump).toBe(0);
    expect(flowNote('current', snapshot(sim))).toMatch(/fuse/i);
    const rusty = createSim();
    rusty.faults['ground-bad'] = 1;
    startEngine(rusty);
    advance(rusty, 0.3);
    expect(rates(rusty).starter).toBeLessThan(0.6);
    expect(flowNote('current', snapshot(rusty))).toMatch(/rust/i);
  });

  it('feeds the lights and the cabin fan when they are on', () => {
    const sim = running();
    expect(rates(sim)).toMatchObject({ lamps: 0, blower: 0 });
    Object.assign(sim.controls, { lights: true, blower: 1 });
    advance(sim, 3);
    expect(rates(sim).lamps).toBeGreaterThan(0.2);
    expect(rates(sim).blower).toBeGreaterThan(0.2);
  });
});
