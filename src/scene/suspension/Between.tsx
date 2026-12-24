import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import { Quaternion, Vector3, type Group } from 'three';
import type { PartId } from '../../data/parts';
import type { Vec3 } from '../../data/views';
import { rod } from '../chassis/shapes';
import { PartMaterial } from '../PartMaterial';

const UP = new Vector3(0, 1, 0);
const start = new Vector3();
const way = new Vector3();
const turn = new Quaternion();

/** Content that stands on y = 0 and points up is moved so that it runs from one point to another. */
export function Between(props: {
  from: () => Vec3;
  to: () => Vec3;
  /** Told the distance in every picture, for pieces that slide or shrink. */
  onLength?: (length: number) => void;
  children: ReactNode;
}) {
  const { from, to, onLength, children } = props;
  const group = useRef<Group>(null);
  useFrame(() => {
    if (!group.current) return;
    start.set(...from());
    way.set(...to()).sub(start);
    const length = way.length();
    group.current.position.copy(start);
    group.current.quaternion.copy(turn.setFromUnitVectors(UP, way.divideScalar(length)));
    onLength?.(length);
  });
  return <group ref={group}>{children}</group>;
}

/** Straight rod whose two ends move on their own, with a rubber or ball joint at each. */
export function Rod(props: {
  id: PartId;
  from: () => Vec3;
  to: () => Vec3;
  radius: number;
  color: string;
  ends?: number;
  piece?: boolean;
  spared?: boolean;
}) {
  const { id, from, to, radius, color, ends = radius * 1.7, piece = true, spared = false } = props;
  const shape = useMemo(() => rod([0, 0, 0], [0, 1, 0], radius), [radius]);
  const middle = useRef<Group>(null);
  const far = useRef<Group>(null);
  const material = <PartMaterial id={id} color={color} finish="metal" {...{ piece, spared }} />;
  return (
    <Between
      from={from}
      to={to}
      onLength={(length) => {
        if (middle.current) middle.current.scale.y = length;
        if (far.current) far.current.position.y = length;
      }}
    >
      <group ref={middle}>
        <mesh geometry={shape} castShadow>
          {material}
        </mesh>
      </group>
      <mesh castShadow>
        <sphereGeometry args={[ends, 18, 12]} />
        {material}
      </mesh>
      <group ref={far}>
        <mesh castShadow>
          <sphereGeometry args={[ends, 18, 12]} />
          {material}
        </mesh>
      </group>
    </Between>
  );
}
