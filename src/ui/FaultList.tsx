import { FAULTS } from '../data/faults';
import { FAULT_IDS } from '../sim/faults';
import { useDrive } from '../store/drive';
import { useCar } from '../store/useCar';

/** Every fault that can be tried. Opens the part that breaks. */
export function FaultList() {
  const reveal = useCar((state) => state.reveal);
  const faults = useDrive((state) => state.live.faults);
  return (
    <>
      <h2>Break something</h2>
      <p>Pick a fault to see what it does to the car.</p>
      <ul className="fault-list">
        {FAULT_IDS.map((id) => (
          <li key={id}>
            <button
              type="button"
              data-broken={faults[id] > 0}
              onClick={() => reveal(FAULTS[id].part)}
            >
              {FAULTS[id].name}
              {faults[id] > 0 && ' (broken now)'}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
