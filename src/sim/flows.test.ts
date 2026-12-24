import { describe, expect, it } from 'vitest';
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
