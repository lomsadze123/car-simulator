import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import { Vector3, type BufferGeometry, type Mesh } from 'three';
import { car } from '../../store/drive';
import { motion } from '../../store/motion';
import { createBender } from './bend';

const point = new Vector3();

/** Hose or cable that is fixed to the body at one end and follows a wheel at the other. */
export function Bending({ geometry, children }: { geometry: BufferGeometry; children: ReactNode }) {
  const mesh = useRef<Mesh>(null);
  const bender = useRef<ReturnType<typeof createBender> | null>(null);
  // A copy, because the original remembers the shape at rest.
  const shape = useMemo(() => geometry.clone(), [geometry]);
  useFrame(() => {
    bender.current ??= createBender();
    if (!mesh.current || !bender.current.update(car, motion.wheel)) return;
    const rest = geometry.getAttribute('position');
    const now = mesh.current.geometry.getAttribute('position');
    for (let i = 0; i < rest.count; i++) {
      point.fromBufferAttribute(rest, i);
      bender.current.apply(point);
      now.setXYZ(i, point.x, point.y, point.z);
    }
    now.needsUpdate = true;
  });
  return (
    <mesh ref={mesh} geometry={shape} castShadow>
      {children}
    </mesh>
  );
}
