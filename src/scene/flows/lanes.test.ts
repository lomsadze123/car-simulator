import { describe, expect, it } from 'vitest';
import { FLOW_IDS } from '../../sim/flows';
import { VALVE_MIDDLE } from '../../sim/kinematics';
import { buildBody } from '../body/panels';
import { boundsOf } from '../bounds';
import { PART_SPACE } from '../space';
import { gate, LANES, type Lane } from './lanes';

const lane = (id: string) => {
  const found = LANES.find((l) => l.id === id);
  if (!found) throw new Error(`No lane ${id}`);
  return found;
};
const first = (l: Lane) => l.points[0]!;
const last = (l: Lane) => l.points[l.points.length - 1]!;
const gap = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(...a.map((v, i) => v - b[i]!));

describe('lanes', () => {
  it('exist for every flow, with unique names', () => {
    for (const flow of FLOW_IDS)
      expect(
        LANES.some((l) => l.flow === flow),
        flow,
      ).toBe(true);
    expect(new Set(LANES.map((l) => l.id)).size).toBe(LANES.length);
  });

  it('continue where the lane before them ends', () => {
    for (const l of LANES) {
      for (const before of l.after ?? []) {
        expect(gap(last(lane(before)), first(l)), `${before} to ${l.id}`).toBeLessThan(0.03);
      }
    }
  });

  it('let coolant come back to the pump on both ways', () => {
    expect(gap(last(lane('coolant-bypass')), first(lane('coolant-engine')))).toBeLessThan(0.03);
    expect(gap(last(lane('coolant-back')), first(lane('coolant-engine')))).toBeLessThan(0.03);
  });

  it('take fuel from the tank to four cylinders', () => {
    const { min, max } = boundsOf(PART_SPACE['fuel-tank'] ?? []);
    first(lane('fuel-line')).forEach((v, i) => {
      expect(v).toBeGreaterThan(min[i]! - 0.02);
      expect(v).toBeLessThan(max[i]! + 0.02);
    });
    expect(LANES.filter((l) => l.id.startsWith('fuel-spray'))).toHaveLength(4);
  });

  it('take power to both front wheels', () => {
    const ends = ['power-left', 'power-right'].map((id) => last(lane(id))[2]);
    expect(ends[0]).toBeLessThan(-0.6);
    expect(ends[1]).toBeGreaterThan(0.6);
  });
});

describe('lanes of climate and electricity', () => {
  it('bring the refrigerant back to where it started', () => {
    const loop = LANES.filter((l) => l.flow === 'refrigerant');
    for (const l of loop) expect(l.after, l.id).toHaveLength(1);
    const pressure = Object.fromEntries(loop.map((l) => [l.id, l.look]));
    expect(pressure['refrigerant-liquid']).toBe('high-pressure');
    expect(pressure['refrigerant-cold']).toBe('low-pressure');
  });

  it('send the cabin air past the heater or through it, then to four vents', () => {
    expect(lane('cabin-air-past').rate).toBe('past');
    expect(lane('cabin-air-heater').rate).toBe('heated');
    expect(LANES.filter((l) => l.id.startsWith('cabin-air-vent'))).toHaveLength(4);
  });

  it('bring electricity to the lamps, where the body has them', () => {
    const lamps = buildBody().headlight.lamps[0]!;
    expect(gap(last(lane('current-lamp-right')), lamps)).toBeLessThan(0.02);
    expect(last(lane('current-lamp-left'))[2]).toBeCloseTo(-lamps[2], 1);
    expect(lane('current-lamp-left').rate).toBe('leftLamp');
  });
});

describe('gate', () => {
  const average = (window: 'intake' | 'exhaust' | 'spray') => {
    let sum = 0;
    for (let a = 0; a < 720; a++) sum += gate({ cylinder: 1, window }, a, 0.02);
    return sum / 720;
  };

  it('lets gas pass only while the valve is open', () => {
    const intake = { cylinder: 1, window: 'intake' } as const;
    expect(gate(intake, VALVE_MIDDLE.intake, 0.02)).toBeGreaterThan(3);
    expect(gate(intake, VALVE_MIDDLE.intake + 200, 0.02)).toBe(0);
  });

  it.each(['intake', 'exhaust', 'spray'] as const)('does not change the %s total', (window) => {
    expect(average(window)).toBeCloseTo(1, 1);
  });

  it('is steady at real speed, where single pulses are too quick to see', () => {
    expect(gate({ cylinder: 1, window: 'intake' }, 0, 1)).toBe(1);
  });
});
