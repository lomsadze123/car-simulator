import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import type { BufferGeometry, Group } from 'three';
import type { PartId } from '../../data/parts';
import type { Vec3 } from '../../data/views';
import { motion } from '../../store/motion';
import { bar, merge } from '../body/geometry';
import { COPPER, DARK_STEEL, HOT, PLASTIC, STEEL } from '../engine/colors';
import { PartGroup } from '../PartGroup';
import { PartMaterial, type Finish } from '../PartMaterial';
import { EXHAUST_LINE, FRONT_AXLE, HALF_TRACK, REAR_AXLE, WHEEL_RADIUS } from './layout';
import { Corner, EachSide } from '../suspension/Riding';
import type { Side } from '../suspension/pose';
import { alloy, lugNuts, rod, tire } from './shapes';

/** Positions of everything here are estimates that fit between the published axles and track. */
const SIDES = [1, -1] as const;

export function Solid(props: {
  id: PartId;
  geometry: BufferGeometry;
  color: string;
  finish?: Finish;
  spared?: boolean;
}) {
  const { geometry, ...look } = props;
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <PartMaterial {...look} />
    </mesh>
  );
}

/** Turns with the road wheels. */
export function Rolling({ at, children }: { at: Vec3; children: ReactNode }) {
  const group = useRef<Group>(null);
  useFrame(() => {
    if (group.current) group.current.rotation.z = -2 * Math.PI * motion.wheel;
  });
  return (
    <group position={[...at]} ref={group}>
      {children}
    </group>
  );
}

const isFrontLeft = (x: number, side: Side) => x > 0 && side === -1;

function Wheels() {
  const id = 'wheels';
  const shapes = useMemo(() => ({ tire: tire(), alloy: alloy(), nuts: lugNuts() }), []);
  return (
    <PartGroup id={id}>
      <EachSide>
        {(side) =>
          [FRONT_AXLE, REAR_AXLE].map((x) => {
            // Low tire and lost weight are both shown on the left front wheel.
            const same = { id, spared: !isFrontLeft(x, side) } as const;
            return (
              <Corner key={x} front={x > 0} side={side}>
                <Rolling at={[x, WHEEL_RADIUS, HALF_TRACK]}>
                  <Solid {...same} geometry={shapes.tire} color="#23292b" />
                  <Solid {...same} geometry={shapes.alloy} color="#d3d9db" finish="metal" />
                  <Solid {...same} geometry={shapes.nuts} color={DARK_STEEL} finish="metal" />
                </Rolling>
              </Corner>
            );
          })
        }
      </EachSide>
    </PartGroup>
  );
}

function FuelTank() {
  const { neck, straps } = useMemo(
    () => ({
      neck: bar(
        [
          [-0.78, 0.43, -0.5],
          [-0.86, 0.58, -0.64],
          [-0.98, 0.76, -0.72],
          [-1.2, 0.85, -0.785],
          [-1.3, 0.873, -0.825],
        ],
        0.022,
      ),
      straps: merge(
        SIDES.map((side) =>
          bar(
            [
              [-0.25, 0.47, side * 0.3],
              [-0.255, 0.3, side * 0.3],
              [-0.56, 0.287, side * 0.3],
              [-0.865, 0.3, side * 0.3],
              [-0.87, 0.47, side * 0.3],
            ],
            0.009,
          ),
        ),
      ),
    }),
    [],
  );
  return (
    <PartGroup id="fuel-tank">
      <RoundedBox args={[0.6, 0.18, 1.06]} radius={0.05} position={[-0.56, 0.385, 0]} castShadow>
        <PartMaterial id="fuel-tank" color={PLASTIC} />
      </RoundedBox>
      <mesh position={[-0.45, 0.478, 0.2]}>
        <cylinderGeometry args={[0.065, 0.065, 0.014, 28]} />
        <PartMaterial id="fuel-tank" color={DARK_STEEL} finish="metal" />
      </mesh>
      <Solid id="fuel-tank" geometry={neck} color={DARK_STEEL} finish="metal" />
      <Solid id="fuel-tank" geometry={straps} color={DARK_STEEL} finish="metal" />
    </PartGroup>
  );
}

function ExhaustPipe() {
  const { pipe, flex, cans, tip, soot } = useMemo(
    () => ({
      pipe: merge([
        bar(EXHAUST_LINE, 0.025, false, 160),
        bar(
          [
            [-1.72, 0.34, 0.5],
            [-1.8, 0.3, 0.55],
            [-1.9, 0.236, 0.56],
            [-1.96, 0.232, 0.56],
          ],
          0.022,
        ),
      ]),
      flex: merge(
        Array.from({ length: 9 }, (_, i) =>
          rod(
            [1.03 - i * 0.013, 0.222, 0.173 - i * 0.0018],
            [1.022 - i * 0.013, 0.222, 0.172 - i * 0.0018],
            0.034,
          ),
        ),
      ),
      cans: rod([0.28, 0.3, 0], [-0.08, 0.3, 0], 0.055),
      tip: rod([-1.93, 0.234, 0.56], [-2.03, 0.232, 0.56], 0.03),
      soot: rod([-2.0, 0.2326, 0.56], [-2.0305, 0.232, 0.56], 0.026),
    }),
    [],
  );
  return (
    <PartGroup id="exhaust-pipe">
      <Solid id="exhaust-pipe" geometry={pipe} color={HOT} finish="metal" />
      <Solid id="exhaust-pipe" geometry={flex} color={STEEL} finish="metal" />
      <Solid id="exhaust-pipe" geometry={cans} color={HOT} finish="metal" />
      <Solid id="exhaust-pipe" geometry={tip} color={STEEL} finish="metal" />
      <Solid id="exhaust-pipe" geometry={soot} color="#1d2426" />
      <RoundedBox
        args={[0.24, 0.16, 0.62]}
        radius={0.06}
        position={[-1.74, 0.355, 0.24]}
        castShadow
      >
        <PartMaterial id="exhaust-pipe" color={HOT} finish="metal" />
      </RoundedBox>
    </PartGroup>
  );
}

function Battery() {
  return (
    <PartGroup id="battery">
      <RoundedBox
        args={[0.175, 0.135, 0.235]}
        radius={0.006}
        position={[1.49, 0.885, -0.41]}
        castShadow
      >
        <PartMaterial id="battery" color="#38444a" />
      </RoundedBox>
      <RoundedBox
        args={[0.18, 0.02, 0.24]}
        radius={0.005}
        position={[1.49, 0.958, -0.41]}
        castShadow
      >
        <PartMaterial id="battery" color={PLASTIC} />
      </RoundedBox>
      <mesh position={[1.49, 0.812, -0.41]} castShadow>
        <boxGeometry args={[0.2, 0.012, 0.26]} />
        <PartMaterial id="battery" color={DARK_STEEL} />
      </mesh>
      {([-0.09, 0.09] as const).map((z) => (
        <mesh key={z} position={[1.44, 0.976, -0.41 + z]} castShadow>
          <cylinderGeometry args={[0.0095, 0.011, 0.018, 18]} />
          <PartMaterial id="battery" color={z > 0 ? COPPER : STEEL} finish="metal" />
        </mesh>
      ))}
    </PartGroup>
  );
}

export function Chassis() {
  return (
    <>
      <Wheels />
      <FuelTank />
      <ExhaustPipe />
      <Battery />
    </>
  );
}
