import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { ExtrudeGeometry, Shape, type Group } from 'three';
import { RIDE } from '../../sim/params';
import { bumpsAround } from '../../sim/ride';
import { car, useDrive } from '../../store/drive';
import { motion } from '../../store/motion';
import { FRONT_AXLE } from '../chassis/layout';
import { bodyPlace, cornerMatrix } from './layout';
import { cornerPose, type Side } from './pose';

/** The whole car on its springs. Wheels are inside too: they move back by the same amount. */
export function Riding({ children }: { children: ReactNode }) {
  const group = useRef<Group>(null);
  useFrame(() => {
    if (!group.current) return;
    const { height, pitch, roll } = bodyPlace(car.ride);
    group.current.position.y = height;
    group.current.rotation.set(roll, 0, pitch);
  });
  return <group ref={group}>{children}</group>;
}

const SIDES: readonly Side[] = [1, -1];

/** Draws the right side, and its mirror image on the left. Each is told which one it is. */
export function EachSide({ children }: { children: (side: Side) => ReactNode }) {
  return SIDES.map((side) => (
    <group key={side} scale={[1, 1, side]}>
      {children(side)}
    </group>
  ));
}

/**
 * What is bolted to one wheel carrier. It moves with the spring, and in front it also steers. Its
 * content is drawn for the right side, inside a group that mirrors it for the left.
 */
export function Corner(props: { front: boolean; side: Side; children: ReactNode }) {
  const { front, side, children } = props;
  const group = useRef<Group>(null);
  useFrame(() => {
    if (!group.current) return;
    cornerMatrix(cornerPose(car, front, side, motion.wheel), group.current.matrix);
    group.current.matrixWorldNeedsUpdate = true;
  });
  return (
    <group ref={group} matrixAutoUpdate={false}>
      {children}
    </group>
  );
}

const REACH = 16;
/** The left wheels, the right wheels, or both roll over a bump. */
const HALF_ROAD = 1.5;

/** Low ridges on the floor that come towards the car. */
export function Bumps() {
  const bumpy = useDrive((state) => state.live.bumpy);
  return bumpy ? <Ridges /> : null;
}

function Ridges() {
  const group = useRef<Group>(null);
  const [bumps, setBumps] = useState(() => bumpsAround(car.ride.distance, REACH));
  const ridge = useMemo(() => {
    const { long, high } = RIDE.bump;
    const shape = new Shape();
    shape.moveTo(-long / 2, -0.01);
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      shape.lineTo((t - 0.5) * long, (high / 2) * (1 - Math.cos(2 * Math.PI * t)));
    }
    shape.lineTo(long / 2, -0.01);
    return new ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
  }, []);
  useFrame(() => {
    if (!group.current) return;
    group.current.position.x = FRONT_AXLE - car.ride.distance;
    const now = bumpsAround(car.ride.distance, REACH);
    if (now.map(({ n }) => n).join() !== bumps.map(({ n }) => n).join()) setBumps(now);
  });
  const { every, long } = RIDE.bump;
  return (
    <group ref={group}>
      {bumps.map(({ n, left, right }) => (
        <mesh
          key={n}
          geometry={ridge}
          position={[n * every + every / 3 + long / 2, 0, left ? -HALF_ROAD : 0.1]}
          scale={[1, 1, left && right ? 2 * HALF_ROAD : HALF_ROAD - 0.1]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#5f6d6e" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}
