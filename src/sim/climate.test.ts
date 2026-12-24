import { describe, expect, it } from 'vitest';
import { boilsAt, pressureAt } from './climate';
import { coolDown } from './controls';
import type { FaultId } from './faults';
import type { Sim } from './state';
import { advance, step } from './step';
import { drive, inDrive, peak, running } from './testing';

/** A hot car with the A/C on and the engine idling. */
function hot(faults: FaultId[] = [], { ambient = 35, blower = 1, warmth = 0 } = {}): Sim {
  const sim = running({ ambient, faults });
  Object.assign(sim.controls, { ac: true, blower, warmth });
  return sim;
}

/** How often the compressor is switched on in that time. */
function starts(sim: Sim, seconds: number): number {
  let count = 0;
  let before = sim.climate.clutch;
  for (let i = 0; i < seconds * 200; i++) {
    step(sim);
    if (sim.climate.clutch && !before) count += 1;
    before = sim.climate.clutch;
  }
  return count;
}

describe('refrigerant', () => {
  it('has the pressure that belongs to its temperature', () => {
    // From tables for R-134a, bar above the outside air.
    expect(pressureAt(0)).toBeCloseTo(1.9, 1);
    expect(pressureAt(25)).toBeCloseTo(5.65, 1);
    expect(pressureAt(55)).toBeCloseTo(13.9, 0);
  });

  it('boils at the temperature that belongs to its pressure', () => {
    for (const t of [-5, 10, 50]) expect(boilsAt(pressureAt(t))).toBeCloseTo(t, 6);
  });

  it('has the same pressure everywhere when nothing runs', () => {
    const { climate } = running();
    expect(climate.high).toBeCloseTo(climate.low, 1);
    expect(climate.high).toBeCloseTo(pressureAt(20), 1);
  });
});

describe('air conditioning', () => {
  it('blows cold air within a minute, and the cabin follows', () => {
    const sim = hot();
    advance(sim, 60);
    expect(sim.climate.vent).toBeLessThan(18);
    const { cabin } = sim.climate;
    expect(cabin).toBeLessThan(35);
    advance(sim, 600);
    expect(sim.climate.cabin).toBeLessThan(cabin - 5);
    expect(sim.climate.vent).toBeGreaterThan(1);
  });

  it('has a high side and a low side while the compressor runs', () => {
    const sim = hot();
    advance(sim, 60);
    expect(sim.climate.clutch).toBe(true);
    expect(sim.climate.high).toBeGreaterThan(11);
    expect(sim.climate.high).toBeLessThan(22);
    expect(sim.climate.low).toBeLessThan(4);
  });

  it('needs the fan, a running engine and mild air', () => {
    const off = [
      hot([], { blower: 0 }),
      hot([], { ambient: -5 }),
      Object.assign(hot(), { controls: { ...hot().controls, ac: false } }),
    ];
    for (const sim of off) {
      advance(sim, 10);
      expect(sim.climate.clutch).toBe(false);
    }
  });

  it('loads the engine, but the idle control catches it', () => {
    const sim = running({ ambient: 35 });
    advance(sim, 10);
    Object.assign(sim.controls, { ac: true, blower: 1, warmth: 0 });
    const dip = -peak(sim, 5, (s) => -s.engine.rpm);
    expect(dip).toBeGreaterThan(520);
    advance(sim, 15);
    expect(sim.climate.load).toBeGreaterThan(5);
    expect(sim.engine.rpm).toBeGreaterThan(680);
    expect(sim.engine.rpm).toBeLessThan(880);
  });

  it('switches both fans at the radiator on', () => {
    const sim = hot();
    advance(sim, 5);
    expect(sim.heat.fan).toBe(true);
    expect(sim.climate.fan).toBe(true);
    sim.controls.ac = false;
    sim.heat.coolant = 85;
    advance(sim, 1);
    expect(sim.heat.fan).toBe(false);
    expect(sim.climate.fan).toBe(false);
  });

  it('does not freeze when it has little to do', () => {
    const sim = hot([], { ambient: 15, blower: 0.25 });
    advance(sim, 300);
    expect(sim.climate.evaporator).toBeGreaterThan(0);
    // The compressor pauses instead, but not often.
    expect(starts(sim, 60)).toBeLessThan(8);
  });
});

describe('heater', () => {
  it('takes its warmth from the coolant', () => {
    const sim = running({ ambient: 0 });
    Object.assign(sim.controls, { blower: 0.75, warmth: 1 });
    advance(sim, 30);
    expect(sim.climate.vent).toBeGreaterThan(45);
    expect(sim.climate.heat).toBeGreaterThan(1000);
    const cold = running({ ambient: 0, warm: false });
    Object.assign(cold.controls, { blower: 0.75, warmth: 1 });
    advance(cold, 30);
    expect(cold.climate.vent).toBeLessThan(25);
  });

  it('is weak without enough coolant', () => {
    const vent = (faults: FaultId[]) => {
      const sim = running({ ambient: 0, faults });
      Object.assign(sim.controls, { blower: 0.75, warmth: 1 });
      advance(sim, 30);
      return sim.climate.vent;
    };
    expect(vent(['coolant-low'])).toBeLessThan(0.5 * vent([]));
  });
});

describe('A/C faults', () => {
  const vent = (faults: FaultId[], seconds = 90) => {
    const sim = hot(faults);
    advance(sim, seconds);
    return sim.climate.vent;
  };

  it('too little refrigerant: weak cooling, and the clutch clicks again and again', () => {
    expect(vent(['ac-low'])).toBeGreaterThan(vent([]) + 6);
    const [good, bad] = [hot(), hot(['ac-low'])];
    advance(good, 30);
    advance(bad, 30);
    expect(starts(good, 60)).toBeLessThan(3);
    expect(starts(bad, 60)).toBeGreaterThan(6);
  });

  it('a dead clutch: the pulley turns, but nothing gets cold', () => {
    const sim = hot(['ac-clutch']);
    advance(sim, 60);
    expect(sim.climate.clutch).toBe(false);
    expect(sim.climate.vent).toBeGreaterThan(33);
    expect(sim.climate.high).toBeCloseTo(sim.climate.low, 1);
  });

  it('a blocked condenser: pressure climbs in traffic and is better while driving', () => {
    const sim = inDrive({ ambient: 38, faults: ['condenser-blocked'] });
    Object.assign(sim.controls, { ac: true, blower: 1, warmth: 0 });
    const standing = peak(sim, 90, (s) => s.climate.high);
    expect(standing).toBeGreaterThan(26);
    drive(sim, 0.3, 60);
    expect(sim.climate.high).toBeLessThan(standing - 3);
  });

  it('a dead blower: no air at all, so no cold and no heat', () => {
    const sim = hot(['blower-dead']);
    advance(sim, 30);
    expect(sim.climate.air).toBe(0);
    expect(sim.climate.clutch).toBe(false);
  });

  it('a blocked cabin filter: less than half of the air', () => {
    const [good, bad] = [hot(), hot(['cabin-filter'])];
    advance(good, 5);
    advance(bad, 5);
    expect(bad.climate.air).toBeLessThan(0.5 * good.climate.air);
    expect(bad.climate.air).toBeGreaterThan(0.1);
  });

  it('a stuck mixing door: hot air although cold is selected', () => {
    const sim = hot(['mix-door']);
    advance(sim, 60);
    expect(sim.climate.clutch).toBe(true);
    expect(sim.climate.evaporator).toBeLessThan(20);
    expect(sim.climate.vent).toBeGreaterThan(40);
  });
});

describe('standing for hours', () => {
  it('brings the cabin to the outside temperature', () => {
    const sim = hot();
    advance(sim, 120);
    sim.controls.ignition = false;
    sim.engine.running = false;
    coolDown(sim);
    expect(sim.climate.cabin).toBe(35);
    expect(sim.climate.evaporator).toBe(35);
  });
});
