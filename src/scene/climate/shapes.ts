import {
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Shape,
  TorusGeometry,
  Vector2,
  type BufferGeometry,
} from 'three';
import { merge } from '../body/geometry';
import { box } from '../electric/shapes';
import { BLOWER, BOX, COMPRESSOR, CONDENSER } from './layout';

/** One spiral wall, like a rolled-up strip. Two of them inside each other make a scroll pump. */
export function spiral(turn: number, depth: number): BufferGeometry {
  const wall = 0.0032;
  const [start, end] = [0.4 * Math.PI, 4.6 * Math.PI];
  const side = (offset: number) =>
    Array.from({ length: 90 }, (_, i) => {
      const a = start + ((end - start) * i) / 89;
      const r = 0.0028 * a + offset;
      return new Vector2(r * Math.cos(a + turn), r * Math.sin(a + turn));
    });
  const shape = new Shape([...side(0), ...side(wall).reverse()]);
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
}

/** Case of the compressor with a window, so that you can see the spirals. Its axis is z. */
export function compressorCase(): BufferGeometry {
  const { from, to, radius } = COMPRESSOR;
  const middle = 0.39;
  const lying = (shape: BufferGeometry, z: number) => shape.rotateX(Math.PI / 2).translate(0, 0, z);
  const window = 0.8 * Math.PI;
  return merge([
    lying(
      new CylinderGeometry(
        radius,
        radius,
        middle - from,
        40,
        1,
        true,
        0.95 * Math.PI,
        2 * Math.PI - window,
      ),
      (from + middle) / 2,
    ),
    lying(new CylinderGeometry(radius, radius, to - middle, 40), (middle + to) / 2),
    lying(new CylinderGeometry(radius, radius, 0.004, 40), from),
  ]);
}

/** Clutch plate: a ring with three springs to its middle. */
export function clutchPlate(): BufferGeometry {
  const shape = new Shape().absarc(0, 0, 0.04, 0, 2 * Math.PI, false) as Shape;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 2 * Math.PI;
    const hole = new Path();
    hole.absarc(0, 0, 0.031, a + 0.25, a + 2 * (Math.PI / 3) - 0.25, false);
    hole.absarc(0, 0, 0.016, a + 2 * (Math.PI / 3) - 0.4, a + 0.4, true);
    hole.closePath();
    shape.holes.push(hole);
  }
  return new ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: false });
}

/** Flat tubes with thin fins between them. */
export function condenserCore(): BufferGeometry {
  const { at, size } = CONDENSER;
  const rows = 14;
  return merge([
    box([at[0], at[1], at[2]], [size[0] * 0.45, size[1], size[2] - 0.02]),
    ...Array.from({ length: rows }, (_, i) =>
      box(
        [at[0], at[1] - size[1] / 2 + ((i + 0.5) / rows) * size[1], at[2]],
        [size[0], 0.006, size[2] - 0.02],
      ),
    ),
    ...[-1, 1].map((side) =>
      box([at[0], at[1], at[2] + (side * size[2]) / 2], [size[0] + 0.006, size[1], 0.018]),
    ),
  ]);
}

/** A coil: folded pipe between thin sheets. The air passes along z. */
export function coilBlock(at: readonly number[], size: readonly number[], sheets: number) {
  const [x = 0, y = 0, z = 0] = at;
  const [w = 0, h = 0, d = 0] = size;
  return merge([
    ...Array.from({ length: sheets }, (_, i) =>
      box([x - w / 2 + ((i + 0.5) / sheets) * w, y, z], [0.0025, h, d]),
    ),
    ...[-0.4, -0.13, 0.13, 0.4].map((k) => box([x, y + k * h, z], [w, 0.009, d * 0.55])),
  ]);
}

/** The box behind the dashboard, open towards the seats like a drawing that is cut open. */
export function climateBox(): BufferGeometry {
  const { min, max } = BOX;
  const wall = 0.006;
  const [w, h, d] = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  const [x, y, z] = [min[0] + w / 2, min[1] + h / 2, min[2] + d / 2];
  return merge([
    box([max[0], y, z], [wall, h, d]),
    box([x, min[1], z], [w, wall, d]),
    box([x, max[1], z], [w, wall, d]),
    box([x, y, min[2]], [w, h, wall]),
    // Above and below the opening for the air from the fan.
    box([x, 0.835, max[2]], [w, 0.05, wall]),
    box([x, 0.545, max[2]], [w, 0.03, wall]),
    // Wall under the hinge, next to the heater: the air must pass the door.
    box([x, 0.54, BOX.heater[2]], [w, 0.02, 0.04]),
  ]);
}

/** Drum with many blades around its edge. Its axis is y. */
export function blowerWheel(): BufferGeometry {
  const { wheel, height } = BLOWER;
  const blades = Array.from({ length: 28 }, (_, i) =>
    box([0, 0, 0], [0.013, height, 0.002])
      .rotateY(0.6)
      .translate(wheel - 0.007, 0, 0)
      .rotateY((i / 28) * 2 * Math.PI),
  );
  const ring = (y: number) =>
    new TorusGeometry(wheel - 0.006, 0.003, 8, 40).rotateX(Math.PI / 2).translate(0, y, 0);
  const floor = new CylinderGeometry(wheel - 0.004, wheel - 0.004, 0.004, 36).translate(
    0,
    -height / 2,
    0,
  );
  return merge([...blades, ring(height / 2), ring(-height / 2), floor]);
}

/** Half of the snail-shaped housing, and the channel that leads to the filter. */
export function blowerHousing(): BufferGeometry {
  const { at, height } = BLOWER;
  const [x, y, z] = at;
  const wall = 0.004;
  const tall = height + 0.02;
  const back = new CylinderGeometry(
    0.082,
    0.082,
    tall,
    36,
    1,
    true,
    -0.15 * Math.PI,
    Math.PI,
  ).translate(x, y, z);
  const floor = new CylinderGeometry(0.082, 0.082, wall, 36).translate(x, y - tall / 2, z);
  return merge([
    back,
    floor,
    // Channel, open towards the seats.
    box([0.92, y, 0.29], [wall, tall + 0.05, 0.11]),
    box([0.84, y - tall / 2 - 0.02, 0.29], [0.16, wall, 0.11]),
    box([0.84, y + tall / 2 + 0.02, 0.29], [0.16, wall, 0.11]),
  ]);
}

/** Folded paper. */
export function filterPaper(at: readonly number[], size: readonly number[]): BufferGeometry {
  const [x = 0, y = 0, z = 0] = at;
  const [w = 0, h = 0, d = 0] = size;
  const folds = 16;
  return merge(
    Array.from({ length: folds }, (_, i) =>
      box([0, 0, 0], [w - 0.012, 0.002, d * 1.05])
        .rotateX(i % 2 ? 0.42 : -0.42)
        .translate(x, y - h / 2 + ((i + 0.5) / folds) * h, z),
    ),
  );
}
