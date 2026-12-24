import {
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import type { Vec3 } from '../../data/views';
import { bar, merge } from '../body/geometry';
import { TIRE_WIDTH, WHEEL_RADIUS } from './layout';

const TURN = 2 * Math.PI;
const UP = new Vector3(0, 1, 0);

/** Moves a shape that stands on the origin along y so that it runs from one point to another. */
function between(geometry: BufferGeometry, from: Vec3, to: Vec3): BufferGeometry {
  const start = new Vector3(...from);
  const direction = new Vector3(...to).sub(start).normalize();
  const turn = new Quaternion().setFromUnitVectors(UP, direction);
  return geometry.applyMatrix4(new Matrix4().compose(start, turn, new Vector3(1, 1, 1)));
}
const distance = (a: Vec3, b: Vec3) => new Vector3(...a).distanceTo(new Vector3(...b));

/** Round rod. The second radius makes it a cone. */
export function rod(from: Vec3, to: Vec3, radius: number, endRadius = radius): BufferGeometry {
  const length = distance(from, to);
  const shape = new CylinderGeometry(endRadius, radius, length, 20).translate(0, length / 2, 0);
  return between(shape, from, to);
}

export function coil(from: Vec3, to: Vec3, radius: number, wire: number, turns: number) {
  const length = distance(from, to);
  const steps = turns * 14;
  const points = Array.from({ length: steps + 1 }, (_, i): Vec3 => {
    const a = (i / steps) * turns * TURN;
    return [radius * Math.cos(a), (i / steps) * length, radius * Math.sin(a)];
  });
  return between(bar(points, wire, false, steps * 2), from, to);
}

export const ball = (at: Vec3, radius: number) =>
  new SphereGeometry(radius, 18, 12).translate(...at);

/** Flat plate through some points seen from above, with rounded edges. */
export function plate(
  points: readonly (readonly [x: number, z: number])[],
  y: number,
  thickness: number,
) {
  const shape = new Shape(points.map(([x, z]) => new Vector2(x, -z)));
  return new ExtrudeGeometry(shape, {
    depth: thickness,
    bevelSize: 0.012,
    bevelThickness: 0.006,
    bevelSegments: 3,
  })
    .rotateX(-Math.PI / 2)
    .translate(0, y, 0);
}

/** Closed outline (radius, z), turned around the wheel axis. */
const turned = (profile: readonly (readonly [number, number])[], segments = 72) =>
  new LatheGeometry(
    [...profile, ...profile.slice(0, 1)].map(([r, z]) => new Vector2(r, z)),
    segments,
  ).rotateX(Math.PI / 2);

const RIM = 0.226;

/** Tire with four grooves. */
export function tire(): BufferGeometry {
  const half = TIRE_WIDTH / 2;
  const r = WHEEL_RADIUS;
  const profile: [number, number][] = [
    [RIM - 0.004, -half + 0.022],
    [RIM + 0.012, -half + 0.008],
    [RIM + 0.05, -half],
    [r - 0.03, -half + 0.004],
    [r - 0.008, -half + 0.016],
  ];
  for (const z of [-0.055, -0.019, 0.019, 0.055]) {
    profile.push([r, z - 0.006], [r - 0.008, z - 0.005], [r - 0.008, z + 0.005], [r, z + 0.006]);
  }
  profile.push(
    [r - 0.008, half - 0.016],
    [r - 0.03, half - 0.004],
    [RIM + 0.05, half],
    [RIM + 0.012, half - 0.008],
    [RIM - 0.004, half - 0.022],
  );
  return turned(profile, 96);
}

const around = (part: BufferGeometry, count: number) =>
  Array.from({ length: count }, (_, i) =>
    part.clone().applyMatrix4(new Matrix4().makeRotationZ((i / count) * TURN)),
  );

/** Alloy wheel with five pairs of spokes. Its outer side faces +z. */
export function alloy(): BufferGeometry {
  const face = 0.078;
  const spoke = (side: 1 | -1) => {
    const [inner, outer] = [side * 0.019, side * 0.05];
    const shape = new Shape()
      .moveTo(0.04, inner - 0.017)
      .lineTo(0.219, outer - 0.0125)
      .lineTo(0.219, outer + 0.0125)
      .lineTo(0.04, inner + 0.017)
      .closePath() as Shape;
    const geometry = new ExtrudeGeometry(shape, {
      depth: 0.022,
      steps: 1,
      bevelSize: 0.003,
      bevelThickness: 0.004,
      bevelSegments: 2,
    });
    // The spokes lean outwards from the hub to the rim.
    const position = geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
      position.setZ(i, position.getZ(i) + face - 0.036 + 0.09 * position.getX(i));
    }
    geometry.computeVertexNormals();
    return geometry;
  };
  return merge([
    turned([
      [RIM, -0.09],
      [RIM - 0.008, -0.088],
      [RIM - 0.03, -0.05],
      [RIM - 0.03, 0.03],
      [RIM - 0.014, 0.07],
      [RIM - 0.004, 0.092],
      [RIM + 0.004, 0.094],
      [RIM + 0.004, 0.084],
      [RIM - 0.006, 0.066],
      [RIM - 0.022, 0.03],
      [RIM - 0.022, -0.05],
      [RIM, -0.08],
    ]),
    turned([
      [0.001, face - 0.05],
      [0.062, face - 0.05],
      [0.062, face - 0.012],
      [0.052, face - 0.006],
      [0.03, face - 0.006],
      [0.03, face + 0.002],
      [0.001, face + 0.004],
    ]),
    ...around(spoke(1), 5),
    ...around(spoke(-1), 5),
  ]);
}

export const lugNuts = () =>
  merge(
    around(
      new CylinderGeometry(0.008, 0.008, 0.02, 6).rotateX(Math.PI / 2).translate(0.044, 0, 0.075),
      5,
    ),
  );

/** Brake disc: hub in the middle, ring outside. */
export function brakeDisc(radius: number): BufferGeometry {
  return turned([
    [0.03, 0.02],
    [0.075, 0.02],
    [0.08, 0.006],
    [radius, 0.006],
    [radius, 0.001],
    [radius - 0.006, 0.001],
    [radius - 0.006, -0.005],
    [radius, -0.005],
    [radius, -0.01],
    [0.072, -0.01],
    [0.068, 0.013],
    [0.03, 0.013],
  ]);
}

/** Brake caliper: holds the pads and reaches over the edge of the disc. */
export function caliper(radius: number): BufferGeometry {
  const piece = (inner: number, outer: number, half: number, from: number, to: number) => {
    const shape = new Shape();
    shape.absarc(0, 0, outer, -half, half, false);
    shape.absarc(0, 0, inner, half, -half, true);
    return new ExtrudeGeometry(shape, {
      depth: to - from,
      bevelSize: 0.003,
      bevelThickness: 0.003,
      bevelSegments: 2,
      curveSegments: 16,
    }).translate(0, 0, from);
  };
  return merge([
    piece(radius - 0.055, radius + 0.014, 0.4, 0.01, 0.026),
    piece(radius - 0.055, radius + 0.014, 0.34, -0.055, -0.016),
    piece(radius + 0.004, radius + 0.014, 0.4, -0.02, 0.012),
  ]);
}
