import { BoxGeometry, type BufferGeometry } from 'three';

/** Box around a point. */
export const box = (at: readonly number[], size: readonly number[]): BufferGeometry =>
  new BoxGeometry(size[0], size[1], size[2]).translate(at[0] ?? 0, at[1] ?? 0, at[2] ?? 0);
