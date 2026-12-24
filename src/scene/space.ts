import type { Vec3 } from '../data/views';
import type { PartId } from '../data/parts';

/** A box in car coordinates. */
export interface Box {
  min: Vec3;
  max: Vec3;
}

const space = (min: Vec3, max: Vec3): readonly Box[] => [{ min, max }];

/**
 * The space each part takes, so the camera knows where to look. Never drawn. Body panels are
 * missing on purpose: the outside view shows them.
 */
export const PART_SPACE: Partial<Record<PartId, readonly Box[]>> = {
  'engine-block': space([1.41, 0.345, 0.005], [1.63, 0.637, 0.415]),
  'cylinder-head': space([1.43, 0.637, 0.005], [1.61, 0.8, 0.415]),
  pistons: space([1.45, 0.38, 0.02], [1.59, 0.637, 0.4]),
  crankshaft: space([1.44, 0.34, 0], [1.6, 0.5, 0.45]),
  camshafts: space([1.42, 0.71, 0.02], [1.62, 0.81, 0.47]),
  valves: space([1.45, 0.64, 0.04], [1.59, 0.75, 0.38]),
  'timing-chain': space([1.42, 0.395, 0.425], [1.62, 0.81, 0.443]),
  'timing-cover': space([1.4, 0.33, 0.418], [1.64, 0.82, 0.48]),
  'drive-belt': space([1.45, 0.34, 0.49], [1.79, 0.68, 0.52]),
  'oil-pan': space([1.41, 0.295, 0.005], [1.63, 0.345, 0.415]),
  'ignition-coils': space([1.5, 0.66, 0.05], [1.54, 0.87, 0.37]),
  'intake-manifold': space([1.6, 0.65, 0], [1.85, 0.75, 0.42]),
  'fuel-injectors': space([1.61, 0.7, 0.03], [1.67, 0.79, 0.39]),
  'throttle-body': space([1.75, 0.65, -0.075], [1.85, 0.75, -0.005]),
  'air-cleaner': space([1.6, 0.68, -0.57], [1.88, 0.91, -0.08]),
  'engine-mounts': [
    ...space([1.43, 0.69, 0.47], [1.57, 0.83, 0.68]),
    ...space([1.38, 0.66, -0.64], [1.52, 0.81, -0.4]),
    ...space([1.05, 0.39, -0.06], [1.24, 0.49, 0.02]),
  ],
  'exhaust-manifold': space([1.17, 0.54, 0.05], [1.44, 0.71, 0.37]),
  catalyst: space([1.15, 0.36, 0.145], [1.26, 0.55, 0.255]),
  'o2-upstream': space([1.1, 0.54, 0.18], [1.18, 0.6, 0.22]),
  'o2-downstream': space([1.09, 0.33, 0.18], [1.17, 0.39, 0.22]),
  radiator: space([1.99, 0.35, -0.36], [2.05, 0.77, 0.36]),
  'cooling-fan': space([1.94, 0.38, -0.325], [1.985, 0.74, 0.33]),
  thermostat: space([1.59, 0.62, -0.075], [1.66, 0.69, -0.005]),
  'water-pump': space([1.565, 0.56, 0.48], [1.675, 0.67, 0.52]),
  alternator: space([1.69, 0.5, 0.34], [1.82, 0.63, 0.52]),
  starter: space([1.635, 0.445, 0], [1.705, 0.545, 0.17]),

  'cvt-case': space([1.22, 0.243, -0.42], [1.672, 0.633, -0.005]),
  'torque-converter': space([1.39, 0.29, -0.155], [1.65, 0.55, -0.007]),
  planetary: space([1.435, 0.335, -0.175], [1.605, 0.505, -0.1]),
  'cvt-pulleys': space([1.303, 0.337, -0.385], [1.603, 0.608, -0.17]),
  'valve-body': space([1.4, 0.286, -0.385], [1.585, 0.325, -0.195]),
  'cvt-hoses': space([1.6, 0.32, -0.275], [1.745, 0.68, -0.05]),
  'range-switch': space([1.33, 0.622, -0.225], [1.44, 0.69, -0.11]),
  differential: space([1.245, 0.265, -0.245], [1.425, 0.555, -0.115]),
  'drive-shafts': space([1.29, 0.31, -0.7], [1.38, 0.4, 0.7]),

  'ac-compressor': space([1.665, 0.345, 0.32], [1.775, 0.455, 0.53]),
  condenser: space([2.055, 0.365, -0.36], [2.09, 0.755, 0.36]),
  'ac-lines': space([1.01, 0.43, 0.18], [2.075, 0.895, 0.485]),
  'climate-box': space([0.69, 0.52, -0.15], [0.95, 0.9, 0.17]),
  blower: space([0.76, 0.56, 0.3], [0.96, 0.77, 0.52]),
  'cabin-filter': space([0.745, 0.57, 0.208], [0.925, 0.79, 0.242]),
  'fuel-pump': space([-0.52, 0.3, 0.13], [-0.38, 0.5, 0.27]),
  'main-cables': space([1.26, 0.45, -0.52], [1.76, 0.99, 0.37]),
  'engine-fuses': space([1.4, 0.785, -0.255], [1.56, 0.925, -0.09]),
  'cabin-fuses': space([0.8, 0.56, -0.74], [0.87, 0.73, -0.59]),
  'engine-computer': space([1.41, 0.8, -0.59], [1.59, 0.94, -0.55]),

  battery: space([1.39, 0.806, -0.54], [1.59, 0.985, -0.28]),
  'fuel-tank': space([-0.87, 0.28, -0.55], [-0.25, 0.49, 0.55]),
  'exhaust-pipe': space([-2.03, 0.2, -0.07], [1.22, 0.44, 0.6]),
  // Left wheel first: the camera goes there.
  'front-brakes': [
    ...space([1.185, 0.195, -0.74], [1.485, 0.51, -0.6]),
    ...space([1.185, 0.195, 0.6], [1.485, 0.51, 0.74]),
  ],
  'rear-brakes': [
    ...space([-1.49, 0.19, -0.74], [-1.165, 0.5, -0.59]),
    ...space([-1.49, 0.19, 0.59], [-1.165, 0.5, 0.74]),
  ],
  'brake-booster': space([1.015, 0.685, -0.495], [1.275, 0.915, -0.26]),
  'brake-lines': space([-1.27, 0.32, -0.63], [1.27, 0.81, 0.63]),
  // Left wheel first, like the brakes.
  'wheel-hubs': [
    ...space([1.19, 0.25, -0.72], [1.41, 0.44, -0.6]),
    ...space([1.19, 0.25, 0.6], [1.41, 0.44, 0.72]),
    ...space([-1.42, 0.25, -0.72], [-1.26, 0.47, -0.6]),
    ...space([-1.42, 0.25, 0.6], [-1.26, 0.47, 0.72]),
  ],
  'front-suspension': space([1.04, 0.21, -0.68], [1.38, 0.93, 0.68]),
  'rear-suspension': space([-1.49, 0.24, -0.63], [-0.9, 0.73, 0.63]),
  'stabilizer-bars': space([0.95, 0.31, -0.6], [1.29, 0.62, 0.6]),
  'cross-member': space([0.96, 0.23, -0.52], [1.49, 0.58, 0.52]),
  'steering-rack': space([1.03, 0.34, -0.66], [1.22, 0.4, 0.66]),
  'steering-column': space([0.5, 0.35, -0.41], [1.06, 0.92, -0.18]),

  'instrument-cluster': space([0.58, 0.92, -0.53], [0.64, 1.05, -0.19]),
  'steering-wheel': space([0.38, 0.74, -0.55], [0.58, 1.1, -0.17]),
  shifter: space([0.26, 0.6, -0.07], [0.46, 0.8, 0.07]),
  'parking-brake': space([-0.02, 0.62, -0.08], [0.22, 0.74, -0.03]),
  pedals: space([0.72, 0.45, -0.46], [0.9, 0.72, -0.2]),
  seats: space([-1.45, 0.45, -0.66], [0.26, 1.38, 0.66]),

  tailgate: space([-2.06, 0.64, -0.7], [-1.62, 1.54, 0.7]),
};
