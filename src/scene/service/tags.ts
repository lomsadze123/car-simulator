import type { PartId } from '../../data/parts';
import type { Vec3 } from '../../data/views';
import { boundsOf } from '../bounds';
import { FRONT_AXLE, HALF_TRACK, WHEEL_RADIUS } from '../chassis/layout';
import { PART_SPACE } from '../space';

/** There are four of these. The tag hangs on the front right one, which the first view shows. */
const AT_A_WHEEL: Partial<Record<PartId, Vec3>> = {
  wheels: [FRONT_AXLE, WHEEL_RADIUS * 1.75, HALF_TRACK],
  'front-brakes': [FRONT_AXLE, WHEEL_RADIUS, HALF_TRACK],
};

/** The point on a part where its service tag hangs. */
export function anchorOf(part: PartId): Vec3 | null {
  const boxes = PART_SPACE[part];
  return AT_A_WHEEL[part] ?? (boxes ? boundsOf(boxes).center : null);
}

/**
 * Stacks tags in a column. Each one gets as close as possible to the height it wants, without
 * covering another. Returns the top edges, in pixels.
 */
export function spread(
  wanted: readonly number[],
  sizes: readonly number[],
  gap: number,
  min: number,
  max: number,
): number[] {
  const order = wanted.map((_, i) => i).sort((a, b) => (wanted[a] ?? 0) - (wanted[b] ?? 0));
  const tops: number[] = wanted.map(() => 0);
  let free = min;
  for (const i of order) {
    const size = sizes[i] ?? 0;
    tops[i] = Math.max((wanted[i] ?? 0) - size / 2, free);
    free = tops[i] + size + gap;
  }
  let limit = max;
  for (const i of order.reverse()) {
    tops[i] = Math.min(tops[i] ?? 0, limit - (sizes[i] ?? 0));
    limit = tops[i] - gap;
  }
  return tops;
}
