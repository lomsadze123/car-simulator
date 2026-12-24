import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useRef, type ReactNode } from 'react';
import { MathUtils, type Group } from 'three';
import { CUT_X, explodeOffset, isCutAway, isFaint } from '../data/modes';
import { getPart, type PartId } from '../data/parts';
import type { Vec3 } from '../data/views';
import { useCar } from '../store/useCar';

/** A mouse that moved further than this (pixels) was turning the car, not clicking. */
const CLICK_SLOP = 4;

/** Moves its content by `offset` while the exploded view is on. */
export function Exploding({ offset, children }: { offset: Vec3; children: ReactNode }) {
  const group = useRef<Group>(null);
  useFrame((_, delta) => {
    if (!group.current) return;
    const apart = useCar.getState().mode === 'explode' ? 1 : 0;
    const { position } = group.current;
    position.x = MathUtils.damp(position.x, offset[0] * apart, 5, delta);
    position.y = MathUtils.damp(position.y, offset[1] * apart, 5, delta);
    position.z = MathUtils.damp(position.z, offset[2] * apart, 5, delta);
  });
  return <group ref={group}>{children}</group>;
}

/** Makes everything inside it one clickable part. */
export function PartGroup({ id, children }: { id: PartId; children: ReactNode }) {
  const select = useCar((state) => state.select);
  const hover = useCar((state) => state.hover);
  // Clicks must pass through whatever is see-through only to show what is behind it.
  const passThrough = useCar(
    ({ mode }) => (mode === 'xray' && getPart(id).layer === 'shell') || isFaint(id, mode),
  );
  if (passThrough) return <Exploding offset={explodeOffset(id)}>{children}</Exploding>;

  /** The cutaway only stops drawing the front half. The mouse would still hit it. */
  const cutOff = (event: ThreeEvent<MouseEvent>) =>
    useCar.getState().mode === 'cut' && isCutAway(id) && event.point.x > CUT_X;

  return (
    <group
      onClick={(event: ThreeEvent<MouseEvent>) => {
        if (event.delta > CLICK_SLOP || cutOff(event)) return;
        event.stopPropagation();
        select(id);
      }}
      onPointerOver={(event: ThreeEvent<PointerEvent>) => {
        // A finger does not hover, and would leave the name behind after a tap.
        if (event.pointerType === 'touch' || cutOff(event)) return;
        event.stopPropagation();
        hover(id);
      }}
      onPointerOut={() => {
        if (useCar.getState().hovered === id) hover(null);
      }}
    >
      <Exploding offset={explodeOffset(id)}>{children}</Exploding>
    </group>
  );
}
