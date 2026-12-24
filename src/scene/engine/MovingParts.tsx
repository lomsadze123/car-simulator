import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  Matrix4,
  Quaternion,
  Vector3,
  type Group,
  type InstancedMesh,
  type Mesh,
  type MeshBasicMaterial,
} from 'three';
import { SPECS } from '../../data/specs';
import { burns } from '../../sim/engine';
import { STROKES } from '../../data/strokes';
import {
  CRANK_RADIUS,
  cylinderPhase,
  FIRING_ORDER,
  mivecShift,
  ROD_LENGTH,
  strokeName,
  VALVE_MIDDLE,
  valveLift,
  type ValveKind,
} from '../../sim/kinematics';
import { car } from '../../store/drive';
import { motion } from '../../store/motion';
import { useCar } from '../../store/useCar';
import { PartGroup } from '../PartGroup';
import { PartMaterial } from '../PartMaterial';
import { DARK_STEEL, STEEL } from './colors';
import {
  BORE_RADIUS,
  CAM_SPROCKET,
  camAxis,
  CHAIN_WHEELS,
  CHAIN_Z,
  CRANK,
  CRANK_SPROCKET,
  CROWN_HEIGHT,
  CYLINDERS,
  cylinderZ,
  DECK_Y,
  pistonCrownY,
  rodPose,
  VALVE_TILT,
  VALVE_Z,
  valveSeat,
} from './layout';
import { beltLoop } from './loop';
import { camLobe, crankWeb, piston, spring, valve, wheel } from './shapes';

/** Seen from the chain end the engine turns clockwise, so angles run backwards around +z. */
const spin = (degrees: number) => (-degrees * Math.PI) / 180;
const LAY_ALONG_Z = [Math.PI / 2, 0, 0] as const;
const KINDS: readonly ValveKind[] = ['intake', 'exhaust'];

const currentShift = () => mivecShift(car.engine.rpm, car.engine.running ? car.engine.charge : 0);

function Crankshaft() {
  const group = useRef<Group>(null);
  const web = useMemo(() => crankWeb(0.012), []);
  const drivePlate = useMemo(() => wheel(0.137, 0.007, 90, 6), []);
  const sprocket = useMemo(() => wheel(CRANK_SPROCKET + 0.002, 0.008, 18, 0), []);
  useFrame(() => {
    if (group.current) group.current.rotation.z = spin(motion.crank);
  });
  const steel = <PartMaterial id="crankshaft" color={STEEL} finish="metal" />;
  const bearings = [0.5, 1.5, 2.5, 3.5, 4.5].map(cylinderZ);
  return (
    <PartGroup id="crankshaft">
      <group position={[CRANK.x, CRANK.y, 0]} ref={group}>
        {CYLINDERS.map((n) => {
          const flipped = n === 2 || n === 3;
          return (
            <group key={n} position={[0, 0, cylinderZ(n)]} rotation={[0, 0, flipped ? Math.PI : 0]}>
              <mesh position={[0, CRANK_RADIUS, 0]} rotation={LAY_ALONG_Z}>
                <cylinderGeometry args={[0.022, 0.022, 0.028, 28]} />
                {steel}
              </mesh>
              {[-0.02, 0.02].map((z) => (
                <mesh key={z} geometry={web} position={[0, 0, z]} castShadow>
                  {steel}
                </mesh>
              ))}
            </group>
          );
        })}
        {bearings.map((z) => (
          <mesh key={z} position={[0, 0, z]} rotation={LAY_ALONG_Z}>
            <cylinderGeometry args={[0.026, 0.026, 0.044, 28]} />
            {steel}
          </mesh>
        ))}
        <mesh position={[0, 0, 0.46]} rotation={LAY_ALONG_Z}>
          <cylinderGeometry args={[0.017, 0.017, 0.12, 24]} />
          {steel}
        </mesh>
        <mesh geometry={sprocket} position={[0, 0, CHAIN_Z]}>
          {steel}
        </mesh>
        <mesh geometry={drivePlate}>{steel}</mesh>
      </group>
    </PartGroup>
  );
}

function Pistons() {
  const pistons = useRef<(Group | null)[]>([]);
  const rods = useRef<(Group | null)[]>([]);
  const shape = useMemo(() => piston(CROWN_HEIGHT), []);
  useFrame(() => {
    CYLINDERS.forEach((n, i) => {
      const { x, y, lean, wristY } = rodPose(n, motion.crank);
      pistons.current[i]?.position.setY(wristY);
      const rod = rods.current[i];
      rod?.position.set(x, y, cylinderZ(n));
      if (rod) rod.rotation.z = lean;
    });
  });
  const steel = <PartMaterial id="pistons" color={DARK_STEEL} finish="metal" />;
  return (
    <PartGroup id="pistons">
      {CYLINDERS.map((n, i) => (
        <group key={n}>
          <group
            position={[CRANK.x, 0, cylinderZ(n)]}
            ref={(node) => {
              pistons.current[i] = node;
            }}
          >
            <mesh geometry={shape} castShadow>
              <PartMaterial id="pistons" color={STEEL} finish="metal" />
            </mesh>
          </group>
          <group
            ref={(node) => {
              rods.current[i] = node;
            }}
          >
            <mesh rotation={LAY_ALONG_Z}>
              <cylinderGeometry args={[0.031, 0.031, 0.02, 32]} />
              {steel}
            </mesh>
            <mesh position={[0, ROD_LENGTH / 2, 0]}>
              <boxGeometry args={[0.02, ROD_LENGTH - 0.03, 0.012]} />
              {steel}
            </mesh>
            <mesh position={[0, ROD_LENGTH, 0]} rotation={LAY_ALONG_Z}>
              <cylinderGeometry args={[0.016, 0.016, 0.02, 24]} />
              {steel}
            </mesh>
          </group>
        </group>
      ))}
    </PartGroup>
  );
}

function Valves() {
  const moving = useRef(new Map<string, Group>());
  const springs = useRef(new Map<string, Mesh>());
  const shapes = useMemo(
    () => ({
      intake: valve(SPECS.intakeValve.value / 2000),
      exhaust: valve(SPECS.exhaustValve.value / 2000),
      spring: spring(0.0105, 0.034),
    }),
    [],
  );
  useFrame(() => {
    const shift = currentShift();
    for (const kind of KINDS) {
      for (const n of CYLINDERS) {
        const lift = valveLift(kind, cylinderPhase(n, motion.crank), shift[kind]);
        for (const side of [-1, 1]) {
          const key = `${kind}${n}${side}`;
          moving.current.get(key)?.position.setY(-lift);
          springs.current.get(key)?.scale.setY(1 - lift / 0.034);
        }
      }
    }
  });
  return (
    <PartGroup id="valves">
      {KINDS.flatMap((kind) =>
        CYLINDERS.flatMap((n) =>
          [-1, 1].map((side) => {
            const key = `${kind}${n}${side}`;
            const seat = valveSeat(kind);
            return (
              <group
                key={key}
                position={[seat.x, seat.y, cylinderZ(n) + side * VALVE_Z]}
                rotation={[0, 0, kind === 'intake' ? -VALVE_TILT : VALVE_TILT]}
              >
                <group
                  ref={(node) => {
                    if (node) moving.current.set(key, node);
                  }}
                >
                  <mesh geometry={shapes[kind]}>
                    <PartMaterial
                      id="valves"
                      color={kind === 'intake' ? STEEL : '#b39a86'}
                      finish="metal"
                    />
                  </mesh>
                </group>
                <mesh
                  geometry={shapes.spring}
                  position={[0, 0.043, 0]}
                  ref={(node) => {
                    if (node) springs.current.set(key, node);
                  }}
                >
                  <PartMaterial id="valves" color={DARK_STEEL} finish="metal" />
                </mesh>
              </group>
            );
          }),
        ),
      )}
    </PartGroup>
  );
}

/** Where the tip of a lobe points when the crankshaft is at 0, so that it opens on time. */
function restingPeak(kind: ValveKind, cylinder: number): number {
  const towardsValve = Math.atan2(
    -Math.cos(VALVE_TILT),
    kind === 'intake' ? -Math.sin(VALVE_TILT) : Math.sin(VALVE_TILT),
  );
  const crankAtMiddle = VALVE_MIDDLE[kind] + FIRING_ORDER.indexOf(cylinder) * 180;
  return towardsValve + (crankAtMiddle / 2) * (Math.PI / 180);
}

function Camshaft({ kind }: { kind: ValveKind }) {
  const group = useRef<Group>(null);
  const lobes = useMemo(
    () => CYLINDERS.map((n) => camLobe(kind, restingPeak(kind, n), 0.012)),
    [kind],
  );
  const sprocket = useMemo(() => wheel(CAM_SPROCKET + 0.002, 0.008, 36, 5), []);
  useFrame(() => {
    if (!group.current) return;
    const shift = currentShift();
    const ahead = kind === 'intake' ? shift.intake : -shift.exhaust;
    group.current.rotation.z = spin((motion.crank + ahead) / 2);
  });
  const { x, y } = camAxis(kind);
  const steel = <PartMaterial id="camshafts" color={STEEL} finish="metal" />;
  return (
    <group position={[x, y, 0]} ref={group}>
      <mesh position={[0, 0, 0.235]} rotation={LAY_ALONG_Z}>
        <cylinderGeometry args={[0.011, 0.011, 0.43, 20]} />
        {steel}
      </mesh>
      {CYLINDERS.flatMap((n, i) =>
        [-1, 1].map((side) => (
          <mesh
            key={`${n}${side}`}
            geometry={lobes[i]}
            position={[0, 0, cylinderZ(n) + side * VALVE_Z]}
            castShadow
          >
            {steel}
          </mesh>
        )),
      )}
      <mesh geometry={sprocket} position={[0, 0, CHAIN_Z]}>
        {steel}
      </mesh>
      {/* MIVEC: the drum that turns the shaft ahead of its sprocket */}
      <mesh position={[0, 0, CHAIN_Z + 0.018]} rotation={LAY_ALONG_Z}>
        <cylinderGeometry args={[0.034, 0.034, 0.024, 32]} />
        <PartMaterial id="camshafts" color={DARK_STEEL} finish="metal" />
      </mesh>
    </group>
  );
}

const LINK = 0.008;
const Z_AXIS = new Vector3(0, 0, 1);
const LARGE = new Vector3(1, 1, 1);
const SMALL = new Vector3(0.8, 0.65, 1.25);

function TimingChain() {
  const links = useRef<InstancedMesh>(null);
  const loop = useMemo(() => beltLoop(CHAIN_WHEELS), []);
  const count = 2 * Math.round(loop.length / LINK / 2);
  const scratch = useMemo(
    () => ({ matrix: new Matrix4(), turn: new Quaternion(), place: new Vector3() }),
    [],
  );
  useFrame(() => {
    if (!links.current) return;
    const travelled = -motion.turns * 2 * Math.PI * CRANK_SPROCKET;
    const { matrix, turn, place } = scratch;
    for (let i = 0; i < count; i++) {
      const p = loop.at(travelled + (i / count) * loop.length);
      place.set(p.x, p.y, CHAIN_Z);
      turn.setFromAxisAngle(Z_AXIS, p.angle);
      links.current.setMatrixAt(i, matrix.compose(place, turn, i % 2 ? LARGE : SMALL));
    }
    links.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <PartGroup id="timing-chain">
      {/* Links move every frame, so the outline used for hiding must not be cached. */}
      <instancedMesh ref={links} args={[undefined, undefined, count]} frustumCulled={false}>
        <boxGeometry args={[LINK * 0.92, 0.0065, 0.009]} />
        <PartMaterial id="timing-chain" color={DARK_STEEL} finish="metal" />
      </instancedMesh>
    </PartGroup>
  );
}

/** Coloured gas above each piston. The colour names the stroke. */
function Gas() {
  const cylinders = useRef<(Mesh | null)[]>([]);
  const visible = useCar(({ mode, selected }) => {
    if (mode === 'solid' || mode === 'explode') return false;
    return mode === 'cut' || selected === null || GAS_PARTS.includes(selected);
  });
  useFrame(() => {
    const { running, cranking } = car.engine;
    CYLINDERS.forEach((n, i) => {
      const mesh = cylinders.current[i];
      if (!mesh) return;
      mesh.visible = running || cranking;
      const crown = pistonCrownY(n, motion.crank);
      const top = DECK_Y + 0.008;
      mesh.position.setY((crown + top) / 2);
      mesh.scale.setY(top - crown);
      const phase = cylinderPhase(n, motion.crank);
      const stroke = strokeName(phase);
      const material = mesh.material as MeshBasicMaterial;
      const burning = burns(n, car.engine, car.faults);
      material.color.set(
        stroke === 'power' && !burning ? STROKES.intake.color : STROKES[stroke].color,
      );
      // Burning gas is brightest at the start and fades as it pushes the piston down.
      material.opacity = stroke === 'power' && burning ? 0.95 - 0.35 * (phase / 180) : 0.45;
    });
  });
  if (!visible) return null;
  return CYLINDERS.map((n, i) => (
    <mesh
      key={n}
      position={[CRANK.x, 0, cylinderZ(n)]}
      ref={(node) => {
        cylinders.current[i] = node;
      }}
    >
      <cylinderGeometry args={[BORE_RADIUS - 0.001, BORE_RADIUS - 0.001, 1, 32]} />
      <meshBasicMaterial transparent depthWrite={false} toneMapped={false} />
    </mesh>
  ));
}
const GAS_PARTS: readonly (string | null)[] = [
  'pistons',
  'crankshaft',
  'camshafts',
  'valves',
  'engine-block',
  'cylinder-head',
  'ignition-coils',
];

export function MovingParts() {
  return (
    <>
      <Crankshaft />
      <Pistons />
      <Valves />
      <PartGroup id="camshafts">
        {KINDS.map((kind) => (
          <Camshaft key={kind} kind={kind} />
        ))}
      </PartGroup>
      <TimingChain />
      <Gas />
    </>
  );
}
