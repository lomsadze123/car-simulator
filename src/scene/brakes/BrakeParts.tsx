import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Color, MathUtils, type Group } from 'three';
import { PIECES } from '../../data/pieces';
import { car, useDrive } from '../../store/drive';
import { bar, merge } from '../body/geometry';
import { Rolling, Solid } from '../chassis/Chassis';
import { WHEEL_RADIUS } from '../chassis/layout';
import { rod } from '../chassis/shapes';
import { DARK_STEEL, PLASTIC, RUBBER, STEEL } from '../engine/colors';
import { PartGroup } from '../PartGroup';
import { PartMaterial } from '../PartMaterial';
import { Bending } from '../suspension/Bending';
import type { Side } from '../suspension/pose';
import { Corner, EachSide } from '../suspension/Riding';
import {
  ABS,
  ARM,
  AXLES,
  BOOSTER,
  CABLES,
  CALIPER_DEPTH,
  HAND_LEVER,
  LEAKING_LINE,
  LINES,
  LINING,
  MASTER,
  MASTER_LINES,
  padPlaces,
  PISTON_AT,
  PLATE,
  TANK,
  VACUUM_HOSE,
  type Axle,
} from './layout';
import { caliperBody, padShape, pistonShape, plateShape, solidDisc, ventedDisc } from './shapes';

/** The recall fault is shown on the driver's side. */
const LEFT: Side = -1;

const HOT = new Color('#d0622a');
/** More orange with heat, so that you can see it. Real steel shines only when it is very hot. */
function heatLook(celsius: number) {
  const color = new Color(PIECES['front-brakes'].disc.color);
  color.lerp(HOT, MathUtils.smoothstep(celsius, 50, 320));
  return { color: `#${color.getHexString()}`, light: MathUtils.smoothstep(celsius, 430, 700) };
}
const inSteps = (celsius: number) => Math.round(celsius / 10) * 10;

function Disc({ axle, side }: { axle: Axle; side: Side }) {
  const { id, x, z, disc, half } = axle;
  const shape = useMemo(
    () => (id === 'front-brakes' ? ventedDisc(disc, half) : solidDisc(disc, half)),
    [id, disc, half],
  );
  const celsius = useDrive(({ live: { brakes } }) =>
    inSteps(
      id === 'front-brakes' ? brakes.front : side === LEFT ? brakes.rearLeft : brakes.rearRight,
    ),
  );
  const uneven = useDrive(({ live }) => id === 'front-brakes' && live.faults['disc-warped'] > 0);
  return (
    <Rolling at={[x, WHEEL_RADIUS, z]}>
      <mesh geometry={shape} rotation={[uneven ? 0.045 : 0, 0, 0]} castShadow receiveShadow>
        <PartMaterial id={id} {...heatLook(celsius)} finish="metal" piece spared={!uneven} />
      </mesh>
    </Rolling>
  );
}

/** True while something presses the pads of this wheel on the disc. */
function squeezed(id: Axle['id'], side: Side): boolean {
  const { brakes, controls, faults } = car;
  if (brakes.pressure > 1) return true;
  if (id === 'front-brakes') return false;
  return (
    (controls.parkingBrake && faults['park-adjuster'] === 0) ||
    (side === LEFT && faults['caliper-stuck'] > 0)
  );
}

function armAngle(side: Side): number {
  const { controls, faults } = car;
  if (controls.parkingBrake) return faults['park-adjuster'] > 0 ? ARM.tooFar : ARM.pulled;
  return side === LEFT && faults['caliper-stuck'] > 0 ? ARM.pulled : ARM.free;
}

function Caliper({ axle, side }: { axle: Axle; side: Side }) {
  const { id, x, z, disc, turn } = axle;
  const pieces = PIECES[id];
  const shapes = useMemo(
    () => ({
      body: caliperBody(axle),
      pad: padShape(disc),
      plate: plateShape(disc, PLATE),
      piston: pistonShape(),
      arm: rod([0, 0, 0], [0, ARM.length, 0], 0.0065),
      shaft: rod([0, 0, -0.012], [0, 0, 0.014], 0.011),
    }),
    [axle, disc],
  );
  const body = useRef<Group>(null);
  const inner = useRef<Group>(null);
  const outer = useRef<Group>(null);
  const arm = useRef<Group>(null);
  const press = useRef(0);
  const worn = useDrive(({ live }) => id === 'front-brakes' && live.faults['pads-worn'] > 0);
  const sticks = useDrive(
    ({ live: { faults } }) =>
      id === 'rear-brakes' &&
      (faults['park-adjuster'] > 0 || (side === LEFT && faults['caliper-stuck'] > 0)),
  );
  const lining = worn ? LINING.worn : LINING.fresh;

  useFrame((_, delta) => {
    press.current = MathUtils.damp(press.current, squeezed(id, side) ? 1 : 0, 9, delta);
    const places = padPlaces(axle, press.current, lining);
    if (inner.current) inner.current.position.z = places.inner;
    if (outer.current) outer.current.position.z = places.outer;
    if (body.current) body.current.position.z = places.caliper;
    if (arm.current) {
      const { rotation } = arm.current;
      rotation.z = MathUtils.damp(rotation.z, armAngle(side), 9, delta);
    }
  });

  const pad = (
    <>
      <mesh geometry={shapes.pad} scale={[1, 1, lining]} castShadow>
        <PartMaterial id={id} color={pieces.pads.color} piece spared={!worn} />
      </mesh>
      <group position={[0, 0, lining]}>
        <mesh geometry={shapes.plate} castShadow>
          <PartMaterial id={id} color={DARK_STEEL} finish="metal" piece spared={!worn} />
        </mesh>
      </group>
    </>
  );
  return (
    <group position={[x, WHEEL_RADIUS, z]}>
      <group rotation={[0, 0, turn]}>
        <group ref={outer}>{pad}</group>
        <group ref={inner}>
          <group scale={[1, 1, -1]}>{pad}</group>
          <mesh geometry={shapes.piston} position={[0, 0, -lining - PLATE]} castShadow>
            <PartMaterial id={id} color={pieces.piston.color} finish="metal" piece spared />
          </mesh>
        </group>
        <group ref={body}>
          <mesh geometry={shapes.body} castShadow receiveShadow>
            <PartMaterial
              id={id}
              color={pieces.caliper.color}
              finish="metal"
              piece
              spared={!sticks}
            />
          </mesh>
        </group>
      </group>
      {id === 'rear-brakes' && (
        <group
          position={[
            PISTON_AT * Math.cos(turn),
            PISTON_AT * Math.sin(turn),
            -CALIPER_DEPTH - 0.008,
          ]}
        >
          <mesh geometry={shapes.shaft}>
            <PartMaterial id={id} color={DARK_STEEL} finish="metal" piece spared={!sticks} />
          </mesh>
          <group ref={arm}>
            <mesh geometry={shapes.arm} castShadow>
              <PartMaterial
                id={id}
                color={PIECES['rear-brakes'].lever.color}
                finish="metal"
                piece
                spared={!sticks}
              />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
}

function WheelBrakes({ axle }: { axle: Axle }) {
  return (
    <PartGroup id={axle.id}>
      <EachSide>
        {(side) => (
          <Corner front={axle.x > 0} side={side}>
            <Disc axle={axle} side={side} />
            <Caliper axle={axle} side={side} />
          </Corner>
        )}
      </EachSide>
    </PartGroup>
  );
}

function Booster() {
  const id = 'brake-booster';
  const pieces = PIECES[id];
  const [x, y, z] = BOOSTER.at;
  const shapes = useMemo(() => {
    const [left, right] = [x - BOOSTER.depth / 2, x + BOOSTER.depth / 2];
    const { radius } = BOOSTER;
    return {
      // Two pressed steel shells with a rim where they meet
      can: merge([
        rod([left, y, z], [x - 0.004, y, z], radius * 0.93, radius, 56),
        rod([x - 0.006, y, z], [x + 0.006, y, z], radius * 1.03, radius * 1.03, 56),
        rod([x + 0.004, y, z], [right - 0.02, y, z], radius, radius * 0.86, 56),
        rod([right - 0.02, y, z], [right, y, z], radius * 0.86, radius * 0.4, 56),
      ]),
      master: merge([
        rod([MASTER.from, y, z], [MASTER.to, y, z], MASTER.radius),
        rod([MASTER.from - 0.004, y, z], [MASTER.from + 0.008, y, z], MASTER.radius * 1.7),
      ]),
      hose: bar(VACUUM_HOSE, 0.0085, false, 60),
    };
  }, [x, y, z]);
  const [tx, ty, tz] = TANK.at;
  return (
    <PartGroup id={id}>
      <mesh geometry={shapes.can} castShadow receiveShadow>
        <PartMaterial id={id} color={pieces.booster.color} piece />
      </mesh>
      <mesh geometry={shapes.master} castShadow>
        <PartMaterial id={id} color={pieces.master.color} finish="metal" piece spared />
      </mesh>
      <RoundedBox args={[...TANK.size]} radius={0.012} position={[tx, ty, tz]} castShadow>
        <PartMaterial id={id} color={pieces.tank.color} piece spared />
      </RoundedBox>
      <mesh position={[tx + 0.03, ty + 0.03, tz]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.016, 28]} />
        <PartMaterial id={id} color={PLASTIC} piece spared />
      </mesh>
      <mesh geometry={shapes.hose} castShadow>
        <PartMaterial id={id} color={RUBBER} piece spared />
      </mesh>
    </PartGroup>
  );
}

function Lines() {
  const id = 'brake-lines';
  const shapes = useMemo(
    () => ({
      pipes: merge([
        ...MASTER_LINES.map((points) => bar(points, 0.0035, false, 40)),
        ...LINES.map(({ points, hoseFrom }) =>
          bar(points.slice(0, hoseFrom + 1), 0.0035, false, 20 * hoseFrom),
        ),
      ]),
      hoses: LINES.map(({ id: name, points, hoseFrom }) => ({
        name,
        shape: bar(points.slice(hoseFrom), 0.0065, false, 30),
      })),
    }),
    [],
  );
  const leaks = useDrive((state) => state.live.faults['brake-leak'] > 0);
  const old = useDrive((state) => state.live.faults['brake-fluid-old'] > 0);
  const [x, y, z] = ABS.at;
  return (
    <PartGroup id={id}>
      <RoundedBox args={[...ABS.size]} radius={0.006} position={[x, y, z]} castShadow>
        <PartMaterial id={id} color={STEEL} finish="metal" spared />
      </RoundedBox>
      {/* Its pump motor */}
      <mesh position={[x - 0.01, y, z + 0.07]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.028, 0.045, 28]} />
        <PartMaterial id={id} color={PLASTIC} spared />
      </mesh>
      <mesh geometry={shapes.pipes} castShadow>
        <PartMaterial id={id} color={STEEL} finish="metal" spared={!old} />
      </mesh>
      {shapes.hoses.map(({ name, shape }) => (
        <Bending key={name} geometry={shape}>
          <PartMaterial id={id} color={RUBBER} spared={!old && !(leaks && name === LEAKING_LINE)} />
        </Bending>
      ))}
    </PartGroup>
  );
}

function ParkingBrake() {
  const id = 'parking-brake';
  const lever = useRef<Group>(null);
  const shapes = useMemo(
    () => ({
      handle: rod([0.07, 0, 0], [0.2, 0.006, 0], 0.0135, 0.0115),
      bar: rod([0, 0, 0], [0.08, 0, 0], 0.009),
      button: rod([0.2, 0.006, 0], [0.211, 0.0065, 0], 0.006),
      cables: merge(CABLES.map((points) => bar(points, 0.005, false, 80))),
    }),
    [],
  );
  useFrame((_, delta) => {
    if (!lever.current) return;
    const { rotation } = lever.current;
    const up = car.faults['park-adjuster'] > 0 ? HAND_LEVER.tooFar : HAND_LEVER.up;
    const target = car.controls.parkingBrake ? up : HAND_LEVER.down;
    rotation.z = MathUtils.damp(rotation.z, target, 10, delta);
  });
  return (
    <PartGroup id={id}>
      <group ref={lever} position={[...HAND_LEVER.at]}>
        <Solid id={id} geometry={shapes.handle} color="#39454a" />
        <Solid id={id} geometry={shapes.bar} color={DARK_STEEL} finish="metal" />
        <Solid id={id} geometry={shapes.button} color={STEEL} finish="metal" />
      </group>
      <Bending geometry={shapes.cables}>
        <PartMaterial id={id} color={RUBBER} />
      </Bending>
    </PartGroup>
  );
}

export function Brakes() {
  return (
    <>
      {AXLES.map((axle) => (
        <WheelBrakes key={axle.id} axle={axle} />
      ))}
      <Booster />
      <Lines />
      <ParkingBrake />
    </>
  );
}
