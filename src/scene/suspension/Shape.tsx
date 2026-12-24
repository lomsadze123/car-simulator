import type { BufferGeometry } from 'three';
import type { PartId } from '../../data/parts';
import { PartMaterial } from '../PartMaterial';

/** One piece of a part that has its own colours. */
export function Shape(props: {
  id: PartId;
  geometry: BufferGeometry;
  color: string;
  spared?: boolean;
  /** Rubber and painted steel, not bare metal. */
  matt?: boolean;
}) {
  const { id, geometry, color, spared = false, matt = false } = props;
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <PartMaterial id={id} color={color} finish={matt ? 'plain' : 'metal'} piece spared={spared} />
    </mesh>
  );
}
