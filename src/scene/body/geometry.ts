import { BufferAttribute, BufferGeometry, CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vec3 } from '../../data/views';

/** A surface that turns two numbers into a point. */
export type Surface = (a: number, b: number) => Vec3;

export const spread = (from: number, to: number, count: number) =>
  Array.from({ length: count + 1 }, (_, i) =>
    i === count ? to : from + ((to - from) * i) / count,
  );

const vector = (p: Vec3) => new Vector3(...p);
const tuple = (v: Vector3): Vec3 => [v.x, v.y, v.z];

/** Direction from the middle of the car. The car is long, so x counts less. */
const fromMiddle = (x: number, y: number, z: number) => new Vector3(x * 0.45, y - 0.75, z);

/** Points away from the middle of the car. */
const outward = (at: Vector3, normal: Vector3) =>
  normal.dot(fromMiddle(at.x, at.y, at.z)) < 0 ? normal.negate() : normal;

function normalOf(surface: Surface, a: number, b: number): Vector3 {
  const e = 1e-3;
  const along = vector(surface(a + e, b)).sub(vector(surface(a - e, b)));
  const up = vector(surface(a, b + e)).sub(vector(surface(a, b - e)));
  return outward(vector(surface(a, b)), along.cross(up).normalize());
}

/** The same surface, moved outwards by a distance. */
export const lifted =
  (surface: Surface, by: number): Surface =>
  (a, b) =>
    tuple(vector(surface(a, b)).addScaledVector(normalOf(surface, a, b), by));

/** Turns a whole sheet around if it faces the inside of the car. */
function faceOutwards(geometry: BufferGeometry) {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  let sum = 0;
  for (let i = 0; i < position.count; i++) {
    const away = fromMiddle(position.getX(i), position.getY(i), position.getZ(i));
    sum += away.x * normal.getX(i) + away.y * normal.getY(i) + away.z * normal.getZ(i);
  }
  if (sum >= 0) return;
  geometry.setIndex(Array.from(geometry.getIndex()?.array ?? []).reverse());
  geometry.computeVertexNormals();
}

/** Smooth sheet through a grid of points. Its front is the outside of the car. */
export function sheet(surface: Surface, as: readonly number[], bs: readonly number[]) {
  const geometry = new BufferGeometry();
  const points = as.flatMap((a) => bs.flatMap((b) => surface(a, b)));
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  const index: number[] = [];
  const row = bs.length;
  for (let i = 0; i + 1 < as.length; i++) {
    for (let j = 0; j + 1 < row; j++) {
      const p = i * row + j;
      index.push(p, p + row, p + 1, p + 1, p + row, p + row + 1);
    }
  }
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  faceOutwards(geometry);
  return geometry;
}

/** Edge of a sheet, once around. */
function border(as: readonly number[], bs: readonly number[]): [number, number][] {
  const [a0, a1, b0, b1] = [as[0], as.at(-1), bs[0], bs.at(-1)] as [number, number, number, number];
  return [
    ...as.map((a): [number, number] => [a, b0]),
    ...bs.map((b): [number, number] => [a1, b]),
    ...as.toReversed().map((a): [number, number] => [a, b1]),
    ...bs.toReversed().map((b): [number, number] => [a0, b]),
  ];
}

/** The back and the edges of a panel, so that an opened door has thickness. */
export function lining(
  surface: Surface,
  as: readonly number[],
  bs: readonly number[],
  depth: number,
): BufferGeometry {
  const inside = lifted(surface, -depth);
  const edge = border(as, bs);
  const rim = sheet(
    (i, t) => {
      const [a, b] = edge[Math.round(i)] as [number, number];
      return t === 0 ? surface(a, b) : inside(a, b);
    },
    edge.map((_, i) => i),
    [0, 1],
  );
  return merge([sheet(inside, as, bs), rim]);
}

export function merge(parts: readonly BufferGeometry[]): BufferGeometry {
  return mergeGeometries(
    parts.map((part) => {
      const flat = part.index ? part.toNonIndexed() : part.clone();
      flat.deleteAttribute('uv');
      return flat;
    }),
  );
}

/** Narrow band along a line on a surface, for seams and trim. */
export function trim(
  surface: Surface,
  line: readonly (readonly [number, number])[],
  width: number,
  lift = 0.0012,
): BufferGeometry {
  const at = (i: number) => line[Math.min(line.length - 1, Math.max(0, i))] as [number, number];
  const place = (i: number) => vector(surface(...at(i)));
  return sheet(
    (i, side) => {
      const normal = normalOf(surface, ...at(i));
      const along = place(i + 1).sub(place(i - 1));
      const across = along.cross(normal).normalize();
      return tuple(
        place(i)
          .addScaledVector(normal, lift)
          .addScaledVector(across, side * (width / 2)),
      );
    },
    line.map((_, i) => i),
    [-1, 1],
  );
}

/** Round bar through some points. */
export function bar(points: readonly Vec3[], radius: number, closed = false, segments = 0) {
  const path = new CatmullRomCurve3(points.map(vector), closed, 'centripetal');
  return new TubeGeometry(path, segments || points.length * 4, radius, 10, closed);
}

const mirrors = new WeakMap<BufferGeometry, BufferGeometry>();

/** The same shape on the left side of the car. */
export function mirrored(geometry: BufferGeometry): BufferGeometry {
  const known = mirrors.get(geometry);
  if (known) return known;
  const copy = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  for (const name of ['position', 'normal']) {
    const attribute = copy.getAttribute(name);
    for (let i = 0; i < attribute.count; i++) attribute.setZ(i, -attribute.getZ(i));
    // Mirroring turns every triangle inside out, so swap two of its corners.
    for (let i = 0; i < attribute.count; i += 3) {
      const [x, y, z] = [attribute.getX(i), attribute.getY(i), attribute.getZ(i)];
      attribute.setXYZ(i, attribute.getX(i + 1), attribute.getY(i + 1), attribute.getZ(i + 1));
      attribute.setXYZ(i + 1, x, y, z);
    }
  }
  mirrors.set(geometry, copy);
  return copy;
}
