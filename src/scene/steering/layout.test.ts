import { describe, expect, it } from 'vitest';
import { RACK_ARM } from '../suspension/layout';
import { PART_SPACE } from '../space';
import { onColumn, RACK, SHAFT, STEERING_WHEEL } from './layout';

describe('steering', () => {
  it('leads from the steering wheel to the rack without a break', () => {
    expect(onColumn(0)).toEqual(STEERING_WHEEL);
    const heights = SHAFT.map(([, y]) => y);
    expect([...heights].sort((a, b) => b - a)).toEqual(heights);
    const end = SHAFT[3];
    const z = (RACK.housing.gap[0] + RACK.housing.gap[1]) / 2;
    expect(Math.abs(end[2] - z)).toBeLessThan(0.02);
    expect(Math.hypot(end[0] - RACK.x, end[1] - RACK.y)).toBeLessThan(0.035);
  });

  it('joins the rack with the tie rods', () => {
    expect(RACK_ARM.inner[0]).toBe(RACK.x);
    expect(RACK_ARM.inner[1]).toBe(RACK.y);
  });

  it('passes beside the brake booster', () => {
    for (const { min, max } of PART_SPACE['brake-booster'] ?? []) {
      for (const [a, b] of [
        [SHAFT[1], SHAFT[2]],
        [SHAFT[2], SHAFT[3]],
      ] as const) {
        for (let t = 0; t <= 1; t += 0.05) {
          const p = a.map((v, i) => v + ((b[i] ?? 0) - v) * t);
          const inside = p.every((v, i) => v > (min[i] ?? 0) - 0.01 && v < (max[i] ?? 0) + 0.01);
          expect(inside, `${p}`).toBe(false);
        }
      }
    }
  });
});
