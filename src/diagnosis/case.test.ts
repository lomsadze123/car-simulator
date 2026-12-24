import { describe, expect, it } from 'vitest';
import { MY_CASE } from '../data/myCar';
import { campaignsFor, emptyCase, exportCase, parseCase, type Case } from './case';

describe('parseCase', () => {
  it('reads back what was exported', () => {
    const mine = {
      ...MY_CASE,
      results: { 'vin-lookup': { outcome: 'open', date: '2026-12-24' } },
      built: '2015-03',
      miles: 84_000,
      notes: 'Shudder is worse when warm.',
      service: {
        intervals: { 'engine-oil': { miles: 7500, months: 6 } },
        log: [{ item: 'engine-oil', date: '2026-10-01', miles: 82_000, note: '0W-20' }],
      },
    } satisfies Case;
    expect(parseCase(JSON.parse(exportCase(mine)))).toEqual(mine);
  });

  it('reads a file from before the service log', () => {
    const { service, ...old } = JSON.parse(exportCase(MY_CASE));
    expect(service).toBeDefined();
    expect(parseCase(old)).toEqual(MY_CASE);
  });

  it('refuses something that is not a case', () => {
    for (const junk of [null, 42, 'text', [], {}, { app: 'other' }]) {
      expect(parseCase(junk)).toBeNull();
    }
  });

  it('drops names it does not know, for example from another version', () => {
    const file = {
      ...JSON.parse(exportCase(emptyCase())),
      symptoms: ['P0421', 'P0421', 'made-up', 7],
      results: {
        'vin-lookup': { outcome: 'made-up', date: '2026-01-01' },
        'made-up': { outcome: 'open', date: '2026-01-01' },
        'battery-test': { outcome: 'good', date: 5 },
        'misfire-count': { outcome: 'none', date: '2026-01-02' },
      },
      built: 'last spring',
      miles: -4,
      notes: 12,
    };
    expect(parseCase(file)).toEqual({
      ...emptyCase(),
      symptoms: ['P0421'],
      results: { 'misfire-count': { outcome: 'none', date: '2026-01-02' } },
    });
  });
});

describe('campaignsFor', () => {
  const RUST = ['SR-20-003', 'SR-21-001'];
  const all = (built: string | null) => campaignsFor(built).map((c) => `${c.id} ${c.covers}`);
  const ids = (built: string | null) =>
    all(built).filter((text) => !RUST.some((id) => text.startsWith(id)));
  const rust = (built: string | null) =>
    all(built).filter((text) => RUST.some((id) => text.startsWith(id)));

  it('knows which campaigns cover a build month', () => {
    expect(ids('2015-03')).toEqual([
      'SR-16-005 yes',
      'SR-16-006 yes',
      'SR-18-002 yes',
      'SC-15-003 yes',
    ]);
    expect(ids('2015-10')).toEqual([
      'SR-16-005 yes',
      'SR-16-006 yes',
      'SR-18-002 yes',
      'SC-15-003 no',
    ]);
    expect(ids('2014-03')).toEqual([
      'SR-16-005 no',
      'SR-16-006 no',
      'SR-18-002 yes',
      'SC-15-003 no',
    ]);
  });

  it('is not sure in a month in which a campaign begins or ends', () => {
    expect(ids('2014-06')).toEqual([
      'SR-16-005 maybe',
      'SR-16-006 maybe',
      'SR-18-002 yes',
      'SC-15-003 maybe',
    ]);
    expect(ids('2015-09')[3]).toBe('SC-15-003 maybe');
  });

  it('is not sure while the month is still being typed', () => {
    expect(ids('20')).toEqual(ids(null));
    expect(ids('2015-3')).toEqual(ids(null));
  });

  it('is never sure about the rust recalls, because they depend on where the car lived', () => {
    expect(rust('2014-10')).toEqual(['SR-20-003 maybe', 'SR-21-001 maybe']);
    expect(rust('2015-03')).toEqual(['SR-20-003 maybe', 'SR-21-001 no']);
    for (const { id, only } of campaignsFor('2015-03')) {
      expect(only !== undefined, id).toBe(RUST.includes(id));
    }
  });

  it('is not sure without a build month', () => {
    expect(all(null).every((text) => text.endsWith('maybe'))).toBe(true);
  });
});
