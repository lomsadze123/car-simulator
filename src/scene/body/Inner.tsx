import { useMemo } from 'react';
import { PartGroup } from '../PartGroup';
import { PartMaterial } from '../PartMaterial';
import { merge, mirrored, sheet, spread, type Surface } from './geometry';
import { curve } from './surface';

const STEEL = '#aab3b3';
const CARPET = '#5a666a';

/** Height of the floor along the car: feet, seat step, trunk. */
const FLOOR = curve([
  [-1.95, 0.6],
  [-1.08, 0.6],
  [-0.98, 0.52],
  [-0.36, 0.5],
  [-0.27, 0.36],
  [0.74, 0.36],
  [0.99, 0.52],
]);
const HALF_WIDTH = curve([
  [-1.95, 0.57],
  [-0.96, 0.57],
  [-0.94, 0.8],
  [0.99, 0.8],
]);
const floor: Surface = (x, k) => {
  const z = k * HALF_WIDTH(x);
  // The tunnel leaves room for the exhaust.
  const tunnel = x > -0.36 ? 0.09 * Math.exp(-((z / 0.12) ** 4)) : 0;
  return [x, FLOOR(x) + tunnel, z];
};

/** Beam between two corners. */
const beam = (from: readonly [number, number, number], to: readonly [number, number, number]) => ({
  at: from.map((v, i) => (v + (to[i] ?? 0)) / 2) as [number, number, number],
  size: from.map((v, i) => Math.abs((to[i] ?? 0) - v)) as [number, number, number],
});
const BEAMS = [
  beam([1.0, 0.58, 0.49], [2.02, 0.65, 0.53]),
  beam([1.0, 0.58, -0.53], [2.02, 0.65, -0.49]),
  beam([2.0, 0.79, -0.6], [2.04, 0.825, 0.6]),
  // Room behind it for the condenser.
  beam([2.1, 0.44, -0.44], [2.145, 0.54, 0.44]),
  beam([1.99, 0.3, -0.4], [2.03, 0.34, 0.4]),
];

/** What the panels hide: floor, wall to the engine bay, and the front beams. */
export function Inner() {
  const shapes = useMemo(() => {
    const xs = [
      ...spread(-1.95, -1.1, 6),
      ...spread(-1.08, -0.94, 8),
      ...spread(-0.9, -0.4, 4),
      ...spread(-0.36, -0.26, 8),
      ...spread(-0.2, 0.7, 8),
      ...spread(0.74, 0.99, 8),
    ];
    const ks = spread(-1, 1, 48);
    const wall: Surface = (z, y) => [0.99 + 0.06 * (y - 0.5), y, z];
    const side: Surface = (x, y) => [x, y, 0.585 + 0.2 * Math.max(0, y - 0.74)];
    return {
      floor: sheet(floor, xs, ks),
      carpet: sheet(
        (x, k) => {
          const [, y, z] = floor(x, k);
          return [x - 0.006, y + 0.012, z * 0.995];
        },
        xs,
        ks,
      ),
      wall: sheet(wall, spread(-0.8, 0.8, 4), spread(0.45, 1.0, 4)),
      trunk: sheet(side, spread(-1.8, -0.95, 10), spread(0.58, 1.06, 10)),
    };
  }, []);
  const trunk = useMemo(() => merge([shapes.trunk, mirrored(shapes.trunk)]), [shapes]);
  return (
    <PartGroup id="body-shell">
      {(
        [
          [shapes.floor, STEEL],
          [shapes.wall, STEEL],
          [shapes.carpet, CARPET],
          [trunk, CARPET],
        ] as const
      ).map(([geometry, color], i) => (
        <mesh key={i} geometry={geometry} receiveShadow castShadow>
          <PartMaterial id="body-shell" color={color} />
        </mesh>
      ))}
      {BEAMS.map(({ at, size }, i) => (
        <mesh key={i} position={at} castShadow receiveShadow>
          <boxGeometry args={size} />
          <PartMaterial id="body-shell" color="#c9cfce" />
        </mesh>
      ))}
    </PartGroup>
  );
}
