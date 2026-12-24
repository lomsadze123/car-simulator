export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

/** Moves towards a target, covering about 63% of the distance in `tau` seconds. */
export const approach = (value: number, target: number, tau: number, dt: number) =>
  value + (target - value) * (1 - Math.exp(-dt / tau));

/** Reads a curve given as [x, y] points in rising x order. Flat outside its ends. */
export function curve(points: readonly (readonly [number, number])[], x: number): number {
  let previous = points[0];
  if (!previous) return 0;
  if (x <= previous[0]) return previous[1];
  for (const point of points) {
    if (x <= point[0]) {
      const t = (x - previous[0]) / (point[0] - previous[0] || 1);
      return lerp(previous[1], point[1], t);
    }
    previous = point;
  }
  return previous[1];
}
