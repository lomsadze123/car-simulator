import { useFrame } from '@react-three/fiber';
import { useRef, type ReactNode } from 'react';
import type { Group } from 'three';
import { car } from '../../store/drive';
import { motion } from '../../store/motion';
import { CRANK } from './layout';
import { rockAngle } from './rock';

/** Everything that is bolted to the engine leans and shakes together, around the crankshaft. */
export function Rocking({ children }: { children: ReactNode }) {
  const group = useRef<Group>(null);
  useFrame(() => {
    if (group.current) group.current.rotation.z = rockAngle(car, motion.crank);
  });
  return (
    <group position={[CRANK.x, CRANK.y, 0]} ref={group}>
      <group position={[-CRANK.x, -CRANK.y, 0]}>{children}</group>
    </group>
  );
}
