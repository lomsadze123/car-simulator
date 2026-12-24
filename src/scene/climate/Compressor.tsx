import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { Group } from 'three';
import { PIECES } from '../../data/pieces';
import { motion } from '../../store/motion';
import { STEEL } from '../engine/colors';
import { beltTurn } from '../engine/FixedParts';
import { BELT_WHEELS, BELT_Z } from '../engine/layout';
import { wheel } from '../engine/shapes';
import { PartGroup } from '../PartGroup';
import { PartMaterial } from '../PartMaterial';
import { COMPRESSOR } from './layout';
import { clutchPlate, compressorCase, spiral } from './shapes';

const ID = 'ac-compressor';
const COLORS = PIECES[ID];
/** How far the moving spiral swings around the fixed one, m. */
const SWING = 0.0032;

/** Bolted to the engine. The belt always turns its pulley, the rest only turns with the clutch. */
export function Compressor() {
  const pulley = useRef<Group>(null);
  const plate = useRef<Group>(null);
  const moving = useRef<Group>(null);
  const shapes = useMemo(
    () => ({
      pulley: wheel(BELT_WHEELS.compressor.r, 0.024, 0, 6),
      case: compressorCase(),
      plate: clutchPlate(),
      fixed: spiral(0, 0.03),
      moving: spiral(Math.PI, 0.03),
    }),
    [],
  );
  useFrame(() => {
    const turned = -motion.compressor * 2 * Math.PI;
    if (pulley.current) pulley.current.rotation.z = beltTurn(BELT_WHEELS.compressor.r);
    if (plate.current) plate.current.rotation.z = turned;
    moving.current?.position.set(SWING * Math.cos(turned), SWING * Math.sin(turned), 0);
  });
  const [x, y] = COMPRESSOR.at;
  const scroll = <PartMaterial id={ID} color={COLORS.scroll.color} finish="metal" piece spared />;
  return (
    <PartGroup id={ID}>
      <group position={[x, y, 0]}>
        <mesh geometry={shapes.case} castShadow receiveShadow>
          <PartMaterial id={ID} color={COLORS.case.color} piece spared />
        </mesh>
        <group ref={pulley} position={[0, 0, BELT_Z]}>
          <mesh geometry={shapes.pulley} castShadow>
            <PartMaterial id={ID} color={COLORS.pulley.color} finish="metal" piece spared />
          </mesh>
        </group>
        <group ref={plate} position={[0, 0, COMPRESSOR.plateZ - 0.006]}>
          <mesh geometry={shapes.plate} castShadow>
            <PartMaterial id={ID} color={COLORS.clutch.color} finish="metal" piece />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.013, 0.013, 0.014, 20]} />
            <PartMaterial id={ID} color={STEEL} finish="metal" piece spared />
          </mesh>
        </group>
        <group position={[0, 0, COMPRESSOR.scrollZ]}>
          <mesh geometry={shapes.fixed}>{scroll}</mesh>
          <group ref={moving}>
            <mesh geometry={shapes.moving}>
              <PartMaterial id={ID} color={COLORS.clutch.color} finish="metal" piece spared />
            </mesh>
          </group>
        </group>
      </group>
    </PartGroup>
  );
}
