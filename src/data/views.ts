import type { ViewId } from './parts';

export type Vec3 = readonly [x: number, y: number, z: number];

/**
 * Car coordinates, in metres: +x is forward, +y is up, +z is the car's right side.
 * The origin is on the ground, halfway between the axles.
 */
export interface View {
  id: ViewId;
  name: string;
  camera: Vec3;
  target: Vec3;
}

export const VIEWS: readonly View[] = [
  { id: 'outside', name: 'Outside', camera: [4.7, 1.9, 4.3], target: [0, 0.65, 0] },
  { id: 'hood', name: 'Under hood', camera: [3.5, 2.05, 1.1], target: [1.55, 0.6, 0] },
  { id: 'cabin', name: 'Cabin', camera: [-0.78, 1.36, 0], target: [0.7, 0.88, -0.04] },
  { id: 'under', name: 'Underneath', camera: [0.1, -4.9, 2], target: [0.1, 0.3, 0] },
];

export function getView(id: ViewId): View {
  const view = VIEWS.find((candidate) => candidate.id === id);
  if (!view) throw new Error(`Unknown view: ${id}`);
  return view;
}
