import { RoundedBox } from '@react-three/drei';
import { useMemo } from 'react';
import { PIECES } from '../../data/pieces';
import { useCar } from '../../store/useCar';
import { bar, merge } from '../body/geometry';
import { rod } from '../chassis/shapes';
import { PLASTIC, RUBBER, STEEL } from '../engine/colors';
import { PartGroup } from '../PartGroup';
import { PartMaterial } from '../PartMaterial';
import {
  CABIN_BOX,
  CABLES,
  COMPUTER,
  ENGINE_BOX,
  FUSES,
  GROUND_BOLT,
  PUMP,
  RELAYS,
  type Cable,
} from './layout';
import { box } from './shapes';

function MainCables() {
  const id = 'main-cables';
  const { plus, ground } = PIECES[id];
  const shapes = useMemo(() => {
    const [x, y, z] = GROUND_BOLT;
    return {
      cables: (Object.keys(CABLES) as Cable[]).map((name) => ({
        name,
        shape: bar(CABLES[name].points, 0.0065, false, 60),
      })),
      bolt: rod([x, y - 0.004, z], [x, y + 0.012, z], 0.01, 0.01, 6),
    };
  }, []);
  return (
    <PartGroup id={id}>
      {shapes.cables.map(({ name, shape }) => (
        <mesh key={name} geometry={shape} castShadow>
          <PartMaterial
            id={id}
            color={CABLES[name].side === 'plus' ? plus.color : ground.color}
            piece
            spared={CABLES[name].side === 'plus'}
          />
        </mesh>
      ))}
      <mesh geometry={shapes.bolt} castShadow>
        <PartMaterial id={id} color={STEEL} finish="metal" piece />
      </mesh>
    </PartGroup>
  );
}

function EngineFuses() {
  const id = 'engine-fuses';
  // The lid comes off when you look for something in the box.
  const open = useCar((state) => state.selected === id);
  const [x, y, z] = ENGINE_BOX.at;
  const [w, h, d] = ENGINE_BOX.size;
  const floor = y + h / 2 - 0.022;
  return (
    <PartGroup id={id}>
      <mesh position={[x, y - 0.012, z]} castShadow receiveShadow>
        <boxGeometry args={[w, h - 0.024, d]} />
        <PartMaterial id={id} color={RUBBER} piece spared />
      </mesh>
      {FUSES.map(({ at, color, pump = false }) => (
        <mesh key={at.join()} position={[at[0], floor + 0.009, at[1]]} castShadow>
          <boxGeometry args={[0.0085, pump ? 0.026 : 0.018, 0.02]} />
          <PartMaterial id={id} color={color} piece spared={!pump} />
        </mesh>
      ))}
      {RELAYS.map((at) => (
        <mesh key={at.join()} position={[at[0], floor + 0.013, at[1]]} castShadow>
          <boxGeometry args={[0.026, 0.028, 0.03]} />
          <PartMaterial id={id} color={PLASTIC} piece spared />
        </mesh>
      ))}
      {!open && (
        <RoundedBox
          args={[w + 0.008, 0.04, d + 0.008]}
          radius={0.008}
          position={[x, floor + 0.02, z]}
          castShadow
        >
          <PartMaterial id={id} color={RUBBER} spared />
        </RoundedBox>
      )}
    </PartGroup>
  );
}

function CabinFuses() {
  const id = 'cabin-fuses';
  const [x, y, z] = CABIN_BOX.at;
  const [w, h, d] = CABIN_BOX.size;
  return (
    <PartGroup id={id}>
      <mesh position={[x, y, z]} castShadow>
        <boxGeometry args={[w, h, d]} />
        <PartMaterial id={id} color={PLASTIC} piece />
      </mesh>
      {Array.from({ length: 18 }, (_, i) => (
        <mesh
          key={i}
          position={[
            x - w / 2 - 0.006,
            y + 0.05 - (i % 6) * 0.02,
            z - 0.036 + Math.floor(i / 6) * 0.036,
          ]}
        >
          <boxGeometry args={[0.014, 0.009, 0.022]} />
          <PartMaterial id={id} color={FUSES[i % FUSES.length]?.color ?? STEEL} piece spared />
        </mesh>
      ))}
    </PartGroup>
  );
}

function EngineComputer() {
  const id = 'engine-computer';
  const shapes = useMemo(() => {
    const [x, y, z] = COMPUTER.at;
    const [w, h, d] = COMPUTER.size;
    return {
      case: merge([
        box([x, y, z], [w, h, d * 0.7]),
        ...Array.from({ length: 9 }, (_, i) =>
          box([x, y - h / 2 + 0.01 + i * 0.013, z + d * 0.42], [w * 0.92, 0.004, d * 0.3]),
        ),
      ]),
      plugs: merge(
        [-0.04, 0.04].map((dx) => box([x + dx, y - h / 2 - 0.008, z], [0.06, 0.024, d * 0.6])),
      ),
    };
  }, []);
  return (
    <PartGroup id={id}>
      <mesh geometry={shapes.case} castShadow>
        <PartMaterial id={id} color="#b4bbbd" finish="metal" />
      </mesh>
      <mesh geometry={shapes.plugs} castShadow>
        <PartMaterial id={id} color={RUBBER} />
      </mesh>
    </PartGroup>
  );
}

function FuelPump() {
  const id = 'fuel-pump';
  const { motor, strainer, holder } = PIECES[id];
  const { x, z, top, bottom, radius } = PUMP;
  const shapes = useMemo(
    () => ({
      holder: merge([
        rod([x, top + 0.004, z], [x, top + 0.02, z], 0.052),
        ...[-1, 1].map((side) =>
          rod([x, bottom + 0.03, z + side * 0.038], [x, top, z + side * 0.038], 0.004),
        ),
        rod([x + 0.03, top + 0.02, z], [x + 0.055, top + 0.026, z], 0.006),
      ]),
      motor: merge([
        rod([x, bottom + 0.028, z], [x, bottom + 0.112, z], radius),
        rod([x, bottom + 0.112, z], [x, bottom + 0.122, z], radius * 0.55),
        rod([x, bottom + 0.122, z], [x, top + 0.006, z], 0.005),
      ]),
      strainer: rod([x, bottom, z], [x, bottom + 0.02, z], 0.045, 0.04),
    }),
    [x, z, top, bottom, radius],
  );
  return (
    <PartGroup id={id}>
      <mesh geometry={shapes.holder} castShadow>
        <PartMaterial id={id} color={holder.color} piece spared />
      </mesh>
      <mesh geometry={shapes.motor} castShadow>
        <PartMaterial id={id} color={motor.color} finish="metal" piece />
      </mesh>
      <mesh geometry={shapes.strainer} castShadow>
        <PartMaterial id={id} color={strainer.color} piece spared />
      </mesh>
    </PartGroup>
  );
}

export function Electric() {
  return (
    <>
      <MainCables />
      <EngineFuses />
      <CabinFuses />
      <EngineComputer />
      <FuelPump />
    </>
  );
}
