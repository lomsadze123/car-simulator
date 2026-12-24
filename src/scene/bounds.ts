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
  // From below, between the front left wheel and the radiator.
  'cvt-hoses': [0.42, -0.4, -0.8],
  tailgate: [-0.8, 0.3, 0.5],
  // From the front right corner: clutch plate, pulley, and the window in the case.
  'ac-compressor': [0.62, 0.42, 0.66],
  condenser: [0.8, 0.35, 0.45],
  'ac-lines': [0.55, 0.5, 0.6],
  'main-cables': [0.8, 0.55, -0.1],
  'engine-fuses': [0.45, 0.85, -0.1],
  'engine-computer': [0.35, 0.75, 0.55],
  'fuel-pump': [0.45, 0.4, 0.75],
  'steering-rack': [-0.45, 0.62, -0.5],
  'steering-column': [-0.35, 0.3, 0.75],
  // The floor of the cabin is not in the way from the front.
  'front-suspension': [0.75, 0.42, 0.55],
  'rear-suspension': [-0.7, 0.4, 0.6],
  'stabilizer-bars': [0.45, 0.62, 0.5],
  // From below, like a mechanic who looks for rust.
  'cross-member': [0.4, -0.75, -0.45],
  'wheel-hubs': [-0.5, 0.5, 0.6],
  // From the inner side, along the disc: that shows piston, pads and parking lever.
  'front-brakes': [-0.55, 0.62, 0.56],
  'rear-brakes': [0.62, 0.55, 0.56],
  'brake-booster': [0.7, 0.75, -0.25],
  'brake-lines': [0.72, 0.62, 0.62],
};

/** With a solid body, bumper and wheels hide the lower parts of the engine bay. */
const SOLID_SIDE: Partial<Record<PartId, Vec3>> = {
  'engine-block': [0.3, 0.9, 0.3],
  'timing-cover': [0.22, 0.95, 0.16],
  'drive-belt': [0.22, 0.95, 0.16],
  'water-pump': [0.22, 0.95, 0.16],
  alternator: [0.22, 0.95, 0.1],
  'cooling-fan': [-0.08, 0.98, 0.05],
  'cvt-hoses': [0.35, -0.9, -0.12],
};

const CABIN_SPOTS: Partial<Record<PartId, Vec3>> = {
  // From the eyes of the driver, through the steering wheel.
  'instrument-cluster': [-0.08, 1.1, -0.36],
  'steering-wheel': [-0.35, 1.24, -0.3],
  shifter: [-0.42, 1.2, -0.06],
  'parking-brake': [-0.32, 1.16, -0.1],
  pedals: [0.31, 0.7, -0.31],
  // Between the front seats, through the dashboard.
  'climate-box': [-0.22, 1.0, 0.06],
  blower: [0.05, 0.98, 0.3],
  'cabin-filter': [0.12, 0.95, 0.02],
  'cabin-fuses': [0.2, 0.95, -0.4],
  // From the dashboard, looking back.
  seats: [0.7, 1.32, 0],
};

/** Parts that need the whole car in the picture, but from another side than usual. */
const WHOLE_CAR: Partial<Record<PartId, Vec3>> = {
  // The wheel faults are at the front left wheel.
  wheels: [4, 1.3, -3.6],
  // Both headlights at once, the left one nearer.
  lights: [5.1, 1.2, -0.75],
};

/** The same at the left and the right wheel, so one of them is enough. */
const ONE_WHEEL: readonly PartId[] = ['front-brakes', 'rear-brakes', 'wheel-hubs'];

/** Camera position and target that frame one part, seen from its best side. */
export function framePart(id: PartId, mode: Mode = 'solid'): { camera: Vec3; target: Vec3 } {
  const view = getView(getPart(id).view);
  const boxes = PART_SPACE[id];
  // Body panels and wheels are framed by their view.
  if (!boxes) return { camera: WHOLE_CAR[id] ?? view.camera, target: view.target };
  const bounds = boundsOf(ONE_WHEEL.includes(id) ? boxes.slice(0, 1) : boxes);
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
  const direction = (mode === 'solid' && SOLID_SIDE[id]) || (BEST_SIDE[id] ?? toView);
  const length = Math.hypot(...direction);
  const at = (i: 0 | 1 | 2) => center[i] + ((direction[i] ?? 0) / length) * distance;
  return { camera: [at(0), at(1), at(2)], target: center };
}
