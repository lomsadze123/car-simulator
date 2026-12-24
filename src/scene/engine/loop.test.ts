import { describe, expect, it } from 'vitest';
import { beltLoop, type Circle } from './loop';

const circles: Circle[] = [
  { x: 0, y: 0, r: 0.024 },
  { x: 0.053, y: 0.34, r: 0.048 },
  { x: -0.053, y: 0.34, r: 0.048 },
];

describe('beltLoop', () => {
  it('is as long as two straight sides and one turn around two equal wheels', () => {
    const loop = beltLoop([
      { x: 0, y: 0, r: 0.05 },
      { x: 0.3, y: 0, r: 0.05 },
    ]);
    expect(loop.length).toBeCloseTo(0.6 + 2 * Math.PI * 0.05, 6);
  });

  it('closes on itself', () => {
    const loop = beltLoop(circles);
    const start = loop.at(0);
    const end = loop.at(loop.length);
    expect(end.x).toBeCloseTo(start.x, 6);
    expect(end.y).toBeCloseTo(start.y, 6);
  });

  it('never cuts through a wheel, and touches every one', () => {
    const loop = beltLoop(circles);
    const gaps = circles.map(() => Infinity);
    for (let s = 0; s < loop.length; s += 0.001) {
      const p = loop.at(s);
      circles.forEach((c, i) => {
        const gap = Math.hypot(p.x - c.x, p.y - c.y) - c.r;
        expect(gap).toBeGreaterThan(-1e-6);
        gaps[i] = Math.min(gaps[i] ?? Infinity, gap);
      });
    }
    for (const gap of gaps) expect(gap).toBeLessThan(1e-3);
  });

  it('moves evenly, without jumps', () => {
    const loop = beltLoop(circles);
    for (let s = 0; s < loop.length; s += 0.005) {
      const a = loop.at(s);
      const b = loop.at(s + 0.001);
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.00095);
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(0.00101);
    }
  });
});
