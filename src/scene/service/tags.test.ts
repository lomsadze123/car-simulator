import { describe, expect, it } from 'vitest';
import { SERVICE_ITEMS } from '../../data/service';
import { anchorOf, spread } from './tags';

describe('spread', () => {
  it('leaves tags alone that have room', () => {
    expect(spread([100, 300], [30, 30], 8, 0, 500)).toEqual([85, 285]);
  });

  it('moves tags apart that would cover each other, and keeps their order', () => {
    expect(spread([110, 100, 105], [30, 30, 30], 8, 0, 500)).toEqual([161, 85, 123]);
  });

  it('stays inside the picture', () => {
    expect(spread([-50, 490], [30, 30], 8, 60, 400)).toEqual([60, 370]);
    expect(spread([395, 398], [30, 30], 8, 60, 400)).toEqual([332, 370]);
  });
});

describe('anchorOf', () => {
  it('knows a place on the car for every part with service work', () => {
    for (const item of SERVICE_ITEMS) {
      if ('part' in item) expect(anchorOf(item.part), item.id).not.toBeNull();
    }
  });

  it('points at a wheel, not between the wheels', () => {
    expect(Math.abs(anchorOf('front-brakes')?.[2] ?? 0)).toBeGreaterThan(0.5);
    expect(Math.abs(anchorOf('wheels')?.[2] ?? 0)).toBeGreaterThan(0.5);
  });
});
