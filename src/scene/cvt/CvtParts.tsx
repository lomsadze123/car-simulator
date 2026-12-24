import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  MathUtils,
  Matrix4,
  Quaternion,
  Vector3,
  type Group,
  type InstancedMesh,
  type Mesh,
  type MeshBasicMaterial,
} from 'three';
import type { PartId } from '../../data/parts';
import { PIECES } from '../../data/pieces';
import type { Vec3 } from '../../data/views';
import { BELT_LENGTH, FINAL_TEETH, planetary, PLANET_TEETH } from '../../sim/kinematics';
import { CVT } from '../../sim/params';
import { car } from '../../store/drive';
import { motion } from '../../store/motion';
import { useCar } from '../../store/useCar';
import { ALLOY, COPPER, DARK_STEEL, PLASTIC, RUBBER, STEEL } from '../engine/colors';
import { beltLoop } from '../engine/loop';
import { band } from '../engine/shapes';
import { Rocking } from '../engine/Rocking';
import { PartGroup } from '../PartGroup';
import { PartMaterial } from '../PartMaterial';
import { FRONT_AXLE, WHEEL_RADIUS } from '../chassis/layout';
import { Between } from '../suspension/Between';
import { carried } from '../suspension/layout';
import { cornerPose, type Side } from '../suspension/pose';
import { Corner, EachSide } from '../suspension/Riding';
import { CoolerAndHoses, SelectorSwitch } from './CvtOutside';
import {
  DIFF,
  IDLER,
  meshAngle,
  PRIMARY,
  pulleyPose,
  SECONDARY,
  SHAFT_RADIUS,
  SHEAVE_RADIUS,
  SLOPE,
  STAGE,
  Z,
} from './layout';
import {
  beltPlate,
  bevelGear,
  bladedBowl,
  boot,
  casePlate,
  converterCover,
  disc,
  gear,
  jointCup,
  ringGear,
  shaft,
  sheave,
  stator,
  turned,
} from './shapes';

/** In D the engine and the wheels both turn clockwise, seen from the car's right side. */
const angleOf = (turns: number) => -2 * Math.PI * turns;

/** Turns its content around z by an angle that is read again for every frame. */
function Turning({
  at,
  angle,
  children,
}: {
  at: readonly [number, number, number];
  angle: () => number;
  children: ReactNode;
}) {
  const group = useRef<Group>(null);
  useFrame(() => {
    if (group.current) group.current.rotation.z = angle();
  });
  return (
    <group position={[...at]} ref={group}>
      {children}
    </group>
  );
}

function Piece(props: {
  id: PartId;
  geometry: BufferGeometry;
  color: string;
  z?: number;
  turn?: number;
}) {
  return (
    <mesh
      geometry={props.geometry}
      position={[0, 0, props.z ?? 0]}
      rotation={[0, 0, props.turn ?? 0]}
      castShadow
      receiveShadow
    >
      <PartMaterial id={props.id} color={props.color} finish="metal" piece />
    </mesh>
  );
}

function TorqueConverter() {
  const id = 'torque-converter';
  const colors = PIECES[id];
  const shapes = useMemo(
    () => ({
      cover: converterCover(),
      impeller: bladedBowl(-1, 23),
      turbine: bladedBowl(1, 25),
      hub: turned([
        [0.012, 0.006],
        [0.058, 0.005],
        [0.058, 0.008],
        [0.024, 0.012],
        [0.024, 0.03],
        [0.012, 0.03],
      ]),
      stator: stator(),
      lock: turned([
        [0.026, -0.0015],
        [0.118, -0.0015],
        [0.118, 0.0015],
        [0.026, 0.0015],
      ]),
      shaft: shaft(0.011, 0.03, Z.planetary - Z.converter + 0.012),
    }),
    [],
  );
  const lock = useRef<Group>(null);
  useFrame(() => {
    lock.current?.position.setZ(MathUtils.lerp(0.0305, 0.0335, car.cvt.lockup));
  });
  const at = [PRIMARY.x, PRIMARY.y, Z.converter] as const;
  return (
    <PartGroup id={id}>
      <Turning at={at} angle={() => angleOf(motion.turns)}>
        <Piece id={id} geometry={shapes.cover} color={colors.engineSide.color} />
        <Piece id={id} geometry={shapes.impeller} color={colors.engineSide.color} />
      </Turning>
      <Turning at={at} angle={() => angleOf(motion.turbine)}>
        <Piece id={id} geometry={shapes.turbine} color={colors.cvtSide.color} />
        <Piece id={id} geometry={shapes.hub} color={colors.cvtSide.color} />
        <Piece id={id} geometry={shapes.shaft} color={colors.cvtSide.color} />
        <group ref={lock}>
          <Piece id={id} geometry={shapes.lock} color={colors.lock.color} />
        </group>
      </Turning>
      <Turning at={at} angle={() => angleOf(motion.stator)}>
        <Piece id={id} geometry={shapes.stator} color={colors.stator.color} />
      </Turning>
    </PartGroup>
  );
}

const PAIRS = [0, 1, 2, 3];
const RING_PITCH = 0.062;
const TOOTH = RING_PITCH / PLANET_TEETH.ring;
/** Places and resting angles of the gears, so that all teeth fall into each other. */
const PLANETS = (() => {
  const { sun, ring, small } = PLANET_TEETH;
  const inner = (sun + small) * TOOTH;
  const outer = (ring - small) * TOOTH;
  const apart = 2 * small * TOOTH;
  const ahead = Math.acos((inner ** 2 + outer ** 2 - apart ** 2) / (2 * inner * outer));
  const pairs = PAIRS.map((n) => {
    const a = (n / PAIRS.length) * 2 * Math.PI;
    const one = { x: inner * Math.cos(a), y: inner * Math.sin(a) };
    const two = { x: outer * Math.cos(a + ahead), y: outer * Math.sin(a + ahead) };
    const oneAngle = meshAngle({ teeth: sun, angle: 0 }, small, a);
    const between = Math.atan2(two.y - one.y, two.x - one.x);
    const twoAngle = meshAngle({ teeth: small, angle: oneAngle }, small, between);
    return { one: { ...one, angle: oneAngle }, two: { ...two, angle: twoAngle } };
  });
  const first = pairs[0]?.two.angle ?? 0;
  const offset = ((ahead - first) * small) / (2 * Math.PI);
  return { pairs, ringAngle: ahead - ((offset - 0.5) * 2 * Math.PI) / ring };
})();

function ForwardAndReverse() {
  const id = 'planetary';
  const colors = PIECES[id];
  const shapes = useMemo(
    () => ({
      sun: gear(PLANET_TEETH.sun * TOOTH, PLANET_TEETH.sun, 0.02, 0.011),
      small: gear(PLANET_TEETH.small * TOOTH, PLANET_TEETH.small, 0.018, 0.003),
      ring: ringGear(RING_PITCH, PLANET_TEETH.ring, 0.02, 0.068),
      carrier: disc(0.022, 0.058, 0.004, 'outside'),
      pin: shaft(0.0032, 0, 0.034),
      bar: shaft(0.003, 0, -0.036),
      sunShaft: shaft(0.012, 0, -0.052),
      frictionDisc: disc(0.014, 0.046, 0.002, 'inside'),
      steelDisc: disc(0.024, 0.054, 0.002, 'outside'),
      ringDisc: disc(0.068, 0.076, 0.002, 'inside'),
      brakeDisc: disc(0.071, 0.081, 0.002, 'outside'),
      end: turned([
        [0, -0.002],
        [0.056, -0.002],
        [0.056, 0.002],
        [0, 0.002],
      ]),
    }),
    [],
  );
  const small = useRef<(Group | null)[]>([]);
  const packs = useRef<Record<string, (Group | null)[]>>({});
  const inPack = (name: string, index: number) => (node: Group | null) => {
    (packs.current[name] ??= [])[index] = node;
  };

  useFrame(() => {
    const speeds = planetary(angleOf(motion.turbine), angleOf(motion.primary));
    const carrier = angleOf(motion.primary);
    PLANETS.pairs.forEach(({ one, two }, i) => {
      const [first, second] = [small.current[i * 2], small.current[i * 2 + 1]];
      if (first) first.rotation.z = one.angle + speeds.inner - carrier;
      if (second) second.rotation.z = two.angle + speeds.outer - carrier;
    });

    // A closed pack has no gaps between its discs. That is how you see which one works.
    const reverse = car.controls.selector === 'R';
    const spread = (closed: number) => MathUtils.lerp(0.0048, 0.0024, closed);
    const stack = (name: string, middle: number, step: number, offset: number) =>
      packs.current[name]?.forEach((node, i) =>
        node?.position.setZ(middle + ((i - 1) * 2 + offset) * step),
      );
    const forward = spread(reverse ? 0 : car.cvt.clutch);
    stack('friction', Z.clutch - Z.planetary, forward, 0);
    stack('steel', Z.clutch - Z.planetary, forward, 1);
    const brake = spread(reverse ? car.cvt.clutch : 0);
    stack('ring', 0, brake, 0);
    stack('case', 0, brake, 1);
  });

  const at = [PRIMARY.x, PRIMARY.y, Z.planetary] as const;
  const DISCS = [0, 1, 2];
  return (
    <PartGroup id={id}>
      <Turning at={at} angle={() => angleOf(motion.turbine)}>
        <Piece id={id} geometry={shapes.sun} color={colors.sun.color} />
        <Piece id={id} geometry={shapes.sunShaft} color={colors.sun.color} />
        {DISCS.map((i) => (
          <group key={i} ref={inPack('friction', i)}>
            <Piece id={id} geometry={shapes.frictionDisc} color={colors.sun.color} />
          </group>
        ))}
      </Turning>

      <Turning at={at} angle={() => angleOf(motion.primary)}>
        <Piece id={id} geometry={shapes.carrier} color={colors.carrier.color} z={-0.015} />
        <Piece id={id} geometry={shapes.end} color={colors.carrier.color} z={-0.054} />
        {[0, 1, 2, 3].map((i) => {
          const a = ((i + 0.5) / 4) * 2 * Math.PI;
          return (
            <group key={i} position={[0.053 * Math.cos(a), 0.053 * Math.sin(a), -0.016]}>
              <Piece id={id} geometry={shapes.bar} color={colors.carrier.color} />
            </group>
          );
        })}
        {DISCS.map((i) => (
          <group key={i} ref={inPack('steel', i)}>
            <Piece id={id} geometry={shapes.steelDisc} color={colors.carrier.color} />
          </group>
        ))}
        {PLANETS.pairs.flatMap((pair, i) =>
          [pair.one, pair.two].map((place, j) => (
            <group key={`${i}${j}`} position={[place.x, place.y, 0]}>
              <Piece id={id} geometry={shapes.pin} color={colors.carrier.color} z={-0.02} />
              <group
                ref={(node) => {
                  small.current[i * 2 + j] = node;
                }}
              >
                <Piece id={id} geometry={shapes.small} color={colors.small.color} />
              </group>
            </group>
          )),
        )}
      </Turning>

      <Turning
        at={at}
        angle={() =>
          PLANETS.ringAngle + planetary(angleOf(motion.turbine), angleOf(motion.primary)).ring
        }
      >
        <Piece id={id} geometry={shapes.ring} color={colors.ring.color} />
        {DISCS.map((i) => (
          <group key={i} ref={inPack('ring', i)}>
            <Piece id={id} geometry={shapes.ringDisc} color={colors.ring.color} />
          </group>
        ))}
      </Turning>
      <group position={[...at]}>
        {DISCS.map((i) => (
          <group key={i} ref={inPack('case', i)}>
            <Piece id={id} geometry={shapes.brakeDisc} color={DARK_STEEL} />
          </group>
        ))}
      </group>
    </PartGroup>
  );
}

/** Where the oil pushes from: a plate on the shaft behind each sliding half. */
const PISTON_Z = { primary: Z.pulleys - 0.06, secondary: Z.pulleys + 0.06 } as const;
const BACK = SHEAVE_RADIUS * SLOPE + 0.005;

function Pulley({ side }: { side: 'primary' | 'secondary' }) {
  const id = 'cvt-pulleys';
  const colors = PIECES[id];
  const first = side === 'primary';
  const { x, y } = first ? PRIMARY : SECONDARY;
  /** Direction from the belt to the sliding half. */
  const slides = first ? -1 : 1;
  const shapes = useMemo(
    () => ({
      half: sheave(),
      piston: disc(SHAFT_RADIUS * 0.9, 0.046, 0.006, 'outside'),
      shaft: first
        ? shaft(SHAFT_RADIUS, Z.clutch - 0.018, -0.385)
        : shaft(SHAFT_RADIUS * 0.95, Z.firstGears + 0.03, -0.385),
    }),
    [first],
  );
  const sliding = useRef<Group>(null);
  const oil = useRef<Mesh>(null);
  useFrame(() => {
    const { movingZ } = pulleyPose(car.cvt.ratio)[side];
    sliding.current?.position.setZ(movingZ);
    if (!oil.current) return;
    const back = movingZ + slides * BACK;
    const plate = PISTON_Z[side];
    oil.current.position.setZ((back + plate) / 2);
    oil.current.scale.setY(Math.abs(plate - back));
    const material = oil.current.material as MeshBasicMaterial;
    material.opacity = 0.12 + 0.78 * Math.min(1, car.cvt.pressure / (CVT.maxPressure * 0.7));
  });
  return (
    <Turning at={[x, y, 0]} angle={() => angleOf(motion[side])}>
      <Piece id={id} geometry={shapes.shaft} color={colors.fixed.color} />
      {/* The halves are the same shape, turned around to face each other. */}
      <group position={[0, 0, pulleyPose(1)[side].fixedZ]} rotation={[first ? 0 : Math.PI, 0, 0]}>
        <Piece id={id} geometry={shapes.half} color={colors.fixed.color} />
      </group>
      <group ref={sliding}>
        <group rotation={[first ? Math.PI : 0, 0, 0]}>
          <Piece id={id} geometry={shapes.half} color={colors.sliding.color} />
        </group>
      </group>
      <Piece id={id} geometry={shapes.piston} color={colors.fixed.color} z={PISTON_Z[side]} />
      <mesh ref={oil} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.042, 0.042, 1, 40]} />
        <meshBasicMaterial color={colors.oil.color} transparent depthWrite={false} />
      </mesh>
    </Turning>
  );
}

const PLATES = Math.round(BELT_LENGTH / 0.004);
const RING_STEPS = 96;
const RING_EDGES = [
  [0.0045, 0.012],
  [-0.012, -0.0045],
] as const;
const Z_AXIS = new Vector3(0, 0, 1);
const ONE = new Vector3(1, 1, 1);

/** The path of the belt at this ratio, with its small sideways shift. */
function beltPath(ratio: number) {
  const { primary, secondary } = pulleyPose(ratio);
  const loop = beltLoop([
    { ...PRIMARY, r: primary.radius },
    { ...SECONDARY, r: secondary.radius },
  ]);
  const dx = SECONDARY.x - PRIMARY.x;
  const dy = SECONDARY.y - PRIMARY.y;
  const at = (distance: number) => {
    const p = loop.at(distance);
    const along = ((p.x - PRIMARY.x) * dx + (p.y - PRIMARY.y) * dy) / (dx * dx + dy * dy);
    const z = MathUtils.lerp(primary.beltZ, secondary.beltZ, MathUtils.clamp(along, 0, 1));
    return { ...p, z };
  };
  return { ratio, length: loop.length, at };
}

function ringStrip(): BufferGeometry {
  const geometry = new BufferGeometry();
  const count = (RING_STEPS + 1) * 2;
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(count * 3), 3));
  const faces: number[] = [];
  for (let i = 0; i < RING_STEPS; i++) {
    const a = i * 2;
    faces.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  geometry.setIndex(faces);
  return geometry;
}

/** Moves one set of rings to the current path of the belt. */
function layRing(strip: BufferGeometry, side: number, path: ReturnType<typeof beltPath>) {
  const position = strip.getAttribute('position');
  const normal = strip.getAttribute('normal');
  for (let i = 0; i <= RING_STEPS; i++) {
    const p = path.at((i / RING_STEPS) * path.length);
    const [nx, ny] = [Math.sin(p.angle), -Math.cos(p.angle)];
    RING_EDGES[side]?.forEach((edge, j) => {
      position.setXYZ(i * 2 + j, p.x + nx * 0.0012, p.y + ny * 0.0012, p.z + edge);
      normal.setXYZ(i * 2 + j, nx, ny, 0);
    });
  }
  position.needsUpdate = true;
  normal.needsUpdate = true;
}

function SteelBelt() {
  const id = 'cvt-pulleys';
  const plates = useRef<InstancedMesh>(null);
  const shape = useMemo(() => beltPlate(0.0033), []);
  const strips = useMemo(() => RING_EDGES.map(ringStrip), []);
  const path = useRef<ReturnType<typeof beltPath> | null>(null);
  const scratch = useMemo(
    () => ({ matrix: new Matrix4(), turn: new Quaternion(), place: new Vector3() }),
    [],
  );

  useFrame(() => {
    if (!plates.current) return;
    if (!path.current || Math.abs(path.current.ratio - car.cvt.ratio) > 1e-5) {
      path.current = beltPath(car.cvt.ratio);
      for (const [i, strip] of strips.entries()) layRing(strip, i, path.current);
    }
    const { at, length } = path.current;
    const { matrix, turn, place } = scratch;
    for (let i = 0; i < PLATES; i++) {
      const p = at((i / PLATES) * length - motion.belt);
      turn.setFromAxisAngle(Z_AXIS, p.angle);
      plates.current.setMatrixAt(i, matrix.compose(place.set(p.x, p.y, p.z), turn, ONE));
    }
    plates.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh
        ref={plates}
        args={[shape, undefined, PLATES]}
        frustumCulled={false}
        castShadow
      >
        <PartMaterial id={id} color={PIECES[id].belt.color} finish="metal" piece />
      </instancedMesh>
      {strips.map((strip, i) => (
        <mesh key={i} geometry={strip} frustumCulled={false}>
          <PartMaterial id={id} color={STEEL} finish="metal" piece />
        </mesh>
      ))}
    </>
  );
}

/** Resting angles, so that the teeth of the final drive fall into each other. */
const direction = (from: { x: number; y: number }, to: { x: number; y: number }) =>
  Math.atan2(to.y - from.y, to.x - from.x);
const IDLER_REST = meshAngle(
  { teeth: FINAL_TEETH.output, angle: 0 },
  FINAL_TEETH.idlerIn,
  direction(SECONDARY, IDLER),
);
const RING_REST = meshAngle(
  { teeth: FINAL_TEETH.idlerOut, angle: 0 },
  FINAL_TEETH.ring,
  direction(IDLER, DIFF),
);

function FinalDrive() {
  const id = 'differential';
  const colors = PIECES[id];
  const shapes = useMemo(
    () => ({
      output: gear(STAGE.output, FINAL_TEETH.output, 0.018, 0.017),
      idlerIn: gear(STAGE.idlerIn, FINAL_TEETH.idlerIn, 0.016, 0.014, 6),
      idlerOut: gear(STAGE.idlerOut, FINAL_TEETH.idlerOut, 0.026, 0.01),
      idlerShaft: shaft(0.013, -0.225, -0.115),
      ring: gear(STAGE.ring, FINAL_TEETH.ring, 0.022, 0.056),
      flange: disc(0.02, 0.06, 0.006, 'outside'),
      side: bevelGear(0.027, 18, 0.014),
      spider: bevelGear(0.019, 12, 0.012),
      pin: shaft(0.006, -0.046, 0.046),
    }),
    [],
  );
  const housing = <PartMaterial id={id} color={DARK_STEEL} finish="metal" piece />;
  const middle = Z.differential;
  return (
    <PartGroup id={id}>
      <Turning at={[SECONDARY.x, SECONDARY.y, 0]} angle={() => angleOf(motion.secondary)}>
        <Piece id={id} geometry={shapes.output} color={colors.first.color} z={Z.firstGears} />
      </Turning>
      <Turning
        at={[IDLER.x, IDLER.y, 0]}
        angle={() => -angleOf((motion.secondary * FINAL_TEETH.output) / FINAL_TEETH.idlerIn)}
      >
        <Piece id={id} geometry={shapes.idlerShaft} color={DARK_STEEL} />
        <Piece
          id={id}
          geometry={shapes.idlerIn}
          color={colors.first.color}
          z={Z.firstGears}
          turn={IDLER_REST}
        />
        <Piece id={id} geometry={shapes.idlerOut} color={colors.second.color} z={Z.secondGears} />
      </Turning>
      <Turning at={[DIFF.x, DIFF.y, 0]} angle={() => angleOf(motion.wheel)}>
        <Piece
          id={id}
          geometry={shapes.ring}
          color={colors.second.color}
          z={Z.secondGears}
          turn={RING_REST}
        />
        <Piece id={id} geometry={shapes.flange} color={DARK_STEEL} z={Z.secondGears - 0.013} />
        <Piece id={id} geometry={shapes.flange} color={DARK_STEEL} z={middle - 0.038} />
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.05, 0, middle]} castShadow>
            <boxGeometry args={[0.012, 0.036, 0.078]} />
            {housing}
          </mesh>
        ))}
        {/* Driving straight on, these four gears turn together with their housing. */}
        {([1, -1] as const).map((side) => (
          <group key={side}>
            <group
              position={[0, 0, middle + side * 0.022]}
              rotation={[side === 1 ? Math.PI : 0, 0, 0]}
            >
              <Piece id={id} geometry={shapes.side} color={colors.inside.color} />
            </group>
            <group
              position={[side * 0.029, 0, middle]}
              rotation={[0, side === 1 ? -Math.PI / 2 : Math.PI / 2, 0]}
            >
              <Piece id={id} geometry={shapes.spider} color={colors.inside.color} />
            </group>
          </group>
        ))}
        <group position={[0, 0, middle]} rotation={[0, Math.PI / 2, 0]}>
          <Piece id={id} geometry={shapes.pin} color={DARK_STEEL} />
        </group>
      </Turning>
    </PartGroup>
  );
}

/**
 * Shaft to one front wheel, drawn for the right side. `inner` and `outer` are the places of its two
 * joints. The middle piece follows the wheel up, down and around bends.
 */
function DriveShaft(props: { side: Side; from: number; inner: number; outer: number }) {
  const { side, from, inner, outer } = props;
  const rest = outer - inner;
  const shapes = useMemo(
    () => ({
      stub: shaft(0.013, from, inner),
      shaft: shaft(0.012, 0, 1),
      hub: shaft(0.014, outer, 0.7),
      cup: jointCup(0.043, 0.045),
      bell: jointCup(0.044, 0.034),
      innerBoot: boot(0.036, 0.016, 0.045),
      outerBoot: boot(0.038, 0.016, 0.035),
    }),
    [from, inner, outer],
  );
  const spinning = useRef<Group>(null);
  const middle = useRef<Group>(null);
  const far = useRef<Group>(null);
  useFrame(() => {
    if (spinning.current) spinning.current.rotation.y = angleOf(motion.wheel);
  });
  const id = 'drive-shafts';
  const steel = <PartMaterial id={id} color={DARK_STEEL} finish="metal" />;
  const rubber = <PartMaterial id={id} color={RUBBER} />;
  const wheelJoint = (): Vec3 =>
    carried([FRONT_AXLE, WHEEL_RADIUS, outer], cornerPose(car, true, side, motion.wheel));
  return (
    <>
      <Turning at={[DIFF.x, DIFF.y, 0]} angle={() => angleOf(motion.wheel)}>
        <mesh geometry={shapes.stub}>{steel}</mesh>
        <mesh geometry={shapes.cup} position={[0, 0, inner]} castShadow>
          {steel}
        </mesh>
      </Turning>
      <Between
        from={() => [DIFF.x, DIFF.y, inner]}
        to={wheelJoint}
        onLength={(length) => {
          if (middle.current) middle.current.scale.z = length;
          if (far.current) far.current.position.z = length - 0.017;
        }}
      >
        <group ref={spinning}>
          {/* Shapes here run along z. */}
          <group rotation={[-Math.PI / 2, 0, 0]}>
            <group ref={middle} scale={[1, 1, rest]}>
              <mesh geometry={shapes.shaft} castShadow>
                {steel}
              </mesh>
            </group>
            <mesh geometry={shapes.innerBoot} position={[0, 0, 0.0225]} castShadow>
              {rubber}
            </mesh>
            {/* Boots start at their joint and get narrower away from it. */}
            <group ref={far} position={[0, 0, rest - 0.017]}>
              <mesh geometry={shapes.outerBoot} rotation={[Math.PI, 0, 0]} castShadow>
                {rubber}
              </mesh>
            </group>
          </group>
        </group>
      </Between>
      <Corner front side={side}>
        <Turning at={[FRONT_AXLE, WHEEL_RADIUS, 0]} angle={() => angleOf(motion.wheel)}>
          <mesh geometry={shapes.hub}>{steel}</mesh>
          <mesh geometry={shapes.bell} position={[0, 0, outer]} castShadow>
            {steel}
          </mesh>
        </Turning>
      </Corner>
    </>
  );
}

function CvtCase() {
  const id = 'cvt-case';
  // The cutaway also takes the side cover off, because the belt is best seen from there.
  const open = useCar((state) => state.mode === 'cut');
  const shapes = useMemo(() => {
    const outline = beltLoop([
      { ...PRIMARY, r: 0.145 },
      { ...SECONDARY, r: 0.108 },
      { ...DIFF, r: 0.112 },
    ]);
    const axle = { ...DIFF, r: 0.022 };
    return {
      wall: band(outline, 0.007, 0.408),
      rib: band(outline, 0.014, 0.01),
      cover: casePlate(outline, 0.008, [axle]),
      front: casePlate(outline, 0.006, [axle, { ...PRIMARY, r: 0.139 }]),
    };
  }, []);
  const metal = <PartMaterial id={id} color={ALLOY} />;
  return (
    <PartGroup id={id}>
      <mesh geometry={shapes.wall} position={[0, 0, -0.208]} castShadow receiveShadow>
        {metal}
      </mesh>
      {[-0.01, -0.14, -0.275, -0.405].map((z) => (
        <mesh key={z} geometry={shapes.rib} position={[0, 0, z]} castShadow>
          {metal}
        </mesh>
      ))}
      <mesh geometry={shapes.front} position={[0, 0, -0.008]}>
        {metal}
      </mesh>
      {!open && (
        <mesh geometry={shapes.cover} position={[0, 0, Z.caseEnd + 0.004]} castShadow receiveShadow>
          {metal}
        </mesh>
      )}
      {/* Foot under the transmission mount */}
      <mesh position={[1.45, 0.645, -0.395]} castShadow>
        <boxGeometry args={[0.07, 0.08, 0.04]} />
        {metal}
      </mesh>
    </PartGroup>
  );
}

function ValveBody() {
  const id = 'valve-body';
  return (
    <PartGroup id={id}>
      <RoundedBox
        args={[0.15, 0.022, 0.19]}
        radius={0.004}
        position={[1.475, 0.314, -0.29]}
        castShadow
      >
        <PartMaterial id={id} color={ALLOY} />
      </RoundedBox>
      <RoundedBox
        args={[0.14, 0.016, 0.18]}
        radius={0.004}
        position={[1.475, 0.294, -0.29]}
        castShadow
      >
        <PartMaterial id={id} color={COPPER} />
      </RoundedBox>
      {/* Electric valves that set the pressures */}
      {[-0.35, -0.32, -0.29, -0.26, -0.23].map((z) => (
        <group key={z} position={[1.558, 0.309, z]} rotation={[0, 0, Math.PI / 2]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.0095, 0.0095, 0.03, 20]} />
            <PartMaterial id={id} color={STEEL} finish="metal" />
          </mesh>
          <mesh position={[0, -0.019, 0]}>
            <boxGeometry args={[0.012, 0.01, 0.014]} />
            <PartMaterial id={id} color={PLASTIC} />
          </mesh>
        </group>
      ))}
    </PartGroup>
  );
}

/** Distances from the middle of the car, each towards its own side. */
const LEFT_SHAFT = { from: 0.235, inner: 0.447 };
const RIGHT_SHAFT = { from: -0.13, inner: 0.045 };

export function Cvt() {
  return (
    <>
      <Rocking>
        <TorqueConverter />
        <ForwardAndReverse />
        <PartGroup id="cvt-pulleys">
          <Pulley side="primary" />
          <Pulley side="secondary" />
          <SteelBelt />
        </PartGroup>
        <FinalDrive />
        <ValveBody />
        <CvtCase />
        <CoolerAndHoses />
        <SelectorSwitch />
      </Rocking>
      {/* Held by the wheels at their outer ends. */}
      <PartGroup id="drive-shafts">
        <EachSide>
          {(side) => (
            <DriveShaft side={side} {...(side === 1 ? RIGHT_SHAFT : LEFT_SHAFT)} outer={0.615} />
          )}
        </EachSide>
      </PartGroup>
    </>
  );
}
