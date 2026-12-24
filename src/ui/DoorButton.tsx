import { useDrive } from '../store/drive';
import { useCar } from '../store/useCar';

/** Opens doors and tailgate together. They stay shut while the car moves. */
export function DoorButton() {
  const open = useCar((state) => state.open);
  const toggleOpen = useCar((state) => state.toggleOpen);
  const moving = useDrive((state) => Math.abs(state.live.speed) >= 1);
  return (
    <button type="button" className="door-button" disabled={moving} onClick={toggleOpen}>
      {moving ? 'Stop the car to open doors' : open ? 'Close doors' : 'Open doors'}
    </button>
  );
}
