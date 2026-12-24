import { explodeOffset, type Mode } from '../data/modes';
import { getPart, type PartId } from '../data/parts';
import { getView, type Vec3 } from '../data/views';
import { PART_SPACE, type Box } from './space';

export interface Bounds {
  center: Vec3;
  /** Half of the box diagonal. */
  radius: number;
  min: Vec3;
  max: Vec3;
}

/** Box around a list of boxes. */
export function boundsOf(boxes: readonly Box[]): Bounds {
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const box of boxes) {
    for (const i of [0, 1, 2] as const) {
      min[i] = Math.min(min[i], box.min[i]);
      max[i] = Math.max(max[i], box.max[i]);
    }
  }
  return {
    min,
    max,
    center: [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2],
    radius: Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2,
  };
}

/** The exhaust side of the engine faces the cabin, so it is seen from behind. */
const FROM_BEHIND: Vec3 = [-0.72, 0.5, 0.62];

/** Directions to look from, for parts that the usual camera does not show well. */
const BEST_SIDE: Partial<Record<PartId, Vec3>> = {
  'exhaust-manifold': FROM_BEHIND,
  catalyst: FROM_BEHIND,
  'o2-upstream': FROM_BEHIND,
  // Square to the cut, which runs through the middle of the converter.
  'torque-converter': [1, 0.14, -0.1],
  planetary: [0.5, 0.32, 0.8],
  'cvt-pulleys': [0.5, 0.22, -0.84],
  differential: [-0.45, 0.35, -0.8],
  tailgate: [-0.8, 0.3, 0.5],
  'steering-rack': [-0.45, 0.62, -0.5],
  suspension: [0.72, 0.42, 0.62],
  brakes: [0.72, 0.42, 0.62],
};

/** With a solid body, the bumper hides the lower parts of the engine bay from the front. */
const OVER_THE_BUMPER: Partial<Record<PartId, Vec3>> = {
  'engine-block': [0.3, 0.9, 0.3],
  'timing-cover': [0.22, 0.95, 0.16],
  'drive-belt': [0.22, 0.95, 0.16],
  'water-pump': [0.22, 0.95, 0.16],
  alternator: [0.22, 0.95, 0.1],
  'cooling-fan': [-0.35, 0.9, 0.2],
};

const CABIN_SPOTS: Partial<Record<PartId, Vec3>> = {
  // From the eyes of the driver, through the steering wheel.
  'instrument-cluster': [-0.08, 1.1, -0.36],
  'steering-wheel': [-0.35, 1.24, -0.3],
  shifter: [-0.42, 1.2, -0.06],
  pedals: [0.31, 0.7, -0.31],
  // From the dashboard, looking back.
  seats: [0.7, 1.32, 0],
};

/** Camera position and target that frame one part, seen from its best side. */
export function framePart(id: PartId, mode: Mode = 'solid'): { camera: Vec3; target: Vec3 } {
  const view = getView(getPart(id).view);
  const boxes = PART_SPACE[id];
  // Body panels are framed by their view.
  if (!boxes) return { camera: view.camera, target: view.target };
  const bounds = boundsOf(boxes);
  const { radius } = bounds;
  const moved = mode === 'explode' ? explodeOffset(id) : ([0, 0, 0] as const);
  const center: Vec3 = [
    bounds.center[0] + moved[0],
    bounds.center[1] + moved[1],
    bounds.center[2] + moved[2],
  ];
  if (view.id === 'cabin') {
    // Inside, seats and roof leave few free places to look from.
    return { camera: CABIN_SPOTS[id] ?? view.camera, target: center };
  }

  const toView = view.camera.map((value, i) => value - (view.target[i] ?? 0));
  const distance = Math.min(Math.max(radius * 3.4, 0.9), Math.hypot(...toView));
  const direction = (mode === 'solid' && OVER_THE_BUMPER[id]) || (BEST_SIDE[id] ?? toView);
  const length = Math.hypot(...direction);
  const at = (i: 0 | 1 | 2) => center[i] + ((direction[i] ?? 0) / length) * distance;
  return { camera: [at(0), at(1), at(2)], target: center };
}
