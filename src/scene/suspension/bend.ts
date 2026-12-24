import { Matrix4, Vector3 } from 'three';
import type { Sim } from '../../sim/state';
import { cornerMatrix, wheelShare } from './layout';
import { cornerPose, type Side } from './pose';

const SIDES: readonly Side[] = [-1, 1];

/** Moves points of hoses, cables and flow markers together with the wheel next to them. */
export function createBender(share: typeof wheelShare = wheelShare) {
  const corners = [new Matrix4(), new Matrix4(), new Matrix4(), new Matrix4()] as const;
  const moved = new Vector3();
  let state = '';
  return {
    /** Reads where the wheels are now. Returns false if they did not move since the last time. */
    update(sim: Sim, turns: number): boolean {
      const poses = [true, false].flatMap((front) =>
        SIDES.map((side) => cornerPose(sim, front, side, turns)),
      );
      const next = poses
        .map(
          ({ travel, turn, back }) => `${travel.toFixed(4)} ${turn.toFixed(4)} ${back.toFixed(4)}`,
        )
        .join();
      if (next === state) return false;
      state = next;
      poses.forEach((pose, i) => corners[i] && cornerMatrix(pose, corners[i]));
      return true;
    },
    /** Changes the point itself. */
    apply(point: Vector3): Vector3 {
      const part = share([point.x, point.y, point.z]);
      if (part === 0) return point;
      const side = point.z < 0 ? -1 : 1;
      const corner = corners[(point.x > 0 ? 0 : 2) + (side < 0 ? 0 : 1)];
      if (!corner) return point;
      // Corners are described for the right side of the car.
      moved.set(point.x, point.y, point.z * side).applyMatrix4(corner);
      moved.z *= side;
      return point.lerp(moved, part);
    },
  };
}
