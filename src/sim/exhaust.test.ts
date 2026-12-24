import { describe, expect, it } from 'vitest';
import type { FaultId } from './faults';
import type { Sim } from './state';
import { step } from './step';
import { drive, inDrive, running } from './testing';

const cruise = (faults: FaultId[], seconds = 90) => {
  const sim = inDrive({ faults });
  drive(sim, 0.22, seconds);
  return sim;
};

const swing = (sim: Sim, sensor: 'frontVolts' | 'rearVolts', seconds = 10) => {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < seconds * 200; i++) {
    step(sim);
    min = Math.min(min, sim.exhaust[sensor]);
    max = Math.max(max, sim.exhaust[sensor]);
  }
  return max - min;
};

describe('oxygen sensors on a healthy car', () => {
  it('front switches between rich and lean', () => {
    expect(swing(cruise([]), 'frontVolts')).toBeGreaterThan(0.5);
  });

  it('rear stays fairly steady', () => {
    expect(swing(cruise([]), 'rearVolts')).toBeLessThan(0.2);
  });

  it('are ignored until the sensor is hot', () => {
    const sim = running({ warm: false });
    expect(sim.exhaust.closedLoop).toBe(false);
  });
});

describe('P0421', () => {
  it('does not appear on a healthy car', () => {
    const sim = cruise([], 200);
    expect(sim.monitor.catalystIndex).not.toBeNull();
    expect(sim.monitor.catalystIndex).toBeLessThan(0.3);
    expect(sim.codes).toEqual([]);
  });

  it('is set by a worn catalyst, whose rear sensor copies the front', () => {
    const sim = cruise(['catalyst-worn']);
    expect(swing(sim, 'rearVolts')).toBeGreaterThan(0.7 * swing(sim, 'frontVolts'));
    expect(sim.codes).toContain('P0421');
  });

  it('is also set by an exhaust leak with a good catalyst', () => {
    expect(cruise(['exhaust-leak']).codes).toContain('P0421');
  });

  it('is also set by a bad rear sensor with a good catalyst', () => {
    expect(cruise(['rear-o2-bad']).codes).toContain('P0421');
  });

  it('is not judged while the engine is cold', () => {
    const sim = inDrive({ warm: false, faults: ['catalyst-worn'] });
    drive(sim, 0.2, 30);
    expect(sim.monitor.catalystIndex).toBeNull();
  });
});

describe('misfire code', () => {
  it('names cylinder 2, the one that misses', () => {
    const sim = cruise(['misfire'], 30);
    expect(sim.codes).toContain('P0302');
    expect(sim.engine.misfires).toBeGreaterThan(100);
  });

  it('overheats the catalyst, which is how a misfire ruins it', () => {
    const heatOf = (faults: FaultId[]) => cruise(faults, 60).heat.catalyst;
    expect(heatOf(['misfire'])).toBeGreaterThan(heatOf([]) + 40);
  });
});
