import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { Group } from 'three';
import { PIECES } from '../../data/pieces';
import type { Vec3 } from '../../data/views';
import { car, useDrive } from '../../store/drive';
import { motion } from '../../store/motion';
import { bar, merge } from '../body/geometry';
import { FRONT_AXLE, REAR_AXLE, WHEEL_RADIUS } from '../chassis/layout';
import { around, ball, coil, plate, rod, turned } from '../chassis/shapes';
import { RUBBER, STEEL } from '../engine/colors';
import { PartGroup } from '../PartGroup';
import { Between, Rod } from './Between';
import {
  ARM,
  barAngle,
  carried,
  FRONT_BAR,
  KINGPIN,
  RACK_ARM,
  REAR_BAR,
  STRUT,
  type Bar,
} from './layout';
import { cornerPose, type Side } from './pose';
import { Corner, EachSide } from './Riding';
import { Shape } from './Shape';

const SIDES: readonly Side[] = [1, -1];
const FRAME = '#59666b';
const LEFT: Side = -1;

const poseOf = (front: boolean, side: Side) => cornerPose(car, front, side, motion.wheel);
const still = (p: Vec3) => () => p;
const withWheel = (p: Vec3, front: boolean, side: Side) => () => carried(p, poseOf(front, side));

function LowerArm({ side }: { side: Side }) {
  const id = 'front-suspension';
  const group = useRef<Group>(null);
  const reach = KINGPIN.bottom[2] - ARM.hinge;
  const frontHinge = 1.33;
  const shapes = useMemo(
    () => ({
      arm: plate(
        ARM.outline.map(([x, z]) => [x - frontHinge, z - ARM.hinge] as const),
        -0.009,
        0.018,
      ),
      rubber: merge([
        rod([1.045 - frontHinge, 0, 0], [1.125 - frontHinge, 0, 0], 0.024),
        rod([1.285 - frontHinge, 0, 0.012], [1.355 - frontHinge, 0, 0.012], 0.02),
      ]),
    }),
    [],
  );
  useFrame(() => {
    if (!group.current) return;
    const { travel, back } = poseOf(true, side);
    group.current.rotation.set(-Math.asin(travel / reach), -Math.asin(back / reach), 0);
  });
  return (
    <group ref={group} position={[frontHinge, ARM.height, ARM.hinge]}>
      <Shape id={id} geometry={shapes.arm} color={PIECES[id].arm.color} spared />
      <Shape id={id} geometry={shapes.rubber} color={RUBBER} spared matt />
    </group>
  );
}

const lengthOf = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Tube below, sliding rod above, and a spring around them. Lengths are measured from below. */
function Strut(props: {
  id: 'front-suspension' | 'rear-suspension';
  from: () => Vec3;
  to: Vec3;
  /** Length when the car is parked. */
  rest: number;
  tube: number;
  radius: number;
  spring?: { seat: number; radius: number; turns: number };
}) {
  const { id, from, to, rest, tube, radius, spring } = props;
  const pieces = PIECES[id];
  const upper = useRef<Group>(null);
  const coils = useRef<Group>(null);
  const cap = 0.04;
  const free = spring ? rest - cap - spring.seat : 1;
  const shapes = useMemo(
    () => ({
      tube: merge([
        rod([0, 0, 0], [0, tube, 0], radius),
        rod([0, tube, 0], [0, tube + 0.006, 0], radius * 1.12),
        ...(spring
          ? [
              rod(
                [0, spring.seat - 0.01, 0],
                [0, spring.seat, 0],
                spring.radius + 0.004,
                spring.radius + 0.012,
              ),
            ]
          : []),
      ]),
      rod: merge([rod([0, -0.22, 0], [0, 0, 0], radius * 0.42), ball([0, 0, 0], radius * 0.6)]),
      cap: spring && rod([0, -cap, 0], [0, 0, 0], spring.radius + 0.01, 0.04),
      spring: spring && coil([0, 0, 0], [0, free, 0], spring.radius, 0.0068, spring.turns),
    }),
    [tube, radius, spring, free],
  );
  return (
    <Between
      from={from}
      to={still(to)}
      onLength={(length) => {
        if (upper.current) upper.current.position.y = length;
        if (coils.current && spring) coils.current.scale.y = (length - cap - spring.seat) / free;
      }}
    >
      <Shape id={id} geometry={shapes.tube} color={pieces.shock.color} />
      <group ref={upper}>
        <Shape id={id} geometry={shapes.rod} color={STEEL} />
        {shapes.cap && <Shape id={id} geometry={shapes.cap} color={RUBBER} spared matt />}
      </group>
      {spring && shapes.spring && (
        <group position={[0, spring.seat, 0]}>
          <group ref={coils}>
            <Shape id={id} geometry={shapes.spring} color={pieces.spring.color} spared />
          </group>
        </group>
      )}
    </Between>
  );
}

const FRONT_SPRING = { seat: lengthOf(STRUT.low, STRUT.seat), radius: 0.06, turns: 4 };

function FrontSuspension() {
  const id = 'front-suspension';
  const shapes = useMemo(
    () => ({
      joint: merge([
        ball(KINGPIN.bottom, 0.021),
        rod(KINGPIN.bottom, [KINGPIN.bottom[0], KINGPIN.bottom[1] + 0.05, KINGPIN.bottom[2]], 0.01),
      ]),
    }),
    [],
  );
  return (
    <PartGroup id={id}>
      <EachSide>
        {(side) => (
          <>
            <LowerArm side={side} />
            <Corner front side={side}>
              <Shape id={id} geometry={shapes.joint} color={PIECES[id].joint.color} spared />
            </Corner>
            <Strut
              id={id}
              from={withWheel(STRUT.low, true, side)}
              to={STRUT.top}
              rest={lengthOf(STRUT.low, STRUT.top)}
              tube={0.33}
              radius={0.026}
              spring={FRONT_SPRING}
            />
          </>
        )}
      </EachSide>
    </PartGroup>
  );
}

/** Links of one rear wheel: where they start on the body, and where they hold the wheel. */
const REAR_LINKS: readonly { from: Vec3; to: Vec3; radius: number }[] = [
  { from: [-0.92, 0.36, 0.52], to: [-1.27, 0.33, 0.615], radius: 0.021 },
  { from: [-1.36, 0.27, 0.27], to: [-1.345, 0.255, 0.62], radius: 0.019 },
  { from: [-1.32, 0.46, 0.32], to: [-1.33, 0.46, 0.62], radius: 0.013 },
  { from: [-1.47, 0.3, 0.27], to: [-1.415, 0.3, 0.61], radius: 0.011 },
];
const REAR_SPRING = { low: [-1.353, 0.284, 0.45] as Vec3, top: [-1.345, 0.52, 0.45] as Vec3 };
/** The spring stands halfway out on the lower link, so it moves half as much as the wheel. */
const SPRING_SHARE = (0.45 - 0.27) / (0.62 - 0.27);
const REAR_SHOCK = { low: [-1.42, 0.28, 0.605] as Vec3, top: [-1.44, 0.72, 0.585] as Vec3 };

function RearSpring({ side }: { side: Side }) {
  const id = 'rear-suspension';
  const { low, top } = REAR_SPRING;
  const rest = lengthOf(low, top);
  const coils = useRef<Group>(null);
  const shape = useMemo(() => coil([0, 0, 0], [0, rest, 0], 0.052, 0.0068, 5), [rest]);
  const seat = useMemo(() => rod([0, -0.008, 0], [0, 0, 0], 0.062), []);
  return (
    <Between
      from={() => [low[0], low[1] + SPRING_SHARE * poseOf(false, side).travel, low[2]]}
      to={still(top)}
      onLength={(length) => {
        if (coils.current) coils.current.scale.y = length / rest;
      }}
    >
      <Shape id={id} geometry={seat} color={PIECES[id].arm.color} />
      <group ref={coils}>
        <Shape id={id} geometry={shape} color={PIECES[id].spring.color} />
      </group>
    </Between>
  );
}

function RearSuspension() {
  const id = 'rear-suspension';
  const frame = useMemo(
    () =>
      merge([
        rod([-1.36, 0.36, -0.36], [-1.36, 0.36, 0.36], 0.034),
        ...SIDES.flatMap((side) => [
          rod([-1.36, 0.36, side * 0.27], [-1.36, 0.27, side * 0.27], 0.022),
          rod([-1.36, 0.36, side * 0.3], [-1.32, 0.46, side * 0.32], 0.02),
          rod([-1.36, 0.36, side * 0.26], [-1.47, 0.3, side * 0.27], 0.016),
          rod([-1.36, 0.36, side * 0.36], [-1.3, 0.55, side * 0.5], 0.022),
        ]),
      ]),
    [],
  );
  return (
    <PartGroup id={id}>
      <Shape id={id} geometry={frame} color={FRAME} matt />
      <EachSide>
        {(side) => (
          <>
            {REAR_LINKS.map(({ from, to, radius }) => (
              <Rod
                key={radius}
                id={id}
                from={still(from)}
                to={withWheel(to, false, side)}
                radius={radius}
                color={PIECES[id].arm.color}
              />
            ))}
            <RearSpring side={side} />
            <Strut
              id={id}
              from={withWheel(REAR_SHOCK.low, false, side)}
              to={REAR_SHOCK.top}
              rest={lengthOf(REAR_SHOCK.low, REAR_SHOCK.top)}
              tube={0.25}
              radius={0.023}
            />
          </>
        )}
      </EachSide>
    </PartGroup>
  );
}

function Stabilizer({ shape, front }: { shape: Bar; front: boolean }) {
  const id = 'stabilizer-bars';
  const pieces = PIECES[id];
  const { axis, radius, arm } = shape;
  const middle = useRef<Group>(null);
  const arms = useRef<Partial<Record<Side, Group | null>>>({});
  const shapes = useMemo(() => {
    const local = arm.map(([x, y, z]): Vec3 => [x - axis[0], y - axis[1], z]);
    const half = arm[0]?.[2] ?? 0;
    return {
      middle: rod([0, 0, -half], [0, 0, half], radius),
      arm: bar(local, radius, false, 40),
      mounts: merge(
        SIDES.map((side) =>
          rod([...axis, side * (half - 0.09)], [...axis, side * (half - 0.05)], radius * 1.9),
        ),
      ),
    };
  }, [arm, axis, radius]);
  const loose = useDrive(({ live }) => front && live.faults['stabilizer-link'] > 0);
  const end = arm.at(-1) ?? shape.link;

  const angles = () => {
    const right = barAngle(shape, poseOf(front, 1).travel);
    // With a loose link, nothing holds the left end, so it only follows the other side.
    const left = loose ? right : barAngle(shape, poseOf(front, LEFT).travel);
    return { left, right };
  };
  useFrame(() => {
    const { left, right } = angles();
    if (middle.current) middle.current.rotation.z = (left + right) / 2;
    const { [1]: atRight, [-1]: atLeft } = arms.current;
    if (atRight) atRight.rotation.z = right;
    if (atLeft) atLeft.rotation.z = left;
  });
  /** Outer end of the bar at this moment. */
  const endNow = (side: Side) => (): Vec3 => {
    const a = side === LEFT ? angles().left : angles().right;
    const [dx, dy] = [end[0] - axis[0], end[1] - axis[1]];
    return [
      axis[0] + dx * Math.cos(a) - dy * Math.sin(a),
      axis[1] + dx * Math.sin(a) + dy * Math.cos(a),
      end[2],
    ];
  };
  /** The loose link hangs in a worn joint and jumps in it. */
  const linkEnd = (side: Side) => (): Vec3 => {
    const [x, y, z] = carried(shape.link, poseOf(front, side));
    if (!loose || side !== LEFT) return [x, y, z];
    const jump = 0.012 * car.ride.rattle * Math.sin(motion.seconds * 60);
    return [x - 0.012, y - 0.014 + jump, z - 0.016];
  };
  return (
    <>
      <Shape id={id} geometry={shapes.mounts} color={RUBBER} spared matt />
      <group ref={middle} position={[axis[0], axis[1], 0]}>
        <Shape id={id} geometry={shapes.middle} color={pieces.bar.color} spared />
      </group>
      <EachSide>
        {(side) => (
          <>
            <group
              position={[axis[0], axis[1], 0]}
              ref={(group) => {
                arms.current[side] = group;
              }}
            >
              <Shape id={id} geometry={shapes.arm} color={pieces.bar.color} spared />
            </group>
            <Rod
              id={id}
              from={endNow(side)}
              to={linkEnd(side)}
              radius={0.006}
              ends={0.013}
              color={pieces.link.color}
              spared={!front || side !== LEFT}
            />
          </>
        )}
      </EachSide>
    </>
  );
}

function StabilizerBars() {
  return (
    <PartGroup id="stabilizer-bars">
      <Stabilizer shape={FRONT_BAR} front />
      <Stabilizer shape={REAR_BAR} front={false} />
    </PartGroup>
  );
}

const RUST = '#8a4b2a';

function CrossMember() {
  const id = 'cross-member';
  const shapes = useMemo(() => {
    /** Side beam with the two hinges of the lower arm, and the horn up to the body. */
    const side = merge([
      rod([1.085, 0.29, 0.345], [1.41, 0.285, 0.345], 0.021),
      rod([1.085, 0.29, 0.345], [1.085, ARM.height, 0.35], 0.022),
      rod([1.32, 0.285, 0.345], [1.32, ARM.height, 0.352], 0.018),
      bar(
        [
          [1.4, 0.285, 0.345],
          [1.45, 0.3, 0.36],
          [1.47, 0.36, 0.42],
          [1.47, 0.46, 0.485],
          [1.47, 0.57, 0.505],
        ],
        0.019,
        false,
        40,
      ),
      rod([1.03, 0.29, 0.38], [0.985, 0.37, 0.43], 0.018),
    ]);
    return {
      plate: merge([
        plate(
          [
            [1.13, -0.37],
            [1.13, 0.37],
            [1.02, 0.4],
            [0.995, 0.2],
            [0.995, -0.2],
            [1.02, -0.4],
          ],
          0.278,
          0.026,
        ),
        // Holds the rear engine mount
        rod([1.1, 0.3, -0.05], [1.14, 0.4, -0.02], 0.016),
        rod([1.1, 0.3, 0.01], [1.14, 0.4, -0.02], 0.016),
        // Clamps of the steering rack
        ...[-0.2, 0.22].map((z) => rod([1.06, 0.3, z], [1.06, 0.35, z], 0.013)),
      ]),
      side,
      // Patches where the salt has eaten through, around the left hinges
      rust: merge([
        ball([1.09, 0.283, 0.345], 0.031),
        ball([1.13, 0.297, 0.352], 0.026),
        ball([1.32, 0.275, 0.345], 0.025),
        ball([1.2, 0.29, 0.345], 0.0235),
      ]),
    };
  }, []);
  const rusty = useDrive(({ live }) => live.faults['cross-member-rust'] > 0);
  return (
    <PartGroup id={id}>
      <Shape id={id} geometry={shapes.plate} color={FRAME} spared matt />
      <EachSide>
        {(side) => (
          <>
            <Shape id={id} geometry={shapes.side} color={FRAME} spared={side !== LEFT} matt />
            {rusty && side === LEFT && (
              <Shape id={id} geometry={shapes.rust} color={RUST} spared matt />
            )}
          </>
        )}
      </EachSide>
    </PartGroup>
  );
}

const BALLS = 14;
const BEARING = { z: 0.647, ring: 0.0525, ball: 0.0082 };

function Hub({ front, side }: { front: boolean; side: Side }) {
  const id = 'wheel-hubs';
  const pieces = PIECES[id];
  const x = front ? FRONT_AXLE : REAR_AXLE;
  const turning = useRef<Group>(null);
  const balls = useRef<Group>(null);
  const shapes = useMemo(() => {
    const { z, ring, ball: size } = BEARING;
    const race = (from: number, to: number) =>
      turned([
        [ring + size * 0.55, from],
        [ring + size + 0.009, from],
        [ring + size + 0.009, to],
        [ring + size * 0.55, to],
      ]);
    const bridge = rod(
      [ring + size + 0.005, 0, z - 0.02],
      [ring + size + 0.005, 0, z + 0.02],
      0.004,
    );
    /** From the middle of the wheel, like everything here. */
    const arm = (to: Vec3, from: Vec3, radius: number) =>
      rod([from[0], from[1], from[2]], [to[0] - x, to[1] - WHEEL_RADIUS, to[2]], radius);
    const edge = ring + size + 0.006;
    const arms = front
      ? [
          arm([KINGPIN.bottom[0], KINGPIN.bottom[1] + 0.03, 0.655], [0, -edge, 0.652], 0.016),
          arm(STRUT.low, [-0.004, edge, 0.648], 0.02),
          arm(RACK_ARM.outer, [-edge, 0.004, 0.645], 0.012),
        ]
      : REAR_LINKS.map(({ to }) => {
          const [dx, dy] = [to[0] - x, to[1] - WHEEL_RADIUS];
          const far = Math.hypot(dx, dy);
          return arm(to, [(dx / far) * edge, (dy / far) * edge, 0.645], 0.014);
        });
    return {
      carrier: merge([
        race(z - 0.026, z - size - 0.002),
        race(z + size + 0.002, z + 0.026),
        ...around(bridge, 5),
        ...arms,
      ]),
      hub: turned([
        [0.02, z - 0.02],
        [ring - size, z - 0.02],
        [ring - size, z + 0.05],
        [0.07, 0.7],
        [0.07, 0.709],
        [0.02, 0.709],
      ]),
      balls: merge(around(ball([ring, 0, z], size), BALLS)),
    };
  }, [front, x]);
  useFrame(() => {
    const angle = -2 * Math.PI * motion.wheel;
    if (turning.current) turning.current.rotation.z = angle;
    // Balls roll along between the two halves, at a bit less than half of the speed.
    if (balls.current) balls.current.rotation.z = 0.43 * angle;
  });
  const worn = front && side === LEFT;
  return (
    <Corner front={front} side={side}>
      <group position={[x, WHEEL_RADIUS, 0]}>
        <Shape id={id} geometry={shapes.carrier} color={pieces.carrier.color} spared />
        <group ref={turning}>
          <Shape id={id} geometry={shapes.hub} color={pieces.hub.color} spared />
        </group>
        <group ref={balls}>
          <Shape id={id} geometry={shapes.balls} color={pieces.bearing.color} spared={!worn} />
        </group>
      </group>
    </Corner>
  );
}

function WheelHubs() {
  return (
    <PartGroup id="wheel-hubs">
      <EachSide>
        {(side) => (
          <>
            <Hub front side={side} />
            <Hub front={false} side={side} />
          </>
        )}
      </EachSide>
    </PartGroup>
  );
}

export function Suspension() {
  return (
    <>
      <FrontSuspension />
      <RearSuspension />
      <StabilizerBars />
      <CrossMember />
      <WheelHubs />
    </>
  );
}
