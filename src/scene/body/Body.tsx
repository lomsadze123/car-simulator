import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import { MathUtils, Shape, type BufferGeometry, type Group } from 'three';
import type { PartId } from '../../data/parts';
import type { Vec3 } from '../../data/views';
import { useDrive } from '../../store/drive';
import { useCar } from '../../store/useCar';
import { PartGroup } from '../PartGroup';
import { PartMaterial, type Finish } from '../PartMaterial';
import { mirrored } from './geometry';
import { Inner } from './Inner';
import { buildBody, DOOR_FRONT, PILLAR } from './panels';

const WHITE = '#f3f4f2';
const BLACK = '#22292b';
const CHROME = '#e3e9ea';
const TRIM = '#3a4649';
const SEAM = '#59666a';
const GLASS = '#33464c';
const TINT = '#1c272a';
const RED = '#a01721';
const LENS = '#dfe8ea';
const AMBER = '#d9822b';

interface PanelProps {
  id: PartId;
  geometry: BufferGeometry;
  color: string;
  finish?: Finish;
  light?: number;
  /** Draw it on the left side too. */
  both?: boolean;
  /** Draw it on the left side only. */
  left?: boolean;
}

function Panel({ id, geometry, color, finish, light, both, left }: PanelProps) {
  // Of the lights, only one bulb breaks, and it is not a panel.
  const spared = id === 'lights';
  const material = (
    <PartMaterial id={id} color={color} finish={finish} light={light} spared={spared} />
  );
  return (
    <>
      {!left && (
        <mesh geometry={geometry} castShadow receiveShadow>
          {material}
        </mesh>
      )}
      {(both || left) && (
        <mesh geometry={mirrored(geometry)} castShadow receiveShadow>
          {material}
        </mesh>
      )}
    </>
  );
}

/** Swings its content around a hinge. The content keeps its normal car coordinates. */
function Hinge(props: {
  at: Vec3;
  axis: 'y' | 'z';
  angle: number;
  open: boolean;
  children: ReactNode;
}) {
  const { at, axis, angle, open, children } = props;
  const pivot = useRef<Group>(null);
  useFrame((_, delta) => {
    if (!pivot.current) return;
    const { rotation } = pivot.current;
    rotation[axis] = MathUtils.damp(rotation[axis], open ? angle : 0, 5, delta);
  });
  return (
    <group ref={pivot} position={[...at]}>
      <group position={[-at[0], -at[1], -at[2]]}>{children}</group>
    </group>
  );
}

type Shapes = ReturnType<typeof buildBody>;

function Mirror({ side }: { side: 1 | -1 }) {
  return (
    <group position={[0.7, 1.075, side * 0.955]} scale={[1, 1, side]}>
      <mesh scale={[0.5, 0.62, 1]} castShadow>
        <sphereGeometry args={[0.115, 32, 20]} />
        <PartMaterial id="doors" color={WHITE} finish="paint" />
      </mesh>
      <mesh position={[-0.05, 0, 0]} scale={[0.12, 0.56, 0.92]}>
        <sphereGeometry args={[0.115, 28, 16]} />
        <PartMaterial id="doors" color={CHROME} finish="metal" />
      </mesh>
      <mesh position={[0.01, -0.045, -0.09]} rotation={[0.5, 0, 0]}>
        <boxGeometry args={[0.07, 0.03, 0.12]} />
        <PartMaterial id="doors" color={BLACK} />
      </mesh>
    </group>
  );
}

function Doors({ shapes, open }: { shapes: Shapes; open: boolean }) {
  return ([1, -1] as const).flatMap((side) =>
    (['frontDoor', 'rearDoor'] as const).map((which) => {
      const door = shapes[which];
      const front = which === 'frontDoor';
      const on = side === 1 ? {} : { left: true };
      return (
        <Hinge
          key={`${which}${side}`}
          at={[front ? DOOR_FRONT : PILLAR, 0, side * 0.855]}
          axis="y"
          angle={side * (front ? 1.05 : 1.15)}
          open={open}
        >
          <PartGroup id="doors">
            <Panel id="doors" geometry={door.skin} color={WHITE} finish="paint" {...on} />
            <Panel id="doors" geometry={door.lining} color={TRIM} {...on} />
            <Panel id="doors" geometry={door.frame} color={WHITE} finish="paint" {...on} />
            <Panel id="doors" geometry={door.sill} color={WHITE} finish="paint" {...on} />
            <Panel id="doors" geometry={door.belt} color={CHROME} finish="metal" {...on} />
            <Panel id="doors" geometry={door.black} color={BLACK} {...on} />
            <Panel id="doors" geometry={door.recess} color="#c3c9c8" {...on} />
            <Panel id="doors" geometry={door.handle} color={WHITE} finish="paint" {...on} />
            {front && <Mirror side={side} />}
            <mesh position={[front ? 0.4 : -0.5, 0.79, side * 0.775]} castShadow>
              <boxGeometry args={[front ? 0.62 : 0.5, 0.045, 0.075]} />
              <PartMaterial id="doors" color="#2b3437" />
            </mesh>
          </PartGroup>
          <PartGroup id="windows">
            <Panel
              id="windows"
              geometry={door.glass}
              color={front ? GLASS : TINT}
              finish={front ? 'glass' : 'tint'}
              {...on}
            />
          </PartGroup>
        </Hinge>
      );
    }),
  );
}

/** The three diamonds. */
function Badge({ at, facing, size }: { at: Vec3; facing: 1 | -1; size: number }) {
  const shape = useMemo(
    () =>
      [90, 210, 330].map((degrees) => {
        const point = (r: number, turn: number): [number, number] => {
          const a = ((degrees + turn) * Math.PI) / 180;
          return [r * Math.cos(a), r * Math.sin(a)];
        };
        const side = size / (2 * Math.cos(Math.PI / 6));
        return new Shape()
          .moveTo(0, 0)
          .lineTo(...point(side, -30))
          .lineTo(...point(size, 0))
          .lineTo(...point(side, 30))
          .closePath() as Shape;
      }),
    [size],
  );
  return (
    <mesh position={[...at]} rotation={[0, (facing * Math.PI) / 2, 0]}>
      <extrudeGeometry args={[shape, { depth: 0.006, bevelEnabled: false }]} />
      <PartMaterial id={facing === 1 ? 'body-shell' : 'tailgate'} color={CHROME} finish="metal" />
    </mesh>
  );
}

/** `low` is the one that shines when the lights are on. */
function Lamp({ at, size, color, low }: { at: Vec3; size: number; color: string; low?: boolean }) {
  const on = useDrive(({ live }) => live.ignition && live.lights) && low;
  const leftDark = useDrive(({ live }) => live.faults['headlight-out'] > 0);
  const shining = (side: 1 | -1) => {
    if (!on) return 0.35;
    return side < 0 && leftDark ? 0 : 1.6;
  };
  const place = (side: 1 | -1) => (
    <group position={[at[0], at[1], at[2] * side]} rotation={[0, -0.75 * side, 0]}>
      <mesh rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[size, size * 0.8, 0.014, 28]} />
        <PartMaterial id="lights" color={CHROME} finish="metal" spared />
      </mesh>
      <mesh position={[0.004, 0, 0]} scale={[0.3, 1, 1]}>
        <sphereGeometry args={[size * 0.72, 24, 16]} />
        <PartMaterial
          id="lights"
          color={color}
          finish="metal"
          light={shining(side)}
          spared={!low || side > 0}
        />
      </mesh>
    </group>
  );
  return (
    <>
      {place(1)}
      {place(-1)}
    </>
  );
}

function FrontEnd({ shapes }: { shapes: Shapes }) {
  const { grille, fog, headlight } = shapes;
  return (
    <>
      <PartGroup id="body-shell">
        <Panel id="body-shell" geometry={grille.mesh} color={BLACK} />
        <Panel id="body-shell" geometry={grille.slats} color="#3d474a" />
        <Panel id="body-shell" geometry={grille.frame} color={CHROME} finish="metal" />
        <Panel id="body-shell" geometry={shapes.intake} color="#171d1f" />
        <Panel id="body-shell" geometry={fog.recess} color={BLACK} both />
        <Panel id="body-shell" geometry={fog.frame} color={CHROME} finish="metal" both />
        <Badge at={grille.badge} facing={1} size={0.044} />
      </PartGroup>
      <PartGroup id="lights">
        <Panel id="lights" geometry={headlight.housing} color="#39444a" finish="metal" both />
        <Panel id="lights" geometry={headlight.strip} color={LENS} light={0.25} both />
        <Panel id="lights" geometry={headlight.turn} color={AMBER} both />
        {headlight.lamps.map((at, i) => (
          <Lamp key={i} at={at} size={i ? 0.036 : 0.042} color={LENS} low={i === 0} />
        ))}
        <Lamp at={fog.lamp} size={0.032} color={LENS} />
        <Panel id="lights" geometry={headlight.glass} color="#eef4f5" finish="lens" both />
      </PartGroup>
    </>
  );
}

function Tailgate({ shapes, open }: { shapes: Shapes; open: boolean }) {
  const { gate, tailLamp } = shapes;
  const braking = useDrive((state) => state.live.brake > 0);
  const reversing = useDrive((state) => state.live.selector === 'R' && state.live.running);
  const lit = useDrive((state) => state.live.ignition && state.live.lights);
  let red = 0;
  if (braking) red = 1;
  else if (lit) red = 0.3;
  return (
    <>
      <Hinge at={[-1.66, 1.52, 0]} axis="z" angle={-1.35} open={open}>
        <PartGroup id="tailgate">
          <Panel id="tailgate" geometry={gate.skin} color={WHITE} finish="paint" />
          <Panel id="tailgate" geometry={gate.lining} color={TRIM} />
          <Panel id="tailgate" geometry={gate.recess} color="#cfd4d3" />
          <Panel id="tailgate" geometry={gate.plate} color="#f8f9f8" />
          <Panel id="tailgate" geometry={gate.strip} color={CHROME} finish="metal" />
          <Badge at={gate.badge} facing={-1} size={0.042} />
        </PartGroup>
        <PartGroup id="windows">
          <Panel id="windows" geometry={gate.glass} color={TINT} finish="tint" />
        </PartGroup>
        <PartGroup id="lights">
          <Panel id="lights" geometry={tailLamp.gate} color={RED} finish="paint" light={red} both />
          <Panel
            id="lights"
            geometry={tailLamp.reverse}
            color={LENS}
            finish="paint"
            light={reversing ? 1 : 0}
            both
          />
          <Panel id="lights" geometry={tailLamp.high} color={RED} light={braking ? 1 : 0} />
        </PartGroup>
      </Hinge>
      <PartGroup id="lights">
        <Panel
          id="lights"
          geometry={tailLamp.quarter}
          color={RED}
          finish="paint"
          light={red}
          both
        />
        <Panel id="lights" geometry={tailLamp.reflector} color={RED} both />
      </PartGroup>
    </>
  );
}

export function Body() {
  const shapes = useMemo(() => buildBody(), []);
  const hoodOpen = useCar((state) => state.view === 'hood' && state.selected !== 'hood');
  // Nobody drives with open doors.
  const standing = useDrive((state) => Math.abs(state.live.speed) < 1);
  const open = useCar((state) => state.open) && standing;
  return (
    <>
      <PartGroup id="body-shell">
        <Panel id="body-shell" geometry={shapes.paint} color={WHITE} finish="paint" both />
        <Panel id="body-shell" geometry={shapes.roof} color={WHITE} finish="paint" />
        <Panel id="body-shell" geometry={shapes.headliner} color="#c6cbc9" />
        <Panel id="body-shell" geometry={shapes.jambs} color={WHITE} finish="paint" both />
        <Panel id="body-shell" geometry={shapes.skirt} color={BLACK} both />
        <Panel id="body-shell" geometry={shapes.sills} color={BLACK} both />
        <Panel id="body-shell" geometry={shapes.liners} color={BLACK} both />
        <Panel id="body-shell" geometry={shapes.cowl} color={BLACK} />
        <Panel id="body-shell" geometry={shapes.wipers} color={BLACK} />
        <Panel id="body-shell" geometry={shapes.seams} color={SEAM} both />
        <Panel id="body-shell" geometry={shapes.fuelDoor} color={SEAM} left />
        <Panel id="body-shell" geometry={shapes.beltline} color={CHROME} finish="metal" both />
        <Panel id="body-shell" geometry={shapes.quarterBlack} color={BLACK} both />
        <Panel id="body-shell" geometry={shapes.pillars} color={BLACK} both />
      </PartGroup>
      <PartGroup id="windows">
        <Panel id="windows" geometry={shapes.windshield} color={GLASS} finish="glass" />
        <Panel id="windows" geometry={shapes.quarterGlass} color={TINT} finish="tint" both />
      </PartGroup>
      <Hinge at={[1.13, 1.0, 0]} axis="z" angle={1.05} open={hoodOpen}>
        <PartGroup id="hood">
          <Panel id="hood" geometry={shapes.hood.skin} color={WHITE} finish="paint" />
          <Panel id="hood" geometry={shapes.hood.lining} color="#aeb6b6" />
        </PartGroup>
      </Hinge>
      <Inner />
      <FrontEnd shapes={shapes} />
      <Doors shapes={shapes} open={open} />
      <Tailgate shapes={shapes} open={open} />
    </>
  );
}
