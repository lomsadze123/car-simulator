import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { MathUtils, Quaternion, Vector3, type Group, type Mesh } from 'three';
import { PIECES } from '../../data/pieces';
import type { Vec3 } from '../../data/views';
import { car, useDrive } from '../../store/drive';
import { motion } from '../../store/motion';
import { useCar } from '../../store/useCar';
import { ALLOY, DARK_STEEL, PLASTIC, RUBBER, STEEL } from '../engine/colors';
import { pipe } from '../engine/shapes';
import { PartGroup } from '../PartGroup';
import { PartMaterial } from '../PartMaterial';
import {
  CLAMPS,
  COOLER,
  FITTINGS,
  HOSE_RADIUS,
  HOSES,
  LEAK,
  LEAKING,
  PORT_ROOTS,
  PORTS,
  SHIFT_CABLE,
  SWITCH,
} from './hoses';

const STEEL_PIPE = 0.0065;
const UP = new Vector3(0, 1, 0);
const vector = (point: Vec3) => new Vector3(...point);
/** Turns something that stands upright so that it points from one place to another. */
const facing = (from: Vec3, to: Vec3) =>
  new Quaternion().setFromUnitVectors(UP, vector(to).sub(vector(from)).normalize());

function Stub({ from, to }: { from: Vec3; to: Vec3 }) {
  const { middle, turn, length } = useMemo(() => {
    const [a, b] = [vector(from), vector(to)];
    return {
      middle: a.clone().add(b).multiplyScalar(0.5),
      turn: facing(from, to),
      length: a.distanceTo(b),
    };
  }, [from, to]);
  return (
    <mesh position={middle} quaternion={turn} castShadow>
      <cylinderGeometry args={[STEEL_PIPE, STEEL_PIPE, length, 16]} />
      <PartMaterial id="cvt-hoses" color={STEEL} finish="metal" spared />
    </mesh>
  );
}

function HoseClamp({ at, toward, open }: { at: Vec3; toward: Vec3; open: boolean }) {
  const turn = useMemo(() => facing(at, toward), [at, toward]);
  const ring = HOSE_RADIUS + (open ? 0.0045 : 0.0015);
  const steel = <PartMaterial id="cvt-hoses" color={STEEL} finish="metal" spared={!open} />;
  return (
    <group position={[...at]} quaternion={turn}>
      <mesh castShadow>
        <cylinderGeometry args={[ring, ring, 0.009, 24, 1, true]} />
        {steel}
      </mesh>
      {/* The two ears that pliers squeeze */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[ring + 0.004, 0, side * (open ? 0.002 : 0.005)]}>
          <boxGeometry args={[0.01, 0.007, 0.002]} />
          {steel}
        </mesh>
      ))}
    </group>
  );
}

/** The clamp at the far end of the leaking hose. */
const LEAKING_CLAMP = CLAMPS.findLastIndex(({ hose }) => hose === LEAKING);
const DROPS = 5;
const FALL = 9.81;
/** Fluid that drips from the loose hose while the pump pushes, and the puddle it makes. */
function LeakingFluid() {
  const drops = useRef<Group>(null);
  const puddle = useRef<Mesh>(null);
  useFrame(() => {
    const { cvt, engine, vehicle, faults } = car;
    const exploded = useCar.getState().mode === 'explode';
    if (drops.current) {
      const leaks = faults['cvt-fluid-low'] > 0 && engine.running && cvt.fluid > 0;
      drops.current.visible = leaks && !exploded;
      const time = Math.sqrt((2 * LEAK[1]) / FALL);
      drops.current.children.forEach((drop, i) => {
        const t = ((motion.seconds / time + i / DROPS) % 1) * time;
        drop.position.y = LEAK[1] - (FALL * t * t) / 2;
      });
    }
    if (puddle.current) {
      // A moving car leaves its puddle behind.
      const stands = Math.abs(vehicle.wheel) < 0.5;
      puddle.current.visible = cvt.fluid < 1 && stands && !exploded;
      puddle.current.scale.setScalar(Math.sqrt(1 - cvt.fluid) + 0.01);
    }
  });
  const color = PIECES['cvt-pulleys'].oil.color;
  return (
    <>
      <group ref={drops} visible={false}>
        {Array.from({ length: DROPS }, (_, i) => (
          <mesh key={i} position={[...LEAK]} scale={[1, 1.7, 1]}>
            <sphereGeometry args={[0.007, 16, 10]} />
            <meshStandardMaterial color={color} roughness={0.15} />
          </mesh>
        ))}
      </group>
      <mesh
        ref={puddle}
        visible={false}
        position={[LEAK[0], 0.004, LEAK[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <circleGeometry args={[0.32, 48]} />
        <meshStandardMaterial color={color} roughness={0.12} transparent opacity={0.8} />
      </mesh>
    </>
  );
}

export function CoolerAndHoses() {
  const id = 'cvt-hoses';
  const shapes = useMemo(
    () => HOSES.map((hose) => ({ ...hose, shape: pipe(hose.points, HOSE_RADIUS) })),
    [],
  );
  const loose = useDrive((state) => state.live.faults['cvt-fluid-low'] > 0);
  const [depth, height, width] = COOLER.size;
  return (
    <PartGroup id={id}>
      <group position={COOLER.at} rotation={[0, 0, COOLER.lean]}>
        {/* A stack of thin plates: fluid and coolant flow between them in turns. */}
        {Array.from({ length: 6 }, (_, i) => (
          <RoundedBox
            key={i}
            args={[depth / 7.5, height, width]}
            radius={0.0024}
            position={[((i - 2.5) * depth) / 6, 0, 0]}
            castShadow
          >
            <PartMaterial id={id} color={ALLOY} finish="metal" spared />
          </RoundedBox>
        ))}
      </group>
      <group position={COOLER.flange} rotation={[0, 0, COOLER.lean]}>
        <RoundedBox args={[0.01, height + 0.03, width + 0.03]} radius={0.004} castShadow>
          <PartMaterial id={id} color={DARK_STEEL} finish="metal" spared />
        </RoundedBox>
      </group>
      {PORTS.map((tip, i) => (
        <Stub key={i} from={PORT_ROOTS[i] ?? tip} to={tip} />
      ))}
      {FITTINGS.map(({ root, tip }) => (
        <group key={root[2]}>
          <Stub from={root} to={tip} />
          <mesh position={root} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.013, 0.013, 0.02, 6]} />
            <PartMaterial id={id} color={STEEL} finish="metal" spared />
          </mesh>
        </group>
      ))}
      {shapes.map((hose) => (
        <mesh key={hose.id} geometry={hose.shape} castShadow>
          <PartMaterial id={id} color={RUBBER} spared={hose.id !== LEAKING} />
        </mesh>
      ))}
      {CLAMPS.map(({ at, toward }, i) => (
        <HoseClamp key={i} at={at} toward={toward} open={loose && i === LEAKING_CLAMP} />
      ))}
      <LeakingFluid />
    </PartGroup>
  );
}

/** Arm positions for the four places of the gear lever, radians. */
const ARM = { P: 0.36, R: 0.12, N: -0.12, D: -0.36 } as const;

export function SelectorSwitch() {
  const id = 'range-switch';
  const arm = useRef<Group>(null);
  const cable = useRef<Group>(null);
  const line = useMemo(() => pipe(SHIFT_CABLE, 0.0045), []);
  useFrame((_, delta) => {
    if (!arm.current || !cable.current) return;
    const { rotation } = arm.current;
    rotation.y = MathUtils.damp(rotation.y, ARM[car.controls.selector], 10, delta);
    cable.current.position.x = -SWITCH.arm * Math.sin(rotation.y);
  });
  const [x, y, z] = SWITCH.at;
  return (
    <PartGroup id={id}>
      <mesh position={[x, y, z]} castShadow receiveShadow>
        <cylinderGeometry args={[0.034, 0.034, 0.022, 36]} />
        <PartMaterial id={id} color={PLASTIC} />
      </mesh>
      {/* Plug with the wires to the computer */}
      <RoundedBox args={[0.03, 0.02, 0.026]} radius={0.003} position={[x + 0.04, y, z]} castShadow>
        <PartMaterial id={id} color={PLASTIC} />
      </RoundedBox>
      <mesh position={[x, SWITCH.armY - 0.012, z]}>
        <cylinderGeometry args={[0.008, 0.008, 0.036, 20]} />
        <PartMaterial id={id} color={STEEL} finish="metal" spared />
      </mesh>
      <group ref={arm} position={[x, SWITCH.armY, z]}>
        <mesh position={[0, 0, -SWITCH.arm / 2]} castShadow>
          <boxGeometry args={[0.014, 0.004, SWITCH.arm + 0.014]} />
          <PartMaterial id={id} color={STEEL} finish="metal" spared />
        </mesh>
      </group>
      <group ref={cable}>
        <mesh geometry={line} castShadow>
          <PartMaterial id={id} color={RUBBER} spared />
        </mesh>
      </group>
    </PartGroup>
  );
}
