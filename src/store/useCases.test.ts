import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MY_CASE } from '../data/myCar';
import { emptyCase, exportCase } from '../diagnosis/case';

const KEY = 'outlander-sport-3d/my-car';

/** A browser's storage, as far as the store uses it. */
function fakeStorage(content: Record<string, string> = {}) {
  const map = new Map(Object.entries(content));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    map,
  };
}

async function open(storage: ReturnType<typeof fakeStorage> | undefined) {
  vi.resetModules();
  vi.stubGlobal('localStorage', storage);
  return (await import('./useCases')).useCases;
}

describe('useCases', () => {
  beforeEach(() => void vi.unstubAllGlobals());

  it("starts with the owner's symptoms, and an empty sheet for other problems", async () => {
    const { mine, find } = (await open(fakeStorage())).getState();
    expect(mine).toEqual(MY_CASE);
    expect(find).toEqual(emptyCase());
  });

  it('takes over what another tab wrote, so that neither tab undoes the other', async () => {
    const storage = fakeStorage();
    const listeners: ((event: { key: string | null }) => void)[] = [];
    vi.stubGlobal('window', {
      addEventListener: (_: string, listener: (typeof listeners)[number]) =>
        listeners.push(listener),
      removeEventListener: () => {},
    });
    const cases = await open(storage);
    const { followOtherTabs } = await import('./useCases');
    followOtherTabs();
    storage.setItem(KEY, exportCase({ ...MY_CASE, notes: 'from the other tab' }));
    listeners.forEach((tell) => tell({ key: 'theme-of-another-app' }));
    expect(cases.getState().mine.notes).toBe('');
    listeners.forEach((tell) => tell({ key: KEY }));
    expect(cases.getState().mine.notes).toBe('from the other tab');
    cases.getState().toggleSymptom('mine', 'weak');
    expect(storage.map.get(KEY)).toContain('from the other tab');
  });

  it('keeps whole miles, because the forms accept nothing else', async () => {
    const cases = await open(fakeStorage());
    cases.getState().setDetails({ miles: 85000.6 });
    expect(cases.getState().mine.miles).toBe(85001);
    cases.getState().setDetails({ miles: null });
    expect(cases.getState().mine.miles).toBeNull();
  });

  it('switches symptoms on and off', async () => {
    const cases = await open(fakeStorage());
    cases.getState().toggleSymptom('find', 'weak');
    expect(cases.getState().find.symptoms).toEqual(['weak']);
    cases.getState().toggleSymptom('find', 'weak');
    expect(cases.getState().find.symptoms).toEqual([]);
    expect(cases.getState().mine).toEqual(MY_CASE);
  });

  it('writes down results with a date, and forgets them again', async () => {
    const cases = await open(fakeStorage());
    cases.getState().setResult('mine', 'vin-lookup', 'open');
    const result = cases.getState().mine.results['vin-lookup'];
    expect(result?.outcome).toBe('open');
    expect(result?.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    cases.getState().setResult('mine', 'vin-lookup', null);
    expect(cases.getState().mine.results).toEqual({});
  });

  it('remembers my car after a reload, but not the other sheet', async () => {
    const storage = fakeStorage();
    const before = await open(storage);
    before.getState().setDetails({ miles: 84_000 });
    before.getState().toggleSymptom('find', 'weak');
    const after = await open(storage);
    expect(after.getState().mine.miles).toBe(84_000);
    expect(after.getState().find.symptoms).toEqual([]);
  });

  it('writes down service work, newest first, and keeps it', async () => {
    const storage = fakeStorage();
    const cases = await open(storage);
    const work = (date: string, miles: number | null) =>
      ({ item: 'engine-oil', date, miles, note: '' }) as const;
    cases.getState().logService(work('2026-06-01', 80_000));
    cases.getState().logService(work('2026-12-01', 86_000));
    cases.getState().logService(work('2025-12-01', 74_000));
    const dates = () => cases.getState().mine.service.log.map(({ date }) => date);
    expect(dates()).toEqual(['2026-12-01', '2026-06-01', '2025-12-01']);
    expect((await open(storage)).getState().mine.service.log).toHaveLength(3);

    const second = cases.getState().mine.service.log[1];
    if (second) cases.getState().removeService(second);
    expect(dates()).toEqual(['2026-12-01', '2025-12-01']);
  });

  it('raises the mileage with the work, but never lowers it', async () => {
    const cases = await open(fakeStorage());
    const miles = () => cases.getState().mine.miles;
    const log = (at: number | null) =>
      cases.getState().logService({ item: 'tires', date: '2026-01-01', miles: at, note: '' });
    log(null);
    expect(miles()).toBeNull();
    log(80_000);
    expect(miles()).toBe(80_000);
    log(70_000);
    expect(miles()).toBe(80_000);
  });

  it('forgets an interval when both numbers are gone', async () => {
    const cases = await open(fakeStorage());
    const setInterval = cases.getState().setServiceInterval;
    setInterval('tires', { miles: 7500 });
    setInterval('tires', { months: 6 });
    expect(cases.getState().mine.service.intervals.tires).toEqual({ miles: 7500, months: 6 });
    setInterval('tires', { miles: null });
    setInterval('tires', { months: null });
    expect(cases.getState().mine.service.intervals).toEqual({});
  });

  it('starts fresh from broken storage, and works without any', async () => {
    expect((await open(fakeStorage({ [KEY]: '{oops' }))).getState().mine).toEqual(MY_CASE);
    const cases = await open(undefined);
    cases.getState().toggleSymptom('mine', 'weak');
    expect(cases.getState().mine.symptoms).toContain('weak');
    expect(cases.getState().saved).toBe(false);
  });

  it('imports a file, and leaves everything alone if it is not one of ours', async () => {
    const cases = await open(fakeStorage());
    expect(cases.getState().importMine('nonsense')).toBe(false);
    expect(cases.getState().mine).toEqual(MY_CASE);
    const file = exportCase({ ...emptyCase(), symptoms: ['drone'] });
    expect(cases.getState().importMine(file)).toBe(true);
    expect(cases.getState().mine.symptoms).toEqual(['drone']);
  });
});
