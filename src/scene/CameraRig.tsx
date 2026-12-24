import { CameraControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { getView, type Vec3 } from '../data/views';
import { useCar, type CameraGoal } from '../store/useCar';
import { framePart } from './bounds';

/** The exploded engine needs more room. The cutaway is best seen from the front. */
const MODE_CAMERAS: Record<'explode' | 'cut', { camera: Vec3; target: Vec3 }> = {
  explode: { camera: [4.5, 1.9, 2.5], target: [1.65, 0.68, 0.02] },
  cut: { camera: [2.95, 0.95, 0.75], target: [1.5, 0.6, 0.17] },
};

function cameraFor(goal: CameraGoal) {
  if (goal.kind === 'view') return getView(goal.view);
  if (goal.kind === 'mode') return MODE_CAMERAS[goal.mode];
  return framePart(goal.part, useCar.getState().mode);
}

/** Narrow windows show less width, so the camera steps back to keep everything in the frame. */
function stepBack(goal: CameraGoal, aspect: number): number {
  if (goal.kind === 'view' && goal.view === 'cabin') return 1;
  // A single part is small. Further back, the bumper would get in front of it.
  const needed = goal.kind === 'part' ? 1 : 1.45;
  return Math.max(1, needed / aspect);
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Moves the camera when a view or a listed part is chosen. The mouse is free in between. */
export function CameraRig() {
  const controls = useRef<CameraControls>(null);
  const placed = useRef(false);
  const goal = useCar((state) => state.goal);
  const aspect = useThree(({ size }) => size.width / size.height);

  useEffect(() => {
    const { camera, target } = cameraFor(goal);
    const factor = stepBack(goal, aspect);
    const from = (i: 0 | 1 | 2) => target[i] + (camera[i] - target[i]) * factor;
    const position: Vec3 = [from(0), from(1), from(2)];
    void controls.current?.setLookAt(...position, ...target, placed.current && !reducedMotion());
    placed.current = true;
  }, [goal, aspect]);

  return <CameraControls ref={controls} makeDefault minDistance={0.35} maxDistance={14} />;
}
