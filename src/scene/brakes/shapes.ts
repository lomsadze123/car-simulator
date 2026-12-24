import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Shape, type BufferGeometry } from 'three';
import { merge } from '../body/geometry';
import { around, turned } from '../chassis/shapes';
import { CALIPER_DEPTH, fingersAt, PISTON_AT, type Axle } from './layout';

/** Hub in the middle, two rings outside with thin walls between them. Air blows through there. */
export function ventedDisc(radius: number, half: number): BufferGeometry {
  const space = 0.004;
  const inner = 0.086;
  const wall = new BoxGeometry(radius - inner - 0.003, 0.0028, 2 * space).translate(
    (radius + inner) / 2,
    0,
    0,
  );
  return merge([
    turned([
      [0.03, 0.03],
      [0.075, 0.03],
      [0.08, half],
      [radius, half],
      [radius, space],
      [inner, space],
      [inner, -space],
      [radius, -space],
      [radius, -half],
      [0.072, -half],
      [0.068, 0.022],
      [0.03, 0.022],
    ]),
    ...around(wall, 36),
  ]);
}

export const solidDisc = (radius: number, half: number): BufferGeometry =>
  turned([
    [0.03, 0.022],
    [0.075, 0.022],
    [0.08, half],
    [radius, half],
    [radius, -half],
    [0.072, -half],
    [0.068, 0.014],
    [0.03, 0.014],
  ]);

/** Piece of a flat ring that faces along z, from one height to another. */
function sector(inner: number, outer: number, half: number, from: number, to: number) {
  const bevel = Math.min(0.0012, (to - from) / 4);
  const shape = new Shape();
  shape.absarc(0, 0, outer, -half, half, false);
  shape.absarc(0, 0, inner, half, -half, true);
  return new ExtrudeGeometry(shape, {
    depth: to - from - 2 * bevel,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 16,
  }).translate(0, 0, from + bevel);
}

/** One pad of thickness 1 that stands on z = 0. Scale it to the real thickness. */
export const padShape = (disc: number) => sector(disc - 0.05, disc - 0.002, 0.36, 0, 1);
export const plateShape = (disc: number, thickness: number) =>
  sector(disc - 0.054, disc + 0.002, 0.4, 0, thickness);

const tube = (radius: number, from: number, to: number) =>
  new CylinderGeometry(radius, radius, to - from, 32)
    .rotateX(Math.PI / 2)
    .translate(PISTON_AT, 0, (from + to) / 2);

/** Slides as one piece: the cylinder inside, two arms over the disc, two fingers outside. */
export function caliperBody(axle: Axle): BufferGeometry {
  const { disc } = axle;
  const fingers = fingersAt(axle);
  const back = -CALIPER_DEPTH;
  // The piston shows in this space.
  const front = -fingers - 0.021;
  const top = disc + 0.018;
  return merge([
    tube(0.034, back, front),
    ...[-0.165, 0.165].map((turn) =>
      sector(PISTON_AT + 0.005, top, 0.05, back + 0.012, front).rotateZ(turn),
    ),
    // Two arms over the disc, with the window through which a mechanic looks at the pads
    ...[-0.165, 0.165].map((turn) =>
      sector(disc + 0.007, top, 0.05, front - 0.002, fingers + 0.002).rotateZ(turn),
    ),
    ...[-0.13, 0.13].map((turn) =>
      sector(disc - 0.05, top, 0.07, fingers, fingers + 0.011).rotateZ(turn),
    ),
  ]);
}

/** Its front end is at z = 0. */
export const pistonShape = () => tube(0.027, -0.042, 0);
