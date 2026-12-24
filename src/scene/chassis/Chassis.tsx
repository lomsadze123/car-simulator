import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import type { BufferGeometry, Group } from 'three';
import type { PartId } from '../../data/parts';
import type { Vec3 } from '../../data/views';
import { motion } from '../../store/motion';
import { bar, merge } from '../body/geometry';
import { COPPER, DARK_STEEL, HOT, PLASTIC, RUBBER, STEEL } from '../engine/colors';
import { PartGroup } from '../PartGroup';
import { PartMaterial, type Finish } from '../PartMaterial';
import { EXHAUST_LINE, FRONT_AXLE, HALF_TRACK, REAR_AXLE, WHEEL_RADIUS } from './layout';
import { alloy, ball, brakeDisc, caliper, coil, lugNuts, plate, rod, tire } from './shapes';

/** Positions of everything here are estimates that fit between the published axles and track. */
const SIDES = [1, -1] as const;
const BLACK_STEEL = '#59666b';
const SPRING = '#7d8f97';

function Solid(props: { id: PartId; geometry: BufferGeometry; color: string; finish?: Finish }) {
  return (
    <mesh geometry={props.geometry} castShadow receiveShadow>
      <PartMaterial id={props.id} color={props.color} finish={props.finish} />
    </mesh>
  );
}

/** Turns with the road wheels. */
function Rolling({ at, children }: { at: Vec3; children: ReactNode }) {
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

/** Draws the right side, and its mirror image on the left. */
function BothSides({ children }: { children: ReactNode }) {
  return SIDES.map((side) => (
    <group key={side} scale={[1, 1, side]}>
      {children}
    </group>
  ));
}

const AXLES = [
  { x: FRONT_AXLE, disc: 0.147, z: 0.69, turn: Math.PI - 0.25 },
  { x: REAR_AXLE, disc: 0.142, z: 0.69, turn: 0.2 },
] as const;

function Wheels() {
  const shapes = useMemo(() => ({ tire: tire(), alloy: alloy(), nuts: lugNuts() }), []);
  return (
    <PartGroup id="wheels">
      <BothSides>
        {AXLES.map(({ x }) => (
          <Rolling key={x} at={[x, WHEEL_RADIUS, HALF_TRACK]}>
            <Solid id="wheels" geometry={shapes.tire} color="#23292b" />
            <Solid id="wheels" geometry={shapes.alloy} color="#d3d9db" finish="metal" />
            <Solid id="wheels" geometry={shapes.nuts} color={DARK_STEEL} finish="metal" />
          </Rolling>
        ))}
      </BothSides>
    </PartGroup>
  );
}

function Brakes() {
  const shapes = useMemo(
    () => AXLES.map(({ disc }) => ({ disc: brakeDisc(disc), caliper: caliper(disc) })),
    [],
  );
  return (
    <PartGroup id="brakes">
      <BothSides>
        {AXLES.map(({ x, z, turn }, i) => {
          const shape = shapes[i];
          if (!shape) return null;
          return (
            <group key={x}>
              <Rolling at={[x, WHEEL_RADIUS, z]}>
                <Solid id="brakes" geometry={shape.disc} color={STEEL} finish="metal" />
              </Rolling>
              <group position={[x, WHEEL_RADIUS, z]} rotation={[0, 0, turn]}>
                <Solid id="brakes" geometry={shape.caliper} color={DARK_STEEL} finish="metal" />
              </group>
            </group>
          );
        })}
      </BothSides>
    </PartGroup>
  );
}

function Suspension() {
  const { arms, springs, dampers, cross } = useMemo(() => {
    const strut: [Vec3, Vec3] = [
      [1.33, 0.44, 0.632],
      [1.29, 0.92, 0.565],
    ];
    const on = (t: number): Vec3 => [
      strut[0][0] + (strut[1][0] - strut[0][0]) * t,
      strut[0][1] + (strut[1][1] - strut[0][1]) * t,
      strut[0][2] + (strut[1][2] - strut[0][2]) * t,
    ];
    return {
      arms: merge([
        // Front: lower arm, knuckle, link to the stabilizer bar
        plate(
          [
            [1.36, 0.655],
            [1.3, 0.655],
            [1.05, 0.4],
            [1.05, 0.34],
            [1.12, 0.34],
            [1.3, 0.37],
            [1.38, 0.37],
          ],
          0.232,
          0.018,
        ),
        rod([1.335, 0.235, 0.655], [1.335, 0.46, 0.64], 0.026),
        rod([1.335, WHEEL_RADIUS, 0.63], [1.335, WHEEL_RADIUS, 0.69], 0.045),
        rod([1.335, 0.37, 0.65], [1.21, 0.37, 0.645], 0.014),
        rod([1.21, 0.31, 0.585], [1.3, 0.56, 0.6], 0.008),
        // Rear: trailing arm and three links
        rod([-0.92, 0.36, 0.52], [-1.3, 0.345, 0.63], 0.026),
        rod([-1.335, 0.25, 0.65], [-1.335, 0.46, 0.64], 0.026),
        rod([-1.335, WHEEL_RADIUS, 0.62], [-1.335, WHEEL_RADIUS, 0.69], 0.045),
        rod([-1.36, 0.27, 0.27], [-1.34, 0.255, 0.64], 0.021),
        rod([-1.3, 0.45, 0.3], [-1.33, 0.45, 0.63], 0.014),
        rod([-1.47, 0.3, 0.27], [-1.4, 0.3, 0.63], 0.013),
        ball([-0.92, 0.36, 0.52], 0.036),
      ]),
      springs: merge([
        coil(on(0.42), on(0.95), 0.062, 0.0065, 5),
        coil([-1.355, 0.285, 0.45], [-1.345, 0.52, 0.45], 0.052, 0.0065, 5),
      ]),
      dampers: merge([
        rod(on(0), on(0.55), 0.027),
        rod(on(0.55), on(1), 0.011),
        rod(on(0.4), on(0.42), 0.074),
        rod(on(0.95), on(1), 0.072, 0.04),
        rod([-1.42, 0.28, 0.61], [-1.43, 0.52, 0.595], 0.024),
        rod([-1.43, 0.52, 0.595], [-1.44, 0.72, 0.585], 0.01),
      ]),
      cross: merge([
        // Frames that the arms are bolted to
        plate(
          [
            [1.13, -0.4],
            [1.13, 0.4],
            [1.02, 0.4],
            [1.0, 0.2],
            [1.0, -0.2],
            [1.02, -0.4],
          ],
          0.275,
          0.03,
        ),
        rod([1.08, 0.285, 0.36], [1.42, 0.27, 0.36], 0.024),
        rod([1.08, 0.285, -0.36], [1.42, 0.27, -0.36], 0.024),
        rod([-1.36, 0.36, -0.36], [-1.36, 0.36, 0.36], 0.036),
        rod([-1.36, 0.36, 0.27], [-1.36, 0.27, 0.27], 0.022),
        rod([-1.36, 0.36, -0.27], [-1.36, 0.27, -0.27], 0.022),
        // Stabilizer bar
        bar(
          [
            [1.21, 0.31, 0.585],
            [1.04, 0.325, 0.55],
            [0.97, 0.33, 0.45],
            [0.97, 0.33, 0],
            [0.97, 0.33, -0.45],
            [1.04, 0.325, -0.55],
            [1.21, 0.31, -0.585],
          ],
          0.011,
          false,
          60,
        ),
      ]),
    };
  }, []);
  return (
    <PartGroup id="suspension">
      <BothSides>
        <Solid id="suspension" geometry={arms} color={BLACK_STEEL} />
        <Solid id="suspension" geometry={springs} color={SPRING} finish="metal" />
        <Solid id="suspension" geometry={dampers} color={STEEL} finish="metal" />
      </BothSides>
      <Solid id="suspension" geometry={cross} color={BLACK_STEEL} />
    </PartGroup>
  );
}

function SteeringRack() {
  const { steel, rubber } = useMemo(
    () => ({
      steel: merge([
        rod([1.06, 0.37, -0.32], [1.06, 0.37, 0.32], 0.024),
        ...SIDES.flatMap((side) => [
          rod([1.06, 0.37, side * 0.4], [1.2, 0.37, side * 0.635], 0.009),
          ball([1.2, 0.37, side * 0.638], 0.017),
        ]),
        // Shaft up to the steering wheel
        rod([1.06, 0.36, -0.27], [1.0, 0.5, -0.29], 0.022, 0.012),
        rod([1.0, 0.5, -0.29], [0.86, 0.66, -0.35], 0.011),
        rod([0.86, 0.66, -0.35], [0.56, 0.875, -0.36], 0.013),
        ball([1.0, 0.5, -0.29], 0.019),
        ball([0.86, 0.66, -0.35], 0.019),
      ]),
      rubber: merge(
        SIDES.map((side) =>
          rod([1.06, 0.37, side * 0.31], [1.07, 0.37, side * 0.42], 0.031, 0.016),
        ),
      ),
    }),
    [],
  );
  return (
    <PartGroup id="steering-rack">
      <Solid id="steering-rack" geometry={steel} color={STEEL} finish="metal" />
      <Solid id="steering-rack" geometry={rubber} color={RUBBER} />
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
      <Brakes />
      <Suspension />
      <SteeringRack />
      <FuelTank />
      <ExhaustPipe />
      <Battery />
    </>
  );
}
