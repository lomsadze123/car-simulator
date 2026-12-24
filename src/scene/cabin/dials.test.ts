import { describe, expect, it } from 'vitest';
import { bars, needleAngle, SPEED_DIAL, TACHO_DIAL } from './dials';

describe('dial needles', () => {
  it('rest at the lower left and end at the lower right', () => {
    expect(needleAngle(TACHO_DIAL, 0)).toBeCloseTo(TACHO_DIAL.start, 6);
    expect(needleAngle(TACHO_DIAL, TACHO_DIAL.max)).toBeCloseTo(TACHO_DIAL.end, 6);
    expect(TACHO_DIAL.end).toBeLessThan(TACHO_DIAL.start);
  });

  it('move evenly', () => {
    const middle = (SPEED_DIAL.start + SPEED_DIAL.end) / 2;
    expect(needleAngle(SPEED_DIAL, SPEED_DIAL.max / 2)).toBeCloseTo(middle, 6);
  });

  it('stop at the ends', () => {
    expect(needleAngle(SPEED_DIAL, -20)).toBeCloseTo(SPEED_DIAL.start, 6);
    expect(needleAngle(SPEED_DIAL, 999)).toBeCloseTo(SPEED_DIAL.end, 6);
  });
});

describe('temperature bars', () => {
  it('show a warm engine in the middle and an overheating one at the end', () => {
    expect(bars(20)).toBe(1);
    expect(bars(88)).toBe(4);
    expect(bars(100)).toBe(4);
    expect(bars(125)).toBe(8);
  });
});
