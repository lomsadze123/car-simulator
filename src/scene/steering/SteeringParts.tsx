import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import { BoxGeometry, type BufferGeometry, type Group } from 'three';
import { PIECES } from '../../data/pieces';
import type { Vec3 } from '../../data/views';
import { STEERING } from '../../sim/params';
import { wheelAngles } from '../../sim/steering';
import { car } from '../../store/drive';
import { motion } from '../../store/motion';
import { merge } from '../body/geometry';
import { around, ball, rod } from '../chassis/shapes';
import { DARK_STEEL, RUBBER } from '../engine/colors';
import { PartGroup } from '../PartGroup';
import { PartMaterial } from '../PartMaterial';
import { Between, Rod } from '../suspension/Between';
import { carried, RACK_ARM } from '../suspension/layout';
import { cornerPose, rackPlace, shakeNow, type Side } from '../suspension/pose';
import { EachSide } from '../suspension/Riding';
import { Shape } from '../suspension/Shape';
import { COMPUTER, MOTOR, onColumn, RACK, SHAFT } from './layout';

const LEFT: Side = -1;

/** How far the steering wheel has turned, rad. Plus is to the right. */
export const handAngle = () =>
  2 * Math.PI * STEERING.turnsToLock * car.steering.hand + 2 * shakeNow(car, motion.wheel);

/** Turns with the steering wheel around the line between two points. */
function Turned({ from, to, children }: { from: Vec3; to: Vec3; children: ReactNode }) {
  const group = useRef<Group>(null);
  useFrame(() => {
    if (group.current) group.current.rotation.y = handAngle();
  });
  return (
    <Between from={() => from} to={() => to}>
      <group ref={group}>{children}</group>
    </Between>
  );
}

const gapOf = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Fork at the end of a shaft. Two of them and a cross make a bending joint. */
const fork = (y: number, up: 1 | -1) =>
  merge([
    rod([0, y - up * 0.028, 0], [0, y - up * 0.016, 0], 0.015),
    ...[-1, 1].map((side) =>
      new BoxGeometry(0.005, 0.03, 0.017).translate(side * 0.014, y - up * 0.004, 0),
    ),
  ]);

function Column() {
  const id = 'steering-column';
  const pieces = PIECES[id];
  const [top, first, second, end] = SHAFT;
  const shapes = useMemo(() => {
    const [a, b, c] = [gapOf(top, first), gapOf(first, second), gapOf(second, end)];
    // One flat side lets you see it turn.
    const flat = (length: number, radius: number) =>
      new BoxGeometry(radius * 0.7, length * 0.8, radius * 0.9).translate(radius, length / 2, 0);
    return {
      upper: merge([rod([0, 0, 0], [0, a - 0.02, 0], 0.0115), flat(a, 0.0115), fork(a, 1)]),
      middle: merge([
        rod([0, 0.02, 0], [0, b - 0.02, 0], 0.01),
        flat(b, 0.01),
        fork(0, -1).rotateY(Math.PI / 2),
        fork(b, 1),
      ]),
      lower: merge([
        rod([0, 0.02, 0], [0, c, 0], 0.0095),
        fork(0, -1).rotateY(Math.PI / 2),
        // The small gear that moves the rack
        ...around(new BoxGeometry(0.0055, 0.004, 0.034).translate(0.0115, 0, 0), 9).map((tooth) =>
          tooth.rotateX(-Math.PI / 2).translate(0, c - 0.02, 0),
        ),
      ]),
      crosses: merge([ball(first, 0.011), ball(second, 0.011)]),
      housing: merge([
        rod(onColumn(0.1), onColumn(MOTOR.at - 0.045), 0.022),
        rod(onColumn(MOTOR.at - 0.045), onColumn(MOTOR.at + 0.04), 0.043),
        rod(onColumn(MOTOR.at - 0.075), onColumn(MOTOR.at - 0.045), 0.03, 0.043),
        rod(onColumn(MOTOR.at + 0.04), onColumn(MOTOR.at + 0.07), 0.043, 0.02),
      ]),
    };
  }, [top, first, second, end]);
  const at = onColumn(MOTOR.at);
  const motor = useMemo(() => {
    const beside = (z: number): Vec3 => [at[0] - 0.012, at[1] - 0.03, at[2] + z];
    return merge([
      rod(beside(0.02), beside(0.055), 0.026, MOTOR.radius),
      rod(beside(0.055), beside(0.055 + MOTOR.length), MOTOR.radius),
      rod(beside(0.055 + MOTOR.length), beside(0.064 + MOTOR.length), MOTOR.radius, 0.022),
    ]);
  }, [at]);
  return (
    <PartGroup id={id}>
      <Turned from={top} to={first}>
        <Shape id={id} geometry={shapes.upper} color={pieces.shaft.color} spared />
      </Turned>
      <Turned from={first} to={second}>
        <Shape id={id} geometry={shapes.middle} color={pieces.shaft.color} spared />
      </Turned>
      <Turned from={second} to={end}>
        <Shape id={id} geometry={shapes.lower} color={pieces.shaft.color} spared />
      </Turned>
      <Shape id={id} geometry={shapes.crosses} color={DARK_STEEL} spared />
      <Shape id={id} geometry={shapes.housing} color={pieces.housing.color} spared />
      <Shape id={id} geometry={motor} color={pieces.motor.color} />
      <RoundedBox args={[0.12, 0.03, 0.09]} radius={0.006} position={[...COMPUTER]} castShadow>
        <PartMaterial id={id} color={pieces.computer.color} piece />
      </RoundedBox>
    </PartGroup>
  );
}

const TEETH = Array.from({ length: 31 }, (_, i) => -0.38 + i * 0.0075);

function Rack() {
  const id = 'steering-rack';
  const pieces = PIECES[id];
  const { x, y, radius, housing } = RACK;
  const sliding = useRef<Group>(null);
  const shapes = useMemo(
    () => ({
      bar: merge([
        rod([x, y, -RACK_ARM.inner[2]], [x, y, RACK_ARM.inner[2]], radius),
        ...TEETH.filter((z) => z > -RACK_ARM.inner[2]).map((z) =>
          new BoxGeometry(0.006, 0.018, 0.0036).translate(x - radius, y, z),
        ),
      ]),
      housing: merge([
        rod([x, y, housing.gap[1]], [x, y, housing.right], 0.022),
        rod([x, y, housing.left - 0.012], [x, y, housing.gap[0]], 0.022),
        // Bridge over the gap, on the side away from the small gear
        ...[-0.6, 0.6].map((turn) =>
          rod(
            [x + 0.02 * Math.cos(turn), y + 0.02 * Math.sin(turn), housing.left - 0.01],
            [x + 0.02 * Math.cos(turn), y + 0.02 * Math.sin(turn), housing.gap[1] + 0.01],
            0.004,
          ),
        ),
      ]),
      boot: merge(
        Array.from({ length: 6 }, (_, i) => {
          const wide = 0.029 - i * 0.0026;
          return rod([0, i / 6, 0], [0, (i + 1) / 6, 0], wide, wide * 0.78);
        }),
      ),
    }),
    [x, y, radius, housing],
  );
  useFrame(() => {
    if (sliding.current) sliding.current.position.z = rackPlace(car);
  });
  return (
    <PartGroup id={id}>
      <group ref={sliding}>
        <Shape id={id} geometry={shapes.bar} color={pieces.bar.color} spared />
      </group>
      <Shape id={id} geometry={shapes.housing} color={pieces.housing.color} spared />
      <EachSide>{(side) => <TieRod side={side} boot={shapes.boot} />}</EachSide>
    </PartGroup>
  );
}

function TieRod({ side, boot }: { side: Side; boot: BufferGeometry }) {
  const id = 'steering-rack';
  const stretch = useRef<Group>(null);
  const inner = (): Vec3 => {
    const [x, y, z] = RACK_ARM.inner;
    return [x, y, z + side * rackPlace(car)];
  };
  const outer = (): Vec3 => {
    const pose = cornerPose(car, true, side, motion.wheel);
    // A worn joint: the rod still does what the hands say, but the wheel does not follow it.
    if (side === LEFT && car.faults['tie-rod-worn'] > 0)
      return carried(RACK_ARM.outer, { ...pose, turn: -wheelAngles(car.steering.hand).left });
    return carried(RACK_ARM.outer, pose);
  };
  /** The narrow end of the boot sits on the rod. */
  const onRod = (): Vec3 => {
    const [a, b] = [inner(), outer()];
    const t = 0.1 / gapOf(a, b);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };
  return (
    <>
      <Rod
        id={id}
        from={inner}
        to={outer}
        radius={0.0085}
        ends={0.017}
        color={PIECES[id].rods.color}
        spared={side !== LEFT}
      />
      <Between
        from={() => [RACK.x, RACK.y, RACK.housing.right - 0.01]}
        to={onRod}
        onLength={(length) => {
          if (stretch.current) stretch.current.scale.y = length;
        }}
      >
        <group ref={stretch}>
          <Shape id={id} geometry={boot} color={RUBBER} spared matt />
        </group>
      </Between>
    </>
  );
}

export function Steering() {
  return (
    <>
      <Column />
      <Rack />
    </>
  );
}
