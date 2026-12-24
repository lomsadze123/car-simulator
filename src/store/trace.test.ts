import { describe, expect, it } from 'vitest';
import { createTrace, nearestPoint } from './trace';

describe('createTrace', () => {
  it('keeps only the last seconds', () => {
    const trace = createTrace(10);
    for (let t = 0; t <= 30; t += 0.5) trace.add({ time: t, front: 0.1, rear: 0.6 });
    const points = trace.points();
    expect(points.at(-1)?.time).toBe(30);
    expect(points[0]?.time).toBe(20);
  });

  it('starts again when time jumps, so skipped minutes draw no false line', () => {
    const trace = createTrace(10);
    trace.add({ time: 1, front: 0.1, rear: 0.6 });
    trace.add({ time: 61, front: 0.1, rear: 0.6 });
    expect(trace.points()).toHaveLength(1);
  });

  it('finds the point nearest to a moment', () => {
    const trace = createTrace(10);
    for (const time of [1, 1.5, 2]) trace.add({ time, front: time, rear: 0 });
    expect(nearestPoint(trace.points(), 1.6)?.front).toBe(1.5);
    expect(nearestPoint([], 1)).toBeNull();
  });
});
