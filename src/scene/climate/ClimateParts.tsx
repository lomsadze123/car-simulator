import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { BufferGeometry, Group } from 'three';
import type { PartId } from '../../data/parts';
import { PIECES } from '../../data/pieces';
import { car } from '../../store/drive';
import { motion } from '../../store/motion';
import { bar, merge } from '../body/geometry';
import { rod } from '../chassis/shapes';
import { box } from '../electric/shapes';
import { PLASTIC, RUBBER } from '../engine/colors';
import { PartGroup } from '../PartGroup';
import { PartMaterial, type Finish } from '../PartMaterial';
import {
  BLOWER,
  BOX,
  CONDENSER,
  DRIER,
  DUCTS,
  FILTER,
  HEATER_HOSES,
  PIPES,
  SENSOR,
  VALVE,
  type Pipe,
} from './layout';
import {
  blowerHousing,
  blowerWheel,
  climateBox,
  coilBlock,
  condenserCore,
  filterPaper,
} from './shapes';

interface PieceProps {
  id: PartId;
  geometry: BufferGeometry;
  color: string;
  finish?: Finish;
  /** This piece is the one that breaks. */
  breaks?: boolean;
}

function PieceOf({ id, geometry, color, finish, breaks = false }: PieceProps) {
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <PartMaterial id={id} color={color} finish={finish} piece spared={!breaks} />
    </mesh>
  );
}

function Condenser() {
  const id = 'condenser';
  const { core, drier, sensor } = PIECES[id];
  const shapes = useMemo(() => {
    const [x, y, z] = DRIER.at;
    return {
      core: condenserCore(),
      drier: merge([
        rod([x, y - DRIER.height / 2, z], [x, y + DRIER.height / 2, z], DRIER.radius),
        box([x, y - 0.07, z + 0.02], [0.012, 0.014, 0.03]),
        box([x, y + 0.07, z + 0.02], [0.012, 0.014, 0.03]),
      ]),
      sensor: merge([
        rod([SENSOR[0], SENSOR[1], CONDENSER.size[2] / 2], SENSOR, 0.006),
        rod(SENSOR, [SENSOR[0], SENSOR[1], SENSOR[2] + 0.018], 0.01),
      ]),
    };
  }, []);
  return (
    <PartGroup id={id}>
      <PieceOf id={id} geometry={shapes.core} color={core.color} finish="metal" breaks />
      <PieceOf id={id} geometry={shapes.drier} color={drier.color} finish="metal" />
      <PieceOf id={id} geometry={shapes.sensor} color={sensor.color} />
    </PartGroup>
  );
}

const PIPE_NAMES = Object.keys(PIPES) as Pipe[];

function Lines() {
  const id = 'ac-lines';
  const colors = PIECES[id];
  const shapes = useMemo(
    () => ({
      pipes: PIPE_NAMES.map((name) => bar(PIPES[name].points, PIPES[name].radius, false, 90)),
      valve: merge([
        box([...VALVE], [0.032, 0.062, 0.036]),
        rod([VALVE[0], VALVE[1] + 0.03, VALVE[2]], [VALVE[0], VALVE[1] + 0.046, VALVE[2]], 0.012),
      ]),
    }),
    [],
  );
  return (
    <PartGroup id={id}>
      {PIPE_NAMES.map((name, i) => (
        <PieceOf
          key={name}
          id={id}
          geometry={shapes.pipes[i]!}
          color={colors[name].color}
          finish="metal"
          breaks={name === 'cold'}
        />
      ))}
      <PieceOf id={id} geometry={shapes.valve} color={colors.valve.color} finish="metal" />
    </PartGroup>
  );
}

/** The mixing door hangs down in front of the heater when closed, and lies flat when open. */
function MixingDoor() {
  const { door } = PIECES['climate-box'];
  const flap = useRef<Group>(null);
  const shape = useMemo(
    () =>
      merge([
        box([0, -BOX.doorLength / 2, 0], [0.19, BOX.doorLength, 0.006]),
        rod([-0.1, 0, 0], [0.1, 0, 0], 0.006),
      ]),
    [],
  );
  useFrame(() => {
    // Turned by a quarter, it blocks the short way up and sends all air through the heater.
    if (flap.current) flap.current.rotation.x = (-car.climate.door * Math.PI) / 2;
  });
  return (
    <group position={[...BOX.hinge]}>
      <group ref={flap}>
        <PieceOf id="climate-box" geometry={shape} color={door.color} breaks />
      </group>
    </group>
  );
}

function ClimateBox() {
  const id = 'climate-box';
  const colors = PIECES[id];
  const shapes = useMemo(
    () => ({
      box: climateBox(),
      ducts: merge(DUCTS.map((points) => bar(points, 0.022, false, 40))),
      coil: coilBlock(BOX.coil, BOX.coilSize, 26),
      heater: coilBlock(BOX.heater, BOX.heaterSize, 22),
      hoses: merge(HEATER_HOSES.map((points) => bar(points, 0.0095, false, 60))),
    }),
    [],
  );
  return (
    <PartGroup id={id}>
      <PieceOf id={id} geometry={shapes.box} color={colors.box.color} />
      <PieceOf id={id} geometry={shapes.ducts} color={colors.box.color} />
      <PieceOf id={id} geometry={shapes.coil} color={colors.cold.color} finish="metal" />
      <PieceOf id={id} geometry={shapes.heater} color={colors.heater.color} finish="metal" />
      <PieceOf id={id} geometry={shapes.hoses} color={RUBBER} />
      <MixingDoor />
    </PartGroup>
  );
}

function Blower() {
  const id = 'blower';
  const colors = PIECES[id];
  const wheel = useRef<Group>(null);
  const { at } = BLOWER;
  const shapes = useMemo(() => {
    const [x, y, z] = at;
    return {
      wheel: blowerWheel(),
      housing: blowerHousing(),
      motor: rod([x, y - 0.115, z], [x, y - 0.045, z], 0.036, 0.028),
      transistor: merge([
        box([0.845, 0.606, 0.3], [0.045, 0.008, 0.035]),
        ...[0, 1, 2, 3].map((i) => box([0.83 + i * 0.01, 0.616, 0.3], [0.003, 0.02, 0.03])),
      ]),
    };
  }, [at]);
  useFrame(() => {
    if (wheel.current) wheel.current.rotation.y = motion.blower;
  });
  return (
    <PartGroup id={id}>
      <PieceOf id={id} geometry={shapes.housing} color={colors.housing.color} />
      <PieceOf id={id} geometry={shapes.motor} color={colors.motor.color} finish="metal" breaks />
      <PieceOf id={id} geometry={shapes.transistor} color={colors.transistor.color} />
      <group position={[...at]}>
        <group ref={wheel}>
          <PieceOf id={id} geometry={shapes.wheel} color={colors.wheel.color} breaks />
        </group>
      </group>
    </PartGroup>
  );
}

function CabinFilter() {
  const id = 'cabin-filter';
  const shapes = useMemo(() => {
    const [x, y, z] = FILTER.at;
    const [w, h, d] = FILTER.size;
    return {
      paper: filterPaper(FILTER.at, FILTER.size),
      frame: merge([
        ...[-1, 1].map((side) => box([x + (side * w) / 2, y, z], [0.006, h, d])),
        ...[-1, 1].map((side) => box([x, y + (side * h) / 2, z], [w, 0.006, d])),
      ]),
    };
  }, []);
  return (
    <PartGroup id={id}>
      <mesh geometry={shapes.paper} castShadow>
        <PartMaterial id={id} color="#eef0ea" />
      </mesh>
      <mesh geometry={shapes.frame} castShadow>
        <PartMaterial id={id} color={PLASTIC} />
      </mesh>
    </PartGroup>
  );
}

export function Climate() {
  return (
    <>
      <Condenser />
      <Lines />
      <ClimateBox />
      <Blower />
      <CabinFilter />
    </>
  );
}
