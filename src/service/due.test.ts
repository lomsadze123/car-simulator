import { describe, expect, it } from 'vitest';
import { dueParts, emptyService, leftText, parseService, serviceDue, type Service } from './due';

const TODAY = '2026-12-24';
const service = (edit: Partial<Service>): Service => ({ ...emptyService(), ...edit });
const oil = (edit: Partial<Service>, miles: number | null = null, today = TODAY) =>
  serviceDue(service(edit), miles, today).find(({ id }) => id === 'engine-oil');

const done = (date: string, miles: number | null) =>
  ({ item: 'engine-oil', date, miles, note: '' }) as const;
const every = (miles: number | null, months: number | null) => ({
  'engine-oil': { miles, months },
});

describe('serviceDue', () => {
  it('knows nothing without an interval, and does not guess', () => {
    expect(oil({ log: [done('2015-03-01', 100)] }, 90_000)).toMatchObject({
      state: 'no interval',
      last: { miles: 100 },
    });
  });

  it('knows nothing without the last date', () => {
    expect(oil({ intervals: every(7500, 6) }, 90_000)?.state).toBe('not logged');
  });

  it('counts miles', () => {
    const at = (miles: number) =>
      oil({ intervals: every(5000, null), log: [done('2026-01-10', 80_000)] }, miles);
    expect(at(82_000)).toMatchObject({ state: 'fine', milesLeft: 3000, daysLeft: null });
    expect(at(84_500)).toMatchObject({ state: 'soon', milesLeft: 500 });
    expect(at(85_000)).toMatchObject({ state: 'due', milesLeft: 0 });
    expect(at(86_200)).toMatchObject({ state: 'due', milesLeft: -1200 });
  });

  it('counts months', () => {
    const on = (today: string) =>
      oil({ intervals: every(null, 6), log: [done('2026-06-24', null)] }, null, today);
    expect(on('2026-11-01')).toMatchObject({ state: 'fine', milesLeft: null, daysLeft: 53 });
    expect(on('2026-11-24')).toMatchObject({ state: 'soon', daysLeft: 30 });
    expect(on(TODAY)).toMatchObject({ state: 'due', daysLeft: 0 });
  });

  it('stays inside a shorter month', () => {
    const late = oil(
      { intervals: every(null, 6), log: [done('2026-08-31', null)] },
      null,
      '2027-02-28',
    );
    expect(late?.daysLeft).toBe(0);
  });

  it('takes whichever comes first', () => {
    const log = [done('2025-01-01', 80_000)];
    expect(oil({ intervals: every(5000, 6), log }, 80_100)?.state).toBe('due');
    expect(oil({ intervals: every(5000, 60), log }, 85_100)?.state).toBe('due');
  });

  it('asks for the mileage when only miles would tell', () => {
    const log = [done('2026-01-01', 80_000)];
    expect(oil({ intervals: every(5000, null), log }, null)?.state).toBe('needs miles');
    const noMiles = [done('2026-01-01', null)];
    expect(oil({ intervals: every(5000, null), log: noMiles }, 90_000)?.state).toBe('needs miles');
  });

  it('does not call it fine when the miles are unknown and the months are not up', () => {
    const log = [done('2026-12-01', 80_000)];
    expect(oil({ intervals: every(5000, 6), log }, null)?.state).toBe('needs miles');
  });

  it('uses the newest entry, in whatever order they were written down', () => {
    const log = [
      done('2026-01-01', 80_000),
      done('2026-12-01', 88_000),
      done('2025-01-01', 70_000),
    ];
    expect(oil({ intervals: every(5000, null), log }, 89_000)).toMatchObject({
      state: 'fine',
      last: { miles: 88_000 },
      milesLeft: 4000,
    });
  });

  it('puts what is due first, and leaves out repairs', () => {
    const list = serviceDue(
      service({
        intervals: { tires: { miles: 5000, months: null }, coolant: { miles: 5000, months: null } },
        log: [
          { item: 'coolant', date: '2026-01-01', miles: 80_000, note: '' },
          { item: 'tires', date: '2026-01-01', miles: 70_000, note: '' },
        ],
      }),
      81_000,
      TODAY,
    );
    expect(list.slice(0, 2).map(({ id }) => id)).toEqual(['tires', 'coolant']);
    expect(list.map(({ id }) => id)).not.toContain('repair');
  });
});

describe('leftText', () => {
  it('says what is left, or how late it is', () => {
    expect(leftText({ milesLeft: 3000, daysLeft: null })).toBe('3,000 miles left');
    expect(leftText({ milesLeft: 1, daysLeft: 1 })).toBe('1 mile left, 1 day left');
    expect(leftText({ milesLeft: -1200, daysLeft: 40 })).toBe('1,200 miles late, 40 days left');
    expect(leftText({ milesLeft: null, daysLeft: 0 })).toBe('due today');
    expect(leftText({ milesLeft: 0, daysLeft: null })).toBe('due at this mileage');
    expect(leftText({ milesLeft: null, daysLeft: 400 })).toBe('13 months left');
  });
});

describe('dueParts', () => {
  it('gives one tag for each part that needs attention', () => {
    const one = { miles: 1000, months: null };
    const list = serviceDue(
      service({
        intervals: {
          'brake-fluid': one,
          'brake-check': { miles: 1300, months: null },
          'cabin-filter': one,
          tires: { miles: 9000, months: null },
        },
        log: (['brake-fluid', 'brake-check', 'cabin-filter', 'tires'] as const).map((item) => ({
          item,
          date: '2026-01-01',
          miles: 80_000,
          note: '',
        })),
      }),
      81_000,
      TODAY,
    );
    expect(dueParts(list)).toEqual([
      {
        part: 'cabin-filter',
        due: true,
        work: [{ name: 'Cabin air filter', due: true }],
      },
      {
        part: 'brake-booster',
        due: true,
        work: [{ name: 'Brake fluid', due: true }],
      },
      {
        part: 'front-brakes',
        due: false,
        work: [{ name: 'Brake pads and discs check', due: false }],
      },
    ]);
  });
});

describe('parseService', () => {
  it('reads back what was saved', () => {
    const saved = service({ intervals: every(7500, 6), log: [done('2026-01-01', 80_000)] });
    expect(parseService(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
  });

  it('gives an empty log for files from before there was one', () => {
    expect(parseService(undefined)).toEqual(emptyService());
  });

  it('keeps only what it understands', () => {
    const read = parseService({
      intervals: {
        'engine-oil': { miles: -5, months: 6 },
        tires: { miles: 'often' },
        'made-up': { miles: 1 },
      },
      log: [
        { item: 'engine-oil', date: '2026-02-30', miles: 1, note: '' },
        { item: 'made-up', date: '2026-01-01', miles: 1, note: '' },
        { item: 'tires', date: '2026-01-01', miles: -1, note: 7 },
        'junk',
      ],
    });
    expect(read).toEqual({
      intervals: every(null, 6),
      log: [{ item: 'tires', date: '2026-01-01', miles: null, note: '' }],
    });
  });
});
