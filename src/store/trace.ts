export interface TracePoint {
  time: number;
  front: number;
  rear: number;
}

/** Rolling record of both oxygen sensors for the chart. */
export function createTrace(seconds: number) {
  let points: TracePoint[] = [];
  return {
    add(point: TracePoint) {
      const last = points.at(-1);
      if (last && Math.abs(point.time - last.time) > 1) points = [];
      points.push(point);
      while (points[0] && points[0].time < point.time - seconds) points.shift();
    },
    points: (): readonly TracePoint[] => points,
  };
}

export function nearestPoint(points: readonly TracePoint[], time: number): TracePoint | null {
  return points.reduce<TracePoint | null>(
    (best, point) =>
      !best || Math.abs(point.time - time) < Math.abs(best.time - time) ? point : best,
    null,
  );
}
