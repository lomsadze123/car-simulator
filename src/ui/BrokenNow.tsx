import { FAULTS } from '../data/faults';
import { FAULT_IDS } from '../sim/faults';
import { useDrive } from '../store/drive';
import { useCar } from '../store/useCar';

/** Reminds you that the car is not healthy, whatever part you are looking at. */
export function BrokenNow() {
  const faults = useDrive((state) => state.live.faults);
  const fix = useDrive((state) => state.fix);
  const reveal = useCar((state) => state.reveal);
  const broken = FAULT_IDS.filter((id) => faults[id] > 0);
  if (broken.length === 0) return null;
  return (
    <ul className="broken-now" aria-label="Broken now">
      {broken.map((id) => (
        <li key={id}>
          <button type="button" onClick={() => reveal(FAULTS[id].part)}>
            {FAULTS[id].name}
          </button>
          <button type="button" aria-label={`Fix: ${FAULTS[id].name}`} onClick={() => fix(id)}>
            Fix
          </button>
        </li>
      ))}
    </ul>
  );
}
