import {
  BufferGeometry,
  CatmullRomCurve3,
  Curve,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Shape,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import type { Vec3 } from '../../data/views';
import { CRANK_RADIUS, VALVE_MIDDLE, valveLift, type ValveKind } from '../../sim/kinematics';
import {
  BLOCK_Z,
  BORE_RADIUS,
  CAM_BASE,
  CRANK,
  CYLINDERS,
  cylinderZ,
  VALVE_LENGTH,
} from './layout';
import type { beltLoop } from './loop';

const flat = { bevelEnabled: false, curveSegments: 32 };

/** Extrudes a shape seen from above. Its points are (x, -z) and it rises from y = 0. */
const upwards = (shape: Shape, height: number) =>
  new ExtrudeGeometry(shape, { ...flat, depth: height }).rotateX(-Math.PI / 2);

function rectangle(x0: number, y0: number, x1: number, y1: number): Shape {
  return new Shape()
    .moveTo(x0, y0)
    .lineTo(x1, y0)
    .lineTo(x1, y1)
    .lineTo(x0, y1)
    .closePath() as Shape;
}

const circleHole = (x: number, y: number, r: number) =>
  new Path().absarc(x, y, r, 0, Math.PI * 2, true) as Path;

/** Upper half of the block: solid metal with four bores. */
export function cylinderBank(height: number): BufferGeometry {
  const shape = rectangle(CRANK.x - 0.075, -BLOCK_Z.to, CRANK.x + 0.075, -BLOCK_Z.from);
  for (const n of CYLINDERS) shape.holes.push(circleHole(CRANK.x, -cylinderZ(n), BORE_RADIUS));
  return upwards(shape, height);
}

/** Lower half: an open box around the crankshaft. */
export function crankcase(height: number): BufferGeometry {
  const shape = rectangle(CRANK.x - 0.11, -BLOCK_Z.to, CRANK.x + 0.11, -BLOCK_Z.from);
  shape.holes.push(rectangle(CRANK.x - 0.095, -BLOCK_Z.to + 0.01, CRANK.x + 0.095, -0.015));
  return upwards(shape, height);
}

/** Wall that carries one crankshaft bearing. */
export function bearingWall(topY: number, thickness: number): BufferGeometry {
  const shape = rectangle(CRANK.x - 0.095, CRANK.y - 0.035, CRANK.x + 0.095, topY);
  shape.holes.push(circleHole(CRANK.x, CRANK.y, 0.0265));
  return new ExtrudeGeometry(shape, { ...flat, depth: thickness }).translate(0, 0, -thickness / 2);
}

/** Arm of the crankshaft: holds the pin on one side and a counterweight on the other. */
export function crankWeb(thickness: number): BufferGeometry {
  const shape = new Shape();
  const weight = 0.067;
  shape.absarc(0, CRANK_RADIUS, 0.029, 0, Math.PI, false);
  shape.lineTo(-0.034, 0);
  shape.lineTo(-weight * Math.cos(0.25), -weight * Math.sin(0.25));
  shape.absarc(0, 0, weight, Math.PI + 0.25, 2 * Math.PI - 0.25, false);
  shape.lineTo(0.034, 0);
  shape.closePath();
  return new ExtrudeGeometry(shape, { ...flat, depth: thickness }).translate(0, 0, -thickness / 2);
}

/** Wheel with teeth or a smooth rim, and round holes so that you can see it turn. */
export function wheel(radius: number, width: number, teeth = 0, holes = 5): BufferGeometry {
  const shape = new Shape();
  if (teeth === 0) shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * Math.PI * 2;
    const r = i % 4 < 2 ? radius : radius - 0.0035;
    if (i === 0) shape.moveTo(r * Math.cos(a), r * Math.sin(a));
    else shape.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  for (let i = 0; i < holes; i++) {
    const a = (i / holes) * Math.PI * 2;
    shape.holes.push(
      circleHole(radius * 0.58 * Math.cos(a), radius * 0.58 * Math.sin(a), radius * 0.17),
    );
  }
  return new ExtrudeGeometry(shape, { ...flat, depth: width }).translate(0, 0, -width / 2);
}

/**
 * Camshaft lobe. Its outline comes from the valve movement itself, so lobe and valve always
 * touch. `peak` is where the tip points when the shaft is at rest, in radians.
 */
export function camLobe(kind: ValveKind, peak: number, width: number): BufferGeometry {
  const points: Vector2[] = [];
  for (let i = 0; i < 72; i++) {
    const away = (i / 72) * 2 * Math.PI - Math.PI;
    const lift = valveLift(kind, VALVE_MIDDLE[kind] + (away * 2 * 180) / Math.PI);
    const r = CAM_BASE + lift;
    points.push(new Vector2(r * Math.cos(peak + away), r * Math.sin(peak + away)));
  }
  return new ExtrudeGeometry(new Shape(points), { ...flat, depth: width }).translate(
    0,
    0,
    -width / 2,
  );
}

const lathe = (profile: readonly (readonly [r: number, y: number])[], segments = 32) =>
  new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    segments,
  );

/** Origin at the wrist pin. Three grooves hold the rings. */
export function piston(crown: number): BufferGeometry {
  const r = BORE_RADIUS - 0.0006;
  const groove = r - 0.0025;
  const profile: [number, number][] = [
    [0, -0.012],
    [r - 0.006, -0.012],
    [r - 0.006, -0.025],
  ];
  profile.push([r, -0.025]);
  for (const y of [0.01, 0.016, 0.022]) {
    profile.push([r, y], [groove, y], [groove, y + 0.0022], [r, y + 0.0022]);
  }
  profile.push([r, crown - 0.001], [r - 0.001, crown], [0, crown]);
  return lathe(profile, 48);
}

/** Valve with its cup-shaped tappet on top. Origin at the middle of the valve face. */
export function valve(headRadius: number): BufferGeometry {
  return lathe([
    [0, 0],
    [headRadius, 0],
    [headRadius, 0.002],
    [headRadius * 0.45, 0.009],
    [0.003, 0.018],
    [0.003, VALVE_LENGTH - 0.02],
    [0.0145, VALVE_LENGTH - 0.02],
    [0.0145, VALVE_LENGTH],
    [0, VALVE_LENGTH],
  ]);
}

class Helix extends Curve<Vector3> {
  constructor(
    private readonly radius: number,
    private readonly height: number,
    private readonly coils: number,
  ) {
    super();
  }
  override getPoint(t: number, target = new Vector3()): Vector3 {
    const a = t * this.coils * Math.PI * 2;
    return target.set(this.radius * Math.cos(a), t * this.height, this.radius * Math.sin(a));
  }
}

export const spring = (radius: number, height: number) =>
  new TubeGeometry(new Helix(radius, height, 5), 70, 0.0014, 6);

export const pipe = (points: readonly Vec3[], radius: number, segments = 40) =>
  new TubeGeometry(
    new CatmullRomCurve3(points.map((p) => new Vector3(...p))),
    segments,
    radius,
    18,
  );

/** Flat band that follows a loop. */
export function band(
  loop: ReturnType<typeof beltLoop>,
  thickness: number,
  width: number,
): BufferGeometry {
  const ring = (offset: number) =>
    Array.from({ length: 160 }, (_, i) => {
      const p = loop.at((i / 160) * loop.length);
      return new Vector2(p.x + offset * Math.sin(p.angle), p.y - offset * Math.cos(p.angle));
    });
  const shape = new Shape(ring(thickness));
  shape.holes.push(new Path(ring(0).reverse()));
  return new ExtrudeGeometry(shape, { ...flat, depth: width }).translate(0, 0, -width / 2);
}

export function timingCover(depth: number): BufferGeometry {
  const { x } = CRANK;
  const shape = new Shape();
  shape.moveTo(x - 0.085, 0.33);
  shape.lineTo(x + 0.085, 0.33);
  shape.lineTo(x + 0.1, 0.46);
  shape.lineTo(x + 0.112, 0.7);
  shape.lineTo(x + 0.108, 0.8);
  shape.quadraticCurveTo(x + 0.1, 0.82, x + 0.08, 0.82);
  shape.lineTo(x - 0.08, 0.82);
  shape.quadraticCurveTo(x - 0.1, 0.82, x - 0.108, 0.8);
  shape.lineTo(x - 0.112, 0.7);
  shape.lineTo(x - 0.1, 0.46);
  shape.closePath();
  return new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 2,
  });
}
