import { getPart } from '../data/parts';
import { useCar } from '../store/useCar';

/** Name of the part under the mouse. */
export function HoverName() {
  const hovered = useCar((state) => state.hovered);
  return (
    <div className="hover-name" aria-hidden="true">
      {hovered && <span>{getPart(hovered).name}</span>}
    </div>
  );
}
