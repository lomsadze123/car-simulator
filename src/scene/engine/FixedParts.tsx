import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import type { Group, Mesh } from 'three';
import type { PartId } from '../../data/parts';
import type { Vec3 } from '../../data/views';
import { MISSING_CYLINDER } from '../../sim/engine';
import { motion } from '../../store/motion';
import { Compressor } from '../climate/Compressor';
import { Exploding, PartGroup } from '../PartGroup';
import { PartMaterial } from '../PartMaterial';
import { ALLOY, CAST, COPPER, DARK_STEEL, HOT, PLASTIC, RUBBER, STEEL } from './colors';
import {
  BELT_WHEELS,
  BELT_Z,
  BLOCK_Z,
  CRANK,
  CYLINDERS,
  cylinderZ,
  DECK_Y,
  HEAD_TOP_Y,
} from './layout';
import { beltLoop } from './loop';
import { AIR_HOSE, HEADERS, LOWER_HOSE, RUNNERS, UPPER_HOSE } from './pipes';
import { band, bearingWall, crankcase, cylinderBank, pipe, timingCover, wheel } from './shapes';

const BANK_BOTTOM = 0.485;
const MIDDLE_Z = (BLOCK_Z.from + BLOCK_Z.to) / 2;
const LENGTH_Z = BLOCK_Z.to - BLOCK_Z.from;

type Axis = 'x' | 'y' | 'z';
const ALONG: Record<Axis, Vec3> = { x: [0, 0, Math.PI / 2], y: [0, 0, 0], z: [Math.PI / 2, 0, 0] };

function Rod(props: {
  at: Vec3;
  radius: number;
  top?: number;
  length: number;
  axis: Axis;
  children: ReactNode;
}) {
  const { at, radius, top = radius, length, axis, children } = props;
  return (
    <mesh position={at} rotation={[...ALONG[axis]]} castShadow receiveShadow>
      <cylinderGeometry args={[top, radius, length, 32]} />
      {children}
    </mesh>
  );
}

function Case(props: { at: Vec3; size: Vec3; radius?: number; children: ReactNode }) {
  return (
    <RoundedBox
      args={[...props.size]}
      radius={props.radius ?? 0.01}
      smoothness={3}
      position={props.at}
      castShadow
      receiveShadow
    >
      {props.children}
    </RoundedBox>
  );
}

function Pipe({
  id,
  points,
  radius,
  color,
}: {
  id: PartId;
  points: readonly Vec3[];
  radius: number;
  color: string;
}) {
  const shape = useMemo(() => pipe(points, radius), [points, radius]);
  return (
    <mesh geometry={shape} castShadow>
      <PartMaterial id={id} color={color} />
    </mesh>
  );
}

function EngineBlock() {
  const bank = useMemo(() => cylinderBank(DECK_Y - BANK_BOTTOM), []);
  const lower = useMemo(() => crankcase(BANK_BOTTOM - 0.345), []);
  const wall = useMemo(() => bearingWall(BANK_BOTTOM, 0.012), []);
  const metal = <PartMaterial id="engine-block" color={CAST} />;
  return (
    <PartGroup id="engine-block">
      <mesh geometry={bank} position={[0, BANK_BOTTOM, 0]} castShadow receiveShadow>
        {metal}
      </mesh>
      <mesh geometry={lower} position={[0, 0.345, 0]} castShadow receiveShadow>
        {metal}
      </mesh>
      {[0.5, 1.5, 2.5, 3.5, 4.5].map((n) => (
        <mesh key={n} geometry={wall} position={[0, 0, cylinderZ(n)]}>
          {metal}
        </mesh>
      ))}
      {/* Stiffening ribs and core plugs on the front face */}
      {[0.075, 0.165, 0.255, 0.345].map((z) => (
        <mesh key={z} position={[CRANK.x + 0.079, 0.56, z]} castShadow>
          <boxGeometry args={[0.01, 0.14, 0.008]} />
          {metal}
        </mesh>
      ))}
      {[0.12, 0.3].map((z) => (
        <Rod key={z} at={[CRANK.x + 0.077, 0.57, z]} radius={0.018} length={0.008} axis="x">
          <PartMaterial id="engine-block" color={STEEL} finish="metal" />
        </Rod>
      ))}
    </PartGroup>
  );
}

function CylinderHead() {
  const metal = <PartMaterial id="cylinder-head" color={ALLOY} />;
  return (
    <PartGroup id="cylinder-head">
      <mesh position={[CRANK.x, (DECK_Y + HEAD_TOP_Y) / 2, MIDDLE_Z]} castShadow receiveShadow>
        <boxGeometry args={[0.17, HEAD_TOP_Y - DECK_Y, LENGTH_Z]} />
        {metal}
      </mesh>
      {/* The camshaft cover lifts off further than the head itself. */}
      <Exploding offset={[0, 0.4, 0]}>
        <Case
          at={[CRANK.x, HEAD_TOP_Y + 0.036, MIDDLE_Z]}
          size={[0.176, 0.072, LENGTH_Z]}
          radius={0.016}
        >
          <PartMaterial id="cylinder-head" color="#9aa4a7" />
        </Case>
        <Rod at={[CRANK.x + 0.05, HEAD_TOP_Y + 0.08, 0.37]} radius={0.02} length={0.018} axis="y">
          <PartMaterial id="cylinder-head" color={PLASTIC} />
        </Rod>
      </Exploding>
    </PartGroup>
  );
}

function IgnitionCoils() {
  return (
    <PartGroup id="ignition-coils">
      {CYLINDERS.map((n) => (
        <group key={n} position={[CRANK.x, 0, cylinderZ(n)]}>
          <Case at={[0.008, HEAD_TOP_Y + 0.088, 0]} size={[0.056, 0.026, 0.03]} radius={0.006}>
            <PartMaterial id="ignition-coils" spared={n !== MISSING_CYLINDER} color={PLASTIC} />
          </Case>
          <Rod at={[0, 0.755, 0]} radius={0.0105} length={0.09} axis="y">
            <PartMaterial id="ignition-coils" spared={n !== MISSING_CYLINDER} color={RUBBER} />
          </Rod>
          {/* Spark plug: white insulator, thread, and the tip inside the cylinder */}
          <Rod at={[0, 0.692, 0]} radius={0.007} length={0.036} axis="y">
            <PartMaterial id="ignition-coils" spared={n !== MISSING_CYLINDER} color="#f1f3f2" />
          </Rod>
          <Rod at={[0, 0.66, 0]} radius={0.006} length={0.03} axis="y">
            <PartMaterial
              id="ignition-coils"
              spared={n !== MISSING_CYLINDER}
              color={STEEL}
              finish="metal"
            />
          </Rod>
        </group>
      ))}
    </PartGroup>
  );
}

/** How far a pulley of this size has turned with the belt, rad. */
export const beltTurn = (radius: number) =>
  (-motion.turns * 2 * Math.PI * BELT_WHEELS.crank.r) / radius;

function Pulley({ id, which }: { id: PartId; which: keyof typeof BELT_WHEELS }) {
  const { x, y, r } = BELT_WHEELS[which];
  const mesh = useRef<Mesh>(null);
  const shape = useMemo(() => wheel(r, 0.024, 0, r > 0.04 ? 5 : 3), [r]);
  useFrame(() => {
    if (mesh.current) mesh.current.rotation.z = beltTurn(r);
  });
  return (
    <mesh ref={mesh} geometry={shape} position={[x, y, BELT_Z]} castShadow>
      <PartMaterial id={id} color={DARK_STEEL} finish="metal" />
    </mesh>
  );
}

function BeltDrive() {
  const cover = useMemo(() => timingCover(0.052), []);
  const belt = useMemo(() => band(beltLoop(Object.values(BELT_WHEELS)), 0.005, 0.022), []);
  const { alternator, pump } = BELT_WHEELS;
  return (
    <>
      <PartGroup id="timing-cover">
        <mesh geometry={cover} position={[0, 0, 0.422]} castShadow receiveShadow>
          <PartMaterial id="timing-cover" color={ALLOY} />
        </mesh>
      </PartGroup>
      <PartGroup id="drive-belt">
        <mesh geometry={belt} position={[0, 0, BELT_Z]} castShadow>
          <PartMaterial id="drive-belt" color={RUBBER} />
        </mesh>
        <Pulley id="drive-belt" which="crank" />
      </PartGroup>
      <PartGroup id="alternator">
        <Pulley id="alternator" which="alternator" />
        <Rod at={[alternator.x, alternator.y, 0.415]} radius={0.062} length={0.12} axis="z">
          <PartMaterial id="alternator" color={ALLOY} />
        </Rod>
        <Rod at={[alternator.x, alternator.y, 0.415]} radius={0.0635} length={0.03} axis="z">
          <PartMaterial id="alternator" color={COPPER} />
        </Rod>
      </PartGroup>
      <PartGroup id="water-pump">
        <Pulley id="water-pump" which="pump" />
        <Rod at={[pump.x, pump.y, 0.485]} radius={0.03} length={0.025} axis="z">
          <PartMaterial id="water-pump" color={ALLOY} />
        </Rod>
      </PartGroup>
    </>
  );
}

function AirCleaner() {
  return (
    <PartGroup id="air-cleaner">
      <Case at={[1.74, 0.82, -0.43]} size={[0.27, 0.17, 0.28]} radius={0.02}>
        <PartMaterial id="air-cleaner" color={PLASTIC} />
      </Case>
      <Case at={[1.74, 0.835, -0.43]} size={[0.285, 0.014, 0.295]} radius={0.005}>
        <PartMaterial id="air-cleaner" color={RUBBER} />
      </Case>
      <Pipe id="air-cleaner" points={AIR_HOSE} radius={0.036} color={RUBBER} />
    </PartGroup>
  );
}

function AirAndFuel() {
  return (
    <>
      <PartGroup id="intake-manifold">
        <mesh position={[1.8, 0.7, 0.21]} rotation={[...ALONG.z]} castShadow receiveShadow>
          <capsuleGeometry args={[0.045, 0.34, 10, 28]} />
          <PartMaterial id="intake-manifold" color={PLASTIC} />
        </mesh>
        {RUNNERS.map((points, i) => (
          <Pipe key={i} id="intake-manifold" points={points} radius={0.02} color={PLASTIC} />
        ))}
        <Case at={[1.61, 0.685, 0.21]} size={[0.012, 0.05, 0.37]} radius={0.004}>
          <PartMaterial id="intake-manifold" color={PLASTIC} />
        </Case>
      </PartGroup>
      <PartGroup id="throttle-body">
        <Rod at={[1.8, 0.7, -0.04]} radius={0.036} length={0.066} axis="z">
          <PartMaterial id="throttle-body" color={ALLOY} finish="metal" />
        </Rod>
        <Case at={[1.8, 0.748, -0.04]} size={[0.05, 0.035, 0.05]} radius={0.006}>
          <PartMaterial id="throttle-body" color={PLASTIC} />
        </Case>
      </PartGroup>
      <PartGroup id="fuel-injectors">
        <Rod at={[1.652, 0.78, 0.21]} radius={0.01} length={0.36} axis="z">
          <PartMaterial id="fuel-injectors" color={COPPER} finish="metal" />
        </Rod>
        {CYLINDERS.map((n) => (
          <group key={n} position={[1.634, 0.743, cylinderZ(n)]} rotation={[0, 0, -0.45]}>
            <Rod at={[0, 0, 0]} radius={0.0075} length={0.066} axis="y">
              <PartMaterial id="fuel-injectors" color={RUBBER} />
            </Rod>
          </group>
        ))}
      </PartGroup>
    </>
  );
}

function Exhaust() {
  const hot = <PartMaterial id="catalyst" color={HOT} finish="metal" />;
  return (
    <>
      <PartGroup id="exhaust-manifold">
        {HEADERS.map((points, i) => (
          <Pipe key={i} id="exhaust-manifold" points={points} radius={0.0175} color={HOT} />
        ))}
        <Case at={[1.428, 0.685, 0.21]} size={[0.012, 0.05, 0.37]} radius={0.004}>
          <PartMaterial id="exhaust-manifold" color={HOT} />
        </Case>
        <Rod at={[1.207, 0.57, 0.2]} radius={0.05} top={0.044} length={0.04} axis="y">
          <PartMaterial id="exhaust-manifold" color={HOT} />
        </Rod>
      </PartGroup>
      <PartGroup id="catalyst">
        <Rod at={[1.205, 0.465, 0.2]} radius={0.056} length={0.12} axis="y">
          {hot}
        </Rod>
        <Rod at={[1.205, 0.5375, 0.2]} radius={0.056} top={0.05} length={0.025} axis="y">
          {hot}
        </Rod>
        <Rod at={[1.203, 0.3825, 0.2]} radius={0.027} top={0.056} length={0.045} axis="y">
          {hot}
        </Rod>
      </PartGroup>
      {(
        [
          ['o2-upstream', 0.572],
          ['o2-downstream', 0.375],
        ] as const
      ).map(([id, y]) => (
        <PartGroup key={id} id={id}>
          <Rod at={[1.145, y, 0.2]} radius={0.009} length={0.045} axis="x">
            <PartMaterial id={id} color={STEEL} finish="metal" />
          </Rod>
          <Rod at={[1.113, y, 0.2]} radius={0.006} length={0.03} axis="x">
            <PartMaterial id={id} color={RUBBER} />
          </Rod>
        </PartGroup>
      ))}
    </>
  );
}

/** Fan in its ring behind the radiator. */
function Fan(props: {
  z: number;
  radius: number;
  blades: number;
  turn: () => number;
  spared?: boolean;
}) {
  const { z, radius, blades, turn, spared = false } = props;
  const turning = useRef<Group>(null);
  useFrame(() => {
    if (turning.current) turning.current.rotation.x = turn();
  });
  const plastic = <PartMaterial id="cooling-fan" color={PLASTIC} spared={spared} />;
  const hub = radius * 0.27;
  return (
    <group position={[1.965, 0.56, z]}>
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[radius, 0.008, 12, 48]} />
        {plastic}
      </mesh>
      <group ref={turning}>
        <Rod at={[0, 0, 0]} radius={hub} length={0.034} axis="x">
          {plastic}
        </Rod>
        {Array.from({ length: blades }, (_, i) => (
          <group key={i} rotation={[(i / blades) * Math.PI * 2, 0, 0]}>
            <mesh position={[0, (hub + radius) / 2 - 0.004, 0]} rotation={[0, 0.5, 0]}>
              <boxGeometry args={[0.004, radius - hub - 0.012, radius * 0.3]} />
              {plastic}
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function Cooling() {
  return (
    <>
      <PartGroup id="radiator">
        <mesh position={[2.02, 0.56, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.026, 0.38, 0.62]} />
          <PartMaterial id="radiator" color={DARK_STEEL} />
        </mesh>
        {Array.from({ length: 17 }, (_, i) => (
          <mesh key={i} position={[2.02, 0.384 + i * 0.022, 0]}>
            <boxGeometry args={[0.031, 0.003, 0.62]} />
            <PartMaterial id="radiator" color={STEEL} finish="metal" />
          </mesh>
        ))}
        {[-0.33, 0.33].map((z) => (
          <Case key={z} at={[2.02, 0.56, z]} size={[0.045, 0.4, 0.045]} radius={0.012}>
            <PartMaterial id="radiator" color={RUBBER} />
          </Case>
        ))}
        <Pipe id="radiator" points={UPPER_HOSE} radius={0.017} color={RUBBER} />
        <Pipe id="radiator" points={LOWER_HOSE} radius={0.017} color={RUBBER} />
      </PartGroup>
      <PartGroup id="cooling-fan">
        <Fan z={0.158} radius={0.162} blades={7} turn={() => motion.fan} />
        <Fan z={-0.172} radius={0.142} blades={5} turn={() => motion.condenserFan} spared />
      </PartGroup>
    </>
  );
}

function Thermostat() {
  return (
    <PartGroup id="thermostat">
      <Rod at={[1.622, 0.655, -0.03]} radius={0.028} length={0.06} axis="z">
        <PartMaterial id="thermostat" color={ALLOY} finish="metal" />
      </Rod>
      <Rod at={[1.622, 0.655, -0.03]} radius={0.034} length={0.012} axis="z">
        <PartMaterial id="thermostat" color={COPPER} finish="metal" />
      </Rod>
    </PartGroup>
  );
}

/** Steel ring with a rubber core and the bolt through it. The rubber is what wears out. */
function Bushing({ at, axis, radius }: { at: Vec3; axis: Axis; radius: number }) {
  return (
    <group position={at} rotation={[...ALONG[axis]]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[radius, radius * 0.2, 14, 36]} />
        <PartMaterial id="engine-mounts" color={ALLOY} finish="metal" />
      </mesh>
      <mesh castShadow>
        <cylinderGeometry args={[radius * 0.9, radius * 0.9, radius * 0.8, 32]} />
        <PartMaterial id="engine-mounts" color={RUBBER} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[radius * 0.3, radius * 0.3, radius * 1.5, 20]} />
        <PartMaterial id="engine-mounts" color={STEEL} finish="metal" />
      </mesh>
    </group>
  );
}

/** Two mounts carry the weight. The rod at the back stops the engine from rocking. */
function Mounts() {
  const metal = <PartMaterial id="engine-mounts" color={ALLOY} />;
  return (
    <PartGroup id="engine-mounts">
      <Bushing at={[1.49, 0.765, 0.6]} axis="x" radius={0.05} />
      <Case at={[1.49, 0.715, 0.52]} size={[0.07, 0.03, 0.1]} radius={0.006}>
        {metal}
      </Case>
      <Case at={[1.49, 0.7, 0.6]} size={[0.12, 0.018, 0.14]} radius={0.006}>
        {metal}
      </Case>

      <Bushing at={[1.45, 0.755, -0.57]} axis="x" radius={0.045} />
      <Case at={[1.45, 0.69, -0.49]} size={[0.08, 0.03, 0.19]} radius={0.006}>
        {metal}
      </Case>

      <Bushing at={[1.21, 0.45, -0.02]} axis="z" radius={0.03} />
      <Bushing at={[1.08, 0.43, -0.02]} axis="z" radius={0.03} />
      <group position={[1.145, 0.44, -0.02]} rotation={[0, 0, Math.atan2(0.02, 0.13)]}>
        <Case at={[0, 0, 0]} size={[0.075, 0.028, 0.022]} radius={0.006}>
          {metal}
        </Case>
      </group>
    </PartGroup>
  );
}

function OilPan() {
  return (
    <PartGroup id="oil-pan">
      <Case at={[CRANK.x, 0.3375, MIDDLE_Z]} size={[0.23, 0.014, LENGTH_Z]} radius={0.004}>
        <PartMaterial id="oil-pan" color={DARK_STEEL} />
      </Case>
      <Case at={[CRANK.x, 0.318, MIDDLE_Z]} size={[0.19, 0.046, 0.33]} radius={0.014}>
        <PartMaterial id="oil-pan" color={PLASTIC} />
      </Case>
      <Rod at={[CRANK.x - 0.05, 0.293, 0.12]} radius={0.01} length={0.01} axis="y">
        <PartMaterial id="oil-pan" color={STEEL} finish="metal" />
      </Rod>
    </PartGroup>
  );
}

function Starter() {
  return (
    <PartGroup id="starter">
      <Rod at={[1.67, 0.48, 0.09]} radius={0.033} length={0.13} axis="z">
        <PartMaterial id="starter" color={DARK_STEEL} finish="metal" />
      </Rod>
      <Rod at={[1.67, 0.533, 0.085]} radius={0.017} length={0.09} axis="z">
        <PartMaterial id="starter" color={STEEL} finish="metal" />
      </Rod>
      <Rod at={[1.67, 0.48, 0.012]} radius={0.021} length={0.026} axis="z">
        <PartMaterial id="starter" color={COPPER} finish="metal" />
      </Rod>
    </PartGroup>
  );
}

/** Bolted to the engine, so it leans and shakes with it. */
export function BoltedParts() {
  return (
    <>
      <EngineBlock />
      <CylinderHead />
      <IgnitionCoils />
      <OilPan />
      <BeltDrive />
      <AirAndFuel />
      <Exhaust />
      <Thermostat />
      <Starter />
      <Compressor />
    </>
  );
}

/** Held by the body. */
export function BayParts() {
  return (
    <>
      <AirCleaner />
      <Cooling />
      <Mounts />
    </>
  );
}
