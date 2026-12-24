import { describe, expect, it } from 'vitest';
import { FAULT_IDS } from '../sim/faults';
import { FLOW_IDS } from '../sim/flows';
import { FAULTS, faultsOfPart } from './faults';
import { flowRole, FLOWS } from './flows';
import { PARTS, partsInSystem } from './parts';
import { SOURCES, type Source } from './sources';
import { formatSpec, SPECS, type Spec } from './specs';
import { SYSTEMS } from './systems';

describe('parts', () => {
  it('have unique ids', () => {
    const ids = PARTS.map((part) => part.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('cover every system', () => {
    for (const system of SYSTEMS) expect(partsInSystem(system.id), system.id).not.toHaveLength(0);
  });

  it('tell you to rule out cheaper causes before replacing the catalyst', () => {
    const catalyst = PARTS.find((part) => part.id === 'catalyst');
    expect(catalyst?.check).toMatch(/^Replace it last/);
  });
});

describe('specs', () => {
  it('only call a value unconfirmed when it has no real source, and the other way round', () => {
    for (const [id, spec] of Object.entries<Spec>(SPECS)) {
      const source: Source = SOURCES[spec.source];
      expect(spec.confidence === 'approximate', id).toBe(source.url === undefined);
    }
  });

  it('formats numbers with units', () => {
    expect(formatSpec(SPECS.displacement)).toBe('1,998 cc');
    expect(formatSpec(SPECS.power)).toBe('148 hp at 6,000 rpm');
  });
});

describe('flows', () => {
  it('describe every flow once', () => {
    expect(FLOWS.map((flow) => flow.id)).toEqual([...FLOW_IDS]);
  });

  it('keep a part clear when any shown flow needs it clear', () => {
    expect(flowRole('pistons', ['coolant'])).toBe('other');
    expect(flowRole('radiator', ['coolant'])).toBe('carrier');
    expect(flowRole('cvt-pulleys', ['oil'])).toBe('carrier');
    expect(flowRole('cvt-pulleys', ['oil', 'power'])).toBe('actor');
  });
});

describe('faults', () => {
  it('can all be found through the part that breaks', () => {
    for (const id of FAULT_IDS) expect(faultsOfPart(FAULTS[id].part)).toContain(id);
    expect(faultsOfPart('thermostat')).toEqual(['thermostat-open', 'thermostat-closed']);
    expect(faultsOfPart('seats')).toEqual([]);
  });

  it('say that three different faults set the same code', () => {
    const same = FAULT_IDS.filter((id) => FAULTS[id].code === 'P0421');
    expect(same).toEqual(['catalyst-worn', 'exhaust-leak', 'rear-o2-bad']);
  });
});
