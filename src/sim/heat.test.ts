import { describe, expect, it } from 'vitest';
import type { FaultId } from './faults';
import { advance } from './step';
import { drive, inDrive, running } from './testing';

const coldDrive = (faults: FaultId[], seconds: number, ambient = 0) => {
  const sim = inDrive({ ambient, warm: false, faults });
  drive(sim, 0.2, seconds);
  return sim;
};

describe('warming up', () => {
  it('takes minutes, not seconds', () => {
    const sim = coldDrive([], 60);
    expect(sim.heat.coolant).toBeGreaterThan(5);
    expect(sim.heat.coolant).toBeLessThan(60);
  });

  it('then holds a steady temperature', () => {
    const sim = coldDrive([], 1500);
    const before = sim.heat.coolant;
    expect(before).toBeGreaterThan(78);
    expect(before).toBeLessThan(98);
    advance(sim, 120);
    expect(Math.abs(sim.heat.coolant - before)).toBeLessThan(2);
  });

  it('heats the oil later than the coolant', () => {
    const { heat } = coldDrive([], 180);
    expect(heat.oil).toBeLessThan(heat.coolant);
  });

  it('gets the catalyst hot enough to work within two minutes of idling', () => {
    const sim = running({ warm: false });
    expect(sim.heat.catalyst).toBeLessThan(200);
    advance(sim, 120);
    expect(sim.heat.catalyst).toBeGreaterThan(300);
  });
});

describe('hot weather idling', () => {
  it('is kept safe by the cooling fan', () => {
    const sim = running({ ambient: 40 });
    let fanRan = false;
    for (let i = 0; i < 90; i++) {
      advance(sim, 20);
      fanRan ||= sim.heat.fan;
      expect(sim.heat.coolant).toBeLessThan(106);
    }
    expect(fanRan).toBe(true);
  });
});

describe('thermostat faults', () => {
  it('stuck open: the engine stays too cool', () => {
    expect(coldDrive(['thermostat-open'], 900).heat.coolant).toBeLessThan(
      coldDrive([], 900).heat.coolant - 15,
    );
  });

  it('stuck closed: the engine overheats', () => {
    expect(coldDrive(['thermostat-closed'], 1500, 20).heat.coolant).toBeGreaterThan(115);
  });
});
