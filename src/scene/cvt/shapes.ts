import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Path,
  Shape,
  Vector2,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { beltLoop } from '../engine/loop';
import { SHAFT_RADIUS, SHEAVE_RADIUS, SLOPE } from './layout';

/** All shapes turn around their z axis, like the shafts of the CVT. */
type Profile = readonly (readonly [radius: number, z: number])[];

const TURN = 2 * Math.PI;

const extrude = (shape: Shape, width: number) =>
  new ExtrudeGeometry(shape, { bevelEnabled: false, curveSegments: 40, depth: width }).translate(
    0,
    0,
    -width / 2,
  );

const circle = (r: number, x = 0, y = 0) => new Path().absarc(x, y, r, 0, TURN, true) as Path;

/** Closed outline, turned around z. */
export function turned(profile: Profile, segments = 56): BufferGeometry {
  const points = [...profile, ...profile.slice(0, 1)].map(([r, z]) => new Vector2(r, z));
  return new LatheGeometry(points, segments).rotateX(Math.PI / 2);
}

function merge(parts: BufferGeometry[]): BufferGeometry {
  return mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)));
}

const copiesAround = (part: BufferGeometry, count: number) =>
  Array.from({ length: count }, (_, i) =>
    part.clone().applyMatrix4(new Matrix4().makeRotationZ((i / count) * TURN)),
  );

/** Tooth outline around a circle, with a tooth at angle 0. `depth` is negative for a ring gear. */
function toothed(pitch: number, teeth: number, depth: number): Vector2[] {
  const corners = [
    [-0.29, -1],
    [-0.13, 1],
    [0.13, 1],
    [0.29, -1],
  ] as const;
  return Array.from({ length: teeth }, (_, i) =>
    corners.map(([shift, side]) => {
      const a = ((i + shift) / teeth) * TURN;
      const r = pitch + side * depth;
      return new Vector2(r * Math.cos(a), r * Math.sin(a));
    }),
  ).flat();
}

const toothDepth = (pitch: number, teeth: number) => (pitch / teeth) * 1.8;

export function gear(pitch: number, teeth: number, width: number, bore: number, holes = 0) {
  const shape = new Shape(toothed(pitch, teeth, toothDepth(pitch, teeth)));
  if (bore > 0) shape.holes.push(circle(bore));
  const middle = (pitch + bore) / 2;
  for (let i = 0; i < holes; i++) {
    const a = (i / holes) * TURN;
    shape.holes.push(circle((pitch - bore) * 0.27, middle * Math.cos(a), middle * Math.sin(a)));
  }
  return extrude(shape, width);
}

export function ringGear(pitch: number, teeth: number, width: number, outside: number) {
  const shape = new Shape().absarc(0, 0, outside, 0, TURN, false) as Shape;
  shape.holes.push(new Path(toothed(pitch, teeth, -toothDepth(pitch, teeth)).reverse()));
  return extrude(shape, width);
}

/** Gear that gets narrower along z, for the differential. */
export function bevelGear(pitch: number, teeth: number, width: number): BufferGeometry {
  const geometry = gear(pitch, teeth, width, 0);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const scale = 1 - 0.4 * (position.getZ(i) / width + 0.5);
    position.setXY(i, position.getX(i) * scale, position.getY(i) * scale);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Flat ring. Lugs stick out on the outer or the inner edge, so that you can see it turn. */
export function disc(inner: number, outer: number, width: number, lugs: 'outside' | 'inside') {
  const shape = new Shape(
    lugs === 'outside'
      ? toothed(outer, 12, 0.0018)
      : new Shape().absarc(0, 0, outer, 0, TURN).getPoints(48),
  );
  shape.holes.push(
    lugs === 'inside' ? new Path(toothed(inner, 12, -0.0018).reverse()) : circle(inner),
  );
  return extrude(shape, width);
}

/** One half of a pulley. The belt runs on the cone at z = radius × slope. */
export function sheave(): BufferGeometry {
  const rim = SHEAVE_RADIUS * SLOPE;
  const body = turned([
    [SHAFT_RADIUS, SHAFT_RADIUS * SLOPE],
    [SHEAVE_RADIUS, rim],
    [SHEAVE_RADIUS, rim + 0.005],
    [0.066, rim + 0.005],
    [0.03, rim + 0.001],
    [0.03, rim + 0.009],
    [SHAFT_RADIUS, rim + 0.009],
  ]);
  // Ribs on the back show that it turns.
  const rib = new BoxGeometry(0.04, 0.0045, 0.006).translate(0.05, 0, rim + 0.0045);
  return merge([body, ...copiesAround(rib, 8)]);
}

/** Shaft with flat keys along it, so that you can see it turn. */
export function shaft(radius: number, from: number, to: number): BufferGeometry {
  const length = Math.abs(to - from);
  const middle = (from + to) / 2;
  const core = new CylinderGeometry(radius, radius, length, 28).rotateX(Math.PI / 2);
  const key = new BoxGeometry(radius * 0.35, radius * 0.4, length * 0.96).translate(radius, 0, 0);
  return merge([core, ...copiesAround(key, 4)]).translate(0, 0, middle);
}

/**
 * One plate of the steel belt. Local x is the direction of travel and -y points away from the
 * pulley. The slots at both sides hold the rings.
 */
export function beltPlate(thickness: number): BufferGeometry {
  const half: [number, number][] = [
    [0.01225, -0.009],
    [0.014, 0],
    [0.004, 0],
    [0.004, 0.0022],
    [0.0125, 0.0022],
    [0.009, 0.0045],
  ];
  const other = half.map(([w, h]): [number, number] => [-w, h]).reverse();
  const shape = new Shape([...half, ...other].map(([w, h]) => new Vector2(w, h)));
  return extrude(shape, thickness).applyMatrix4(
    new Matrix4().set(0, 0, 1, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1),
  );
}

/** Half of the doughnut in the converter. `side` 1 bulges towards the engine. */
const TORUS = { middle: 0.088, radius: 0.034, depth: 0.027 } as const;

const halfOval = (scale: number, side: 1 | -1, steps = 20): [number, number][] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps) * Math.PI;
    return [
      TORUS.middle + TORUS.radius * scale * Math.cos(a),
      side * (0.0015 + TORUS.depth * scale * Math.sin(a)),
    ];
  });

/** Bowl with blades. Fluid circles through it and through the one opposite. */
export function bladedBowl(side: 1 | -1, blades: number): BufferGeometry {
  const shell = turned([...halfOval(1, side), ...halfOval(0.93, side).reverse()]);
  const outline = [...halfOval(0.93, side), ...halfOval(0.38, side).reverse()];
  const blade = extrude(new Shape(outline.map(([r, z]) => new Vector2(r, z))), 0.0016)
    .rotateX(Math.PI / 2)
    .applyMatrix4(new Matrix4().makeRotationZ(0.02));
  return merge([shell, ...copiesAround(blade, blades)]);
}

/** Housing of the converter on the engine side, and the hub at the back. */
export function converterCover(): BufferGeometry {
  return merge([
    turned([
      [0, 0.043],
      [0.02, 0.043],
      [0.024, 0.039],
      [0.124, 0.036],
      [0.129, 0.031],
      [0.129, -0.002],
      [0.122, -0.002],
      [0.126, 0.0],
      [0.126, 0.03],
      [0.122, 0.033],
      [0, 0.036],
    ]),
    turned([
      [0.024, -0.014],
      [0.056, -0.006],
      [0.056, -0.009],
      [0.026, -0.018],
      [0.026, -0.036],
      [0.021, -0.036],
    ]),
    ...copiesAround(new BoxGeometry(0.018, 0.018, 0.005).translate(0.108, 0, 0.0385), 6),
  ]);
}

/** Small wheel with slanted blades in the middle of the converter. */
export function stator(): BufferGeometry {
  const ring = (inner: number, outer: number) =>
    turned([
      [inner, -0.008],
      [outer, -0.008],
      [outer, 0.008],
      [inner, 0.008],
    ]);
  const blade = new BoxGeometry(0.018, 0.0022, 0.018).rotateX(0.7).translate(0.043, 0, 0);
  return merge([ring(0.02, 0.035), ring(0.051, 0.053), ...copiesAround(blade, 12)]);
}

/** Flat plate with the outline of the CVT case. */
export function casePlate(
  loop: ReturnType<typeof beltLoop>,
  thickness: number,
  holes: readonly { x: number; y: number; r: number }[],
): BufferGeometry {
  const points = Array.from({ length: 120 }, (_, i) => {
    const p = loop.at((i / 120) * loop.length);
    return new Vector2(p.x, p.y);
  });
  const shape = new Shape(points);
  for (const { x, y, r } of holes) shape.holes.push(circle(r, x, y));
  return extrude(shape, thickness);
}

/** Inner joint of a drive shaft: three rollers slide in a cup with three lobes. */
export function jointCup(radius: number, width: number): BufferGeometry {
  const points = Array.from({ length: 72 }, (_, i) => {
    const a = (i / 72) * TURN;
    const r = radius * (0.88 + 0.12 * Math.cos(3 * a));
    return new Vector2(r * Math.cos(a), r * Math.sin(a));
  });
  return extrude(new Shape(points), width);
}

/** Rubber boot: folds that get smaller from the joint at z = 0 to the shaft at z = length. */
export function boot(large: number, small: number, length: number): BufferGeometry {
  const folds = 5;
  const outside = Array.from({ length: folds * 2 + 1 }, (_, i): [number, number] => {
    const t = i / (folds * 2);
    const r = large + (small - large) * t;
    return [i % 2 ? r * 0.8 : r, t * length];
  });
  return turned([...outside, [small * 0.7, length], [small * 0.7, 0]]);
}
